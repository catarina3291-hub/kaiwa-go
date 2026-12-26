/* KAIWA GO · ai.js — nhân vật AI hội thoại thật và sửa câu.
   AI chạy bằng khả năng "hỏi Claude" của trang khi mở trong Claude: KHÔNG có khóa API nào trong mã.
   Khi mở file trên máy (không có Claude), phần AI báo rõ là chưa dùng được, bài kịch bản vẫn chạy. */
(() => {
const $ = id => document.getElementById(id), E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let sample = null, ready = !window.claude?.use; const wait = window.claude?.use ? claude.use('sample').then(s => { sample = s; ready = true; }).catch(() => { ready = true; }) : Promise.resolve();
const opt = { level: get('kaiwa-ai-level', 'N3'), sub: get('kaiwa-ai-sub', 'all'), auto: get('kaiwa-ai-auto', '1') === '1', rate: +get('kaiwa-ai-rate', '1'), min: +get('kaiwa-ai-min', '5'), hint: get('kaiwa-ai-hint', '1') === '1' };
let S = null; const panel = $('aiPanel'), sheet = $('sheet3d');

const LEVEL = { N4: 'JLPT N5〜N4。一文は短く（20字前後）、基本語彙だけ。', N3: 'JLPT N4〜N3。自然だが短め（30字前後）。', N2: 'JLPT N3〜N2。自然な速さと表現、N2の文型や語彙をときどき混ぜる（45字以内）。' };
const RULES = `絶対の決まり:
- ローマ字は一切使わない。「kana」には「jp」全文の読みを、ひらがな（外来語はカタカナ）だけで書く。漢字や数字を残さない。
- 「vi」「why」などの説明は自然なベトナム語で書く。ベトナム語の中で日本語を引用する時は漢字・かなで書く。
- 学習者の発言は音声認識の結果かもしれない。同音異字、句読点、漢字の変換違いは間違いとして扱わない。
- 出力は指定のJSONだけ。`;
const brief = () => `あなたは日本語会話の練習相手で、次の人物になりきって話します。
人物: ${S.n.name}（${S.n.kana}）。${S.n.persona}
場所: ${S.n.place}
場面: ${S.t ? S.t[1] + '。' + S.t[2] : '自由な会話。学習者が話したいことに合わせる。場所や季節の話題から始めてもよい。'}
学習者: ${KaiwaProfile.ja}。聞く・話す練習をしたい。家族や仕事のことは決めつけず、必要なら本人に聞く。
レベル: ${LEVEL[opt.level]}
話し方: 一回に一つだけ短い質問をする。相手の答えの内容に反応してから次へ進む。長い説明をしない。店員や駅員など役割に合った敬語、友達ならタメ口。学習者がベトナム語で話したら、日本語での言い方を fix で教えてから会話を続ける。話せない様子なら、もっと簡単に聞き直す。
${RULES}`;
const FORMAT = `次の形のJSONだけを返す:
{"fix":{"status":"good | natural | fix","better":"日本人ならこう言う、という自然な言い方（学習者の言いたい内容を変えない。人物との関係に合う丁寧さで）","betterKana":"","betterVi":"","why":"ベトナム語で1〜2文。何が良かったか、どこをなぜ直すか"},"reply":{"jp":"人物としての返事","kana":"","vi":""},"hints":[{"jp":"replyの質問に学習者がそのまま答えられる短い文。三つとも内容を変える","kana":"","vi":""},{"jp":"","kana":"","vi":""},{"jp":"","kana":"","vi":""}],"mood":"open | happy"}
statusの意味: good=そのままで自然, natural=通じるが、より自然な言い方がある, fix=文法や語の間違いがある。無理に間違いを探さない。`;

const elapsed = () => (Date.now() - S.t0) / 60000;
function messages(last) { const h = S.log.slice(-18), out = [{ role: 'user', content: brief() }]; for (const m of h) { const r = m.me ? 'user' : 'assistant', p = out[out.length - 1]; if (p.role === r) p.content += '\n\n' + (m.me ? '学習者: ' : '') + m.jp; else out.push({ role: r, content: m.jp }); } const p = out[out.length - 1]; if (p.role === 'user') p.content += '\n\n' + last; else out.push({ role: 'user', content: last }); return out; }
const why = e => e?.code === 'rate_limited' ? 'AI đang bận hoặc bạn đã dùng nhiều trong thời gian ngắn. Nghỉ một chút rồi bấm "Thử lại" nhé.' : e?.code === 'not_granted' ? 'Bạn chưa cho phép trang dùng AI. Khi Claude hỏi, hãy chọn cho phép rồi bấm "Thử lại".' : 'Chưa nhận được câu trả lời. Bạn bấm "Thử lại" nhé.';
const str = x => typeof x === 'string' ? x : '', line3 = o => ({ jp: str(o?.jp), kana: str(o?.kana), vi: str(o?.vi) });

function trio(box, o) { const j = E('p', 'jp', o.jp), k = E('p', 'kana', o.kana), v = E('p', 'vi', o.vi); j.lang = k.lang = 'ja'; box.append(j, k, v); }
function sayBtn(o, slow) { const b = E('button', 'chip', slow ? '🐢 Chậm' : '🔊 Nghe'); b.onclick = () => { KaiwaVoice.unlock(); say(o.jp, slow ? .7 : opt.rate); }; return b; }
function say(t, r = opt.rate) { const p = S?.n.p; return KaiwaVoice.speak(t, { gender: S?.n.voice, rate: r, onstart: () => { if (p) { p.gesture = null; p.talking = true; } }, onend: () => { if (p) p.talking = false; } }); }
/* câu mới của nhân vật luôn nằm trọn trong khung, đầu câu và nút loa không bị che */
const toTop = b => { const go = () => { const l = $('aiLog'); if (l && b.isConnected) { const t = b.offsetTop - l.offsetTop - 6, end = l.scrollHeight - l.clientHeight; l.scrollTop = Math.min(t, end); } }; go(); requestAnimationFrame(go); setTimeout(go, 120); };
const bottom = () => { const l = $('aiLog'); if (l) l.scrollTop = l.scrollHeight; };

function shell() {
  panel.replaceChildren(); panel.hidden = false; sheet.classList.add('ai-on'); $('sheetMenu').hidden = true; sheet.hidden = false; panel.dataset.sub = opt.sub;
  const h = E('div', 'sheet-head'), a = E('div'); a.append(E('b', '', S.n.icon + ' ' + S.n.name + '（' + S.n.kana + '）'), E('small', '', S.t ? S.t[0] + ' · ' + S.t[1] : 'Nói chuyện tự do')); const back = E('button', 'icon-btn', '‹'), x = E('button', 'icon-btn', '✕'); back.setAttribute('aria-label', 'Chọn chủ đề khác'); x.setAttribute('aria-label', 'Đóng'); back.onclick = () => { const n = S.n; close(); KaiwaWorld.menu(n); }; x.onclick = () => KaiwaWorld.closeTalk(); const gear = E('button', 'icon-btn', '⚙'); gear.setAttribute('aria-label', 'Độ khó, phụ đề, tốc độ, thời gian'); gear.onclick = () => { set.hidden = !set.hidden; }; h.append(back, a, gear, x);
  const set = E('div', 'ai-set'); set.hidden = innerWidth < 760; const sel = (id, lab, opts, cur, f) => { const l = E('label', '', lab), s = E('select'); s.id = id; for (const [v, t] of opts) { const o = E('option', '', t); o.value = v; s.append(o); } s.value = cur; s.onchange = () => f(s.value); l.append(s); return l; };
  set.append(sel('aiLevel', 'Độ khó', [['N4', 'Dễ (N5–N4)'], ['N3', 'Vừa (N3)'], ['N2', 'Thử sức (N2)']], opt.level, v => { opt.level = v; put('kaiwa-ai-level', v); }), sel('aiSub', 'Phụ đề', [['all', 'Kanji + Kana + Việt'], ['ja', 'Kanji + Kana'], ['none', 'Ẩn, nghe trước']], opt.sub, v => { opt.sub = v; put('kaiwa-ai-sub', v); panel.dataset.sub = v; }), sel('aiRate', 'Tốc độ', [['1', 'Bình thường'], ['0.8', 'Chậm'], ['1.15', 'Nhanh']], String(opt.rate), v => { opt.rate = +v; put('kaiwa-ai-rate', v); }), sel('aiMin', 'Thời gian', [['5', '5 phút'], ['15', '15 phút'], ['25', '25 phút']], String(opt.min), v => { opt.min = +v; put('kaiwa-ai-min', v); }));
  const log = E('div', 'ai-log'); log.id = 'aiLog'; log.setAttribute('aria-live', 'polite');
  const foot = E('div', 'ai-foot'), st = E('div', 'fine'); st.id = 'aiStatus'; const hints = E('div', 'ai-hints'); hints.id = 'aiHints'; const row = E('div', 'ai-row'), mic = E('button', 'mic-btn', '🎤'), ta = E('textarea'), send = E('button', 'primary', 'Gửi'); mic.id = 'aiMic'; mic.setAttribute('aria-label', 'Nói tiếng Nhật'); ta.id = 'aiText'; ta.rows = 1; ta.lang = 'ja'; ta.placeholder = 'Nói hoặc gõ…'; send.id = 'aiSend';
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); reply(); } }; send.onclick = () => reply(); mic.onclick = talk; row.append(mic, ta, send);
  const tools = E('div', 'ai-tools'), au = E('label', 'check'), ck = E('input'); ck.type = 'checkbox'; ck.id = 'aiAuto'; ck.checked = opt.auto; ck.onchange = () => { opt.auto = ck.checked; put('kaiwa-ai-auto', ck.checked ? '1' : '0'); }; au.append(ck, ' Nói xong tự gửi'); const hb = E('button', 'chip', '💡 Câu trả lời'), end = E('button', 'chip', '🏁 Kết thúc'); hb.onclick = () => { opt.hint = hints.hidden; hints.hidden = !hints.hidden; put('kaiwa-ai-hint', opt.hint ? '1' : '0'); }; end.onclick = finish; tools.append(au, hb, end); hints.hidden = true; foot.append(st, hints, row, tools); panel.append(h, set, log, foot); sheet.scrollTop = 0;
}
function bubbleNpc(o) { panel.querySelector('.ai-set').hidden = true; const b = E('div', 'bub npc'), big = E('button', 'bub-ear', '🔊'); big.type = 'button'; big.setAttribute('aria-label', 'Nghe câu này'); big.onclick = () => { KaiwaVoice.unlock(); b.classList.remove('need'); say(o.jp); }; b.append(big); trio(b, o); const r = E('div', 'chips'); r.append(sayBtn(o, 1)); const s = E('button', 'chip show', '👁 Xem chữ'); s.onclick = () => b.classList.add('reveal'); r.append(s); b.append(r); $('aiLog').append(b); toTop(b); return b; }
function fixCard(f, said, at) {
  const kind = ['good', 'natural', 'fix'].includes(f.status) ? f.status : 'natural', c = E('div', 'fixc ' + kind); c.append(E('b', '', { good: '✓ Câu của bạn tự nhiên rồi!', natural: '◎ Hiểu được, người Nhật thường nói:', fix: '✎ Sửa nhẹ một chút:' }[kind]));
  const o = { jp: str(f.better), kana: str(f.betterKana), vi: str(f.betterVi) }; if (kind !== 'good' && o.jp) { trio(c, o); const r = E('div', 'chips'); r.append(sayBtn(o)); const again = E('button', 'chip', '🎤 Nói lại câu này'); again.onclick = () => shadow(o, c); r.append(again); c.append(r); } if (str(f.why)) c.append(E('p', 'whyvi', str(f.why))); at.append(c); bottom();
}
/* nói lại câu mẫu: so chữ nghe được với câu mẫu, không chấm phát âm */
function shadow(o, box) { let s = box.querySelector('.shadow') || E('p', 'fine shadow'); box.append(s); KaiwaVoice.listen({ state: on => { if (on) s.textContent = 'Đang nghe… hãy nói lại câu mẫu.'; }, partial: t => { s.textContent = t; }, error: m => { s.textContent = m; }, done: t => { if (!t) return; const n = x => x.normalize('NFKC').replace(/[\s。、！!？?「」]/g, ''); s.textContent = 'Máy nghe được: ' + t + (n(t) === n(o.jp) || n(t) === n(o.kana) ? '  ✓ Khớp với câu mẫu!' : '  (chỉ để tham khảo, máy có thể nghe nhầm)'); } }); }
function hints(list) { const h = $('aiHints'); h.replaceChildren(); (Array.isArray(list) ? list : []).slice(0, 3).map(line3).filter(x => x.jp).forEach(o => { const b = E('button', 'hint'); trio(b, o); b.type = 'button'; b.onclick = () => pickHint(o); const row = E('div', 'hint-row'); row.append(b, KaiwaVoice.button(o.jp, '', 'Nghe thử câu này', true)); h.append(row); }); h.hidden = !opt.hint || !h.children.length; if (!h.hidden) $('aiStatus').textContent = 'Chạm một câu để trả lời, hoặc tự nói.'; const last = [...$('aiLog').querySelectorAll('.bub.npc')].at(-1); last ? toTop(last) : bottom(); }
/* chọn câu gợi ý: đọc to bằng giọng của người học rồi gửi luôn */
function pickHint(o) { if (!S || S.busy) return; $('aiText').value = o.jp; reply(o); }

