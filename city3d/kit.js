/* KAIWA GO 3D · kit.js — bộ "gạch lego": gom hình khối thành ít mesh để chạy mượt trên iPhone.
   Mọi hình ở đây được dựng bằng mã, không dùng tài sản của ứng dụng nào khác. */
(() => {
const T = window.THREE, K3 = window.K3 = window.K3 || {};
const col = c => c instanceof T.Color ? c : new T.Color(c);
K3.col = col;
K3.rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
K3.shade = (c, k) => { const o = col(c).clone(); return k < 1 ? o.multiplyScalar(k) : o.lerp(new T.Color('#fff'), k - 1); };

/* ---------- vật liệu dùng chung ---------- */
function ramp(steps) {
  const d = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
  const t = new T.DataTexture(d, steps.length, 1); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
K3.canvas = canvas;

function leafTexture() {
  const c = canvas(256, 256), g = c.getContext('2d'), r = K3.rng(77);
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.28, d = Math.pow(r(), .6) * 102, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 9 + r() * 9, l = 214 + (i / 120) * 41;
    g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.scale(1, .72 + r() * .28);
    for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.ellipse(0, s * .56, s * .4, s * .58, 0, 0, 7); g.fill(); }
    g.fillStyle = `rgba(${l - 20},${l - 40},${l - 30},.35)`; g.beginPath(); g.arc(0, 0, s * .15, 0, 7); g.fill(); g.restore();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function paveTexture() {
  const c = canvas(256, 256), g = c.getContext('2d'), r = K3.rng(5);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 236 + r() * 19; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 64 + (y % 2) * 32, y * 64, 62, 62); if (y % 2 && x === 3) g.fillRect(-32, y * 64, 62, 62); }
  g.fillStyle = 'rgba(90,96,130,.16)'; for (let y = 0; y < 4; y++) g.fillRect(0, y * 64 + 62, 256, 2);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
/* vân màu nước rất nhạt: tường, cột, xe không còn phẳng lì */
function washTexture() {
  const c = canvas(256, 256), g = c.getContext('2d'), r = K3.rng(19); g.fillStyle = '#f7f7f9'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, q = 22 + r() * 60, w = r() > .5; for (const dx of [0, 256, -256]) for (const dy of [0, 256, -256]) { const v = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); v.addColorStop(0, w ? 'rgba(255,255,255,.5)' : 'rgba(206,210,232,.26)'); v.addColorStop(1, w ? 'rgba(255,255,255,0)' : 'rgba(206,210,232,0)'); g.fillStyle = v; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
  return tile(c, 4);
}
const tile = (c, a = 8) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = a; return t; };
/* gạch ốp tường nhà phố */
function wallTexture() {
  const c = canvas(256, 256), g = c.getContext('2d'), r = K3.rng(23); g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 238 + r() * 17; g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 3)})`; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); }
  g.fillStyle = 'rgba(120,120,160,.13)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 32 + 30, 256, 2); return tile(c);
}
function roadTexture() {
  const c = canvas(512, 512), g = c.getContext('2d'), r = K3.rng(29); g.fillStyle = '#f3f3f7'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const v = r() > .5 ? 255 : 205; g.fillStyle = `rgba(${v},${v},${v + 0},.35)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 16; i++) { const x = 60 + r() * 392, y = 60 + r() * 392, q = 30 + r() * 30, v = g.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, i % 2 ? 'rgba(196,200,222,.35)' : 'rgba(255,255,255,.5)'); v.addColorStop(1, 'rgba(230,230,240,0)'); g.fillStyle = v; g.fillRect(x - q, y - q, q * 2, q * 2); }
  return tile(c);
}
function grassTexture() {
  const c = canvas(512, 512), g = c.getContext('2d'), r = K3.rng(37); g.fillStyle = '#f0f3ea'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, h = 7 + r() * 11; g.strokeStyle = r() > .5 ? 'rgba(255,255,225,.55)' : 'rgba(150,190,150,.38)'; g.lineWidth = 1.5 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 4 - 2, y - h * .6, x + r() * 9 - 4.5, y - h); g.stroke(); }
  return tile(c);
}
/* phản chiếu trời trên kính; góc (0,0) để trắng cho các khối không cần vân */
function glassTexture() {
  const c = canvas(128, 128), g = c.getContext('2d'); g.fillStyle = '#e9eff6'; g.fillRect(0, 0, 128, 128); const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#eef3f9'); q.addColorStop(1, '#d5deec'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,.95)'; for (const [x, w] of [[26, 24], [62, 8]]) { g.beginPath(); g.moveTo(x + 46, 0); g.lineTo(x + 46 + w, 0); g.lineTo(x + w - 14, 128); g.lineTo(x - 14, 128); g.fill(); } g.fillStyle = '#fff'; g.fillRect(0, 118, 12, 10);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
K3.softTexture = () => { if (K3._soft) return K3._soft; const c = canvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 63); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(.7, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return K3._soft = new T.CanvasTexture(c); };
/* vật đứng chắn giữa camera và người chơi sẽ tan thành chấm li ti, không che màn hình nữa */
K3.eye = { me: { value: new T.Vector3(0, 1, 0) }, on: { value: 1 }, top: { value: 6 } };
const FADE_V = '\n#ifdef KFADE\nvarying vec3 kw;\n#endif\n', DITHER = 'float kd(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const fade = (m, extra) => { m.onBeforeCompile = s => { s.uniforms.kme = K3.eye.me; s.uniforms.kon = K3.eye.on; s.uniforms.ktop = K3.eye.top; extra?.(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kw;').replace('#include <project_vertex>', '#include <project_vertex>\nkw = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 kw;uniform vec3 kme;uniform float kon,ktop;' + DITHER).replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 a = kme.xz - cameraPosition.xz, b = kw.xz - cameraPosition.xz; float l = max(dot(a, a), .01), t = dot(b, a) / l; if (kon > .5 && kw.y > .3 && kw.y < ktop && t > -.1 && t < .88) { float k = smoothstep(.3, .62, length(b - a * t) + max(0., t - .74) * 3.); if (k * 1.02 < kd(gl_FragCoord.xy) + .02) discard; } }'); }; return m; };
K3.wind = { value: 0 }; K3.rim = { value: new T.Color('#4a3f30') }; K3.glow = { value: new T.Color(0, 0, 0) }; /* đêm: mặt và áo nhân vật vẫn sáng rõ */
K3.makeMaterials = () => {
  const soft = ramp([165, 215, 255, 255]), hard = ramp([140, 255, 255]);
  const m = K3.mat = {
    solid: fade(new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, map: washTexture() })),
    wall: new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, map: wallTexture() }),
    road: new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, map: roadTexture() }),
    grass: new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, map: grassTexture() }),
    decal: new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    ao: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    water: new T.ShaderMaterial({ uniforms: { t: K3.wind, k: K3.waterK = { value: new T.Color('#fff') }, sky: K3.waterSky = { value: new T.Color('#d9f4ff') } }, vertexShader: 'attribute vec3 color;varying vec3 c;varying vec3 w;void main(){c=color;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 c;varying vec3 w;uniform float t;uniform vec3 k,sky;
void main(){vec2 p=w.xz*1.7;float a=sin(p.x*1.3+t*.9+sin(p.y*1.1+t*.6)*1.4),b=sin(p.y*1.7-t*.7+sin(p.x*.8-t*.5)*1.6),r=a*b;vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),2.);
vec3 o=mix(c*k,sky,clamp(f*.75+.08,0.,.85));o+=smoothstep(.62,.72,r)*.28*k;o-=smoothstep(.55,.9,-r)*.07;gl_FragColor=vec4(o,1.);
#include <colorspace_fragment>
}` }),
    /* mặt hồ trong: nhìn thấy cảnh soi ngược bên dưới */
    pool: new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: K3.wind, k: K3.waterK, sky: K3.waterSky }, vertexShader: 'attribute vec3 color;varying vec3 c;varying vec3 w;void main(){c=color;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 c;varying vec3 w;uniform float t;uniform vec3 k,sky;
void main(){vec2 p=w.xz*1.5;float d=length(cameraPosition-w),a=sin(p.x*1.3+t*.8+sin(p.y*1.1+t*.6)*1.4),b=sin(p.y*1.7-t*.7+sin(p.x*.8-t*.5)*1.6),r=a*b;vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.);
vec3 o=mix(c*k,sky,clamp(f*.6,0.,.7));float n=1.-smoothstep(16.,60.,d);o+=(smoothstep(.66,.76,r)*.3*k-smoothstep(.6,.9,-r)*.05)*n;float g=smoothstep(.6,.8,sin(w.z*.9+sin(w.x*.12+t*.3)*2.+t*.5))*(1.-n)*.10;o+=g;gl_FragColor=vec4(o,mix(.8,.4,f)+smoothstep(.66,.76,r)*.3*n);
#include <colorspace_fragment>
}` }),
    pave: new T.MeshToonMaterial({ vertexColors: true, gradientMap: soft, map: paveTexture() }),
    leaf: new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp([120, 185, 235, 255]), map: leafTexture(), alphaTest: .5, side: T.DoubleSide }),
    glass: new T.MeshBasicMaterial({ vertexColors: true, map: glassTexture() }),
    clear: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .2, depthWrite: false }),
    sign: new T.MeshBasicMaterial({ map: null }),
    halo: new T.MeshBasicMaterial({ map: K3.softTexture(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    night: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    glow: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    line: new T.LineBasicMaterial({ color: '#4a4478', transparent: true, opacity: .5, depthWrite: false }),
    wire: new T.LineBasicMaterial({ color: '#2a2d48' }),
    skin: new T.MeshToonMaterial({ vertexColors: true, gradientMap: hard }),
  };
  /* gió làm tán cây đung đưa, tính trên GPU */
  m.leaf.onBeforeCompile = s => { s.uniforms.wind = K3.wind; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DITHER).replace('#include <alphatest_fragment>', 'if (smoothstep(1.6, 4.6, length(vViewPosition)) * 1.02 < kd(gl_FragCoord.xy)) discard;\n#include <alphatest_fragment>'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float k = smoothstep(.6, 3.2, position.y); transformed.x += (sin(wind * 1.3 + position.x * .5 + position.z * .4) * .1 + sin(wind * 3.1 + position.y * 2.3 + position.x * 3.) * .035) * k; transformed.y += sin(wind * 1.9 + position.z * 1.7) * .03 * k; }'); };
  m.line.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float kz;').replace('#include <project_vertex>', '#include <project_vertex>\nkz = -mvPosition.z; gl_Position.z -= .0004 * gl_Position.w;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float kz;').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1. - smoothstep(14., 48., kz);\n#include <opaque_fragment>'); };
  /* cờ, rèm noren: đỉnh nào có normal.y > 0 thì bay theo gió */
  m.sign.onBeforeCompile = s => { s.uniforms.wind = K3.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float k = max(0., normal.y); transformed += vec3(sin(wind * 2.1 + position.z * 1.9 + position.x) * .11, abs(sin(wind * 2.1 + position.z * 1.9 + position.x)) * .025, sin(wind * 1.7 + position.x * 2.3 + position.z) * .1) * k; }'); };
  m.outline = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, color: '#5a4a66' });
  m.outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
    vec4 mvPosition = modelViewMatrix * vec4(transformed,1.0);
    vec3 nv = normalize(normalMatrix * normal);
    mvPosition.xyz += nv * clamp(-mvPosition.z*0.0016, 0.0028, 0.012);
    gl_Position = projectionMatrix * mvPosition;`); };
  return m;
};

/* ---------- bảng chữ (atlas) cho biển hiệu ---------- */
class Atlas {
  constructor(size = 2048) { this.size = size; this.c = canvas(size, size); this.g = this.c.getContext('2d'); this.y = 0; this.rows = [];
    this.tex = new T.CanvasTexture(this.c); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 8; this.cache = new Map(); }
  add(key, w, h, draw) {
    if (this.cache.has(key)) return this.cache.get(key);
    w = Math.round(w); h = Math.round(h);
    /* xếp vào hàng có chiều cao vừa nhất, không có thì mở hàng mới */ let L = null; for (const q of this.rows) if (q.h >= h && q.h <= h * 1.3 && q.x + w <= this.size && (!L || q.h < L.h)) L = q;
    if (!L && this.y + h > this.size) { for (const q of this.rows) if (q.h >= h && q.x + w <= this.size && (!L || q.h < L.h)) L = q; if (!L) { console.warn('atlas full', key); return { u0: 0, v0: 0, u1: .01, v1: .01 }; } }
    if (!L) { this.rows.push(L = { x: 0, y: this.y, h }); this.y += h + 4; }
    const g = this.g; g.save(); g.translate(L.x, L.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    const s = this.size, r = { u0: (L.x + 1) / s, u1: (L.x + w - 1) / s, v1: 1 - (L.y + 1) / s, v0: 1 - (L.y + h - 1) / s };
    L.x += w + 4; this.cache.set(key, r); this.tex.needsUpdate = true; return r;
  }
}
K3.Atlas = Atlas;
const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP",sans-serif';
K3.FONT = FONT;
/* vẽ biển: {t:chữ, sub, bg, fg, v:dọc, icon} */
K3.drawSign = o => (g, w, h) => {
  g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h);
  if (o.band) { const n = o.band.length, bh = h * .13; o.band.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h - bh * (n - i), w, bh); }); }
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.max(4, h * .04); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth); }
  g.fillStyle = o.fg || '#222'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.v) {
    const ch = [...o.t], s = Math.min(w * .74, h * .9 / ch.length); g.font = `900 ${s}px ${FONT}`;
    ch.forEach((c, i) => { const y = h / 2 + (i - (ch.length - 1) / 2) * (h * .92 / ch.length); if (c === 'ー') { g.save(); g.translate(w / 2, y); g.rotate(Math.PI / 2); g.fillText(c, 0, 0); g.restore(); } else g.fillText(c, w / 2, y); });
  } else {
    const usable = h - (o.band ? h * .13 * o.band.length : 0), lines = o.t.split('\n'), n = lines.length + (o.sub ? .6 : 0);
    let s = usable * .74 / n; g.font = `900 ${s}px ${FONT}`;
    const mw = Math.max(...lines.map(l => g.measureText(l).width)); if (mw > w * .9) s *= w * .9 / mw; g.font = `900 ${s}px ${FONT}`;
    const lh = usable / (n + .15), y0 = usable / 2 - (n - 1) * lh / 2 - (o.sub ? lh * .02 : 0);
    lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
    if (o.sub) { let q = usable * .2; g.font = `700 ${q}px ${FONT}`; const m = g.measureText(o.sub).width; if (m > w * .9) g.font = `700 ${q * w * .9 / m}px ${FONT}`; g.fillText(o.sub, w / 2, y0 + (lines.length - .12) * lh); }
  }
};

/* ---------- Kit: gom hình ---------- */
const V = new T.Vector3(), N = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), C1 = new T.Color();
const FLAT = { pave: 2.4, road: 7, grass: 5 };
class Kit {
  constructor(atlas) { this.atlas = atlas; this.m = new T.Matrix4(); this.L = {}; this.lines = []; this.wires = []; this.colliders = []; this.props = []; this.things = []; this.out = new T.Group(); this.r = K3.rng(42); }
  layer(n) { return this.L[n] || (this.L[n] = { p: [], n: [], c: [], u: [], i: [] }); }
  /* đặt gốc tọa độ cục bộ; mặt tiền công trình hướng +z */
  at(x, y, z, ry = 0) { this.flush(); this.m.makeRotationY(ry).setPosition(x, y, z); this.ry = ry; return this; }
  /* đổi chỗ đặt mà không tách mesh: dùng cho nhiều món nhỏ trong cùng một phòng */
  to(x, y, z, ry = 0, sy = 1) { this.m.makeRotationY(ry).setPosition(x, y, z); if (sy !== 1) this.m.scale(new T.Vector3(1, sy, 1)); this.ry = ry; return this; }
  line(...p) { let a = null; for (const q of p) { V.set(q[0], q[1], q[2]).applyMatrix4(this.m); const b = [V.x, V.y, V.z]; if (a) this.lines.push(...a, ...b); a = b; } return this; }
  push(geo, color, o = {}, layer = 'solid') {
    const l = this.layer(layer), pos = geo.attributes.position, nor = geo.attributes.normal, base = l.p.length / 3;
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E); S.set(o.sx || 1, o.sy || 1, o.sz || 1);
    M.compose(V.set(o.x || 0, o.y || 0, o.z || 0), Q, S).premultiply(this.m);
    const nm = M.clone().invert().transpose(); let y0 = 1e9, y1 = -1e9;
    if (!o.flat) for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const c = col(color), c2 = o.c2 ? col(o.c2) : null;
    for (let i = 0; i < pos.count; i++) {
      V.fromBufferAttribute(pos, i); const t = o.flat ? 1 : (V.y - y0) / (y1 - y0 || 1); V.applyMatrix4(M); l.p.push(V.x, V.y, V.z);
      N.fromBufferAttribute(nor, i).transformDirection(nm); l.n.push(N.x, N.y, N.z);
      if (c2) C1.copy(c2).lerp(c, t); else C1.copy(c).multiplyScalar(o.flat ? 1 : .84 + .18 * t); l.c.push(C1.r, C1.g, C1.b);
      if (FLAT[layer]) l.u.push(V.x / FLAT[layer], V.z / FLAT[layer]);
      else if (layer === 'halo' || (layer === 'glass' && geo.type === 'PlaneGeometry')) l.u.push(geo.attributes.uv.getX(i), geo.attributes.uv.getY(i));
      else if (layer === 'wall' || (layer === 'solid' && geo === BOX)) { const q = layer === 'wall' ? 2.4 : 5; if (Math.abs(N.y) > .7) l.u.push(V.x / q, V.z / q); else l.u.push((Math.abs(N.x) > .7 ? V.z : V.x) / q, V.y / q); }
      else l.u.push(layer === 'glass' ? .03 : 0, layer === 'glass' ? .03 : 0);
    }
    const from = l.i.length; if (geo.index) for (const k of geo.index.array) l.i.push(base + k); else for (let k = 0; k < pos.count; k++) l.i.push(base + k);
    if (this.m.determinant() < 0) for (let i = from; i < l.i.length; i += 3) { const q = l.i[i]; l.i[i] = l.i[i + 1]; l.i[i + 1] = q; } // bản soi gương dưới nước
  }
  box(x, y, z, w, h, d, c, o = {}) {
    const oo = { ...o, x, y: y + h / 2, z, sx: w, sy: h, sz: d }; this.push(BOX, c, oo, o.layer);
    if (o.edge !== false && Math.max(w, h, d) > .45) {
      M.compose(V.set(x, y + h / 2, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(w, h, d)).premultiply(this.m);
      for (const [a, b] of BE) for (const k of [a, b]) { V.set((k & 1) - .5, ((k >> 1) & 1) - .5, ((k >> 2) & 1) - .5).applyMatrix4(M); this.lines.push(V.x, V.y, V.z); }
    }
    return this;
  }
  cyl(x, y, z, rt, rb, h, c, o = {}) { this.push(cylGeo(rt / rb, o.seg || 10), c, { ...o, x, y: y + h / 2, z, sx: rb, sy: h, sz: rb * (o.flatz || 1) }, o.layer); return this; }
  bar(a, b, r, c) { // thanh nối hai điểm
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q);
    this.push(cylGeo(1, 6), c, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, sx: r, sy: len, sz: r, rx: e.x, ry: e.y, rz: e.z, flat: true }); return this; }
  ball(x, y, z, r, c, o = {}) { this.push(SPH, c, { ...o, x, y, z, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }, o.layer); return this; }
  quad(layer, x, y, z, w, h, cTop, cBot, o = {}) { this.push(PLN, cTop, { ...o, x, y, z, sx: w, sy: h, c2: cBot || cTop }, layer); return this; }
  floor(x, y, z, w, d, c, layer = 'solid') { this.push(PLN, c, { x, y, z, sx: w, sy: d, rx: -Math.PI / 2, flat: true }, layer); return this; }
  sign(x, y, z, w, h, spec, o = {}) {
    const px = o.px || 90, fw = o.fw || w, sc = Math.min(1, 900 / (fw * px)), r = this.atlas.add(JSON.stringify(spec) + fw + h, fw * px * sc, h * px * sc, spec.draw || K3.drawSign(spec));
    const l = this.layer('sign'), sides = o.double ? [0, Math.PI] : [0];
    for (const s of sides) {
      const b = l.p.length / 3; M.compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, (o.ry || 0) + s, 0, 'YXZ')), S.set(1, 1, 1)).premultiply(this.m); E.order = 'XYZ';
      [[-.5, -.5, r.u0, r.v0], [.5, -.5, r.u1, r.v0], [.5, .5, r.u1, r.v1], [-.5, .5, r.u0, r.v1]].forEach(([a, bb, u, v]) => { V.set(a * w, bb * h, (o.off || .012) + (sides.length > 1 ? (o.thick || .06) : 0)).applyMatrix4(M); l.p.push(V.x, V.y, V.z); l.n.push(0, o.cloth === 'flag' ? (a * (s ? -1 : 1) > 0 ? 1 : 0) : o.cloth && bb < 0 ? 1 : 0, 1); l.c.push(1, 1, 1); l.u.push(u, v); });
      l.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    } return this;
  }
  /* tán cây kiểu anime: nhiều tấm lá nhỏ, pháp tuyến hình cầu nên đổ bóng mềm */
  foliage(x, y, z, blobs, colors, n = 26, size = 1.15) {
    const l = this.layer('leaf'), r = this.r, lo = Math.min(...blobs.map(b => b[1] - b[3])), hi = Math.max(...blobs.map(b => b[1] + b[3]));
    for (const [bx, by, bz, br] of blobs) for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), nx = Math.cos(a) * q, ny = u, nz = Math.sin(a) * q, rr = br * (.62 + r() * .44);
      const px = bx + nx * rr, py = by + ny * rr * .82, pz = bz + nz * rr, s = size * (.7 + r() * .6) * .5;
      E.set(r() * 1.6 - .8, r() * 6.28, r() * 6.28); Q.setFromEuler(E); const b = l.p.length / 3, k = (py - lo) / (hi - lo);
      C1.copy(col(colors[0])).lerp(col(colors[1]), Math.min(1, k * .8 + Math.max(0, (rr / br - .62) / .44) * .42)).multiplyScalar(.9 + r() * .13); if (r() > .7) C1.lerp(col(colors[2] || '#fff'), .28 * k + .06);
      N.set(px, (py - (lo + hi) / 2) * 1.3 + .4, pz).normalize().transformDirection(this.m);
      [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([a1, b1, uu, vv]) => { V.set(a1 * s, b1 * s, 0).applyQuaternion(Q); V.x += px + x; V.y += py + y; V.z += pz + z; V.applyMatrix4(this.m); l.p.push(V.x, V.y, V.z); l.n.push(N.x, N.y, N.z); l.c.push(C1.r, C1.g, C1.b); l.u.push(uu, vv); });
      l.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    } return this;
  }
  wire(a, b, sag = .7) { let p = null; for (let i = 0; i <= 10; i++) { const t = i / 10, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (p) this.wires.push(...p, ...q); p = q; } return this; }
  solid(x, z, w, d) { const c = Math.abs(Math.cos(this.ry || 0)) > .5; V.set(x, 0, z).applyMatrix4(this.m); const W = c ? w : d, D = c ? d : w; this.colliders.push([V.x - W / 2, V.z - D / 2, V.x + W / 2, V.z + D / 2]); return this; }
  /* vật nhỏ như cây, cột, ghế: chỉ chặn bước chân, không làm camera giật lại gần */
  prop(x, z, w, d = w, ry = 0) { const c = Math.abs(Math.cos((this.ry || 0) + ry)) > .5; V.set(x, 0, z).applyMatrix4(this.m); const W = c ? w : d, D = c ? d : w; this.props.push([V.x - W / 2, V.z - D / 2, V.x + W / 2, V.z + D / 2]); return this; }
  /* vật chạm vào để học từ (nội dung ở words.js) */
  thing(id, x, y, z, w, h, d = w, ry = 0) { const c = Math.abs(Math.cos((this.ry || 0) + ry)) > .5; V.set(x, y, z).applyMatrix4(this.m); const W = c ? w : d, D = c ? d : w; this.things.push({ id, b: [V.x - W / 2, V.y, V.z - D / 2, V.x + W / 2, V.y + h, V.z + D / 2] }); return this; }
  flush() {
    for (const [name, l] of Object.entries(this.L)) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(l.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(l.u, 2)); g.setIndex(l.i);
      const m = new T.Mesh(g, K3.mat[name]); m.castShadow = name === 'solid' || name === 'leaf' || name === 'wall'; m.receiveShadow = ['solid', 'wall', 'pave', 'road', 'grass', 'decal'].includes(name); if (name === 'decal') m.renderOrder = 1; m.matrixAutoUpdate = false; if (name === 'night') { m.renderOrder = 2; m.userData.night = true; } if (name === 'clear' || name === 'glow' || name === 'halo') m.renderOrder = 3; if (name === 'pool') m.renderOrder = 1; this.out.add(m);
    }
    this.L = {};
    for (const [arr, mat] of [[this.lines, K3.mat.line], [this.wires, K3.mat.wire]]) if (arr.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const s = new T.LineSegments(g, mat); s.matrixAutoUpdate = false; s.userData.line = true; this.out.add(s); }
    this.lines = []; this.wires = []; return this.out;
  }
}
K3.Kit = Kit;
const BOX = new T.BoxGeometry(1, 1, 1), SPH = new T.SphereGeometry(1, 14, 10), PLN = new T.PlaneGeometry(1, 1), cyls = {};
const cylGeo = (k, seg) => { const id = k.toFixed(2) + '_' + seg; return cyls[id] || (cyls[id] = new T.CylinderGeometry(k, 1, 1, seg)); };
const BE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
})();
