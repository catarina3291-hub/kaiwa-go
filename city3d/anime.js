/* KAIWA GO 3D · anime.js — nhân vật anime mềm mại (thay nhân vật dựng bằng khối của people.js).
   Hình gốc: các mẫu VRoid Studio của pixiv, giấy phép CC0; đã ghép tóc, đổi màu, thêm trang phục và rút gọn cho điện thoại.
   Mỗi người gồm city3d/cast/<tên>.json (lưới, xương, biểu cảm) và <tên>.webp (ảnh màu).
   Chuyển động tính bằng mã: thở, dồn trọng tâm, chớp mắt, liếc, khẩu hình, tóc và váy có quán tính. */
(() => {
const T = window.THREE, K3 = window.K3, old = K3.person, H = Math.PI / 2, V4 = () => ({ x: 0, y: 0, z: 0, w: 0, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; } }), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x);
const NB = 20, IX = { hips: 0, spine: 1, chest: 2, upper: 3, neck: 4, head: 5, shL: 6, armL: 7, foreL: 8, handL: 9, shR: 10, armR: 11, foreR: 12, handR: 13, legL: 14, shinL: 15, footL: 16, legR: 17, shinR: 18, footR: 19 }, UP = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 0, 17, 18], NAMES = Object.keys(IX);

/* ---- tải: nhân vật gần người chơi trước, mỗi lúc tối đa 3 người ---- */
const queue = [], models = new Map(), texs = new Map(); let busy = 0;
const pump = () => { queue.sort((a, b) => a.o() - b.o()); while (busy < 3 && queue.length) { const q = queue.shift(); busy++; q.f().then(q.ok, q.no).finally(() => { busy--; pump(); }); } };
const line = (f, o) => new Promise((ok, no) => { queue.push({ f, o, ok, no }); Promise.resolve().then(pump); });
const twice = async f => { try { return await f(); } catch { await new Promise(r => setTimeout(r, 900)); return f(); } };
function parse(b) {
  const h = b.info, s = atob(b.mesh), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); const C = { i2: Int16Array, u2: Uint16Array, i1: Int8Array, u1: Uint8Array };
  const A = (k, t) => new C[t](u8.buffer, h[k][0], h[k][1]), pos = A('pos', 'i2'), nr = A('nr', 'i1'), uv = A('uv', 'u2'), bi = A('b', 'u1'), bw = A('w', 'u1'), mo = A('mo', 'i1');
  const at = (a, s, norm, from = 0, to = h.n) => new T.BufferAttribute(a.subarray(from * s, to * s), s, norm);
  const geo = (from, to, idx) => { const g = new T.BufferGeometry(), p = at(pos, 4, true, from, to); g.setAttribute('position', p); g.setAttribute('kp', p); g.setAttribute('normal', at(nr, 4, true, from, to)); g.setAttribute('uv', at(uv, 2, true, from, to)); g.setAttribute('bi', at(bi, 4, false, from, to)); g.setAttribute('bw', at(bw, 4, true, from, to)); g.setIndex(new T.BufferAttribute(from ? idx.map(i => i - from) : idx, 1)); return g; };
  const near = { body: geo(0, h.f, A('body1', 'u2')), face: geo(h.f, h.n, A('face1', 'u2')) }, far = { body: geo(0, h.f, A('body2', 'u2')), face: geo(h.f, h.n, A('face2', 'u2')) }, nf = h.n - h.f;
  for (let m = 0; m < 5; m++) { const a = new Int8Array(nf * 4); for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = mo[(i * 5 + m) * 4 + k]; const q = new T.BufferAttribute(a, 4, true); near.face.setAttribute('m' + m, q); far.face.setAttribute('m' + m, q); }
  return { h, near, far };
}
const model = (id, o) => { if (!models.has(id)) { const j = line(() => twice(async () => { const r = await fetch('city3d/cast/' + id + '.json'); if (!r.ok) throw Error(id); return parse(await r.json()); }), o); j.catch(() => models.delete(id)); models.set(id, j); } return models.get(id); };
const uses = new Map(), hold = k => uses.set(k, (uses.get(k) || 0) + 1), drop = (k, f) => { const n = (uses.get(k) || 1) - 1; uses.set(k, n); if (!n) f(); };
const texture = (id, o) => { if (!texs.has(id)) { const j = line(() => twice(() => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new T.CanvasTexture(im); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ok(t); }; im.onerror = no; im.src = 'city3d/cast/' + id + '.webp'; })), o); j.catch(() => texs.delete(id)); texs.set(id, j); } return texs.get(id); };

