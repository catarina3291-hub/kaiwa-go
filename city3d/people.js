/* KAIWA GO 3D · people.js — nhân vật 3D anime nguyên bản (thân, tóc, mặt đều dựng bằng mã) */
(() => {
const T = window.THREE, K3 = window.K3, H = Math.PI / 2, col = K3.col;
/* bề mặt "loft": các vòng elip [y, rx, rz, màu, ox, oz] nối nhau */
let LOD = 1; /* 1: nhân vật chính, thấp hơn: người qua đường */
function loft(rings, seg = 18) { seg = Math.max(8, Math.round(seg * LOD));
  const p = [], c = [], idx = []; let y0 = rings[0], y1 = rings[rings.length - 1];
  const add = (x, y, z, k) => { p.push(x, y, z); c.push(k.r, k.g, k.b); };
  rings.forEach(([y, rx, rz, cc, ox = 0, oz = 0]) => { const k = col(cc); for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319; add(ox + Math.sin(a) * rx, y, oz + Math.cos(a) * rz, k); } });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg, d = a + seg, e = b + seg; idx.push(a, b, d, b, e, d); }
  const cap = (r, base, up) => { const n = p.length / 3; add(r[4] || 0, r[0], r[5] || 0, col(r[3])); for (let i = 0; i < seg; i++) { const a = base + i, b = base + (i + 1) % seg; up ? idx.push(a, b, n) : idx.push(b, a, n); } };
  cap(y0, 0, false); cap(y1, (rings.length - 1) * seg, true);
  if (y1[0] < y0[0]) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function paint(g, c, f) { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c), q = new T.Color(); for (let i = 0; i < n; i++) { q.copy(k); if (f) f(q, g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, s = 14) => { s = Math.max(6, Math.round(s * LOD)); const g = new T.SphereGeometry(r, s, Math.round(s * .75)); g.scale(sx, sy, sz); g.translate(x, y, z); return paint(g, c); };
const merge = a => T.mergeGeometries(a.map(g => { g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }));

const glow = (c, k) => { const o = col(c).clone(), h = {}; o.getHSL(h); return o.setHSL(h.h, Math.min(1, h.s * .95), Math.min(.86, h.l * k + .035)); };
const vivid = (c, k) => { const o = col(c).clone(), h = {}; o.getHSL(h); return o.setHSL(h.h, Math.min(1, h.s * 1.25 + .1), Math.min(.82, h.l * k + .06)).getStyle(); };
const HX = .150, HY = .185, HZ = .158;
function headShape(g, k = 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0) { const t = -y; x *= 1 - .44 * Math.pow(t, 1.9); z *= 1 - .3 * t * t; if (z > 0) z += .1 * t * t; } if (z > 0) z *= .95; p.setXYZ(i, x * HX * k, y * HY * k, z * HZ * k); } g.computeVertexNormals(); return g; }

