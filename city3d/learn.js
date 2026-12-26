/* KAIWA GO 3D · learn.js — thẻ từ khi chạm vào đồ vật: furigana, nghĩa, ngữ pháp và từ vựng N5–N1.
   Chữ có furigana viết dạng [漢字|かな]. Từ nào cũng chạm được để tra nghĩa. */
(() => {
const $ = id => document.getElementById(id), W = window.KAIWA_THINGS, G = window.KAIWA_THING_GRAMMAR, D = window.KAIWA_MATERIALS || { vocab: [], grammar: [] };
const LV = ['N5', 'N4', 'N3', 'N2', 'N1'], KEY = { level: 'kaiwa-learn-level-v1', found: 'kaiwa-things-v1' };
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const R = /\[([^|\]]+)\|([^\]]+)\]/g, plain = s => s.replace(R, '$1'), kana = s => s.replace(R, '$2'), HIRA = /^[ぁ-ん]*$/;
const pool = lv => D.grammar.filter(g => g.level === lv && g.example && g.translation), gram = new Map(D.grammar.map(g => [g.id.slice(2), g])), short = v => String(v || '').split('\n').slice(0, 2).join(' · ');
const pick = () => LV.includes(get(KEY.level, '')) ? get(KEY.level, '') : window.KaiwaProfile.level; window.addEventListener('kaiwa-profile', () => { level = pick(); });
let level = pick(), cur = null, turn = {}, opened = false;

/* ---------- tra từ trong kho 8.899 từ ---------- */
let idx = null, own = null;
function build() {
  idx = new Map(); own = new Map();
  for (const v of D.vocab) for (const f of v.jp.split(/[／/・,、]/)) { const w = f.replace(/[（(～〜].*$/, '').trim(); if (!w) continue; const e = { w, k: v.kana.split(/[／/・,、\s]/)[0].trim(), v }; (idx.get(w[0]) || idx.set(w[0], []).get(w[0])).push(e); }
  for (const t of Object.values(W)) for (const [s, vi] of [[t[0], t[1]], ...t[4]]) if (/^\[[^\]]+\]$|^[ァ-ヶー]+$/.test(s) && !own.has(plain(s))) own.set(plain(s), { w: plain(s), k: kana(s), vi });
}
/* phần kana sau chữ Hán có đúng là dạng chia của từ trong kho không (ví dụ: 渡って -> 渡る, không phải 渡す) */
const ROW = { う: 'わいうえおっ', く: 'かきくけこい', ぐ: 'がぎぐげごい', す: 'さしすせそ', つ: 'たちつてとっ', ぬ: 'なにぬねのん', ぶ: 'ばびぶべぼん', む: 'まみむめもん', る: 'らりるれろっ', い: 'くかけさそすみが' };
const NEXT = /^(ま[すせし]|た|て|な[いがけ]|ずに|つつ|やす|にく)/;
function fits(rest, after) {
  if (!rest) return 50; const n = rest.length;
  if (after.startsWith(rest)) return rest === 'の' ? 30 : /[うくぐすつぬぶむるい]$/.test(rest) && !NEXT.test(after.slice(n)) ? 110 + n : NEXT.test(after.slice(n)) ? 55 : rest.endsWith('って') ? 70 : 110 + n;
  const s = rest.slice(0, -1), z = rest[n - 1], c = after[n - 1]; if (!after.startsWith(s) || !ROW[z]) return 20 - n; if (c && ROW[z].includes(c)) return 75 + 5 * n; return z === 'る' && (n === 1 || /[いきしちにひみりぎじびえけせてねへめれげぜべ]$/.test(s)) ? (n === 1 ? 72 : 71 + 5 * n) : 20 - n;
}
/* w: chữ, k: cách đọc, after: phần kana đứng sau (đuôi động từ, tính từ) */
function look(w, k, after = '') {
  if (!idx) build(); const f = window.KAIWA_GLOSS?.[w + '|' + k]; if (f) return { w: f[0], k: f[1], vi: f[2] }; let best = null, bs = -99;
  for (const e of idx.get(w[0]) || []) {
    if (!e.w.startsWith(w) || !(e.k.startsWith(k) || (e.w === w && e.k.includes(k)))) continue; const rest = e.w.slice(w.length); if (!HIRA.test(rest)) continue;
    const s = fits(rest, after); if (s > bs) { bs = s; best = e; }
  }
  const g = window.KAIWA_GLOSS?.[w]; if (g && !(best && bs >= 50)) return { w: g[0], k: g[1], vi: g[2] };
  const o = own.get(w); if (o && (!best || bs < 50)) return { w: o.w, k: o.k, vi: o.vi }; if (best) return { w: best.w, k: best.k, vi: short(best.v.vi), v: best.v }; return { w, k, vi: '' };
}
/* chữ có furigana, mỗi từ là một nút chạm được */
function ruby(s, onWord) {
  const p = E('span', 'rb'); p.lang = 'ja'; let last = 0; const add = (w, k, after) => { const r = E(onWord ? 'button' : 'span', 'w'); if (onWord) { r.type = 'button'; r.onclick = e => { e.stopPropagation(); onWord(look(w, k, after), r); }; } if (k !== w) { const q = E('ruby', '', w); q.append(E('rt', '', k)); r.append(q); } else r.textContent = w; p.append(r); };
  const text = t => { let n = 0; if (onWord) for (const m of t.matchAll(/[ァ-ヶー]{2,}/g)) { p.append(t.slice(n, m.index)); add(m[0], m[0], ''); n = m.index + m[0].length; } p.append(t.slice(n)); };
  for (const m of s.matchAll(R)) { text(s.slice(last, m.index)); last = m.index + m[0].length; add(m[1], m[2], (s.slice(last).match(/^[ぁ-ん]+/) || [''])[0]); } text(s.slice(last)); return p;
}
const say = (s, rate = 1, gender = 'f') => { window.KaiwaVoice?.unlock(); window.KaiwaVoice?.speak(plain(s), { rate, gender, kana: /^\[[^\]]+\][ぁ-ん]*$/.test(s) ? kana(s) : '' }); };
const ear = (s, label = 'Nghe') => { const b = E('button', 'ear', '🔊'); b.type = 'button'; b.setAttribute('aria-label', label); let slow = false; b.onclick = e => { e.stopPropagation(); say(s, slow ? .7 : .95); slow = !slow; }; return b; };
/* đánh dấu vào đúng kho "Cần ôn" đang có của phần Học JLPT */
function star(id) { const b = E('button', 'star'); b.type = 'button'; const st = () => window.KaiwaStudy?.get()[id], paint = () => { const s = st(); b.textContent = s === 'known' ? '✓ Đã thuộc' : s === 'review' ? '★ Cần ôn' : '☆ Lưu ôn'; b.classList.toggle('on', !!s); }; b.onclick = e => { e.stopPropagation(); if (!window.KaiwaStudy) return; const all = KaiwaStudy.get(); if (all[id] === 'known') return; if (all[id]) delete all[id]; else all[id] = 'review'; KaiwaStudy.set(all); window.dispatchEvent(new Event('kaiwa-changed')); paint(); }; paint(); return b; }
const badge = l => { const b = E('span', 'lv ' + l, l); return b; };

