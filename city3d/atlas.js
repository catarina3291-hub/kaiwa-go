/* KAIWA GO 3D · atlas.js — bản đồ du lịch: chọn người để gặp, nơi để đi, chỗ để vào. */
(() => {
const K3 = window.K3, $ = id => document.getElementById(id), box = $('atlas3d');
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const ja = e => { e.lang = 'ja'; return e; };
const at = id => window.KAIWA_CAST.filter(n => (n.at || 'town') === id), count = id => at(id).reduce((a, n) => a + n.ai.length, 0);
let shown = '', back = null;
const go = (id, to) => { close(); window.KaiwaWorld.enter(id, to || {}); };
const meet = n => { close(); window.KaiwaWorld.travel(n); };
const face = n => { const b = el('button', 'at-p'); b.type = 'button'; b.append(el('i', '', n.icon), ja(el('b', '', n.name)), el('small', '', n.role)); b.onclick = () => meet(n); b.setAttribute('aria-label', 'Đến gặp ' + n.name + ', ' + n.role); return b; };
const card = id => { const D = K3.PLACES[id], here = window.KaiwaWorld.here === id, c = el('div', 'at-c' + (here ? ' here' : '')), b = el('button', 'at-go'), im = el('img'); b.type = 'button'; im.src = 'city3d/pic/' + id + '.webp'; im.alt = ''; im.loading = 'lazy'; im.width = 320; im.height = 200; const t = el('span', 'at-t'); t.append(ja(el('b', '', D.ja)), ja(el('small', '', D.kana))); b.append(im, t, el('em', '', here ? 'Đang ở đây' : (D.icon || '📍') + ' ' + count(id) + ' cuộc trò chuyện')); b.onclick = () => here ? close() : go(id); b.setAttribute('aria-label', D.name); const row = el('div', 'at-w'); for (const n of at(id)) { const q = ja(el('button', '', n.icon + ' ' + n.name)); q.type = 'button'; q.title = n.role; q.onclick = () => meet(n); row.append(q); } c.append(b, el('p', '', D.name), row); return c; };
function open(tab) {
  const W = window.KaiwaWorld, ids = Object.keys(K3.PLACES).filter(k => k !== 'town'), here = W.here; tab = tab || shown || 'trip'; shown = tab; back = document.activeElement; box.replaceChildren();
  const h = el('div', 'at-h'), x = el('button', 'icon-btn', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Đóng bản đồ'); x.onclick = close; const T = el('div'); T.append(el('b', '', 'Hôm nay mình đi đâu?'), el('small', '', 'Đang ở: ' + K3.PLACES[here].ja)); h.append(T, x);
  const tabs = el('div', 'at-tabs'), body = el('div', 'at-body'), TABS = [['here', '👋 Người ở đây'], ['trip', '✈️ Du lịch'], ['in', '🏠 Vào bên trong']];
  const fill = k => { shown = k; [...tabs.children].forEach((b, i) => { b.classList.toggle('on', TABS[i][0] === k); b.setAttribute('aria-pressed', TABS[i][0] === k); }); body.replaceChildren(); body.scrollTop = 0; body.className = 'at-body ' + k; if (k === 'here') { for (const n of W.NPC) body.append(face(n)); } else { if (here !== 'town') body.append(card('town')); for (const id of ids) if (!!K3.PLACES[id].inside === (k === 'in')) body.append(card(id)); } };
  for (const [k, t] of TABS) { const b = el('button', '', t); b.type = 'button'; b.onclick = () => fill(k); tabs.append(b); }
  box.append(h, tabs, body); fill(tab); box.hidden = false; $('world3d').classList.add('mapping'); x.focus({ preventScroll: true });
}
function close() { if (box.hidden) return; box.hidden = true; box.replaceChildren(); $('world3d').classList.remove('mapping'); back?.focus?.({ preventScroll: true }); }
K3.atlasMap = { open, close, get isOpen() { return !box.hidden; } };
$('map3d').onclick = () => K3.atlasMap.isOpen ? close() : open();
/* dải ảnh ở trang đầu: bấm là tới thẳng nơi đó */
const SHORT = { town: 'Khu phố Sakura', kyoto: 'Kyoto', fuji: 'Núi Phú Sĩ', nara: 'Nara', osaka: 'Osaka', asakusa: 'Asakusa', shibuya: 'Shibuya', shirakawa: 'Làng tuyết', okinawa: 'Biển Okinawa', home: 'Trong gia đình', office: 'Ở công ty', cafe: 'Quán cà phê', izakaya: 'Quán nhậu', ryokan: 'Suối nóng', train: 'Shinkansen', clinic: 'Phòng khám' };
const strip = el('nav', 'trip-strip'); strip.setAttribute('aria-label', 'Chọn nơi muốn đến');
for (const id of ['home', 'office', 'kyoto', 'fuji', 'osaka', 'asakusa', 'okinawa', 'shirakawa', 'nara', 'shibuya', 'train', 'cafe', 'izakaya', 'ryokan', 'clinic', 'town']) {
  const b = el('button'), im = el('img'), D = K3.PLACES[id]; b.type = 'button'; im.src = 'city3d/pic/' + id + '.webp'; im.alt = ''; im.loading = 'lazy'; im.width = 160; im.height = 100; b.append(im, el('b', '', SHORT[id])); if (D) b.append(ja(el('small', '', D.ja)));
  b.onclick = () => { const W = window.KaiwaWorld; if (!W || W.moving) return; window.KaiwaVoice?.unlock(); W.show(true); W.setImmersive(true); if (W.here !== id) W.enter(id); }; strip.append(b);
}
document.querySelector('.scene-switch').before(strip);
})();