/* ---- chất liệu: tô bóng hai tông mềm, viền mảnh cùng màu, xương + tóc + váy tính trên GPU ---- */
let toon = null; const ramp = () => { if (toon) return toon; const d = new Uint8Array(32); for (let i = 0; i < 32; i++) d[i] = 176 + 79 * smooth(clamp((i / 31 - .36) / .2, 0, 1)); toon = new T.DataTexture(d, 32, 1, T.RedFormat); toon.minFilter = toon.magFilter = T.LinearFilter; toon.needsUpdate = true; return toon; };
const HEAD = `uniform mat4 rig[${NB}];uniform vec4 kh;uniform vec4 ks;uniform float kt;uniform vec4 kg;attribute vec4 kp;attribute vec4 bi;attribute vec4 bw;
#ifdef KFACE
uniform float mw[5];uniform float ms;uniform vec2 gz;attribute vec3 m0;attribute vec3 m1;attribute vec3 m2;attribute vec3 m3;attribute vec3 m4;
#endif
mat4 kskin(){return rig[int(bi.x+.5)]*bw.x+rig[int(bi.y+.5)]*bw.y+rig[int(bi.z+.5)]*bw.z+rig[int(bi.w+.5)]*bw.w;}
#ifndef KFACE
float kseat(){return kg.x*step(.004,kp.w)*(1.-step(abs(bi.x-5.),.1))*(1.-step(abs(bi.y-5.),.1)*step(.01,bw.y));}
vec3 klap(vec3 p,mat4 R){float d=max(0.,kg.y-p.y),r=length(vec2(p.x,p.z-kg.z))+1e-4,c=(p.z-kg.z)/r,s=p.x/r,f=smoothstep(-.45,.25,c),a=min(d,kg.w),o=max(0.,d-kg.w);
vec3 b=vec3(s*mix(.15,.165+.03*smoothstep(0.,.2,d),f),kg.y+mix(-.075,.012+.062*max(c,0.)-.085*pow(1.-max(c,0.),2.),f)-o*f,kg.z+mix(-min(d,.12)*max(-c,0.),a+max(c,0.)*.05*step(.0001,o)+.02,f));
return (R*vec4(mix(p,b,smoothstep(.0,.10,d)),1.)).xyz;}
#endif
vec3 kpos(mat4 S){vec3 p=kp.xyz*2.2;
#ifdef KFACE
p+=(m0*mw[0]+m1*mw[1]+m2*mw[2]+m3*mw[3]+m4*mw[4])*ms;p.xy+=gz*kp.w;return (S*vec4(p,1.)).xyz;
#else
vec3 q=(S*vec4(p,1.)).xyz;if(kseat()>.5)return klap(p,rig[0]);float s=kp.w,hr=(abs(bi.x-5.)<.1||(abs(bi.y-5.)<.1&&bw.y>.01))?1.:0.;
float a=p.x*21.+p.z*17.;vec4 u=mix(ks,kh,hr);float k=s*sqrt(s);
q+=vec3(u.x,u.y,u.z)*k+vec3(sin(kt*1.7+a+p.y*5.),0.,cos(kt*1.35+a*.7+p.y*4.))*k*u.w;return q;
#endif
}
`;
function mats(tex, U, face, sh) {
  const vert = (s, outline) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (face ? '#define KFACE\n' : '') + HEAD).replace('#include <beginnormal_vertex>', 'mat4 kS=kskin();vec3 objectNormal=mat3(kS)*normal;' + (face ? '' : 'if(kseat()>.5){float kf=smoothstep(-.02,.1,kp.z*2.2-kg.z);objectNormal=normalize(vec3(objectNormal.x,max(.2,objectNormal.z)*kf+.1,objectNormal.z*.35));}')).replace('#include <begin_vertex>', (outline ? 'mat4 kS=kskin();' : '') + 'vec3 transformed=kpos(kS);'); if (outline) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xyz+=normalize(normalMatrix*mat3(kS)*normal)*clamp(-mvPosition.z*.0012,.0015,.008);mvPosition.z-=.0016;gl_Position=projectionMatrix*mvPosition;'); };
  const m = new T.MeshToonMaterial({ map: tex, gradientMap: ramp(), alphaTest: .42, side: T.DoubleSide }); m.alphaToCoverage = true; m.shadowSide = T.DoubleSide;
  m.customProgramCacheKey = () => 'anime' + (face ? 'F' : 'B');
  m.onBeforeCompile = s => { vert(s); s.uniforms.rim = K3.rim; s.uniforms.glow = K3.glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rim;uniform vec3 glow;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (face ? '' : '')).replace('#include <opaque_fragment>', (face ? 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*(dot(outgoingLight,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02)),.35);\n' : 'outgoingLight+=rim*diffuseColor.rgb*smoothstep(.6,.86,1.-abs(dot(normalize(normal),normalize(vViewPosition))));\n') + 'outgoingLight=max(outgoingLight,mix(outgoingLight,diffuseColor.rgb*glow,.72)*step(.01,glow.r));\n#include <opaque_fragment>'); };
  if (face) return [m]; const l = new T.MeshBasicMaterial({ map: tex, color: '#8f7086', side: T.BackSide, alphaTest: .42 }); l.customProgramCacheKey = () => 'animeL'; l.onBeforeCompile = s => vert(s, true); return [m, l];
}
const blobG = new T.PlaneGeometry(.95, .95); let blobM = null; const blobMat = () => { if (blobM) return blobM; const c = K3.canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(38,26,92,.5)'); q.addColorStop(.5, 'rgba(38,26,92,.28)'); q.addColorStop(1, 'rgba(38,26,92,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return blobM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); };