/* gương mặt nhận sáng đều như phim hoạt hình, không có vệt bóng cắt ngang má */
function faceLight(g) { const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), f = new T.Vector3(0, .42, .9).normalize(); for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getZ(i) / HZ + .25) * 1.5)); v.fromBufferAttribute(n, i).lerp(f, k * .92).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
/* lọn tóc: ống dẹt thon dần theo đường cong bậc hai */
function lock(p0, p1, p2, w, th, c, tipW = .04) {
  const n = LOD < .8 ? 5 : 8, m = LOD < .8 ? 4 : 6, p = [], cs = [], idx = [], A = new T.Vector3(...p0), B = new T.Vector3(...p1), C = new T.Vector3(...p2), base = col(c), lit = glow(c, 1.7), dark = K3.shade(c, .78);
  const P = new T.Vector3(), D = new T.Vector3(), O = new T.Vector3(), W = new T.Vector3(), U = new T.Vector3(), q = new T.Color();
  for (let i = 0; i <= n; i++) {
    const t = i / n; P.set(0, 0, 0).addScaledVector(A, (1 - t) ** 2).addScaledVector(B, 2 * t * (1 - t)).addScaledVector(C, t * t);
    D.set(0, 0, 0).addScaledVector(B.clone().sub(A), 2 * (1 - t)).addScaledVector(C.clone().sub(B), 2 * t).normalize();
    O.set(P.x, P.y * .25, P.z).normalize(); W.crossVectors(D, O).normalize(); U.crossVectors(W, D).normalize();
    const s = Math.max(tipW, Math.pow(1 - t, .62) * (.82 + .7 * t)); q.copy(t < .28 ? base : t < .5 ? lit : base).lerp(dark, t > .7 ? (t - .7) * 1.6 : 0);
    for (let j = 0; j < m; j++) { const a = j / m * 6.28319, x = Math.cos(a) * w * s, u = Math.sin(a) * th * (.35 + .65 * s); p.push(P.x + W.x * x + U.x * u, P.y + W.y * x + U.y * u, P.z + W.z * x + U.z * u); cs.push(q.r, q.g, q.b); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); g.setIndex(idx); g.computeVertexNormals();
  // bảo đảm mặt hướng ra ngoài
  const nn = g.attributes.normal, pp = g.attributes.position; let dot = 0; for (let j = 0; j < m; j++) { const i = 3 * m + j; dot += nn.getX(i) * (pp.getX(i) - avg(pp, 3 * m, m, 0)) + nn.getY(i) * (pp.getY(i) - avg(pp, 3 * m, m, 1)) + nn.getZ(i) * (pp.getZ(i) - avg(pp, 3 * m, m, 2)); }
  if (dot < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
  return g;
}
const avg = (p, s, m, k) => { let v = 0; for (let j = 0; j < m; j++) v += p.array[(s + j) * 3 + k]; return v / m; };
const P = (a, y, r = 1) => { const e = Math.sqrt(Math.max(0, 1 - (y / (HY * 1.12)) ** 2)); return [Math.sin(a) * HX * 1.1 * r * Math.max(e, .05), y, Math.cos(a) * HZ * 1.1 * r * Math.max(e, .05)]; };
const side = (a, y, r) => [Math.sin(a) * HX * r, y, Math.cos(a) * HZ * r];

function hair(o) {
  const c = o.hair, g = [], st = o.style, k = 1.1, cap = new T.SphereGeometry(1, Math.round(34 * LOD), Math.round(24 * LOD)), ps = cap.attributes.position, keep = [], ix = cap.index.array;
  const low = { short: -.42, spiky: -.42, bob: -.6, wave: -.6, long: -.6, bun: -.35, pony: -.35, gran: -.3 }[st] ?? -.45;
  for (let i = 0; i < ix.length; i += 3) { let y = 0, z = 0; for (let j = 0; j < 3; j++) { y += ps.getY(ix[i + j]) / 3; z += ps.getZ(ix[i + j]) / 3; } if (y < low) continue; if (z > .42 && y < .46 + (z - .42) * .4) continue; if (z > .1 && y < .1) continue; if (z > -.12 && y < -.12) continue; keep.push(ix[i], ix[i + 1], ix[i + 2]); }
  cap.setIndex(keep); const p = cap.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * HX * k * 1.02, y * HY * k + .008, p.getZ(i) * HZ * k * 1.03 - .006); } cap.computeVertexNormals();
  const lit = glow(c, 1.7), dk = K3.shade(c, .72); paint(cap, c, (q, x, y) => { const b = Math.abs(y - .112 + Math.abs(Math.sin(x * 46)) * .012); if (b < .017) q.copy(lit); else if (y < -.03) q.lerp(dk, Math.min(1, (-.03 - y) * 8)); }); g.push(cap);
  const top = .178; // mái
  const B = o.hat ? 'soft' : o.bangs || 'soft', set = B === 'soft' ? [[-.95, .012, .034], [-.6, .05, .042], [-.24, .042, .044], [.12, .052, .042], [.46, .036, .044], [.86, .008, .036]] : B === 'side' ? [[-.95, .02, .036], [-.55, .066, .046], [-.12, .074, .05], [.34, .06, .05], [.78, .02, .042]] : B === 'up' ? [[-.8, .085, .042], [-.4, .105, .046], [0, .11, .046], [.4, .1, .046], [.8, .08, .042]] : [[-.9, .03, .04], [-.5, .058, .046], [-.08, .05, .046], [.32, .064, .046], [.75, .03, .042]];
  const sweep = B === 'side' ? .3 : B === 'soft' ? .1 : .06;
  for (const [a, y, w] of set) g.push(lock(P(a * (o.hat ? .9 : .55), o.hat ? .1 : top - .02, 1.02), P(a * .95 - sweep * .5, o.hat ? .085 : .14, o.hat ? 1.06 : 1.16), side(a + sweep, y, 1.1), w, .02, c));
  if (st !== 'short' && st !== 'spiky' && st !== 'gran') for (const s of [-1, 1]) { const y = st === 'bun' || st === 'pony' ? -.15 : -.2; g.push(lock(P(s * 1.0, .1, 1.05), side(s * 1.28, -.02, 1.2), side(s * 1.12, y, 1.04), .03, .018, c)); }
  else for (const s of [-1, 1]) g.push(lock(P(s * 1.15, .1, 1.05), side(s * 1.42, .02, 1.08), side(s * 1.36, -.055, 1.02), .026, .016, c));
  if (st === 'bob' || st === 'wave' || st === 'long') { const L = st === 'long' ? -.46 : st === 'wave' ? -.31 : -.235, n = 11; for (let i = 0; i < n; i++) { const a = 1.32 + i * (6.283 - 2.64) / (n - 1), w = st === 'wave' ? (i % 2 ? .05 : -.02) : 0; g.push(lock(side(a, .05, 1.1), side(a + (i % 2 ? .08 : -.08), L * .55, 1.3 + w), side(a + (i % 2 ? -.06 : .06), L + (i % 3) * .015, (st === 'long' ? 1.02 : st === 'wave' ? 1.32 : 1.0)), .062, .03, c, .12)); } }
  if (st === 'short' || st === 'spiky') { const n = 9; for (let i = 0; i < n; i++) { const a = 1.6 + i * (6.283 - 3.2) / (n - 1); g.push(lock(P(a, .06, 1.02), side(a, -.04, 1.12), side(a + (i % 2 ? .12 : -.12), -.12 - (i % 2) * .02, .98), .046, .024, c)); } if (!o.hat) for (let i = 0; i < (st === 'spiky' ? 13 : 8); i++) { const a = i * 2.4, r = .35 + (i % 3) * .22, s = st === 'spiky' ? 1.42 : 1.2; g.push(lock([Math.sin(a) * HX * r * .5, .185, Math.cos(a) * HZ * r * .5], [Math.sin(a) * HX * r * 1.1, st === 'spiky' ? .235 : .218, Math.cos(a) * HZ * r * 1.1], [Math.sin(a) * HX * Math.min(r * 1.7 * s, st === 'spiky' ? 1.22 : 1.02), st === 'spiky' ? .235 - r * .17 : .17 - r * .17, Math.cos(a) * HZ * Math.min(r * 1.7 * s, st === 'spiky' ? 1.22 : 1.02)], .04, .024, c)); } }
  if (st === 'bun' || st === 'gran') { g.push(paint(new T.SphereGeometry(.074, 16, 12).translate(0, st === 'gran' ? .1 : .215, st === 'gran' ? -.19 : -.07), c, (q, x, y) => { if (Math.abs(y - (st === 'gran' ? .13 : .245)) < .014) q.copy(lit); })); const t = new T.TorusGeometry(.05, .013, 8, 18); t.rotateX(st === 'gran' ? 0 : H * .75); t.translate(0, st === 'gran' ? .1 : .165, st === 'gran' ? -.135 : -.055); g.push(paint(t, o.tie || '#e0637a')); }
  if (st === 'pony') { g.push(ball(.03, o.tie || '#ffd34f', .0, .09, -.178)); for (let i = -2; i <= 2; i++) g.push(lock([i * .012, .09, -.17], [i * .035, .13, -.31], [i * .03 + .02, -.17 + Math.abs(i) * .03, -.27], .044, .034, c, .08)); }
  return merge(g);
}
/* mặt vẽ trên canvas: 3 cột mắt (mở, nhắm, cười) × 2 hàng miệng (khép, mở) */
function faceTexture(o, S = 384) {
  const c = K3.canvas(S * 3, S * 2), g = c.getContext('2d'), ink = '#3a2733', hc = o.brow || o.hair, big = o.eye || (o.male ? .8 : 1), eyeW = o.eyeW || (o.male ? .9 : 1);
  const eye = (cx, cy, d, mode) => {
    const w = S * .122 * eyeW, h = S * .146 * big; g.save(); g.translate(cx, cy); g.scale(d, 1); g.lineCap = 'round'; g.lineJoin = 'round';
    if (mode === 0) {
      g.save(); g.beginPath(); g.moveTo(-w * .95, h * .1); g.bezierCurveTo(-w * .9, -h * .95, w * .55, -h * 1.12, w, -h * .1); g.bezierCurveTo(w * .95, h * .75, w * .35, h * .98, -w * .1, h * .96); g.bezierCurveTo(-w * .6, h * .92, -w * .92, h * .6, -w * .95, h * .1); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.clip();
      const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, K3.shade(o.iris, .42).getStyle()); q.addColorStop(.42, o.iris); q.addColorStop(.75, vivid(o.iris, 1.35)); q.addColorStop(1, vivid(o.iris, 1.75));
      g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, w * .8, h * .97, 0, 0, 7); g.fill(); g.lineWidth = S * .008; g.strokeStyle = K3.shade(o.iris, .3).getStyle(); g.stroke();
      g.fillStyle = K3.shade(o.iris, .22).getStyle(); g.beginPath(); g.ellipse(0, -h * .03, w * .33, h * .46, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.ellipse(0, h * .62, w * .42, h * .2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(40,20,50,.25)'; g.fillRect(-w, -h * 1.2, w * 2, h * .5);
      g.scale(d, 1); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-w * .3, -h * .4, w * .32, h * .27, -.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * .34, h * .34, w * .16, h * .13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-w * .1, h * .58, w * .07, h * .06, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = ink; g.lineWidth = S * .027; g.beginPath(); g.moveTo(-w * 1.0, h * .02); g.bezierCurveTo(-w * .85, -h * 1.0, w * .55, -h * 1.2, w * 1.02, -h * .16); g.stroke(); g.lineWidth = S * .014; g.beginPath(); g.moveTo(w * .98, -h * .2); g.quadraticCurveTo(w * 1.12, -h * .2, w * 1.26, -h * .42); g.moveTo(w * .9, -h * .42); g.lineTo(w * 1.12, -h * .72); g.stroke();
      g.strokeStyle = 'rgba(90,50,60,.65)'; g.lineWidth = S * .007; g.beginPath(); g.moveTo(w * .6, h * .84); g.quadraticCurveTo(0, h * 1.1, -w * .45, h * .92); g.stroke(); g.beginPath(); g.moveTo(-w * .7, -h * 1.08); g.quadraticCurveTo(w * .1, -h * 1.45, w * .85, -h * .86); g.stroke();
    } else { const s = mode === 1 ? 1 : -1; g.strokeStyle = ink; g.lineWidth = S * .019; g.beginPath(); g.moveTo(-w * .95, h * .2); g.quadraticCurveTo(0, h * (.2 + s * .62), w * .98, h * .14); g.stroke(); g.lineWidth = S * .011; g.beginPath(); g.moveTo(w * .9, h * .16); g.lineTo(w * 1.2, h * (.1 + s * .15)); g.stroke(); }
    g.restore();
  };
  for (let e = 0; e < 3; e++) for (let m = 0; m < 2; m++) {
    g.save(); g.translate(e * S, m * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); const cy = S * .585, dx = S * .2;
    for (const s of [-1, 1]) { const b = g.createRadialGradient(S / 2 + s * S * .235, S * .735, 0, S / 2 + s * S * .235, S * .735, S * .085); b.addColorStop(0, 'rgba(255,110,120,.42)'); b.addColorStop(1, 'rgba(255,110,120,0)'); g.fillStyle = b; g.fillRect(0, S * .6, S, S * .3); eye(S / 2 + s * dx, cy, s, e);
      g.strokeStyle = K3.shade(hc, .7).getStyle(); g.lineWidth = S * (o.male ? .024 : .015); g.lineCap = 'round'; g.beginPath(); const by = cy - S * (o.male ? .185 : .205) - (e === 2 ? S * .012 : 0); g.moveTo(S / 2 + s * S * .115, by + S * .012); g.quadraticCurveTo(S / 2 + s * S * .22, by - S * .028, S / 2 + s * S * .315, by + S * .018); g.stroke(); }
    g.strokeStyle = 'rgba(180,90,80,.75)'; g.lineWidth = S * .009; g.beginPath(); g.moveTo(S * .503, S * .706); g.lineTo(S * .494, S * .722); g.stroke();
    if (o.old) { g.strokeStyle = 'rgba(160,90,80,.5)'; g.lineWidth = S * .007; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(S / 2 + s * S * .1, S * .74); g.quadraticCurveTo(S / 2 + s * S * .15, S * .79, S / 2 + s * S * .14, S * .84); g.stroke(); } }
    if (o.stubble) { g.fillStyle = 'rgba(90,80,90,.13)'; g.beginPath(); g.ellipse(S / 2, S * .88, S * .19, S * .13, 0, 0, 7); g.fill(); }
    const my = S * .81; if (m === 0) { g.strokeStyle = '#a8434a'; g.lineWidth = S * .014; g.lineCap = 'round'; g.beginPath(); g.moveTo(S * .438, my - S * .004); g.quadraticCurveTo(S * .47, my + S * .03, S * .5, my + S * .008); g.quadraticCurveTo(S * .53, my + S * .03, S * .562, my - S * .004); g.stroke(); } else { g.beginPath(); g.moveTo(S * .432, my - S * .012); g.quadraticCurveTo(S * .5, my + S * .008, S * .568, my - S * .012); g.quadraticCurveTo(S * .562, my + S * .085, S * .5, my + S * .087); g.quadraticCurveTo(S * .438, my + S * .085, S * .432, my - S * .012); g.fillStyle = '#9c2f3c'; g.fill(); g.save(); g.clip(); g.fillStyle = '#f58a8f'; g.beginPath(); g.ellipse(S * .5, my + S * .085, S * .045, S * .032, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(S * .43, my - S * .02, S * .14, S * .026); g.restore(); g.strokeStyle = '#8a2f3a'; g.lineWidth = S * .008; g.stroke(); }
    g.restore();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / 3, 1 / 2); t.offset.set(0, .5); t.anisotropy = 4; return t;
}
function facePatch() {
  const g = headShape(new T.SphereGeometry(1, 28, 20)), p = g.attributes.position, ix = g.index.array, keep = [], uv = new Float32Array(p.count * 2), n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { uv[i * 2] = .5 + p.getX(i) / .33; uv[i * 2 + 1] = .5 + p.getY(i) / .39; }
  for (let i = 0; i < ix.length; i += 3) if ([0, 1, 2].every(j => p.getZ(ix[i + j]) > .018)) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .0015, p.getY(i) + n.getY(i) * .0015, p.getZ(i) + n.getZ(i) * .0015);
  g.setIndex(keep); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