/* ---------- thẻ ---------- */
const card = $('word3d');
function tip(host) { const t = E('div', 'wtip'); t.hidden = true; host.append(t); return (e, el) => { card.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); el.classList.add('on'); t.hidden = false; t.replaceChildren(); const h = E('div', 'wtip-h'); h.append(ruby(e.k === e.w ? e.w : `[${e.w}|${e.k}]`)); if (e.v) h.append(badge(e.v.level)); const spoken = e.k && e.k !== e.w ? `[${e.w}|${e.k}]` : e.w; h.append(ear(spoken)); if (e.v) h.append(star(e.v.id)); t.append(h, E('div', 'vi', e.vi || 'Từ này chưa có nghĩa trong kho.')); say(spoken); }; }
function sentence(s, vi) { const b = E('div', 'sent'), l = E('div', 'line'); const t = tip(b); l.append(ruby(s, t), ear(s, 'Nghe câu'), window.KaiwaExplain?.more({ jp: plain(s), kana: kana(s), vi }, 'w') || ''); b.prepend(l, E('div', 'vi', vi)); return b; }
function words(id, lv) { if (!idx) build(); const t = (window.KAIWA_THING_THEMES || []).find(x => x[0].split(' ').includes(id)); if (!t) return []; const seen = new Set(); return t[1].split(' ').map(w => (idx.get(w[0]) || []).find(e => e.w === w)?.v).filter(v => v && v.level === lv && !seen.has(v.id) && seen.add(v.id)); }
function levelPart(id) {
  const box = E('div', 'lvbox'); if (!G[id] && !words(id, 'N5').length) return box; const tabs = E('div', 'lvtabs'); for (const l of LV) { const b = E('button', 'lvtab' + (l === level ? ' on' : ''), l); b.type = 'button'; b.setAttribute('aria-pressed', l === level); b.onclick = () => { level = l; put(KEY.level, l); box.replaceWith(levelPart(id)); }; tabs.append(b); } box.append(tabs);
  const g = G[id] || [''], hit = g[0].startsWith(level) ? [g[0], W[id][2], W[id][3]] : g.slice(1).find(x => x[0].startsWith(level)), info = hit && gram.get(hit[0]);
  if (info) { const s = E('section', 'gr'), h = E('div', 'gr-h'), n = E('b', '', info.jp); n.lang = 'ja'; h.append(E('small', '', 'Ngữ pháp ' + level), /[ぁ-んァ-ヶ一-龯]/.test(info.jp) ? ear(window.KaiwaVoice?.tidy(info.jp) || info.jp, 'Nghe mẫu') : '', star(info.id)); s.append(h, n, E('div', 'vi', info.vi + (info.structure ? '　｜　' + info.structure : '')), sentence(hit[1], hit[2])); box.append(s); }
  /* đồ vật chưa có câu riêng cho cấp này: mượn mẫu trong kho, mỗi đồ vật bắt đầu ở một mẫu khác nhau */
  if (!G[id]) { const L = pool(level), k = id + level + 'g'; let q = 0; for (const c of id) q = (q * 31 + c.charCodeAt(0)) % 9973; const i = L[(q + (turn[k] || 0)) % L.length]; if (i) { const s = E('section', 'gr'), h = E('div', 'gr-h'), n = E('b', '', i.jp), m = E('button', 'star', '↻ Mẫu khác'), l = E('div', 'line'), r = ruby(i.example), kn = E('div', 'kn', i.kana.replace(/\s+/g, '')), b = E('div', 'sent'); n.lang = kn.lang = 'ja'; m.type = 'button'; m.onclick = () => { turn[k] = (turn[k] || 0) + 1; box.replaceWith(levelPart(id)); }; h.append(E('small', '', 'Ngữ pháp ' + level), m, star(i.id)); l.append(r, ear(i.example, 'Nghe câu'), window.KaiwaExplain?.more({ jp: i.example, kana: i.kana.replace(/\s+/g, ''), vi: i.translation }, 'w') || ''); b.append(l, kn, E('div', 'vi', i.translation)); s.append(h, n, E('div', 'vi', i.vi + (i.structure ? '　｜　' + i.structure : '')), b); box.append(s); } }
  const list = words(id, level); if (list.length) { const s = E('section', 'vc'), k = id + level, at = (turn[k] || 0) % list.length, h = E('div', 'gr-h'); h.append(E('small', '', 'Từ vựng ' + level + ' cùng chủ đề')); if (list.length > 3) { const n = E('button', 'star', '↻ Từ khác'); n.type = 'button'; n.onclick = () => { turn[k] = at + 3; box.replaceWith(levelPart(id)); }; h.append(n); } s.append(h); for (let i = 0; i < Math.min(3, list.length); i++) { const v = list[(at + i) % list.length], r = E('div', 'vrow'), q = E('div'), w = v.jp.split(/[／/・,、]/)[0], c = v.kana.split(/[／/・,、]/)[0]; q.append(ruby(w === c ? w : `[${w}|${c}]`), E('div', 'vi', short(v.vi))); r.append(q, ear(w === c ? w : `[${w}|${c}]`), star(v.id)); s.append(r); } box.append(s); }
  return box;
}
function open(id) {
  const t = W[id]; if (!t) return; cur = id; opened = true; card.replaceChildren(); card.hidden = false; card.scrollTop = 0;
  const h = E('div', 'wc-h'), a = E('div', 'wc-w'), x = E('button', 'icon-btn', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Đóng thẻ từ'); x.onclick = close; const top = ruby(t[0]); top.append(window.kaiwaBadge?.(plain(t[0]), kana(t[0])) || ''); a.append(top, E('div', 'vi', t[1])); h.append(a, ear(t[0], 'Nghe từ')); const e = look(plain(t[0]), kana(t[0])); if (e.v) h.append(star(e.v.id)); h.append(x); card.append(h, sentence(t[2], t[3]));
  const ph = E('div', 'phr'); for (const [s, vi] of t[4]) { const b = E('button', 'ph'); b.type = 'button'; b.append(ruby(s), window.kaiwaBadge?.(plain(s), kana(s)) || '', E('small', '', vi)); b.onclick = () => say(s); ph.append(b); } card.append(levelPart(id), E('small', 'wc-k', 'Cụm từ hay dùng ở đây'), ph);
  const list = get(KEY.found, []), first = !list.includes(id); if (first) { list.push(id); put(KEY.found, list); window.dispatchEvent(new Event('kaiwa-changed')); } say(t[0]); window.dispatchEvent(new CustomEvent('kaiwa-thing', { detail: { id, first } })); return first;
}
function close() { if (!opened) return; opened = false; cur = null; card.hidden = true; window.KaiwaVoice?.stop(); window.dispatchEvent(new CustomEvent('kaiwa-thing', { detail: { id: null } })); }
window.K3.learn = { open, close, look, ruby, words, plain, kana, get isOpen() { return opened; }, get current() { return cur; }, get level() { return level; }, get found() { const l = get(KEY.found, []); return Array.isArray(l) ? l.filter(i => W[i]) : []; }, total: Object.keys(W).length };
})();
