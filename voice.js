/* KAIWA GO · voice.js — giọng nói tiếng Nhật và nghe mic.
   Phát bằng Web Audio, dự phòng bằng thẻ audio.
   Đọc: câu đã ghi sẵn (say/p*.mp3, mỗi tệp gói 100 câu nối liền, danh sách trong voice-clips.js) → giọng Nhật trên máy → giọng Claude. Cách nào hỏng thì tự chuyển sang cách sau.
   Nghe: bộ nghe của Claude hoặc nhận diện giọng nói của trình duyệt (ja-JP). */
(() => {
const syn = window.speechSynthesis, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let voices = [], tts = null, dict = null, dictBad = false, srBad = false, job = 0, why = '';
const load = () => { voices = (syn?.getVoices() || []).filter(v => /^ja/i.test(v.lang)); }; if (syn) { load(); syn.addEventListener?.('voiceschanged', load); }
if (window.claude?.use) { claude.use('tts').then(t => { tts = t; }).catch(() => {}); claude.use('dictation').then(d => { dict = d; }).catch(() => {}); }
const FEM = /nanami|haruka|ayumi|sayaka|kyoko|o-ren|aoi|mayu|shiori|google/i, MAL = /keita|ichiro|hattori|otoya|daichi|naoki/i;
const pick = g => { const want = g === 'm' ? MAL : FEM, s = v => (want.test(v.name) ? 6 : 0) + (/natural|neural|enhanced|premium|siri|拡張/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0); return voices.slice().sort((a, b) => s(b) - s(a))[0]; };
const clean = t => String(t || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\p{Extended_Pictographic}「」『』〜～]/gu, ' ').trim();
/* chữ trong kho học liệu → chữ để đọc: bỏ ngoặc, dấu ～, ký hiệu mẫu câu */
const tidy = t => String(t || '').split('\n').map(x => x.replace(/[（(\[［][^）)\]］]*[）)\]］]/g, '').replace(/[～〜~]/g, '').replace(/\s*[／/・＋+｜|→]\s*/g, '、').replace(/[「」『』]/g, ' ').replace(/[A-Za-z]{1,2}(?=、|$)/g, '').replace(/^[、\s]+|[、\s]+$/g, '').replace(/、{2,}/g, '、').replace(/\s+/g, ' ')).filter(Boolean).join('。');
/* mỗi gói 100 câu được tải một lần rồi cắt ra câu cần nghe */
const packs = new Map(), pack = p => { if (!packs.has(p)) { const j = fetch('say/p' + String(p).padStart(3, '0') + '.mp3?n=' + (window.KAIWA_PACKS?.[p]?.length || 0)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); j.catch(() => packs.delete(p)); packs.set(p, j); if (packs.size > 24) packs.delete(packs.keys().next().value); } return packs.get(p); };
const again = async f => { try { return await f(); } catch { await new Promise(r => setTimeout(r, 350)); return f(); } };
const cut = async n => { const p = Math.floor(n / 100), L = window.KAIWA_PACKS[p], i = n % 100, b = await again(() => pack(p)); let o = 0; for (let k = 0; k < i; k++) o += L[k]; if (!L[i] || o + L[i] > b.byteLength) throw 0; return { bytes: b.slice(o, o + L[i]), type: 'audio/mpeg' }; };
/* tệp nghe riêng (audio/q*.wav): tải cả tệp rồi mới phát, vì Safari từ chối phát thẳng từ mạng khi máy chủ không gửi từng khúc */
const files = new Map(), grab = u => { if (!files.has(u)) { const j = fetch(u).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }); j.catch(() => files.delete(u)); files.set(u, j); if (files.size > 12) files.delete(files.keys().next().value); } return files.get(u); };
const whole = async u => ({ bytes: (await again(() => grab(u))).slice(0), type: 'audio/wav' });
/* ---- Web Audio: đường phát chính. Mở khóa một lần bằng cú chạm bất kỳ, sau đó phát lúc nào cũng được, kể cả khi phải chờ tải ---- */
/* iOS trước 16.4: nút gạt im lặng tắt cả Web Audio mà không báo lỗi, nên ở đó dùng thẻ audio trước */
const OLD = !navigator.audioSession && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1));
let ac = null, stale = false, src = null, hearing = false; const session = t => { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch {} };
function arm() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!hearing) session('playback');
  if (ac && (stale || ac.state === 'closed')) { try { ac.close().catch(() => {}); } catch {} ac = null; } stale = false;
  try { if (!ac) { ac = new A(); const b = ac.createBuffer(1, 1, 22050), q = ac.createBufferSource(); q.buffer = b; q.connect(ac.destination); q.start(0); } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { ac = null; }
}
/* câu tự đọc bị máy chặn: lần chạm kế tiếp (vào chỗ trống) đọc bù ngay */
let missed = null; const again1 = ev => { const m = missed; if (!m || Date.now() - m.t > 45000) return; if (ev.target?.closest?.('button,a,input,select,textarea,label,dialog')) return; missed = null; V.speak(m.text, m.o); };
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, ev => { if (!ac || stale || ac.state !== 'running') arm(); if (!V._p || !V._u) V.unlock(); if (e === 'click') again1(ev); }, { capture: true, passive: true });
/* đọc chậm mà không trầm giọng: chồng các khung ngắn, dịch từng khung tới chỗ khớp sóng nhất */
function stretch(x, rate, sr) {
  const N = Math.round(sr * .034) & ~1, H = N / 2, S = Math.round(sr * .009), out = new Float32Array(Math.ceil(x.length / rate) + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let prev = 0; for (let k = 0; k * H + N < out.length; k++) { let at = Math.round(k * H * rate); if (k) { const want = prev + H; let best = -Infinity, pos = at; for (let d = -S; d <= S; d += 2) { const c = at + d; if (c < 0 || c + H >= x.length || want + H >= x.length) continue; let sum = 0, e = 1e-6; for (let i = 0; i < H; i += 4) { sum += x[c + i] * x[want + i]; e += x[c + i] * x[c + i]; } sum /= Math.sqrt(e); if (sum > best) { best = sum; pos = c; } } at = pos; } if (at + N >= x.length) break; for (let i = 0; i < N; i++) out[k * H + i] += x[at + i] * (k || i > H ? win[i] : 1); prev = at; } return out;
}
const decode = b => new Promise((ok, no) => { const p = ac.decodeAudioData(b.slice(0), ok, no); p?.then?.(ok, no); });
async function wave(s, rate, start, me) {
  if (!ac) return false; const c = ac; if (c.state !== 'running') { c.resume().catch(() => {}); for (let i = 0; i < 12 && c.state !== 'running'; i++) await new Promise(r => setTimeout(r, 50)); if (c.state !== 'running') { stale = true; return false; } }
  let buf; try { buf = await decode(s.bytes); } catch { return false; } if (me !== job || c !== ac) return false;
  if (Math.abs(rate - 1) > .03) { const y = stretch(buf.getChannelData(0), Math.min(1.5, Math.max(.6, rate)), buf.sampleRate), b2 = c.createBuffer(1, y.length, buf.sampleRate); b2.getChannelData(0).set(y); buf = b2; }
  return new Promise(res => { let over = false; const q = c.createBufferSource(), t0 = c.currentTime, w0 = performance.now(), fin = ok => { if (over) return; over = true; clearInterval(w); q.onended = null; try { q.stop(); } catch {} q.disconnect(); if (src === q) src = null; res(ok); };
    q.buffer = buf; q.connect(c.destination); q.onended = () => fin(true); src = q; q.start(); let on = false;
    /* đồng hồ của bộ phát đứng yên nghĩa là máy không thật sự ra tiếng: báo hỏng để dùng cách khác */
    const w = setInterval(() => { if (me !== job) return fin(false); const gone = c.currentTime - t0, ms = performance.now() - w0; if (!on && gone > .02) { on = true; start(); } if (!on && ms > 700) { stale = true; fin(false); } else if (on && c.state !== 'running' && ms > 1500) { stale = true; fin(gone > buf.duration * .8); } else if (on && gone > buf.duration + .5) fin(true); }, 40); });
}
/* tiếng im lặng rất ngắn, phát ngay trong lúc chạm để iPhone cho phép phát câu tải về sau đó */
const hush = () => { const n = 400, h = [82,73,70,70,n+36&255,n+36>>8,0,0,87,65,86,69,102,109,116,32,16,0,0,0,1,0,1,0,64,31,0,0,64,31,0,0,1,0,8,0,100,97,116,97,n&255,n>>8,0,0]; return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...h, ...Array(n).fill(128))); };
const player = new Audio(); player.preload = 'auto'; player.setAttribute('playsinline', ''); let end = null;
/* từ đồng âm khác trọng âm có tiếng riêng, khóa "chữ|kana"; cụm người Nhật hay nói có khóa "p#…" */
const find = (t, k) => (k ? clip(t + '|' + k) : undefined) ?? clip(t) ?? (k && k !== t ? clip(k) : undefined) ?? clip('p#' + t);
const clip = t => { const C = window.KAIWA_CLIPS; return C && Object.hasOwn(C, t) ? C[t] : undefined; }, tell = (on, me) => window.dispatchEvent(new CustomEvent('kaiwa-say', { detail: { on, me } }));
/* gọi cancel() khi không có gì đang đọc làm Chrome nuốt mất câu tiếp theo */
/* iPhone chỉ cho giọng máy tự nói sau khi nó đã nói ít nhất một lần ngay trong cú chạm. Đọc thử một âm không tiếng; chưa thấy máy báo "đã đọc" thì lần chạm sau thử lại */
let warmU = null; const wakeVoice = () => { if (!syn || V._u || syn.speaking || syn.pending || !window.SpeechSynthesisUtterance) return; const u = warmU = new SpeechSynthesisUtterance('あ'); u.volume = 0; u.rate = 2; u.lang = 'ja-JP'; u.onstart = () => { V._u = 1; }; u.onend = u.onerror = () => { if (warmU === u) warmU = null; }; try { syn.speak(u); } catch { warmU = null; } setTimeout(() => { if (warmU === u) { warmU = null; } }, 1500); };
const quiet = () => { try { if (syn && !warmU && (syn.speaking || syn.pending)) { syn.cancel(); V.cut = performance.now(); } } catch {} };
let blob = ''; const play = (s, rate, start, me) => new Promise(res => { const old = blob, src = blob = URL.createObjectURL(new Blob([s.bytes], { type: s.type })); if (old) setTimeout(() => URL.revokeObjectURL(old), 1500); let over = false; const fin = ok => { if (over) return; over = true; clearInterval(w); for (const [e, f] of H) player.removeEventListener(e, f); res(ok); }, H = [['playing', start], ['ended', () => fin(true)], ['error', () => { if (player.error) fin(false); }]], w = setInterval(() => { if (me !== job) fin(false); else if (player.paused && performance.now() - t0 > 6000) fin(false); }, 150), t0 = performance.now(); player.src = src; player.preservesPitch = player.webkitPreservesPitch = true; player.playbackRate = Math.min(1.5, Math.max(.6, rate)); for (const [e, f] of H) player.addEventListener(e, f); player.play().catch(() => fin(false)); });
/* mỗi nhân vật có giọng ghi riêng (khóa "tên nhân vật#câu"); giọng máy dự phòng chỉ có nam và nữ */
const MEN = new Set('m ren haruto tsubaki daichi kimura sora sei kenta tetsu riku kai takahashi shota papa yota gen hiroshi ito'.split(' ')), sex = g => MEN.has(g) ? 'm' : 'f';
function device(text, gender, rate, start, me) {
  if (!syn) return false; if (!voices.length) load(); const v = pick(gender); /* iPhone có giọng Nhật nhưng đôi khi trả danh sách rỗng: vẫn thử đọc */ if (!v && syn.getVoices().length) return false; const lag = V.cut && performance.now() - V.cut < 120 ? 90 : 0;
  return new Promise(res => { let on = false, over = false, guard, wake; const fin = ok => { if (over) return; over = true; clearTimeout(guard); clearTimeout(wake); clearInterval(w); res(ok); }, w = setInterval(() => { if (me !== job) fin(false); }, 150); const go = () => { if (me !== job) return fin(false); const u = new SpeechSynthesisUtterance(text); if (v) u.voice = v; u.lang = 'ja-JP'; u.rate = rate; u.pitch = v && gender === 'm' && !MAL.test(v.name) ? .72 : v && gender === 'f' && MAL.test(v.name) ? 1.3 : 1; u.onstart = () => { on = true; V._u = 1; start(); }; u.onend = () => fin(on); u.onerror = () => fin(false); V._k = u; try { syn.resume(); syn.speak(u); } catch { fin(false); } wake = setTimeout(() => { if (!on) { try { syn.cancel(); } catch {} fin(false); } }, 2600); guard = setTimeout(() => fin(on), 5000 + text.length * 420 / rate); }; lag ? setTimeout(go, lag) : go(); });
}
async function cloud(text, gender, rate, start, me) { const o = { rate: Math.max(.7, Math.min(1.5, rate)), voice: gender === 'm' ? 'rounded' : 'airy' }; start(); try { await tts.speak(text, { ...o, language: 'ja' }); return true; } catch { if (me !== job) return false; try { await tts.speak(text, o); return true; } catch { return false; } } }
const V = window.KaiwaVoice = {
  get busy() { return !!end; },
  get hasVoice() { return voices.length > 0 || !!tts; },
  /* câu này có đọc được không (ghi sẵn hoặc có giọng) */
  can(text, kana) { return find(clean(tidy(text)), kana && clean(tidy(kana))) !== undefined || clip(clean(text)) !== undefined || V.hasVoice; },
  get canListen() { return (!!dict && !dictBad) || (!!SR && !srBad); },
  /* iPhone chỉ cho phát tiếng sau một lần chạm: gọi hàm này ngay trong lúc bấm */
  unlock() { if (!ac || stale || ac.state !== 'running') arm(); wakeVoice(); if (!V._p) { V._p = 1; try { player.src = hush(); player.play().catch(e => { if (e?.name === 'NotAllowedError') V._p = 0; }); } catch {} } },
  /* tải trước gói có câu này để bấm là nghe ngay */
  warm(text, kana) { const n = find(clean(tidy(text)), kana && clean(tidy(kana))); if (n !== undefined) pack(Math.floor(n / 100)).catch(() => {}); },
  tidy,
  /* số thứ tự câu đã ghi, để tra cao độ */
  clip: (t, who, k) => (who ? clip(who + '#' + t) : undefined) ?? find(t, k),
  /* giọng của chính người học, theo nhân vật nam hay nữ đang chọn */
  get mine() { try { return JSON.parse(localStorage.getItem('kaiwa-avatar')) === 'm' ? 'm' : 'f'; } catch { return localStorage.getItem('kaiwa-avatar') === 'm' ? 'm' : 'f'; } },
  own(text, o = {}) { V.unlock(); return V.speak(tidy(text) || text, { ...o, me: true, gender: V.mine }); },
  /* nút loa đặt cạnh từ hoặc câu; bấm lần hai đọc chậm */
  button(text, kana, label = 'Nghe', mine = false, who = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'hear'; b.textContent = '🔊'; b.title = label + ' (bấm lần nữa để nghe chậm)'; b.setAttribute('aria-label', label + ': ' + tidy(text)); let slow = false; b.onclick = e => { e.stopPropagation(); V.unlock(); const r = slow ? .7 : 1; slow = !slow; V.read(text, kana, { rate: r, ...(mine ? { me: true, gender: V.mine } : who ? { gender: who } : {}), onstart: () => b.classList.add('on'), onend: () => b.classList.remove('on') }); }; return b; },
  read(text, kana, o = {}) { const t = tidy(text); return V.speak(t || text, { ...o, kana: kana && tidy(kana) }); },
  stop() { job++; try { player.pause(); } catch {} try { src?.stop(); } catch {} quiet(); try { tts?.stop(); } catch {} end?.(); },
  async speak(text, { gender = 'f', rate = 1, kana = '', me: mine = false, file: url = '', onstart, onend } = {}) {
    V.stop(); missed = null; const me = job, raw = text; text = clean(text); if (!text) return false; let began = false;
    const start = () => { if (!began && me === job) { began = true; tell(true, mine); onstart?.(); } }, done = () => { if (end === done) end = null; if (began) { began = false; tell(false, mine); onend?.(); } }; end = done;
    const own = clip(gender + '#' + text), file = own !== undefined ? own : find(text, kana && clean(kana)); let ok = false;
    const get = [url && (() => whole(url)), file !== undefined && (() => cut(file))].filter(Boolean); let got = 0; why = '';
    for (const f of get) { if (ok || me !== job) break; let s; try { s = await f(); got++; } catch { why = 'tải'; continue; } for (const way of OLD ? [play, wave] : [wave, play]) if (!ok && me === job) ok = await way(s, rate, start, me); if (!ok) why = 'phát'; }
    if (!ok && me === job) ok = await device(text, sex(gender), rate, start, me);
    if (!ok && me === job && tts) ok = await cloud(text, sex(gender), rate, start, me);
    if (me !== job) return false; done(); if (!ok) missed = { text: raw, t: Date.now(), o: { gender, rate, kana, me: mine, file: url, onstart, onend } }; if (!ok) window.dispatchEvent(new CustomEvent('kaiwa-mute', { detail: { why: why || 'giọng', state: ac?.state || 'chưa có' } })); return ok;
  },
  /* cb: {partial(text), done(text), state(bool), error(msg)}; trả về hàm dừng */
  listen(cb) {
    V.stop(); hearing = true; session('auto'); let text = '', over = false, timer = 0; const fin = () => { if (over) return; over = true; hearing = false; session('playback'); clearTimeout(timer); off.forEach(f => f?.()); cb.state?.(false); cb.done?.(text.trim()); }, off = [];
    if (dict && !dictBad) {
      const quiet = ms => { clearTimeout(timer); timer = setTimeout(() => dict.stop().then(fin, fin), ms); };
      off.push(dict.onPartial(e => { if (e.text) { cb.partial?.(text + e.text); quiet(2600); } }), dict.onFinal(e => { text += e.text; cb.partial?.(text); quiet(1300); }), dict.onState(e => { if (e.state === 'listening') { cb.state?.(true); quiet(9000); } if (e.state === 'idle') fin(); }));
      dict.start({ language: 'ja' }).catch(e => { if (['unavailable', 'not_granted'].includes(e.code)) dictBad = true; cb.error?.(e.code === 'not_granted' ? 'Mic chưa được cho phép. Bạn có thể gõ chữ hoặc dùng nút mic trên bàn phím tiếng Nhật.' : e.code === 'unavailable' && SR ? 'Hãy bấm mic lại một lần nữa để dùng cách nghe khác.' : 'Chưa mở được mic. Bạn thử lại hoặc gõ chữ nhé.'); fin(); });
      return () => dict.stop().then(fin, fin);
    }
    if (SR && !srBad) {
      const r = new SR(); r.lang = 'ja-JP'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false; r.onstart = () => cb.state?.(true);
      r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; text = s; cb.partial?.(s); }; r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { srBad = !!window.claude; cb.error?.('Mic chưa dùng được ở đây. Hãy cho phép micro, hoặc bấm nút mic trên bàn phím tiếng Nhật của điện thoại để nói thành chữ.'); } else if (e.error === 'no-speech') cb.error?.('Chưa nghe thấy tiếng. Bạn thử nói lại, gần mic hơn nhé.'); else if (e.error !== 'aborted') cb.error?.('Chưa nghe được. Bạn thử lại hoặc gõ chữ nhé.'); }; r.onend = fin;
      try { r.start(); } catch { cb.error?.('Không mở được mic.'); fin(); } return () => { try { r.stop(); } catch { fin(); } };
    }
    cb.error?.('Nơi bạn đang mở không cho ứng dụng dùng mic. Hãy bấm vào ô nhập, chọn bàn phím tiếng Nhật rồi bấm nút 🎤 trên bàn phím để nói thành chữ.'); fin(); return () => {};
  },
  /* nút mic cho các ô nhập có sẵn trong ứng dụng */
  toggle(btn, box, status) { if (btn._stop) { btn._stop(); return; } const label = btn.textContent; btn._stop = V.listen({ state: on => { btn.textContent = on ? '■ Dừng nghe' : label; if (on) status.textContent = 'Đang nghe… Nói một câu ngắn bằng tiếng Nhật.'; }, partial: t => { box.value = t; }, error: m => { status.textContent = m; }, done: t => { btn._stop = null; btn.textContent = label; if (t) { box.value = t; status.textContent = 'Đã nhận diện. Kiểm tra câu trước khi gửi.'; } } }); }
};
})();