let FACE;

/* Khớp xương chạy trên GPU: mọi bộ phận gộp thành một lưới, mỗi đỉnh nhớ số thứ tự khớp ("bone").
   Nhờ vậy mỗi người chỉ tốn 2–4 lệnh vẽ thay vì khoảng 25. */
const MAXB = 18, RIG = 'uniform mat4 rig[' + MAXB + '];attribute float bone;\n';
function rigMat(base, rig, outline) {
  const m = base.clone(); m.customProgramCacheKey = () => outline ? 'kaiwa-rig-line' : 'kaiwa-rig';
  m.onBeforeCompile = s => {
    s.uniforms.rig = { value: rig };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RIG)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mat3(rig[int(bone + .5)]) * normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = (rig[int(bone + .5)] * vec4(position, 1.)).xyz;');
    /* viền sáng ngược nắng kiểu anime */
    if (!outline) { s.uniforms.rim = K3.rim; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim;').replace('#include <opaque_fragment>', 'outgoingLight += rim * diffuseColor.rgb * smoothstep(.62, .8, 1. - abs(dot(normalize(normal), normalize(vViewPosition))));\n#include <opaque_fragment>'); }
    if (outline) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
      mvPosition.xyz += normalize(normalMatrix * mat3(rig[int(bone + .5)]) * normal) * clamp(-mvPosition.z * .0016, .0028, .012);
      gl_Position = projectionMatrix * mvPosition;`);
  }; return m;
}
const rigDepth = rig => new T.ShaderMaterial({ uniforms: { rig: { value: rig } }, vertexShader: RIG + 'void main(){gl_Position=projectionMatrix*modelViewMatrix*rig[int(bone+.5)]*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });

/* o: {male,skin,hair,style,iris,top,topKind,bottom,bottomKind,shoes,scale,extras...} */
K3.person = o => { LOD = o.lod || 1;
  o = { skin: '#ffe0cb', iris: '#7a4a2e', shoes: '#4a3b3f', top: '#e9eef4', bottom: '#39445c', bottomKind: 'pants', ...o };
  const root = new T.Group(), J = {}, bones = [], geos = []; const bind = (geo, i) => { geo.setAttribute('bone', new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(i), 1)); geos.push(geo); };
  const mk = (name, parent, x, y, z, geo) => { const j = new T.Object3D(); j.position.set(x, y, z); J[name] = j; bones.push({ j, up: bones.findIndex(b => b.j === parent), m: new T.Matrix4() }); if (geo) bind(merge([geo]), bones.length - 1); return j; };
  const sk = o.skin, skd = K3.shade(sk, .93), tp = o.top, tl = K3.shade(tp, .86), bt = o.bottom, m = o.male, sh = m ? .185 : .152, wa = m ? .135 : .108, hp = m ? .135 : .142, D = m ? .1 : .088;
  mk('hips', root, 0, .82, 0);
  /* thân */
  const tg = [], b0 = o.long ? -.16 : -.04;
  tg.push(loft([[b0, hp + (o.long ? .042 : .008), D + (o.long ? .066 : .014), tl], [0, hp + .006, D + .012, tp], [.13, wa + .008, D * .92, tp], [.28, wa + .036, D + .016 + (m ? 0 : .012), tp, 0, m ? 0 : .006], [.37, sh - .008, D * .98, tp], [.415, sh * .72, D * .74, tp], [.44, .055, .052, tp]], 24));
  tg.push(loft([[.4, .05, .048, skd], [.5, .043, .043, skd]], 14));
  const front = (y, x, w, h, z, c, rx = 0) => { const b = new T.BoxGeometry(w, h, .012); b.rotateX(rx); b.translate(x, y, z); tg.push(paint(b, c)); }, fz = D + .022;
  if (o.kind === 'suit') { const sg = new T.Shape(); sg.moveTo(-.052, 0); sg.lineTo(.052, 0); sg.lineTo(0, -.2); const e = new T.ExtrudeGeometry(sg, { depth: .01, bevelEnabled: false }); e.rotateX(-.09); e.translate(0, .425, D * .72 + .026); tg.push(paint(e, '#fff')); const ty = new T.BoxGeometry(.03, .17, .012); ty.rotateX(-.09); ty.translate(0, .33, D + .024); tg.push(paint(ty, o.tieC || '#3f6fb5')); for (const y of [.17, .1]) tg.push(ball(.009, o.btn || '#2a3040', 0, y, D + .012, 1, 1, .6, 8)); for (const s of [-1, 1]) { const lp = new T.Shape(); lp.moveTo(0, 0); lp.lineTo(s * .052, 0); lp.lineTo(s * .075, -.07); lp.lineTo(-s * .012, -.215); const e2 = new T.ExtrudeGeometry(s > 0 ? lp : lp, { depth: .012, bevelEnabled: false }); e2.rotateX(-.09); e2.translate(s * .03, .425, D * .72 + .028); tg.push(paint(e2, tl)); } }
  if (o.kind === 'apron') { const a = []; for (const [y, rx, z, c] of [[.315, .08, .046, 1], [.21, wa + .012, .036, 1], [.1, wa + .016, .016, 1], [-.02, hp + .02, .026, 1], [-.3, hp + .05, .055, 1]]) a.push([y, rx, D + z, o.apron]); a.reverse(); const ag = loft(a, 28), p = ag.attributes.position, ix = [...ag.index.array], kp = []; for (let i = 0; i < ix.length; i += 3) if ([0, 1, 2].every(j => p.getZ(ix[i + j]) > -.02 && ix[i + j] < 28 * 5)) kp.push(ix[i], ix[i + 1], ix[i + 2]); ag.setIndex(kp); tg.push(ag); for (const s of [-1, 1]) { const b = new T.BoxGeometry(.022, .15, .01); b.rotateX(-.35); b.rotateZ(s * .12); b.translate(s * .066, .36, D * .8 + .02); tg.push(paint(b, o.apron)); } front(-.1, 0, .13, .085, fz + .022, K3.shade(o.apron, .85), -.1); const belt = loft([[.075, wa + .02, D + .012, K3.shade(o.apron, .8)], [.105, wa + .02, D + .012, K3.shade(o.apron, .8)]], 24); tg.push(belt); }
  if (o.kind === 'vest') { const v = o.vest, w = '#f4f6f2', L = (y, e = .018) => { const t = [[-.05, hp + .006, D + .012], [.13, wa + .008, D * .92], [.28, wa + .036, D + .016], [.37, sh - .008, D * .98], [.4, sh * .8, D * .8]]; let i = 0; while (i < t.length - 2 && y > t[i + 1][0]) i++; const k = Math.min(1, (y - t[i][0]) / (t[i + 1][0] - t[i][0])); return [t[i][1] + (t[i + 1][1] - t[i][1]) * k + e, t[i][2] + (t[i + 1][2] - t[i][2]) * k + e]; }; const R = (y, c) => { const [a, b] = L(y); return [y, a, b, c]; }; tg.push(loft([R(-.05, v), R(.02, v), R(.0201, w), R(.06, w), R(.0601, v), R(.17, v), R(.1701, w), R(.21, w), R(.2101, v), R(.37, v), R(.4, v)], 26)); }
  if (o.kind === 'stripe') tg.push(loft([[.22, wa + .03, D + .021, '#fff'], [.27, wa + .037, D + .027, '#fff'], [.2701, wa + .037, D + .027, o.accent], [.3, wa + .04, D + .026, o.accent]], 24));
  if (o.kind === 'cardigan') { front(.19, 0, .05, .36, D + .026, '#fff'); }
  if (o.collar) for (const s of [-1, 1]) { const b = new T.BoxGeometry(.055, .032, .014); b.rotateZ(s * -.5); b.rotateX(-.5); b.translate(s * .034, .43, .056); tg.push(paint(b, o.collar)); }
  if (o.tag) front(.29, .07, .05, .03, fz + .01, '#fff');
  if (o.scarf) tg.push(loft([[.4, .075, .075, o.scarf], [.43, .09, .088, o.scarf], [.47, .075, .072, o.scarf]], 18));
  mk('torso', J.hips, 0, 0, 0, merge(tg));
  if (o.bottomKind === 'skirt') { const f = 26, g = loft([[-.38, .2, .185, K3.shade(bt, .85)], [-.2, .175, .155, bt], [.02, hp - .004, D + .006, bt]], f); mk('skirt', J.hips, 0, 0, 0, g); } else mk('pelvis', J.hips, 0, 0, 0, loft([[-.1, hp - .012, D + .004, bt], [-.02, hp + .002, D + .008, bt], [.05, wa + .004, D * .9, bt]], 20));
  /* chân */
  const bare = o.bottomKind === 'skirt', lc = bare ? (o.sock || sk) : bt, lw = m ? .07 : .062;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const u = mk('leg' + n, J.hips, s * .07, -.05, 0, loft([[-.37, lw * .74, lw * .78, bare ? sk : lc], [-.18, lw * .95, lw, bare ? sk : lc], [.02, lw * 1.08, lw * 1.15, bare ? sk : lc]], 14));
    const k = mk('shin' + n, u, 0, -.37, 0, merge([loft([[-.345, bare ? .036 : lw * .72, bare ? .038 : lw * .78, lc], [-.15, bare ? .05 : lw * .76, bare ? .054 : lw * .8, lc, 0, -.006], [.015, lw * .74, lw * .78, bare ? sk : lc]], 14), ball(.052, o.shoes, 0, -.365, .032, .92, .66, 1.75), ball(.048, K3.shade('#ffffff', .95), 0, -.388, .032, 1, .3, 1.88)])); }
  /* tay */
  const slv = o.sleeve ?? 1, ac = o.shirtSleeve || tp;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const u = mk('arm' + n, J.torso, s * (sh + .006), .375, 0, loft([[-.24, .036, .036, slv >= .5 ? ac : sk], [-.13, .042, .042, slv >= .5 ? ac : sk], [-.1299, .046, .046, ac], [-.05, .05, .05, ac], [.012, .044, .048, ac], [.034, .022, .026, ac]], 14));
    mk('fore' + n, u, 0, -.24, 0, merge([loft(slv >= 1 ? [[-.185, .034, .034, K3.shade(ac, .9)], [-.1, .038, .038, ac], [.012, .036, .036, ac]] : [[-.185, .025, .026, sk], [-.1, .031, .032, sk], [.012, .035, .035, slv >= .5 ? ac : sk]], 14), loft([[-.2, .024, .025, sk], [-.17, .024, .025, sk]], 10), ball(.036, sk, 0, -.232, .004, .72, 1.2, .95), ball(.014, sk, -s * .012, -.215, .03, 1, 1.7, 1)])); }
  /* đầu */
  const hg = [paint(headShape(new T.SphereGeometry(1, Math.round(30 * LOD), Math.round(22 * LOD))), sk)]; faceLight(hg[0]); for (const s of [-1, 1]) hg.push(ball(.028, sk, s * HX * .98, -.02, -.012, .5, 1.15, .8));
  mk('head', J.torso, 0, .66 + .024, .004, merge(hg)); J.head.scale.setScalar(o.head || 1.14); const hm = [hair(o)];
  if (o.hat === 'station') { const c = '#28365c'; hm.push(loft([[.1, HX * 1.2, HZ * 1.2, '#1f2946'], [.15, HX * 1.2, HZ * 1.2, '#1f2946'], [.1501, HX * 1.2, HZ * 1.2, '#d9b34a'], [.163, HX * 1.2, HZ * 1.2, '#d9b34a'], [.1631, HX * 1.2, HZ * 1.2, c], [.215, HX * 1.42, HZ * 1.4, c], [.245, HX * 1.05, HZ * 1.05, c]], 26)); const v = new T.SphereGeometry(1, 20, 10); v.scale(.135, .014, .1); v.rotateX(.28); v.translate(0, .1, .155); hm.push(paint(v, '#1a2036')); hm.push(ball(.022, '#ffd76a', 0, .185, HZ * 1.33, 1, 1, .5)); }
  if (o.hat === 'helmet') { const s = new T.SphereGeometry(1, 28, 16, 0, 6.2832, 0, 1.6); s.scale(HX * 1.3, HY * 1.02, HZ * 1.36); s.translate(0, .085, -.004); hm.push(paint(s, '#fbfbf7', (q, x, y) => { if (y > .118 && y < .142) q.set('#1c9a63'); })); hm.push(loft([[.072, HX * 1.4, HZ * 1.52, '#eceae2', 0, .01], [.09, HX * 1.36, HZ * 1.46, '#fbfbf7', 0, .008]], 28)); const r = new T.BoxGeometry(.03, .02, .3); r.translate(0, .268, 0); hm.push(ball(.02, '#1c9a63', 0, .185, .2, 1, 1, .4)); }
  if (o.hat === 'cap') { const s = new T.SphereGeometry(1, 28, 14, 0, 6.2832, 0, 1.55); s.scale(HX * 1.2, HY * 1.02, HZ * 1.22); s.translate(0, .065, 0); hm.push(paint(s, o.hatC || '#e0637a')); const v = new T.SphereGeometry(1, 20, 10); v.scale(.11, .012, .1); v.rotateX(.16); v.translate(0, .07, .2); hm.push(paint(v, K3.shade(o.hatC || '#e0637a', .85))); }
  const gl = []; if (o.glasses) for (const s of [-1, 1]) { const t = new T.TorusGeometry(.043, .0045, 6, 24); t.scale(1.1, .9, 1); t.rotateY(s * .2); t.translate(s * .067, -.026, HZ * .98); gl.push(paint(t, o.glasses)); }
  mk('hair', J.head, 0, 0, 0, merge(hm)); const headBone = bones.findIndex(b => b.j === J.head); if (gl.length) bind(merge(gl), headBone);
  const ft = faceTexture(o, o.faceSize || 384), fm = new T.MeshBasicMaterial({ map: ft, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }), fmesh = new T.Mesh(FACE || (FACE = facePatch()), fm); fmesh.renderOrder = 1; fmesh.matrixAutoUpdate = false; root.add(fmesh);
  if (o.bag) { const b = new T.BoxGeometry(.24, .3, .12); b.translate(0, .24, -D - .075); mk('bag', J.torso, 0, 0, 0, merge([paint(b, o.bag), paint(new T.BoxGeometry(.18, .12, .04).translate(0, .16, -D - .15), K3.shade(o.bag, .85))])); }
  const rig = new Float32Array(MAXB * 16), body = T.mergeGeometries(geos); geos.forEach(g => g.dispose()); body.computeBoundingSphere(); body.boundingSphere.center.set(0, .85, 0); body.boundingSphere.radius = 1.35;
  const skin = rigMat(K3.mat.skin, rig), line = rigMat(K3.mat.outline, rig, true), mesh = new T.Mesh(body, skin), ol = new T.Mesh(body, line); mesh.customDepthMaterial = rigDepth(rig); mesh.castShadow = true; root.add(mesh, ol);
  const pose = () => { bones.forEach((b, i) => { b.j.updateMatrix(); if (b.up < 0) b.m.copy(b.j.matrix); else b.m.multiplyMatrices(bones[b.up].m, b.j.matrix); b.m.toArray(rig, i * 16); }); fmesh.matrix.copy(bones[headBone].m); fmesh.matrixWorldNeedsUpdate = true; };
  root.scale.setScalar(o.scale || 1);
  const blob = new T.Mesh(BL.g, BL.m()); blob.rotation.x = -H; blob.position.y = .012; blob.matrixAutoUpdate = false; blob.renderOrder = 1; root.add(blob);
  /* ---- hoạt ảnh ---- */
  const a = { root, J, o, sway: 0, swayV: 0, tilt: 0, tiltV: 0, yaw0: 0, hop: 0, speed: 0, phase: Math.random() * 6, talking: false, mood: 'open', gesture: null, gt: 0, look: 0, lookT: 0, lookP: 0, blink: 1 + Math.random() * 3, idle: o.idle || 'stand', outline: v => { ol.visible = v; }, shadow: v => { mesh.castShadow = v; }, tex: ft, dispose() { body.dispose(); skin.dispose(); line.dispose(); mesh.customDepthMaterial.dispose(); ft.dispose(); fm.dispose(); } };
  let em = 0, mm = 0; const setFace = (e, mo) => { if (e !== em || mo !== mm) { em = e; mm = mo; ft.offset.set(e / 3, mo ? 0 : .5); } };
  const L = (j, ax, v, k) => { J[j].rotation[ax] += (v - J[j].rotation[ax]) * k; };
  a.update = (dt, t) => {
    const k = 1 - Math.exp(-dt * 11), w = Math.min(1, a.speed / 1.2), run = a.speed > 2.6; a.phase += dt * (run ? 10.5 : 4.6 + a.speed * 2); const s = Math.sin(a.phase), c = Math.cos(a.phase), amp = w * (run ? .95 : .52), br = Math.sin(t * 1.9 + a.phase * .0);
    L('legL', 'x', -s * amp, k); L('legR', 'x', s * amp, k); L('shinL', 'x', Math.max(0, c) * amp * 1.35 + .02, k); L('shinR', 'x', Math.max(0, -c) * amp * 1.35 + .02, k);
    J.hips.position.y = .82 + w * Math.abs(c) * (run ? .045 : .022) - w * .012; L('torso', 'x', run ? .16 : w * .04, k); L('torso', 'y', s * amp * .14, k); J.torso.scale.y = 1 + br * .009;
    /* tóc, váy, người đung đưa có quán tính */
    { const yv = Math.max(-6, Math.min(6, Math.atan2(Math.sin(root.rotation.y - a.yaw0), Math.cos(root.rotation.y - a.yaw0)) / Math.max(dt, .004))); a.yaw0 = root.rotation.y; a.swayV += ((-yv * .05 + Math.sin(t * 1.4 + a.id) * .02) - a.sway) * 60 * dt - a.swayV * 7 * dt; a.sway += a.swayV * dt; a.tiltV += ((-w * (run ? .16 : .05) + Math.abs(c) * w * .06) - a.tilt) * 70 * dt - a.tiltV * 7 * dt; a.tilt += a.tiltV * dt; a.sway = Math.max(-.3, Math.min(.3, a.sway)); a.tilt = Math.max(-.3, Math.min(.3, a.tilt)); }
    J.hips.position.x = (1 - w) * Math.sin(t * .8 + a.id) * .012; J.hips.rotation.z = (1 - w) * Math.sin(t * .8 + a.id) * .018; if (J.skirt) { J.skirt.rotation.z = a.sway * .5 + s * amp * .06; J.skirt.rotation.x = a.tilt * .4 + Math.sin(t * 1.7 + a.id) * .012; }
    let aL = [s * amp * .85, .1 + br * .012], aR = [-s * amp * .85, -.1 - br * .012], fL = run ? -1.2 : -.14 - w * .2, fR = fL, hz = 0, hx = 0;
    if (!w) { if (a.idle === 'polite') { aL = [-.34, -.2]; aR = [-.34, .2]; fL = fR = -.5; } else if (a.idle === 'cross') { aL = [-.62, -.1]; aR = [-.62, .1]; fL = fR = -1.55; } else if (a.idle === 'hip') { aR = [.12, -.52]; fR = -1.5; } }
    let fzL = a.idle === 'cross' && !w ? 1.0 : a.idle === 'polite' && !w ? .5 : 0, fzR = -fzL;
    if (a.gesture) { a.gt += dt; const G = a.gesture, q = a.gt; if (G === 'wave') { aR = [-.35, -2.55]; fR = -.2; fzR = Math.sin(q * 9) * .42; hz = .08; if (q > 2) a.gesture = null; } else if (G === 'bow') { const b = Math.sin(Math.min(1, q / 1.5) * Math.PI); L('torso', 'x', b * .6, .5); hx = b * .25; if (q > 1.5) a.gesture = null; } else if (G === 'cheer') { const j = Math.abs(Math.sin(q * 6.6)); J.hips.position.y += j * .13; aL = [-.3, 2.6]; aR = [-.3, -2.6]; fL = fR = -.25; hx = -.12; a.hop = 1; if (q > 1.42) a.gesture = null; } else if (G === 'stretch') { const e = Math.sin(Math.min(1, q / 2.4) * Math.PI); aL = [-.2 * e, .2 + 2.6 * e]; aR = [-.2 * e, -.2 - 2.6 * e]; fL = fR = -.5 * e; hx = -.2 * e; if (q > 2.4) a.gesture = null; } else if (G === 'look') { a.lookP = 0; hz = Math.sin(q * 2.2) * .1; J.torso.rotation.y += Math.sin(q * 1.6) * .012; if (q > 3) a.gesture = null; } else if (G === 'nod') { hx = Math.sin(q * 9) * .16; if (q > 1.05) a.gesture = null; } else if (G === 'think') { aR = [-.75, .16]; fR = -2.05; hz = -.12; if (q > (a.long || 30)) a.gesture = null; } }
    else if (a.talking) { const q = t * 2.6; aR = [-.5 + Math.sin(q) * .14, -.16]; fR = -1.05 + Math.sin(q * 1.4) * .3; fzR = .1; hx = Math.sin(q * 1.7) * .05; hz = Math.sin(q) * .05; }
    L('armL', 'x', aL[0], k); L('armL', 'z', aL[1], k); L('armR', 'x', aR[0], k); L('armR', 'z', aR[1], k); L('foreL', 'x', fL, k); L('foreR', 'x', fR, k); L('foreL', 'z', -fzL, k); L('foreR', 'z', -fzR, k);
    a.look += (a.lookT - a.look) * (1 - Math.exp(-dt * 5)); J.head.rotation.y = a.look * .85; L('head', 'z', hz, k); L('head', 'x', hx + a.lookP, k); J.hair.rotation.x = a.tilt * .16; J.hair.rotation.z = a.sway * .22;
    a.blink -= dt; if (a.blink < -.13) a.blink = 1.8 + Math.random() * 3.6; setFace(a.blink < 0 ? 1 : a.mood === 'happy' ? 2 : 0, a.talking ? Math.sin(t * 17) + Math.sin(t * 11.3) > -.2 : false); pose();
  };
  a.id = Math.random() * 6.28; a.do = (g, long) => { a.gesture = g; a.gt = 0; a.long = long; };
  /* bóng mềm ngả theo hướng nắng */
  a.sunShade = (dx, dz, len) => { const c = Math.cos(-root.rotation.y), q = Math.sin(-root.rotation.y), x = dx * c + dz * q, z = -dx * q + dz * c, an = Math.atan2(x, z); blob.position.set(x * len * .42, .012, z * len * .42); blob.rotation.set(-H, 0, an); blob.scale.set(.85, 1 + len, 1); blob.updateMatrix(); }; a.sunShade(0, 1, 0); pose(); LOD = 1; return a;
};
const BL = { g: new T.PlaneGeometry(.9, .9), mm: null, m() { if (this.mm) return this.mm; const c = K3.canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(38,26,92,.5)'); q.addColorStop(.5, 'rgba(38,26,92,.3)'); q.addColorStop(1, 'rgba(38,26,92,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return this.mm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); } };

/* mèo phố */
K3.cat = c => { const g = [ball(.13, c, 0, .24, 0, .8, .85, 1.45), ball(.095, c, 0, .4, .17, 1.1, .95, 1), ball(.05, '#fff', 0, .375, .235, 1, .7, .7)]; for (const s of [-1, 1]) { const e = new T.ConeGeometry(.036, .075, 6); e.translate(s * .055, .49, .16); g.push(paint(e, c)); g.push(ball(.014, '#2b2b35', s * .042, .415, .253, 1, 1.3, .5, 8)); for (const z of [-.12, .12]) g.push(loft([[0, .028, .03, '#fff'], [.05, .026, .028, c], [.2, .034, .036, c]].map(r => [...r, s * .055, z]), 8)); } g.push(ball(.01, '#f08a8f', 0, .385, .27, 1, .7, .6, 6)); const geo = merge(g), r = new T.Group(), m = new T.Mesh(geo, K3.mat.skin); m.castShadow = true; r.add(m, new T.Mesh(geo, K3.mat.outline)); const tail = lock([0, 0, 0], [0, .12, -.2], [0, .3, -.12], .03, .03, c, .5), tm = new T.Group(); tm.add(new T.Mesh(tail, K3.mat.skin), new T.Mesh(tail, K3.mat.outline)); tm.position.set(0, .28, -.17); r.add(tm); r.userData.tail = tm; return r; };
})();