/* lò xo: đuổi theo đích có đà, hơi vượt rồi về, cho cảm giác mềm */
const spring = (f, d) => { let x = 0, v = 0; return (to, dt) => { const n = dt > .034 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { v += ((to - x) * f * f - v * 2 * d * f) * h; x += v * h; } return x; }; };
const noise = (t, s) => Math.sin(t * .71 + s) * .5 + Math.sin(t * 1.13 + s * 2.3) * .3 + Math.sin(t * 1.93 + s * 4.1) * .2;

K3.person = o => {
  if (!o.model) return old(o);
  const root = new T.Group(), J = {}, rig = new Float32Array(NB * 16), lod = o.lod && o.lod < .8, sd = Math.random() * 20;
  NAMES.forEach((k, i) => { const j = new T.Object3D(); if (k !== 'hips') j.rotation.order = 'XYZ'; J[k] = j; j.userData.m = new T.Matrix4(); });
  const U = { rig: { value: rig }, kh: { value: V4() }, ks: { value: V4() }, kt: { value: sd }, mw: { value: [0, 0, 0, 0, 0] }, kg: { value: V4() }, ms: { value: 0 }, gz: { value: new T.Vector2() } };
  const blob = new T.Mesh(blobG, blobMat()); blob.rotation.x = -H; blob.position.y = .012; blob.matrixAutoUpdate = false; blob.renderOrder = 1; root.add(blob);
  let rest = null, parts = null, geos = null, fall = null, dead = false, hipY = .95, leg = .4, shin = .4, S = 1, showLine = true, M = [];
  const kids = [];
  const a = { root, J, o, speed: 0, phase: sd, talking: false, mood: 'open', gesture: null, gt: 0, look: 0, lookT: 0, lookP: 0, idle: o.idle || 'stand', id: sd, ready: false, headY: 1.42,
    outline(v) { showLine = v; if (fall) fall.outline(v); else if (parts) { parts[1].visible = v; const g = v && !lod ? geos.near : geos.far; if (parts[0].geometry !== g.body) { parts[0].geometry = parts[1].geometry = g.body; parts[2].geometry = g.face; } } }, shadow() {}, get tex() { return null; },
    do(g, long) { a.gesture = g; a.gt = 0; a.long = long; if (fall) fall.do(g, long); }, dispose() { if (dead) return; dead = true; if (fall) fall.dispose(); M.forEach(m => m.dispose()); if (!a._l) return; const t = o.skinTex || o.model;
      drop('m' + o.model, () => { const j = models.get(o.model); models.delete(o.model); j?.then(d => { for (const q of [d.near, d.far]) { q.body.dispose(); q.face.dispose(); } }, () => {}); }); drop('t' + t, () => { const j = texs.get(t); texs.delete(t); j?.then(x => x.dispose(), () => {}); }); } };
  const far = () => { const c = a.near ? a.near() : 50; return c + (lod ? 40 : 0); };
  a.load = () => { if (a._l) return a._l; hold('m' + o.model); hold('t' + (o.skinTex || o.model)); return a._l = Promise.all([model(o.model, far), texture(o.skinTex || o.model, far)]).then(([md, tx]) => {
    if (dead) return; geos = md; const g = lod ? md.far : md.near; rest = md.h.rest; hipY = rest[0][1]; leg = rest[14][1] - rest[15][1]; shin = rest[15][1] - rest[16][1]; U.ms.value = md.h.ms; const tall = md.h.top; S = (o.tall || (o.male ? 1.7 : 1.58)) / tall; a.headY = (rest[5][1] + .07 - (a.idle === 'sit' ? hipY - (o.seat || .46) / S - .07 : 0)) * S; root.scale.setScalar(S);
    const [mb, ml] = mats(tx, U, false), [mf] = mats(tx, U, true); M = [mb, ml, mf]; parts = [new T.Mesh(g.body, mb), new T.Mesh(g.body, ml), new T.Mesh(g.face, mf)]; for (const p of parts) { p.matrixAutoUpdate = false; p.frustumCulled = false; root.add(p); } a.ready = true; a.outline(showLine); a.update(.016, sd); a.sunShade(...sun);
  }).catch(e => { if (dead) return; console.warn('Dùng nhân vật dự phòng:', o.model, e?.message || e); fall = old(o.fallback || o); root.add(fall.root); fall.outline(showLine); a.fall = fall; }); };
  /* ---- xương ---- */
  const mt = new T.Matrix4(), OFF = [];
  function pose() {
    for (let i = 0; i < NB; i++) { const j = J[NAMES[i]], u = UP[i], r = rest[i], q = u < 0 ? [0, 0, 0] : rest[u]; if (i) j.position.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]); j.updateMatrix(); const m = j.userData.m; if (u < 0) m.copy(j.matrix); else m.multiplyMatrices(J[NAMES[u]].userData.m, j.matrix); const e = m.elements, k = i * 16; for (let c = 0; c < 12; c++) rig[k + c] = e[c]; rig[k + 12] = e[12] - (e[0] * r[0] + e[4] * r[1] + e[8] * r[2]); rig[k + 13] = e[13] - (e[1] * r[0] + e[5] * r[1] + e[9] * r[2]); rig[k + 14] = e[14] - (e[2] * r[0] + e[6] * r[1] + e[10] * r[2]); rig[k + 15] = 1; }
  }
  const cur = {}, go = (key, to, k) => { const c = cur[key] ?? to; return cur[key] = c + (to - c) * k; };
  const sSway = spring(7.5, .32), sTilt = spring(8.5, .34), sLook = spring(6.5, .85), sPitch = spring(7, .8), sRoll = spring(5.5, .7), sBodyY = spring(4.5, .9), sLean = spring(6.5, .75), sSkX = spring(8, .36), sSkZ = spring(9, .38);
  let yaw0 = null, blinkT = 1 + Math.random() * 3, blinkA = -1, gazeX = 0, gazeY = 0, gazeN = 0, gx = 0, gy = 0, mA = 0, mO = 0, smile = .25, joy = 0, joyT = 3 + Math.random() * 5, tk = 0, shift = 0, talkSide = 1, talkN = 0, gestR = 0, gestL = 0;
  a.update = (dt, t) => {
    if (fall) { fall.speed = a.speed; fall.talking = a.talking; fall.mood = a.mood; fall.lookT = a.lookT; fall.lookP = a.lookP; fall.update(dt, t); if (!fall.gesture) a.gesture = null; return; }
    if (a.gesture) a.gt += dt; if (!rest) { if (a.gt > 2.5) a.gesture = null; return; }
    dt = Math.min(dt, .1); U.kt.value = t + sd; const k = 1 - Math.exp(-dt * 9), kf = 1 - Math.exp(-dt * 16), v = a.speed / S, w = go('w', clamp(v / 1.1, 0, 1), k), run = go('run', v > 2.5 ? 1 : 0, k), still = 1 - w;
    a.phase += dt * (4.9 + v * 1.55 + run * 1.6); const p = a.phase, s = Math.sin(p), c = Math.cos(p), br = Math.sin(t * 1.75 + sd), br2 = Math.sin(t * 1.75 + sd - .7);
    /* dồn trọng tâm từ chân này sang chân kia, rất chậm */
    const sit = a.idle === 'sit', hip = a.idle === 'hip', cross = a.idle === 'cross', polite = a.idle === 'polite' || sit; shift = noise(t * .55, sd) * (polite ? .5 : 1); const wx = still * ((hip ? .022 : 0) + shift * .017), hz = still * ((hip ? -.05 : 0) - shift * .035);
    let G = a.gesture, q = a.gt, e = 0; const env = (inn, len, out) => smooth(clamp(q / inn, 0, 1)) * smooth(clamp((len - q) / out, 0, 1));
    /* cánh tay: [đưa trước, dang ra, xoay], khuỷu: [gập, gập vào trong], cổ tay */
    const kneeBend = still * .035 + run * .1; let aL = [.04 * still, .2 + br2 * .012, 0], aR = [.04 * still, .2 + br2 * .012, 0], fL = [.26, .0], fR = [.3, .0], hL = 0, hR = 0, shU = 0, lean = 0, bend = 0, hx = 0, hr = 0, hy = 0, jump = 0, twist = 0;
    if (sit) { aL = [-.5, .14, .42]; aR = [-.54, .14, .42]; fL = [.62, 0]; fR = [.66, 0]; hL = -.25; hR = -.25; } else if (polite) { aL = [-.2, .2, 1.2]; aR = [-.24, .2, 1.2]; fL = [.92, 0]; fR = [.98, 0]; hL = -.6; hR = -.5; } else if (cross) { aL = [-.42, .2, 1.32]; aR = [-.52, .2, 1.28]; fL = [1.72, 0]; fR = [1.62, 0]; } else if (hip) { aR = [.34, .72, 1.5]; fR = [1.62, 0]; hR = -.5; }
    aL = aL.map((x, i) => x * still + [s * (.42 + run * .32), .16 + run * .12, 0][i] * w); aR = aR.map((x, i) => x * still + [-s * (.42 + run * .32), .16 + run * .12, 0][i] * w); const sw = Math.sin(p - .55); fL = [fL[0] * still + (.24 + run * 1.1 - sw * .15) * w, fL[1] * still]; fR = [fR[0] * still + (.24 + run * 1.1 + sw * .15) * w, fR[1] * still];
    const mix = (A, B, e) => A.map((x, i) => x + (B[i] - x) * e);
    if (G === 'wave') { e = env(.35, 2.2, .45); aR = mix(aR, [-.3, .75 + Math.sin(q * 9.5) * .05, -.55], e); fR = mix(fR, [2.15, Math.sin(q * 9.5) * .3], e); hR = Math.sin(q * 9.5 - .7) * .3 * e; shU = .14 * e; hr = .13 * e; hy = -.06 * e; twist = -.08 * e; if (q > 2.2) a.gesture = null; }
    else if (G === 'bow') { e = smooth(clamp(q / .55, 0, 1)) * smooth(clamp((1.75 - q) / .6, 0, 1)); bend = .52 * e; hx = .2 * e; aL = mix(aL, [-.55, .12, .75], e); aR = mix(aR, [-.55, .12, .75], e); fL = mix(fL, [.6, 0], e); fR = mix(fR, [.6, 0], e); if (q > 1.75) a.gesture = null; }
    else if (G === 'cheer') { e = env(.18, 1.6, .35); const b = Math.abs(Math.sin(q * 6.2)); jump = b * .1 * e; aL = mix(aL, [-.3, 2.35 + b * .15, 0], e); aR = mix(aR, [-.3, 2.35 + b * .15, 0], e); fL = mix(fL, [.35, -.35], e); fR = mix(fR, [.35, -.35], e); hx = -.12 * e; joyT = -.6; if (q > 1.6) a.gesture = null; }
    else if (G === 'stretch') { e = env(.8, 2.8, .8); aL = mix(aL, [-.2, 2.75, 0], e); aR = mix(aR, [-.2, 2.75, 0], e); fL = mix(fL, [.35, .5], e); fR = mix(fR, [.35, .5], e); hx = -.16 * e; bend = -.09 * e; shU = .2 * e; if (q > 2.8) a.gesture = null; }
    else if (G === 'look') { e = env(.5, 3.2, .6); hy = Math.sin(q * 1.9) * .55 * e; hr = Math.sin(q * 1.9 + .6) * .07 * e; if (q > 3.2) a.gesture = null; }
    else if (G === 'nod') { e = env(.12, 1.15, .25); hx = (.5 - .5 * Math.cos(q * 11)) * .2 * e; if (q > 1.15) a.gesture = null; }
    else if (G === 'think') { const L = a.long || 30; e = env(.5, L, .5); aR = mix(aR, [-.78, .1, .5], e); fR = mix(fR, [2.2, 0], e); hR = -.3 * e; aL = mix(aL, [-.4, .16, 1.25], e); fL = mix(fL, [1.62, 0], e); hr = (-.13 + Math.sin(t * .9) * .02) * e; hy = .12 * e; hx = -.05 * e; if (q > L) a.gesture = null; }
    /* nói: tay minh họa đổi bên, gật nhẹ theo nhịp */
    tk += ((a.talking && !G ? 1 : 0) - tk) * k; if (a.talking && t > talkN) { talkN = t + 1.1 + Math.random() * 1.5; const r = Math.random(); gestR = r < .62 ? .55 + Math.random() * .45 : .12; gestL = r > .45 ? .5 + Math.random() * .5 : .08; if (still < .5) gestR = gestL = 0; }
    const gR = go('gR', a.talking ? gestR : 0, 1 - Math.exp(-dt * 4.2)) * (G ? 0 : 1), gL = go('gL', a.talking ? gestL : 0, 1 - Math.exp(-dt * 4.2)) * (G ? 0 : 1), ta = t * 3.1; aR = mix(aR, [-.42 + Math.sin(ta) * .07, .26 + Math.sin(ta * .7) * .05, .12 + Math.sin(ta * .9) * .2], gR); fR = mix(fR, [1.42 + Math.sin(ta * 1.3) * .17, 0], gR); hR += Math.sin(ta * 1.3 - .8) * .16 * gR; aL = mix(aL, [-.38 + Math.sin(ta + 2) * .07, .26 + Math.sin(ta * .8 + 1) * .05, .12 + Math.sin(ta + 1) * .2], gL); fL = mix(fL, [1.34 + Math.sin(ta * 1.2 + 1.4) * .17, 0], gL); hL += Math.sin(ta * 1.2 + .6) * .16 * gL; hx += tk * (Math.sin(t * 5.1) * .022 + Math.sin(t * 2.3 + 1) * .03); hr += tk * Math.sin(t * 1.7 + sd) * .05;
    /* nghe hoặc đứng không: nghiêng đầu dễ thương */
    hr += still * (1 - tk) * noise(t * .5, sd + 5) * .065; hy += still * noise(t * .42, sd + 9) * .05; hx += br * .008;
    /* quay đầu, mắt đi trước, cổ và thân theo sau */
    const want = clamp(a.lookT * .92, -1.05, 1.05); a.look = sLook(want, dt); const pit = sPitch(a.lookP + hx, dt), rol = sRoll(hr, dt), yawAll = a.look + go('hy', hy, k), body = sBodyY(yawAll * .24 + twist, dt);
    if (t > gazeN) { gazeN = t + .7 + Math.random() * 2.4; gazeX = Math.random() < .55 ? 0 : (Math.random() - .5) * .9; gazeY = Math.random() < .6 ? 0 : (Math.random() - .5) * .6; } gx += (clamp((want - a.look) * 1.6 + gazeX * .5 + (G === 'think' ? .7 : 0), -1, 1) - gx) * kf; gy += (clamp(gazeY * .5 + (G === 'think' ? .7 : 0), -1, 1) - gy) * kf; U.gz.value.set(gx * .0042, gy * .0028);
    /* thân */
    const drop = still * .006 + w * .012 + run * .03 - jump, bounce = w * (Math.cos(p * 2) * (.011 + run * .016)); J.hips.position.set(rest[0][0] + wx + w * s * .008, hipY - drop + bounce, rest[0][2] - bend * .1); J.hips.rotation.set(go('hipx', bend * .55 + w * .02 + run * .06, k), s * w * .09, hz + w * c * .03);
    const ln = sLean(bend * .2 + w * .025 + run * .07, dt); J.spine.rotation.set(ln - br * .006, body * .3 - s * w * .07, -hz * .55 - w * c * .02); J.chest.rotation.set(ln * .8 + br * .012 - .02, body * .35 - s * w * .07, -hz * .45); J.upper.rotation.set(ln * .4 - br * .016, body * .35 - s * w * .05, 0);
    J.neck.rotation.set(pit * .35 - run * .06 + .03, (yawAll - body) * .4, rol * .4); J.head.rotation.set(pit * .65 - ln * .5 - .03, (yawAll - body) * .6, rol * .6 + shift * still * .012); J.head.scale.setScalar((o.male ? 1.12 : 1.16) * (o.headK || 1));
    /* chân: bước có nhấc gối, đặt gót */
    const amp = .4 + run * .34, st = drop > 0 ? Math.acos(clamp(1 - Math.max(0, drop - bounce * .5) / (leg + shin), .8, 1)) : 0;
    for (const [n, sg, ph] of [['L', 1, 0], ['R', -1, Math.PI]]) { const sn = Math.sin(p + ph), cs = Math.cos(p + ph), kn = Math.max(0, cs) ** 1.4; J['leg' + n].rotation.set(-J.hips.rotation.x * .9 - sn * amp * w - kn * w * (.18 + run * .35) - st - kneeBend * .4, 0, still * (-hz - wx / (leg + shin) * .9 + sg * .02) - w * J.hips.rotation.z); J['shin' + n].rotation.x = kn * w * (.95 + run * .75) + st * 2 + kneeBend * .8; J['foot' + n].rotation.set(clamp(w * (sn * .1 + Math.max(0, -sn) * .22) - kn * w * .12 - st - kneeBend * .4, -.5, .6), 0, still * hz * .6); }
    /* ngồi ghế: hạ hông, đùi đưa ngang, cẳng chân buông thẳng */
    U.kg.value.set(sit && !o.male ? 1 : 0, hipY, rest[0][2], leg - .03);
    if (sit) { const y = (o.seat || .46) / S + .07; J.hips.position.y = y + br * .002; J.hips.rotation.x = bend * .3 - .04; for (const [n, sg] of [['L', 1], ['R', -1]]) { J['leg' + n].rotation.set(-1.5 - J.hips.rotation.x, 0, sg * .07); J['shin' + n].rotation.x = 1.5; J['foot' + n].rotation.set(0, 0, 0); } }
    /* tay */
    for (const [n, sg, A, F, h] of [['L', 1, aL, fL, hL], ['R', -1, aR, fR, hR]]) { const X = go('x' + n, A[0] - J.hips.rotation.x * .5, k), Z = go('z' + n, A[1], k), Y = go('y' + n, A[2], k), fx = go('f' + n, F[0], k), fz = go('g' + n, F[1], k), up = clamp((Z - 1.1) / 1.5, 0, 1); J['sh' + n].rotation.set(0, 0, sg * (go('su', shU, k) * .6 + up * .28 + br2 * .012 - .05)); J['arm' + n].rotation.set(X, 0, sg * (-H + Z)); J['fore' + n].rotation.set(Y, -sg * fx, -sg * fz); J['hand' + n].rotation.set(-Y * .35, -sg * .1, sg * (go('h' + n, h, kf) + .05)); }
    /* tóc và váy có quán tính */
    if (yaw0 === null) yaw0 = root.rotation.y; const yv = clamp(Math.atan2(Math.sin(root.rotation.y - yaw0), Math.cos(root.rotation.y - yaw0)) / Math.max(dt, .004), -7, 7); yaw0 = root.rotation.y; const hv = clamp((a.look - (a._pl ?? a.look)) / Math.max(dt, .004), -5, 5); a._pl = a.look;
    const sx = sSway(-(yv + hv * .8) * .02 - rol * .1 + Math.sin(t * .9 + sd) * .006, dt), sz = sTilt(-w * .035 - run * .09 + Math.cos(p * 2) * w * .016 - bend * .12 + pit * .05, dt), kx = sSkX(-yv * .022 + s * w * .02, dt), kz = sSkZ(-w * .025 - run * .06 + Math.cos(p * 2 + .6) * w * .014, dt);
    const ry = J.head.rotation.y + J.neck.rotation.y + body; U.kh.value.set(sx * Math.cos(ry), Math.abs(sz) * .25 + run * .03 + jump * .35, sz + bend * .3, .0045 + w * .003); U.ks.value.set(kx, Math.abs(kx) * .2 + jump * .5, kz, .0035);
    /* nét mặt */
    blinkT -= dt; if (blinkT < 0 && blinkA < 0) { blinkA = 0; blinkT = Math.random() < .16 ? .28 : 1.9 + Math.random() * 3.4; } let bl = 0; if (blinkA >= 0) { blinkA += dt; bl = blinkA < .07 ? blinkA / .07 : blinkA < .1 ? 1 : 1 - (blinkA - .1) / .12; if (blinkA > .22) { blinkA = -1; bl = 0; } }
    joyT -= dt; const happy = a.mood === 'happy' || G === 'cheer' || G === 'wave'; if (joyT < -1.5) joyT = happy ? 3.5 + Math.random() * 4 : 9 + Math.random() * 12; joy += ((joyT < 0 && (happy || !a.talking) && G !== 'think' ? 1 : 0) - joy) * k; smile += ((G === 'think' ? 0 : happy ? .85 : a.idle === 'cross' ? .25 : .5) * (1 - .5 * mA) - smile) * k;
    const op = a.talking ? clamp(.5 + Math.sin(t * 13.7 + sd) * .45 + Math.sin(t * 21.3) * .3, 0, 1) * (Math.sin(t * 2.9 + sd) > -.88 ? 1 : .1) : 0, rd = a.talking ? clamp(Math.sin(t * 6.1 + 1.3) * 1.2, 0, 1) : 0; mA += (op * (1 - rd * .7) * .72 - mA) * kf; mO += (op * rd * .7 - mO) * kf;
    const W = U.mw.value; W[0] = smooth(clamp(bl, 0, 1)) * (1 - joy); W[1] = joy; W[2] = mA; W[3] = mO; W[4] = smile * (1 - clamp(mA + mO, 0, .8)); pose();
  };
  let sun = [0, 1, 0]; a.sunShade = (dx, dz, len) => { sun = [dx, dz, len]; const c = Math.cos(-root.rotation.y), q = Math.sin(-root.rotation.y), x = dx * c + dz * q, z = -dx * q + dz * c, an = Math.atan2(x, z); blob.position.set(x * len * .42, .012, z * len * .42); blob.rotation.set(-H, 0, an); blob.scale.set(.85, 1 + len, 1); blob.updateMatrix(); if (fall) fall.sunShade(dx, dz, len); }; a.sunShade(0, 1, 0);
  Promise.resolve().then(a.load); return a;
};
})();