async function ask(last, on) {
  const my = S, st = $('aiStatus'); my.busy = true; $('aiSend').disabled = $('aiMic').disabled = true; st.textContent = my.n.name + ' đang nghĩ…'; my.n.p.do('think'); my.ctl = new AbortController();
  try { const r = await sample.json(messages(last), { modelTier: 'default', cache: false, signal: my.ctl.signal }); if (S !== my) return; if (my.mine) { await my.mine; my.mine = null; if (S !== my) return; } st.textContent = ''; my.n.p.gesture = null; on(r); }
  catch (e) { if (S !== my || e?.name === 'AbortError') return; my.n.p.gesture = null; st.replaceChildren(E('span', '', why(e) + ' ')); const b = E('button', 'chip', '↻ Thử lại'); b.onclick = () => ask(last, on); st.append(b); }
  finally { if (S === my) { my.busy = false; $('aiSend').disabled = $('aiMic').disabled = false; } }
}
function npcTurn(r) { const o = line3(r.reply); if (!o.jp) throw { code: 'empty' }; S.log.push({ jp: o.jp }); S.n.p.mood = r.mood === 'happy' ? 'happy' : 'open'; const b = bubbleNpc(o), my = S; hints(r.hints); say(o.jp).then(ok => { if (!ok && S === my && !KaiwaVoice.busy && b.isConnected && b === [...$('aiLog').querySelectorAll('.bub.npc')].at(-1)) b.classList.add('need'); }); }
async function open(n, t) {
  if (!get('kaiwa-ai-level', '')) opt.level = KaiwaProfile.aiLevel;
  close(); S = { n, t, log: [], fixes: [], t0: Date.now(), turns: 0 }; KaiwaVoice.unlock(); shell(); const my = S;
  /* câu mở đầu đã ghi sẵn: nói ngay, không phải chờ AI */
  const o = window.KAIWA_OPENINGS?.[n.id + '|' + (t ? n.ai.indexOf(t) : 'F')], L = a => ({ jp: a[0], kana: a[1], vi: a[2] }); if (o) { npcTurn({ reply: L(o[0]), hints: o.slice(1).map(L), mood: 'happy' }); return; }
  if (!ready) { $('aiStatus').textContent = 'Đang kết nối AI…'; await Promise.race([wait, new Promise(r => setTimeout(r, 15000))]); if (S !== my) return; }
  if (!sample) { offline(); return; } $('aiStatus').textContent = '';
  ask('場面を始めてください。人物として最初の一言（あいさつと質問一つ）を言う。まだ学習者は話していないので "fix" は null にする。\n' + FORMAT, npcTurn);
}
function offline() { const l = $('aiLog'), b = E('div', 'fixc natural'); b.append(E('b', '', 'Phần AI chưa dùng được ở bản này'), E('p', '', 'Nhân vật AI chỉ hoạt động khi bạn mở KAIWA GO bằng liên kết trong Claude (đã đăng nhập). Ở đây bạn vẫn học được bài theo kịch bản, nghe mẫu và nói lại.')); const c = E('button', 'primary', 'Chọn bài theo kịch bản'); c.onclick = () => { const n = S.n; close(); KaiwaWorld.menu(n); }; b.append(c); l.append(b); panel.querySelector('.ai-foot').hidden = true; panel.querySelector('.ai-set').hidden = true; }
async function reply(pick) {
  if (!S || S.busy) return; if (!sample) { if (!ready) { const my = S; $('aiStatus').textContent = 'Đang kết nối AI…'; await Promise.race([wait, new Promise(r => setTimeout(r, 15000))]); if (S !== my) return; $('aiStatus').textContent = ''; } if (!sample) { if (pick?.jp) KaiwaVoice.own(pick.jp); offline(); return; } } const ta = $('aiText'), said = ta.value.trim(); if (!said) { $('aiStatus').textContent = 'Bạn nói hoặc gõ một câu ngắn trước nhé. Một từ cũng được!'; return; }
  KaiwaVoice.stop(); KaiwaVoice.unlock(); ta.value = ''; $('aiHints').hidden = true; const w = E('div', 'turn'), b = E('div', 'bub me'); if (pick?.jp) trio(b, pick); else b.append(E('p', 'jp', said)); if (/[ぁ-んァ-ヶ一-龯]/.test(said)) b.append(KaiwaVoice.button(said, '', 'Nghe lại câu của bạn', true)); w.append(b); $('aiLog').append(w); bottom(); const q = S.log.filter(m => !m.me).at(-1)?.jp || ''; S.log.push({ me: 1, jp: said }); S.turns++; S.mine = pick?.jp ? KaiwaVoice.own(said) : null;
  const late = elapsed() > opt.min; ask((late ? '予定の時間になったので、自然に会話を終える方向の返事にして、最後は質問ではなく明るいあいさつで終わる。\n' : '') + '学習者の最後の発言「' + said + '」について fix を書き、人物として reply を返す。\n' + FORMAT, r => {
    if (r.fix) { fixCard(r.fix, said, w); const f = r.fix, o = str(f.better) || said; saved.turns++; if (o) saved.answers.push({ scene: 'AI · ' + S.n.name + ' · ' + (S.t ? S.t[0] : 'Tự do'), question: q, model: f.status === 'good' ? said : o, kana: str(f.betterKana), vi: str(f.betterVi), answer: said }); saved.answers = saved.answers.slice(-150); save(); if (f.status !== 'good') S.fixes.push(f); }
    npcTurn(r); window.KaiwaDaily?.mark(); if (late) $('aiStatus').textContent = 'Hết giờ rồi, bạn làm tốt lắm! Bấm "Kết thúc, nhận xét" để xem tổng kết.'; });
}
function talk() { const m = $('aiMic'); if (S.stopMic) { S.stopMic(); return; } const my = S; my.n.p.talking = false; my.stopMic = KaiwaVoice.listen({ state: on => { m.classList.toggle('on', on); if (on) $('aiStatus').textContent = 'Đang nghe… nói xong cứ dừng lại, hoặc bấm mic lần nữa.'; }, partial: t => { $('aiText').value = t; }, error: e => { $('aiStatus').textContent = e; my.err = 1; }, done: t => { if (S !== my) return; my.stopMic = null; m.classList.remove('on'); if (t) { $('aiText').value = t; $('aiStatus').textContent = ''; if (opt.auto) reply(); } else if (!my.err) $('aiStatus').textContent = 'Chưa nghe thấy gì. Bạn thử lại nhé.'; my.err = 0; } }); }
function finish() {
  if (!S || S.busy) return; if (!S.turns) { $('aiStatus').textContent = 'Bạn trả lời ít nhất một câu rồi mình tổng kết nhé.'; return; } KaiwaVoice.stop();
  ask(`会話はここまで。会話全体をふり返り、学習者へのやさしいまとめをJSONだけで返す。点数はつけない。
{"praise":"ベトナム語で、具体的によかった点を1〜2文","keep":[{"jp":"この会話から覚える価値のある自然な文","kana":"","vi":"","note":"いつ使うか、ベトナム語で短く"}（ちょうど3つ）],"n2":{"pattern":"この話題で使える${KaiwaProfile.level}文型を一つ","jp":"その文型の例文","kana":"","vi":"","note":"ベトナム語で短い説明"},"next":"ベトナム語で、次に練習するとよいことを1文"}`, r => {
    const l = $('aiLog'), c = E('div', 'sum'); c.append(E('h3', '', 'お疲れさまでした！'), E('p', '', str(r.praise)), E('h4', '', 'Ba câu nên nhớ hôm nay')); for (const k of (Array.isArray(r.keep) ? r.keep : []).slice(0, 3)) { const o = line3(k), d = E('div', 'keep'); trio(d, o); if (str(k.note)) d.append(E('p', 'whyvi', k.note)); const q = E('div', 'chips'); q.append(sayBtn(o)); d.append(q); c.append(d); if (o.jp) saved.answers.push({ scene: 'AI · Câu nên nhớ · ' + S.n.name, question: S.t ? S.t[1] : '自由会話', model: o.jp, kana: o.kana, vi: o.vi, answer: '(câu nên nhớ)' }); }
    if (r.n2?.jp) { c.append(E('h4', '', 'Mẫu ' + KaiwaProfile.level + ' dùng được ngay: ' + str(r.n2.pattern))); const d = E('div', 'keep'), o = line3(r.n2); trio(d, o); d.append(E('p', 'whyvi', str(r.n2.note))); c.append(d); } if (str(r.next)) c.append(E('p', '', '👉 ' + r.next)); c.append(E('p', 'fine', 'Các câu này đã được lưu vào Sổ tay ôn tập.')); saved.answers = saved.answers.slice(-150); save(); S.n.p.mood = 'happy'; S.n.p.do('wave'); l.append(c); c.scrollIntoView({ block: 'start' }); });
}
function close() { if (S) { S.stopMic?.(); S.ctl?.abort(); S.n.p.talking = false; S.n.p.gesture = null; S = null; } KaiwaVoice.stop(); sheet.classList.remove('ai-on'); panel.hidden = true; panel.replaceChildren(); }

