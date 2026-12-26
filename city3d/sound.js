/* KAIWA GO 3D · sound.js — âm thanh của phố, tạo hoàn toàn bằng Web Audio (không dùng tệp nhạc của ai).
   Gió, chim, dế, tiếng bước chân, xe, tàu, tín hiệu qua đường, nhạc nền kiểu Nhật nhẹ nhàng. */
(() => {
const K3 = window.K3 = window.K3 || {}, get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const MODES = ['all', 'fx', 'off']; let mode = get('kaiwa-sound', 'all'), ctx = null, out, amb, music, fx, noise, wind, car, carF, rail, tod = 'day', active = true, talking = false, t0 = 0, nextNote = 0, bar = 0, nextLife = 0, nextKakko = 0, nextRail = 0, tp = 0; if (!MODES.includes(mode)) mode = 'all';
const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, now = () => ctx.currentTime, to = (p, v, s = .3) => p.setTargetAtTime(v, now(), s);
function make() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  ctx = new A({ latencyHint: 'interactive' }); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; out = G(0); out.connect(comp).connect(ctx.destination); amb = G(.9); music = G(0); fx = G(1); amb.connect(out); music.connect(out); fx.connect(out);
  const n = ctx.sampleRate * 3; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + .035 * w) / 1.035; d[i] = b * 7 + w * .12; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
  const loop = (type, f, q, dest) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = G(0); s.buffer = noise; s.loop = true; s.loopEnd = (n - 4000) / ctx.sampleRate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; s.connect(fl).connect(g).connect(dest); s.start(); return [g, fl]; };
  [wind] = loop('bandpass', 420, .5, amb); [car, carF] = loop('lowpass', 260, .7, amb); [rail] = loop('lowpass', 190, 1.1, amb); to(wind.gain, .16, 1.5); apply(); return true;
}
function apply() { if (!ctx) return; const live = active && mode !== 'off' && !document.hidden; to(out.gain, live ? .85 : 0, live ? .4 : .08); to(music.gain, mode === 'all' ? (talking ? .06 : .24) : 0, .5); to(amb.gain, talking ? .28 : .9, .35); }
/* trình duyệt chỉ cho phát tiếng sau lần chạm hoặc bấm phím đầu tiên */
function wake() { if (mode === 'off') return; if (!ctx && !make()) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
for (const e of ['pointerup', 'keydown', 'touchend', 'click']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', apply); addEventListener('kaiwa-say', e => { talking = !!e.detail.on; apply(); });
const ok = () => ctx && ctx.state === 'running' && active && mode !== 'off';
function tone(f, at, len, v, { type = 'sine', dest = fx, slide = 0, pan = 0, a = .008 } = {}) { const o = ctx.createOscillator(), g = G(0); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + len); let q = g; o.connect(g); if (pan && ctx.createStereoPanner) { q = ctx.createStereoPanner(); q.pan.value = pan; g.connect(q); } q.connect(dest); o.start(at); o.stop(at + len + .03); }
function puff(f, at, len, v, q = 1) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = G(0); s.buffer = noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(fl).connect(g).connect(fx); s.start(at, Math.random() * 2); s.stop(at + len + .02); }
/* nhạc nền: gảy dây nhẹ trên thang âm ngũ cung, hợp âm nền êm */
const SCALE = [0, 2, 4, 7, 9], ROOT = { day: 293.66, dusk: 261.63, night: 220 }, CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 16]], hz = n => ROOT[tod] * Math.pow(2, n / 12); let last = 5;
function pluck(f, at, v) { tone(f, at, 1.5, v, { type: 'triangle', dest: music, a: .004, pan: Math.random() * .7 - .35 }); tone(f * 2, at, .5, v * .3, { dest: music, a: .003 }); tone(f * 3.01, at, .16, v * .13, { dest: music, a: .002 }); }
function compose() { while (nextNote < now() + .7) { const beat = tod === 'night' ? .46 : .38, s = bar % 32, c = CH[Math.floor(s / 8) % 4]; if (s % 8 === 0) c.forEach((n, i) => { tone(hz(n - 12), nextNote + i * .03, beat * 8.6, .085, { dest: music, a: .7 }); }); if (s % 4 === 0) tone(hz(c[0] - 24), nextNote, beat * 3.6, .2, { dest: music, a: .02 }); const p = [1, .2, .6, .3, .85, .25, .55, .35][s % 8]; if (Math.random() < p) { last = Math.max(1, Math.min(11, last + Math.round(Math.random() * 4 - 2))); pluck(hz(SCALE[last % 5] + 12 * Math.floor(last / 5)), nextNote, .2 + Math.random() * .1); } bar++; nextNote += beat; } }
function bird() { const t = now() + .03, p = Math.random() * 1.6 - .8, k = Math.random(); if (k < .3) { tone(1750, t, 1.05, .03, { dest: amb, pan: p, a: .5 }); for (const [d, f, s] of [[1.08, 2100, 1.7], [1.24, 3600, .62], [1.4, 2500, 1.25]]) tone(f, t + d, .15, .06, { dest: amb, pan: p, slide: s }); } /* chim oanh: hō-hokekyo */ else for (let i = 0, n = 2 + Math.random() * 5 | 0; i < n; i++) tone(3000 + Math.random() * 1400, t + i * (.09 + Math.random() * .05), .075, .035, { dest: amb, pan: p, slide: Math.random() > .5 ? 1.35 : .72 }); }
function cricket() { const t = now() + .03, p = Math.random() * 1.6 - .8, f = 3900 + Math.random() * 700; for (let i = 0; i < 9; i++) tone(f, t + i * .062, .05, .017, { dest: amb, pan: p, a: .012 }); }
function higurashi() { const t = now() + .03, p = Math.random() * 1.6 - .8; for (let i = 0; i < 17; i++) tone(3300 - i * 24, t + i * .1, .085, .02 * (1 - i / 21), { dest: amb, pan: p, a: .02 }); }
const S = K3.sound = {
  get mode() { return mode; }, get running() { return !!ctx && ctx.state === 'running'; }, wake,
  cycle() { mode = MODES[(MODES.indexOf(mode) + 1) % 3]; try { localStorage.setItem('kaiwa-sound', mode); } catch {} wake(); apply(); return mode; },
  setTime(k) { tod = k; }, setActive(v) { active = v; apply(); },
  step(run) { if (ok()) { puff(run ? 900 : 700, now(), .07, .26, .8); tone(95, now(), .06, .12, { slide: .6 }); } },
  pop() { if (ok()) { tone(620, now(), .12, .12, { slide: 1.7 }); } },
  found() { if (ok()) [784, 988, 1175, 1568].forEach((f, i) => tone(f, now() + i * .075, .5, .1, { type: 'triangle' })); },
  hello() { if (ok()) [[1318, 0], [1046, .17]].forEach(([f, d]) => { tone(f, now() + d, .8, .09); tone(f * 2.76, now() + d, .3, .02); }); },
  wings() { if (ok()) for (let i = 0; i < 7; i++) puff(1300, now() + i * .07, .06, .1, .7); },
  /* mỗi khung hình: khoảng cách tới xe gần nhất, tàu, vạch qua đường */
  tick(o) { if (!ok()) { nextNote = 0; return; } const t = now(); if (t - t0 > .12) { t0 = t; const c = Math.max(0, 1 - o.car / 17); to(car.gain, c * c * (.25 + Math.min(1, o.carV / 6) * .75) * .17, .15); to(carF.frequency, 170 + o.carV * 42, .2); const r = o.train < 110 ? (1 - o.train / 110) * .2 : 0; to(rail.gain, r, .3); if (r > .02 && t > nextRail) { nextRail = t + .62; for (const d of [0, .13]) { puff(240, t + d, .1, r * .9, 1.4); } } }
    if (t - tp > .2) { tp = t; const p = o.place, w = Math.max(0, Math.sin(t * .82)) ** 2; to(wind.gain, p === 'room' ? .015 : p === 'train' ? .05 : p === 'sea' ? .1 + w * .42 : p === 'snow' ? .2 + Math.sin(t * .3) * .08 : p === 'busy' ? .24 + Math.sin(t * 1.7) * .05 : .16, .5); if (p === 'busy') { to(car.gain, .045 + Math.sin(t * .9) * .015, .4); to(carF.frequency, 520, .5); } if (p === 'train') { to(rail.gain, .1, .5); if (t > nextRail) { nextRail = t + 1.35; for (const d of [0, .12]) puff(210, t + d, .09, .07, 1.3); } } }
    if (mode === 'all') { if (nextNote < t) nextNote = t + .1; compose(); }
    if (t > nextLife && !['room', 'train', 'snow', 'busy'].includes(o.place)) { tod === 'night' ? cricket() : tod === 'dusk' && Math.random() < .6 ? higurashi() : bird(); nextLife = t + (tod === 'night' ? .75 + Math.random() * .8 : 1.6 + Math.random() * 4.5); }
    if (o.walk && o.cross < 16 && t > nextKakko) { nextKakko = t + 1.25; const v = .075 * (1 - o.cross / 16); tone(988, t, .16, v); tone(784, t + .22, .24, v); } }
};
})();
