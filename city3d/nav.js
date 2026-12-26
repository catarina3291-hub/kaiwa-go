/* KAIWA GO 3D · nav.js — bản đồ ô vuông và tự tìm đường vòng qua vật cản (A*).
   Chỉ nhận số liệu, không đụng tới giao diện, nên kiểm thử được riêng. */
(() => {
const K3 = window.K3 = window.K3 || {};
/* boxes: [[minX, minZ, maxX, maxZ, bán kính nới], …]; dots: [[x, z, bán kính], …] */
K3.Nav = class {
  constructor(bounds, boxes, dots, cell = .4) {
    const [x0, z0, x1, z1] = bounds; this.x0 = x0; this.z0 = z0; this.c = cell; this.w = Math.ceil((x1 - x0) / cell); this.h = Math.ceil((z1 - z0) / cell);
    const g = this.g = new Uint8Array(this.w * this.h), cl = (v, m) => Math.max(0, Math.min(m, v));
    for (const [a, b, c, d, r = .3] of boxes) { const i0 = cl(Math.ceil((a - r - x0) / cell - .5), this.w), i1 = cl(Math.floor((c + r - x0) / cell - .5), this.w - 1), j0 = cl(Math.ceil((b - r - z0) / cell - .5), this.h), j1 = cl(Math.floor((d + r - z0) / cell - .5), this.h - 1); for (let j = j0; j <= j1; j++) g.fill(1, j * this.w + i0, j * this.w + Math.max(i0, i1 + 1)); }
    for (const [x, z, r] of dots) { const n = Math.ceil(r / cell) + 1, ci = Math.floor((x - x0) / cell), cj = Math.floor((z - z0) / cell); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h && Math.hypot(this.px(i) - x, this.pz(j) - z) < r) g[j * this.w + i] = 1; }
  }
  px(i) { return this.x0 + (i + .5) * this.c; } pz(j) { return this.z0 + (j + .5) * this.c; }
  busy(x, z) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); return i < 0 || j < 0 || i >= this.w || j >= this.h || this.g[j * this.w + i] === 1; }
  /* ô trống gần nhất trong vòng max mét */
  free(x, z, max = 3) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); let best = -1, bd = 1e9; const n = Math.ceil(max / this.c); for (let r = 0; r <= n; r++) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= this.w || q >= this.h || this.g[q * this.w + p]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = q * this.w + p; } } if (best >= 0 && r * r >= bd) break; } return best; }
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.c * .4)); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (this.busy(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  /* trả về danh sách điểm {x, z} hoặc null nếu không có đường */
  path(ax, az, bx, bz) {
    const S = this.free(ax, az), E = this.free(bx, bz); if (S < 0 || E < 0) return null;
    const w = this.w, N = w * this.h, G = this.G || (this.G = new Float32Array(N)), P = this.P || (this.P = new Int32Array(N)); G.fill(1e9); P.fill(-1);
    const ex = E % w, ey = (E / w) | 0, H = k => { const a = Math.abs(k % w - ex), b = Math.abs(((k / w) | 0) - ey); return Math.max(a, b) + .4142 * Math.min(a, b); };
    const hk = [], hv = []; const put = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hv[p] <= v) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const take = () => { const r = hk[0], k = hk.pop(), v = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; } return r; };
    const done = new Uint8Array(N); G[S] = 0; put(S, H(S)); let ok = S === E;
    while (hk.length) { const k = take(); if (k === E) { ok = true; break; } if (done[k]) continue; done[k] = 1; const x = k % w, y = (k / w) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const p = x + a, q = y + b; if (p < 0 || q < 0 || p >= w || q >= this.h) continue; const n = q * w + p; if (this.g[n] || done[n] || (a && b && (this.g[y * w + p] || this.g[q * w + x]))) continue; const v = G[k] + (a && b ? 1.4142 : 1); if (v < G[n]) { G[n] = v; P[n] = k; put(n, v + H(n)); } } }
    if (!ok) return null; const raw = []; for (let k = E; k >= 0; k = P[k]) raw.push({ x: this.px(k % w), z: this.pz((k / w) | 0) }); raw.reverse(); if (!this.busy(bx, bz)) raw[raw.length - 1] = { x: bx, z: bz };
    /* kéo thẳng: bỏ điểm thừa khi nhìn thông */
    const out = []; let cur = this.busy(ax, az) ? raw[0] : { x: ax, z: az }, i = 0; if (cur === raw[0]) out.push(cur); while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !this.clear(cur.x, cur.z, raw[j].x, raw[j].z)) j--; cur = raw[j]; out.push(cur); i = j; } if (!out.length) out.push(raw[raw.length - 1]); return out;
  }
};
/* tia chạm vào hộp: trả khoảng cách hoặc Infinity */
K3.rayBox = (o, v, b, g = 0) => { let t0 = 0, t1 = Infinity; for (const [p, d, lo, hi] of [[o.x, v.x, b[0] - g, b[3] + g], [o.y, v.y, b[1] - g, b[4] + g], [o.z, v.z, b[2] - g, b[5] + g]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return Infinity; continue; } let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return Infinity; } return t0; };
/* tán cây: hình bầu dục nội tiếp hộp, để chạm khoảng trống cạnh tán không tính là chạm cây */
K3.rayBlob = (o, v, b) => { const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], r = [(b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2], p = [(o.x - c[0]) / r[0], (o.y - c[1]) / r[1], (o.z - c[2]) / r[2]], d = [v.x / r[0], v.y / r[1], v.z / r[2]], A = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, B = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], C = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - 1, D = B * B - A * C; if (D < 0) return Infinity; const t = (-B - Math.sqrt(D)) / A; return t > 0 ? t : C < 0 ? 0 : Infinity; };
})();