/* sửa một câu bất kỳ (dùng ở phần học JLPT và bài kịch bản) */
async function check(said, context, box) {
  box.hidden = false; box.replaceChildren(E('p', 'fine', 'AI đang xem câu của bạn…')); if (!ready) await Promise.race([wait, new Promise(r => setTimeout(r, 15000))]);
  if (!sample) { box.replaceChildren(E('p', 'fine', 'Phần AI sửa câu chỉ hoạt động khi mở KAIWA GO bằng liên kết trong Claude.')); return; }
  try { const r = await sample.json(`日本語の先生として、学習者（${KaiwaProfile.ja}）の文を直してください。\n文脈: ${context}\n学習者の文: 「${said}」\n${RULES}\n{"status":"good | natural | fix","better":"最も自然な文","betterKana":"","betterVi":"","why":"ベトナム語で何をなぜ直すか2〜3文","casual":{"jp":"友達に言うなら","kana":"","vi":""},"formal":{"jp":"会社やお客様に言うなら","kana":"","vi":""}}`, { modelTier: 'default', cache: false }); box.replaceChildren(); fixCard(r, said, box); for (const [k, t] of [['casual', 'Với bạn bè (Kaiwa)'], ['formal', 'Trang trọng / công ty']]) { const o = line3(r[k]); if (o.jp) { const d = E('div', 'keep'); d.append(E('b', '', t)); trio(d, o); const c = E('div', 'chips'); c.append(sayBtn(o)); d.append(c); box.append(d); } } }
  catch (e) { box.replaceChildren(E('p', 'fine', why(e).replace('bấm "Thử lại"', 'bấm nút AI lần nữa'))); }
}
window.KaiwaAI = { open, close, check, get on() { return !!sample; } };
/* gắn nút "AI sửa câu" vào hai nơi có sẵn */
const pb = E('button', 'secondary', '✨ AI sửa câu'), px = E('div', 'ai-check'); px.hidden = true; $('practiceAnswer').nextElementSibling.append(pb); $('practiceAnswer').nextElementSibling.after(px); pb.onclick = () => { const t = $('practiceAnswer').value.trim(); if (!t) { $('practiceStatus').textContent = 'Hãy viết hoặc nói một câu trước nhé.'; return; } KaiwaVoice.unlock(); check(t, $('practiceScene').value + '。使いたい表現: ' + $('practiceTarget').textContent.slice(0, 200), px); }; $('practiceClose').addEventListener('click', () => { px.hidden = true; });
const lb = E('button', 'secondary', '✨ AI sửa câu của tôi'), lx = E('div', 'ai-check'); lx.hidden = true; $('after').prepend(lb); $('after').after(lx); lb.onclick = () => { KaiwaVoice.unlock(); check($('answer').value.trim(), '質問「' + $('jp').textContent + '」への答え。場面: ' + $('lessonTitle').textContent, lx); }; for (const id of ['next', 'again', 'closeLesson']) $(id).addEventListener('click', () => { lx.hidden = true; });
})();
