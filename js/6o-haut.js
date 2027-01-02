'use strict';
/* Tiere aus einem Guss: Bär, Schaf, Schwein, Alligator und Hai bekommen eine durchgehende Haut statt einzelner Teile.
   HAUT[art] beschreibt den Körper in Ruhe (Maße des Leibs in Metern, Blick nach -Z, x > 0 wird gespiegelt). Daraus zieht hautNetz die Oberfläche (wie beim Eselhasen in 3c-hase.js).
   Die alten Gruppen (leib, hals, kopf, ob, un, schwanz …) bleiben als unsichtbare Steuerung erhalten und dienen als Knochen: Bewegungen also weiter in 3-figuren.js und 5l-tiere.js ändern, Aussehen hier.
   Ein Teil ist [Knochen, a, b, Radius a, Radius b, Weichheit, [flach x, y, z]]. Gebaut wird beim ersten Auftreten. */

const _hkegel = (x, y, z, T) => { const a = T[1], b = T[2], q = T[6]; let bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], m = 1; if (q) { bx /= q[0]; px /= q[0]; by /= q[1]; py /= q[1]; bz /= q[2]; pz /= q[2]; m = Math.min(q[0], q[1], q[2]); } const l = bx * bx + by * by + bz * bz, t = l ? clamp((px * bx + py * by + pz * bz) / l, 0, 1) : 0; return (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (T[3] + (T[4] - T[3]) * t)) * m; };
/* Form eines Netzes: teile, dazu wahlweise schnitt(x, y, z, d) = herausgenommenes und fein(x, y, z) = kleine Erhebungen */
function hautFeld(N) {
  const L = N.teile, wm = Math.max(...L.map(t => t[5])), mit = (x, y, z, K) => { const ax = Math.abs(x); let d = 9; for (const T of K) { const e = _hkegel(ax, y, z, T), k = T[5], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } if (N.fein && d > -0.09 && d < 0.09) d -= N.fein(ax, y, z); return N.schnitt ? N.schnitt(ax, y, z, d) : d; };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const T of L) for (const [p, r] of [[T[1], T[3]], [T[2], T[4]]]) for (let i = 0; i < 3; i++) { const q = r * (T[6] ? T[6][i] : 1) + 0.05; lo[i] = Math.min(lo[i], p[i] - q); hi[i] = Math.max(hi[i], p[i] + q); } return { L, wm, mit, lo, hi };
}
const _KANT = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function hautNetz(N, zelle) {
  const F = hautFeld(N), B = 4, mx = Math.ceil(F.hi[0] / zelle) + 1, x0 = -mx, y0 = Math.floor(F.lo[1] / zelle) - 1, z0 = Math.floor(F.lo[2] / zelle) - 1, nx = 2 * mx + 1, ny = Math.ceil(F.hi[1] / zelle) - y0 + 2, nz = Math.ceil(F.hi[2] / zelle) - z0 + 2, V = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k), idx = new Int32Array(nx * ny * nz).fill(-1), P = [], L = [], block = new Map(), R = B * zelle * 0.87 + zelle * 1.8;
  /* in Blöcken rechnen: weit weg von der Haut genügt ein Wert, nahe dabei zählen nur die Teile in der Umgebung */
  const kand = (i, j, k) => { const key = (i >> 2) + 64 * ((j >> 2) + 256 * (k >> 2)); let b = block.get(key); if (!b) { const x = (((i >> 2) + 0.5) * B) * zelle, y = (((j >> 2) + 0.5) * B + y0) * zelle, z = (((k >> 2) + 0.5) * B + z0) * zelle, D = F.L.map(T => _hkegel(x, y, z, T)), m = Math.min(...D); b = { m, K: F.L.filter((T, q) => D[q] < m + 2 * R + F.wm * 1.2) }; block.set(key, b); } return b; };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i <= mx; i++) { const b = kand(i, j, k), v = b.m > R + F.wm * 0.5 + 0.03 ? b.m : N.schnitt || b.m > -R - 0.03 ? F.mit(i * zelle, (j + y0) * zelle, (k + z0) * zelle, b.K) : b.m; V[I(mx + i, j, k)] = V[I(mx - i, j, k)] = v; }
  const feld = (x, y, z) => F.mit(x, y, z, kand(Math.min(mx, Math.round(Math.abs(x) / zelle)), clamp(Math.round(y / zelle) - y0, 0, ny - 1), clamp(Math.round(z / zelle) - z0, 0, nz - 1)).K);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, s = 0; const o = I(i, j, k), c = [V[o], V[o + 1], V[o + nx], V[o + nx + 1], V[o + nx * ny], V[o + nx * ny + 1], V[o + nx * ny + nx], V[o + nx * ny + nx + 1]]; for (let q = 0; q < 8; q++) if (c[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    for (const [a, b] of _KANT) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
    idx[o] = P.length / 3; P.push((i + x0 + sx / s) * zelle, (j + y0 + sy / s) * zelle, (k + z0 + sz / s) * zelle);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = I(i, j, k), v = V[o] < 0, X = 1, Y = nx, Z = nx * ny; for (const [d, a, b, c, e] of [[X, o - Y - Z, o - Z, o, o - Y], [Y, o - X - Z, o - X, o, o - Z], [Z, o - X - Y, o - Y, o, o - X]]) { if (v === V[o + d] < 0) continue; const q = [idx[a], idx[b], idx[c], idx[e]]; if (!v) q.reverse(); L.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const n = [], A = [], h = zelle * 0.35, g = (x, y, z) => { const a = feld(x + h, y, z) - feld(x - h, y, z), b = feld(x, y + h, z) - feld(x, y - h, z), c = feld(x, y, z + h) - feld(x, y, z - h), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * h)]; };
  for (let i = 0; i < P.length; i += 3) { const q = g(P[i], P[i + 1], P[i + 2]), d = clamp(feld(P[i], P[i + 1], P[i + 2]) / Math.max(0.3, q[3]), -zelle, zelle) * 0.9; for (let s = 0; s < 3; s++) P[i + s] -= q[s] * d; const e = g(P[i], P[i + 1], P[i + 2]); n.push(e[0], e[1], e[2]); /* Falten und Achseln liegen im Schatten */ let ao = 0; for (const t of [0.03, 0.08]) ao += clamp(feld(P[i] + e[0] * t, P[i + 1] + e[1] * t, P[i + 2] + e[2] * t) / t, 0, 1) * 0.5; A.push(ao); }
  return { P, N: n, L, A, feld, grad: g };
}
/* ein Punkt auf der Haut nahe (x, y, z) und die Richtung nach außen */
const _aufHaut = (M, x, y, z) => { let n; for (let i = 0; i < 14; i++) { n = M.grad(x, y, z); const d = (M.feld(x, y, z) / Math.max(0.4, n[3])) * 0.8; x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; } return { p: [x, y, z], n }; };
const _hautC = {}; const HAUT = {};
/* Farbwerte mischen, Farben einmal umrechnen */
const _hf = h => _hautC[h] || (_hautC[h] = new THREE.Color(h));
function hautForm(art, fi = 0) {
  const H = HAUT[art], key = H.farben ? fi % H.farben.length : 0; H.form = H.form || {}; if (H.form[key]) return H.form[key]; const klein = TOUCH.an;
  if (!H.netz) H.netz = [1, 2.1].map(f => H.netze.map(N => { const M = hautNetz(N, H.zelle * f * (klein ? 1.3 : 1)), T = { M, si: [], sw: [], b: [] }; for (let i = 0; i < M.P.length; i += 3) { const x = M.P[i], y = M.P[i + 1], z = M.P[i + 2], w = new Map(); for (const q of N.teile) { const k = Math.max(0, 1 - _hkegel(Math.abs(x), y, z, q) / (q[7] || H.fall)) ** 3; if (k <= 0) continue; let b = q[0]; if (x < 0 && b >= H.paar) b--; w.set(b, Math.max(w.get(b) || 0, k)); } const W = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = W.reduce((a, b) => a + b[1], 0); while (W.length < 4) W.push([0, 0]); for (const [b, k] of W) { T.si.push(b); T.sw.push(s ? k / s : 0); } if (!s) T.sw[T.sw.length - 4] = 1; T.b.push(W[0][0]); } return T; }));
  const Fa = H.farben ? H.farben[key] : null, c = new THREE.Color(), F = { key }, bau = (stufe) => {
    const T = { p: [], n: [], c: [], si: [], sw: [], l: [], ix: [] }; for (const { M, si, sw, b } of H.netz[stufe]) { const o = T.p.length / 3; for (let i = 0; i < M.P.length; i += 3) { const x = M.P[i], y = M.P[i + 1], z = M.P[i + 2], j = i / 3; H.ton(x, y, z, M.N[i], M.N[i + 1], M.N[i + 2], b[j], c, Fa); c.multiplyScalar(lerp(H.ao ?? 0.55, 1, M.A[j])); T.p.push(x, y, z); T.c.push(c.r, c.g, c.b); T.l.push(H.haar ? H.haar.l(x, y, z, b[j], M.N[i + 1]) : 0); } for (const k of ['n', 'si', 'sw']) for (const v of k === 'n' ? M.N : k === 'si' ? si : sw) T[k].push(v); for (const i of M.L) T.ix.push(i + o); }
    /* in der Ferne fehlen die Haare, dafür ist der Körper etwas dicker */ if (stufe && H.haar) for (let i = 0; i < T.l.length; i++) for (let s = 0; s < 3; s++) T.p[i * 3 + s] += T.n[i * 3 + s] * T.l[i] * 0.55;
    const uv = []; for (let i = 0; i < T.p.length; i += 3) uv.push(T.p[i + 2] * H.uv, (Math.atan2(T.p[i], T.p[i + 1] - H.my) * 0.3 + T.p[i + 1] * 0.2) * H.uv);
    /* Hartes: Krallen, Hufe, Zähne, Flossen. Jedes Stück hängt ganz an einem Knochen */
    const hart = (fn, Z) => { const K = {}, auf = (x, y, z, n = 0) => _aufHaut(H.netz[0][n].M, x, y, z); fn(b => K[b] || (K[b] = new Batch()), auf, Fa); for (const b in K) { const q = K[b], o = Z.p.length / 3; for (let i = 0; i < q.p.length; i++) { Z.p.push(q.p[i]); Z.n.push(q.n[i]); Z.c.push(q.c[i]); } for (let i = 0; i < q.p.length / 3; i++) { Z.si.push(+b, 0, 0, 0); Z.sw.push(1, 0, 0, 0); if (Z.l) Z.l.push(0); if (Z.ix) Z.ix.push(o + i); if (Z.uv) Z.uv.push(q.u[i * 2], q.u[i * 2 + 1]); } } return Z; };
    const geo = (T, uv) => { const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', T.p, 3], ['normal', T.n, 3], ['color', T.c, 3], ['skinWeight', T.sw, 4], ['uv', uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), m)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(T.si), 4)); if (T.ix) g.setIndex(T.ix); return g; };
    /* das Fell braucht nur die Haut, ohne Hartes */ if (!stufe && H.haar) { F.haut = geo(T, uv); F.haut.setAttribute('fl', new THREE.BufferAttribute(new Float32Array(T.l), 1)); }
    if (H.hart) hart(H.hart, Object.assign(T, { uv })); const g = geo(T, uv); if (!stufe && H.glanz) { const Z = hart(H.glanz, { p: [], n: [], c: [], si: [], sw: [], uv: [] }); F.augen = geo(Z, Z.uv); } return g;
  };
  F.g = bau(0); F.fern = bau(1); const t = H.tex ? H.tex() : TEX.fur; H.mat = H.mat || new THREE.MeshStandardMaterial({ ...t, vertexColors: true, roughness: H.rau ?? 0.9, normalScale: new THREE.Vector2(H.nz ?? 0.6, H.nz ?? 0.6) }); F.mat = H.mat;
  _hautAuge = _hautAuge || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }); return (H.form[key] = F);
}
let _hautAuge;
/* Fellschichten: erst gebaut, wenn ein Tier dieser Farbe zum ersten Mal nah ist */
function hautFell(H, F) {
  if (F.fell) return F.fell; const S = TOUCH.an ? Math.ceil(H.haar.n * 0.5) : H.haar.n, a = F.haut, n = a.attributes.position.count, m = a.index.count, g = new THREE.BufferGeometry(); for (const k in a.attributes) { const q = a.attributes[k], A = new q.array.constructor(q.array.length * S); for (let s = 0; s < S; s++) A.set(q.array, s * q.array.length); g.setAttribute(k, new THREE.BufferAttribute(A, q.itemSize)); }
  const L = new Float32Array(n * S), ix = []; for (let s = 0; s < S; s++) { L.fill((s + 1) / S, s * n, (s + 1) * n); for (let i = 0; i < m; i += 3) { const p = a.index.array[i], q = a.index.array[i + 1], r = a.index.array[i + 2], l = a.attributes.fl.array; if (l[p] + l[q] + l[r] < 0.004) continue; ix.push(p + s * n, q + s * n, r + s * n); } } g.setAttribute('sch', new THREE.BufferAttribute(L, 1)); g.setIndex(ix);
  if (!H.haarMat) { const q = H.haar; H.haarMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); H.haarMat.customProgramCacheKey = () => 'haut' + q.dicht + q.spitze; H.haarMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sch; attribute float fl; varying float vS; varying vec3 vO;').replace('#include <begin_vertex>', `vS=sch; vO=position; vec3 transformed=position+normal*fl*sch*${q.auf}+vec3(0.,${q.ab},${q.nach})*fl*sch*sch;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; varying vec3 vO; float hz(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }').replace('#include <color_fragment>', `#include <color_fragment>\n vec3 q=vO*${q.dicht}+sin(vO.yzx*71.)*1.3+sin(vO.zxy*43.)*1.7; vec3 zq=floor(q); float r1=hz(zq), r2=hz(zq+17.); vec3 f=fract(q)-.5-(vec3(r1,r2,hz(zq+5.))-.5)*.45; float hoch=.4+.6*r1; if(vS>hoch || length(f)>${q.dick}*(1.-vS/hoch*.6)) discard; diffuseColor.rgb*=mix(${q.grund},${q.ende},vS)*(.82+.36*r2); diffuseColor.rgb=mix(diffuseColor.rgb, vec3(${q.spitze}), smoothstep(.5,.95,vS)*step(.5,r2)*${q.anteil});`); }; }
  return (F.fell = g);
}
/* hängt die Haut an ein Tier. K = Knochen in der Reihenfolge, die HAUT[art] meint */
function hautAn(m, art, fi, K) {
  const H = HAUT[art], F = hautForm(art, fi); if (!H.inv) { m.root.updateMatrixWorld(true); H.inv = K.map(k => k.matrixWorld.clone().invert()); H.ruhe = m.leib.matrixWorld.clone(); }
  const sk = new THREE.Skeleton(K, H.inv), netz = (g, mat) => { const q = new THREE.SkinnedMesh(g, mat); q.bind(sk, H.ruhe); q.boundingSphere = new THREE.Sphere(V3(0, 0.6, 0), 3.2); q.castShadow = q.receiveShadow = true; m.root.add(q); return q; }, a = netz(F.g, F.mat), b = F.augen && netz(F.augen, _hautAuge); let f = null; if (b) b.castShadow = false; m.haut = sk;
  const pose = m.pose; m.pose = function (dt, v, o) { pose.call(this, dt, v, o); const c = MAIN.cam; if (!c) return; const e = this.root.position.distanceTo(c.position), d = e * (c.fov / 72); a.geometry = d < H.weit ? F.g : F.fern; if (b) b.visible = d < H.weit * 1.5; if (!H.haar) return; const nah = d < H.haar.weit * (TOUCH.an ? 0.6 : 1); if (nah && !f) { f = netz(hautFell(H, F), H.haarMat); f.castShadow = false; } if (f) f.visible = nah; };
  return m;
}
/* Vierbeiner: leere alte Teile, damit nur die Gruppen bleiben */
const _leerGeo = new THREE.BufferGeometry(); _leerGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)); _leerGeo.boundingSphere = new THREE.Sphere(V3(), 0.01);
const _leerTeile = { leib: _leerGeo, hals: _leerGeo, kopf: _leerGeo, vo: _leerGeo, ho: _leerGeo, un: _leerGeo, schwanz: _leerGeo };
const _vierHaut = (m, art, fi) => { for (const q of [m.leib.children[0], m.hals, m.kopf, m.schwanz, ...m.ob, ...m.un]) q.castShadow = q.receiveShadow = false; return hautAn(m, art, fi, [m.leib, m.hals, m.kopf, m.schwanz, ...m.ob, ...m.un]); };
/* Knochen der Vierbeiner; die vorderen und hinteren Beine zählen für x > 0 */
const _L = 0, _H = 1, _K = 2, _S = 3, _VO = 5, _HO = 7, _VU = 9, _HU = 11;
const _punkt = (b, p, r, w, q) => [b, p, p, r, r, w, q];
const _zehen = (b, x, y, z, n, br, r, w, l = 0.03) => Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2; return [b, [x + k * br, y, z + Math.abs(k) * 0.008], [x + k * br * 1.05, y * 0.85, z - l + Math.abs(k) * 0.01], r, r * 0.85, w]; });

/* ---------- Bär ---------- */
Object.assign(TIERE.baer, { tuch: [0, 0.0, -0.17, 0.212] });
HAUT.baer = {
  paar: 4, zelle: 0.024, fall: 0.11, weit: 26, uv: 1.6, my: 0.75, ao: 0.5,
  netze: [{ teile: [
    [_L, [0, 0.77, 0.66], [0, 0.79, 0.4], 0.31, 0.335, 0.12], _punkt(_L, [0, 0.76, 0.76], 0.25, 0.12), [_L, [0, 0.75, 0.36], [0, 0.74, -0.12], 0.355, 0.345, 0.12], [_L, [0, 0.77, -0.15], [0, 0.8, -0.5], 0.335, 0.285, 0.12], [_L, [0, 0.99, -0.3], [0, 1.0, -0.5], 0.17, 0.185, 0.16], [_L, [0, 0.74, -0.58], [0, 0.78, -0.7], 0.22, 0.19, 0.12],
    [_H, [0, 0.93, -0.6], [0, 0.965, -0.92], 0.235, 0.18, 0.12], [_H, [0, 0.8, -0.7], [0, 0.88, -0.95], 0.17, 0.14, 0.1],
    [_K, [0, 1.0, -1.03], [0, 0.995, -1.13], 0.158, 0.14, 0.08], [_K, [0.088, 0.925, -1.03], [0.06, 0.92, -1.13], 0.098, 0.072, 0.07], [_K, [0, 0.945, -1.16], [0, 0.915, -1.39], 0.086, 0.058, 0.07], [_K, [0, 0.895, -1.17], [0, 0.878, -1.35], 0.066, 0.04, 0.04], _punkt(_K, [0.055, 1.045, -1.2], 0.034, 0.05), _punkt(_K, [0, 0.928, -1.425], 0.034, 0.03, [1, 0.85, 0.8]), [_K, [0.126, 1.1, -1.03], [0.142, 1.145, -1.02], 0.046, 0.05, 0.035, [1, 1, 0.55]],
    [_VO, [0.16, 0.8, -0.5], [0.205, 0.6, -0.5], 0.185, 0.15, 0.1], [_VO, [0.205, 0.6, -0.5], [0.212, 0.35, -0.5], 0.142, 0.106, 0.06], [_VU, [0.212, 0.34, -0.5], [0.21, 0.1, -0.53], 0.104, 0.084, 0.05], [_VU, [0.21, 0.062, -0.54], [0.208, 0.052, -0.63], 0.086, 0.078, 0.05, [1, 0.72, 1]], ..._zehen(_VU, 0.208, 0.042, -0.685, 5, 0.036, 0.03, 0.022),
    [_HO, [0.15, 0.76, 0.58], [0.2, 0.56, 0.55], 0.225, 0.175, 0.1], [_HO, [0.2, 0.56, 0.55], [0.212, 0.35, 0.56], 0.16, 0.112, 0.07], [_HU, [0.212, 0.34, 0.57], [0.212, 0.1, 0.64], 0.108, 0.078, 0.05], [_HU, [0.212, 0.058, 0.67], [0.214, 0.052, 0.48], 0.07, 0.08, 0.05, [1, 0.75, 1]], ..._zehen(_HU, 0.214, 0.042, 0.42, 5, 0.034, 0.028, 0.022),
    [_S, [0, 0.9, 0.97], [0, 0.83, 1.05], 0.06, 0.045, 0.05]
  ] }],
  ton(x, y, z, nx, ny, nz, b, c) {
    const n = noise(x * 9 + 7, z * 7 + y * 6, 3) - 0.5, N = noise(x * 34 + 3, z * 30 + y * 26, 4) - 0.5; c.copy(_hf(0x64452d)); c.lerp(_hf(0x3c2518), smooth(0.62, 0.3, y + n * 0.15) * 0.9); if (b !== _K) c.lerp(_hf(0x947050), smooth(0.92, 1.16, y + n * 0.16) * 0.75 * smooth(0.5, -0.25, z)); if (b < 2) c.lerp(_hf(0x4a2e1c), smooth(0.2, -0.7, ny) * 0.6);
    if (b === _K) { const e = Math.hypot(Math.abs(x) - 0.068, y - 1.0, (z + 1.24) * 0.8), s = smooth(-1.14, -1.24, z); c.lerp(_hf(0x8a6038), 0.4); c.lerp(_hf(0xb08a5e), s * 0.85); c.lerp(_hf(0x3a2416), smooth(0.06, 0.025, e) * 0.75); c.lerp(_hf(0x1a110c), smooth(-1.405, -1.43, z) * smooth(0.9, 0.915, y)); c.lerp(_hf(0x2a1a12), smooth(0.012, 0.004, Math.abs(y - 0.893 - (z + 1.3) * -0.06)) * smooth(-1.17, -1.24, z) * 0.75); /* Maulspalte */ if (y > 1.09 && Math.abs(x) > 0.09) { c.copy(_hf(0x5a3a22)); c.lerp(_hf(0x2c1a12), smooth(-0.3, -0.8, nz) * 0.7); } }
    if (y < 0.03) c.lerp(_hf(0x17100c), 0.7); c.multiplyScalar(1 + n * 0.35 + N * 0.35);
  },
  haar: { n: 15, weit: 15, dicht: '170.', dick: '.72', auf: '.8', ab: '-.55', nach: '.55', grund: '.5', ende: '1.15', spitze: '.34,.24,.15', anteil: '.3', l(x, y, z, b, ny) { if (b === _K) { if (y > 1.09 && Math.abs(x) > 0.09) return 0.018; return 0.005 + 0.034 * smooth(-1.24, -1.02, z); } return (b > 7 ? 0.014 + 0.026 * smooth(0.08, 0.28, y) : 0.05) * (y < 0.055 ? 0.3 : 1) + (b === 0 && y > 0.95 ? 0.012 : 0) + (b < 2 && ny < -0.2 ? 0.014 : 0); } },
  hart(B) { const k = new THREE.ConeGeometry(0.0115, 0.085, 7); k.translate(0, 0.0425, 0); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { B(s < 0 ? 8 : 9).add(k, 0x3a2e24, s * 0.208 + i * 0.038, 0.048, -0.728 + Math.abs(i) * 0.01, -1.95, 0, i * -0.05); B(s < 0 ? 10 : 11).add(k, 0x3a2e24, s * 0.214 + i * 0.036, 0.042, 0.378 + Math.abs(i) * 0.01, -1.95, 0, i * -0.05, 1, 0.75, 1); } },
  glanz(B, auf) { const K = B(_K); for (const s of [-1, 1]) { const { p, n } = auf(s * 0.067, 1.0, -1.27); K.add(_ball, 0x0d0705, p[0] - n[0] * 0.007, p[1] - n[1] * 0.007, p[2] - n[2] * 0.007, 0, 0, 0, 0.0155); } const q = auf(0, 0.932, -1.47).p; K.add(_ball, 0x120c0a, q[0], q[1], q[2] + 0.014, 0, 0, 0, 0.034, 0.025, 0.02); for (const s of [-1, 1]) K.add(_ball, 0x040302, s * 0.016, q[1] - 0.004, q[2] - 0.002, 0, 0, s * 0.5, 0.008, 0.006, 0.006); }
};

/* kurze Haare oder nackte Haut: feines, ungerichtetes Korn */
const _glatt = () => TEX.glatt || (TEX.glatt = makeSurface(256, 2, (u, v) => { const a = fbm(u * 5, v * 5, 4, 15, 5), g = fbm(u * 40, v * 40, 2, 23, 40), k = clamp(0.74 + (a - 0.5) * 0.3 + (g - 0.5) * 0.22, 0, 1); return { h: g * 0.5 + a * 0.3, c: [k, k, k] }; }));
/* ---------- Schaf: Wolle in Büscheln, Gesicht und Beine kurz behaart ---------- */
const _wolle = (x, y, z) => { /* Zellen wie Blumenkohl */ const q = 17, a = x * q, b = y * q, c = z * q, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c); let m = 9; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) { const I = i + u, J = j + v, K = k + w, h = hash2(I * 7 + K * 31, J * 13 + K * 3), h2 = hash2(J * 17 + I, K * 5 + I * 11); m = Math.min(m, Math.hypot(a - I - h, b - J - h2, c - K - ((h * 7.3 + h2 * 3.1) % 1))); } return 1 - Math.min(1, m); };
HAUT.schaf = {
  paar: 4, zelle: 0.0185, fall: 0.07, weit: 17, uv: 3, my: 0.65, ao: 0.42, tex: _glatt, farben: [[0xe4dcc8, 0x2e2622], [0xd6c9ae, 0xbba78a], [0x6b5a4b, 0x2e2622]],
  netze: [{ teile: [
    [_L, [0, 0.665, 0.32], [0, 0.66, -0.02], 0.205, 0.215, 0.09], [_L, [0, 0.66, -0.02], [0, 0.69, -0.28], 0.215, 0.185, 0.09], _punkt(_L, [0, 0.655, 0.4], 0.165, 0.08), [_L, [0, 0.56, 0.2], [0, 0.57, -0.15], 0.17, 0.165, 0.08], _punkt(_L, [0, 0.66, -0.38], 0.145, 0.08),
    [_H, [0, 0.74, -0.36], [0, 0.865, -0.49], 0.135, 0.098, 0.06], _punkt(_K, [0, 0.99, -0.505], 0.062, 0.03),
    [_K, [0, 0.935, -0.52], [0, 0.91, -0.6], 0.073, 0.058, 0.03], [_K, [0, 0.905, -0.6], [0, 0.862, -0.715], 0.056, 0.036, 0.03], _punkt(_K, [0, 0.85, -0.725], 0.031, 0.02), _punkt(_K, [0.04, 0.945, -0.59], 0.018, 0.02), [_K, [0.06, 0.965, -0.5], [0.165, 0.94, -0.515], 0.022, 0.026, 0.014, [1, 1, 0.5]],
    [_VO, [0.1, 0.56, -0.27], [0.112, 0.4, -0.27], 0.095, 0.055, 0.05], [_VO, [0.114, 0.4, -0.27], [0.115, 0.24, -0.265], 0.045, 0.03, 0.03], [_VU, [0.115, 0.235, -0.265], [0.115, 0.06, -0.27], 0.029, 0.021, 0.02], _punkt(_VU, [0.115, 0.05, -0.275], 0.026, 0.015),
    [_HO, [0.09, 0.58, 0.3], [0.112, 0.42, 0.28], 0.125, 0.07, 0.05], [_HO, [0.114, 0.42, 0.28], [0.115, 0.255, 0.315], 0.055, 0.031, 0.03], [_HU, [0.115, 0.25, 0.318], [0.115, 0.06, 0.3], 0.03, 0.021, 0.02], _punkt(_HU, [0.115, 0.05, 0.295], 0.026, 0.015), [_S, [0, 0.72, 0.5], [0, 0.56, 0.57], 0.045, 0.028, 0.04]
  ], fein: (x, y, z) => { const k = HAUT.schaf.wo(x, y, z); return k > 0 ? k * (_wolle(x, y, z) * 0.034 + 0.01) : 0; } }],
  /* 0..1: wie viel Wolle hier wächst */
  wo: (x, y, z) => smooth(0.33, 0.42, y) * smooth(0.05, 0.015, (z + 0.555) * -0.9 + (y - 0.89) * 0.25) * (x > 0.07 && y > 0.91 && z < -0.44 ? 0 : 1),
  ton(x, y, z, nx, ny, nz, b, c, F) {
    const w = this.wo(Math.abs(x), y, z), n = noise(x * 14 + 3, z * 12 + y * 9, 6) - 0.5; c.copy(_hf(F[1])); c.multiplyScalar(0.95 + n * 0.3); if (b === _K && nz > 0 && Math.abs(x) > 0.08) c.lerp(_hf(0x8a6058), 0.25); const q = new THREE.Color(F[0]).multiplyScalar(0.72 + _wolle(Math.abs(x), y, z) * 0.6 + n * 0.12); q.lerp(_hf(0x8a7654), smooth(0.56, 0.4, y) * 0.35); c.lerp(q, smooth(0.25, 0.6, w));
  },
  haar: { n: 8, weit: 11, dicht: '210.', dick: '.95', auf: '1.', ab: '-.1', nach: '.1', grund: '.72', ende: '1.16', spitze: '.95,.9,.78', anteil: '.0', l(x, y, z) { return 0.022 * smooth(0.5, 0.9, HAUT.schaf.wo(Math.abs(x), y, z)); } },
  hart(B) { for (const s of [-1, 1]) for (const [b, z] of [[s < 0 ? 8 : 9, -0.28], [s < 0 ? 10 : 11, 0.29]]) for (const q of [-1, 1]) B(b).add(loft([[s * 0.115 + q * 0.0125, 0, z - 0.012, 0.014, 0.028], [s * 0.115 + q * 0.012, 0.022, z - 0.006, 0.0125, 0.024], [s * 0.115 + q * 0.009, 0.045, z + 0.002, 0.011, 0.018]], 9, { up: V3(0, 0, 1) }), 0x1c1612); const K = B(_K); for (const s of [-1, 1]) K.add(_ball, 0x0c0908, s * 0.0125, 0.868, -0.752, 0.3, s * 0.5, s * 0.5, 0.007, 0.0035, 0.004); K.add(_ball, 0x120c0a, 0, 0.838, -0.752, 0, 0, 0, 0.019, 0.0022, 0.006); },
  glanz(B, auf, F) { const K = B(_K); for (const s of [-1, 1]) { const { p, n } = auf(s * 0.07, 0.94, -0.595); for (const [f, r, t, sy] of [[0x7a5420, 0.0135, -0.0065, 1], [0x060403, 0.0105, -0.0025, 0.45]]) K.add(_ball, f, p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t, 0, 0, 0, r, r * sy, r); } }
};

/* ---------- Schwein ---------- */
HAUT.schwein = {
  paar: 4, zelle: 0.0145, fall: 0.06, weit: 17, uv: 3.2, my: 0.5, ao: 0.5, nz: 0.5, rau: 0.68, tex: _glatt, farben: [[0xf0baa8, 0], [0xf0baa8, 0x4a3a36], [0x6b4f44, 0x3a2c28]],
  netze: [{ teile: [
    [_L, [0, 0.5, 0.36], [0, 0.49, 0.05], 0.2, 0.225, 0.08], [_L, [0, 0.49, 0.05], [0, 0.515, -0.28], 0.225, 0.195, 0.08], _punkt(_L, [0, 0.5, 0.42], 0.165, 0.07), [_L, [0, 0.41, 0.2], [0, 0.415, -0.2], 0.195, 0.18, 0.07], _punkt(_L, [0, 0.52, -0.4], 0.155, 0.07),
    [_H, [0, 0.545, -0.4], [0, 0.555, -0.56], 0.16, 0.12, 0.06], [_H, [0, 0.45, -0.44], [0, 0.48, -0.58], 0.105, 0.08, 0.05],
    [_K, [0, 0.575, -0.59], [0, 0.56, -0.67], 0.113, 0.088, 0.04], [_K, [0.055, 0.505, -0.6], [0.035, 0.5, -0.68], 0.058, 0.04, 0.04], [_K, [0, 0.545, -0.7], [0, 0.522, -0.825], 0.068, 0.047, 0.04], [_K, [0, 0.522, -0.83], [0, 0.522, -0.852], 0.046, 0.05, 0.014, [1, 0.86, 1]], [_K, [0, 0.475, -0.68], [0, 0.474, -0.79], 0.042, 0.024, 0.02],
    [_K, [0.078, 0.66, -0.6], [0.122, 0.655, -0.66], 0.03, 0.045, 0.014, [1, 0.28, 1]], [_K, [0.122, 0.655, -0.67], [0.135, 0.585, -0.735], 0.042, 0.014, 0.012, [0.9, 0.9, 0.3]],
    [_VO, [0.1, 0.46, -0.32], [0.122, 0.33, -0.33], 0.105, 0.072, 0.05], [_VO, [0.124, 0.33, -0.33], [0.125, 0.2, -0.325], 0.06, 0.042, 0.03], [_VU, [0.125, 0.19, -0.33], [0.125, 0.06, -0.335], 0.04, 0.029, 0.02], _punkt(_VU, [0.125, 0.045, -0.34], 0.033, 0.015),
    [_HO, [0.085, 0.47, 0.36], [0.12, 0.34, 0.33], 0.15, 0.09, 0.05], [_HO, [0.122, 0.34, 0.33], [0.125, 0.205, 0.375], 0.075, 0.045, 0.03], [_HU, [0.125, 0.195, 0.38], [0.125, 0.06, 0.36], 0.042, 0.029, 0.02], _punkt(_HU, [0.125, 0.045, 0.355], 0.033, 0.015)
  ], fein(x, y, z) { /* Falten am Rüssel und hinter dem Kopf */ let d = 0; if (z < -0.7 && z > -0.81 && y > 0.5) d -= Math.max(0, Math.sin((z + 0.7) * 190)) * 0.0028 * smooth(0.52, 0.56, y); if (z > -0.6 && z < -0.45) d += Math.sin(z * 90 + y * 8) * 0.003; return d; } }],
  ton(x, y, z, nx, ny, nz, b, c, F) {
    const n = noise(x * 11 + 5, z * 10 + y * 8, 8) - 0.5, rosa = F[0] === 0xf0baa8; c.copy(_hf(F[0])); if (F[1]) c.lerp(_hf(F[1]), smooth(0.5, 0.54, noise(x * 4 + 3, z * 3.4 + y * 2, 42))); c.lerp(_hf(rosa ? 0xc97f70 : 0x543c34), smooth(0.3, 0.9, -ny) * 0.3); if (b === _K) { c.lerp(_hf(0xd08474), smooth(-0.72, -0.84, z) * 0.7); if (Math.abs(x) > 0.08 && y > 0.57 && nz < 0) c.lerp(_hf(0xc47868), 0.35); const e = Math.hypot(Math.abs(x) - 0.073, y - 0.602, z + 0.695); c.lerp(_hf(0x6a3a30), smooth(0.03, 0.012, e) * 0.6); c.lerp(_hf(0x5a2c26), smooth(0.007, 0.002, Math.abs(y - 0.497 - Math.abs(x) * 0.12)) * smooth(-0.69, -0.72, z) * smooth(-0.85, -0.83, z) * 0.7); }
    /* Dreck an Beinen und Bauch */ c.lerp(_hf(0x5c4030), clamp(smooth(0.34, 0.08, y + n * 0.16) * 0.75, 0, 1)); c.multiplyScalar(0.98 + n * 0.25);
  },
  hart(B, auf, F) { for (const s of [-1, 1]) for (const [b, z] of [[s < 0 ? 8 : 9, -0.345], [s < 0 ? 10 : 11, 0.35]]) for (const q of [-1, 1]) B(b).add(loft([[s * 0.125 + q * 0.0155, 0, z - 0.014, 0.0165, 0.032], [s * 0.125 + q * 0.014, 0.02, z - 0.008, 0.015, 0.028], [s * 0.125 + q * 0.01, 0.042, z, 0.013, 0.021]], 9, { up: V3(0, 0, 1) }), 0x3a2c26); const K = B(_K); for (const s of [-1, 1]) K.add(_ball, 0x3a1a16, s * 0.0185, 0.524, -0.9, 0, 0, s * -0.25, 0.0095, 0.013, 0.006); const L = []; for (let i = 0; i <= 14; i++) { const a = i * 0.85; L.push([Math.sin(a) * 0.03, 0.565 + Math.cos(a) * 0.03 - 0.02, 0.565 + i * 0.007, 0.0125 - i * 0.0005, 0.0125 - i * 0.0005]); } B(_S).add(loft(L, 7, { sub: 2, up: V3(0, 0, 1) }), F[0]); },
  glanz(B, auf) { const K = B(_K); for (const s of [-1, 1]) { const { p, n } = auf(s * 0.08, 0.602, -0.695); K.add(_ball, 0x1a0f0c, p[0] - n[0] * 0.005, p[1] - n[1] * 0.005, p[2] - n[2] * 0.005, 0, 0, 0, 0.0115); } }
};

/* ---------- Alligator: Panzerplatten in Reihen, Schuppen, flacher Kopf, der Unterkiefer ist ein eigenes Stück ---------- */
const _schuppen = () => TEX.schuppen || (TEX.schuppen = makeSurface(256, 6, (u, v) => { const q = 12, a = u * q, b = v * q + (Math.floor(a) % 2) * 0.5, i = Math.floor(a), j = Math.floor(b), m = Math.hypot((a - i - 0.5) * 0.95, (b - j - 0.5) * 0.95), h = smooth(0.58, 0.28, m), t = 0.78 + hash2(i % q, j % q, 5) * 0.16 + (fbm(u * 6, v * 6, 4, 9, 6) - 0.5) * 0.3, k = clamp(t * lerp(0.62, 1, h), 0, 1); return { h, c: [k, k, k * 0.97] }; }));
/* Platten: Reihen neben der Mitte, jede mit einem Kiel. Liefert die Höhe über der Haut */
const _platte = (x, z, b, l) => { const u = (x / b) % 1, v = (((z / l) % 1) + 1) % 1, r = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5) * 1.05); return smooth(0.5, 0.36, r) * (0.45 + 0.55 * Math.max(0, 1 - Math.abs(u - 0.5) * 4) * smooth(0.05, 0.75, v)); };
HAUT.alligator = {
  paar: 6, zelle: 0.0155, fall: 0.07, weit: 22, uv: 2.6, my: 0.16, ao: 0.4, nz: 1.1, rau: 0.55, tex: _schuppen,
  netze: [{ teile: [
    [0, [0, 0.165, 0.5], [0, 0.17, 0.12], 0.205, 0.262, 0.08, [1, 0.58, 1]], [0, [0, 0.17, 0.12], [0, 0.175, -0.42], 0.262, 0.215, 0.08, [1, 0.58, 1]], [0, [0, 0.18, -0.46], [0, 0.19, -0.74], 0.185, 0.145, 0.08, [1, 0.68, 1]],
    [1, [0, 0.17, 0.62], [0, 0.17, 1.18], 0.15, 0.108, 0.06, [0.95, 0.85, 1]], [2, [0, 0.17, 1.2], [0, 0.172, 1.68], 0.107, 0.086, 0.04, [0.72, 1, 1]], [3, [0, 0.172, 1.7], [0, 0.175, 2.28], 0.085, 0.022, 0.04, [0.45, 1, 1]],
    [4, [0, 0.215, -0.78], [0, 0.215, -0.92], 0.15, 0.128, 0.05, [1, 0.56, 1]], [4, [0.085, 0.19, -0.76], [0.09, 0.185, -0.86], 0.062, 0.052, 0.04], [4, [0, 0.2, -0.95], [0, 0.185, -1.32], 0.112, 0.088, 0.05, [1, 0.5, 1]], _punkt(4, [0, 0.188, -1.36], 0.092, 0.04, [1, 0.52, 0.8]), _punkt(4, [0.024, 0.232, -1.385], 0.022, 0.018), [4, [0.07, 0.272, -0.85], [0.066, 0.272, -0.92], 0.036, 0.034, 0.022], [4, [0.05, 0.245, -0.95], [0.038, 0.225, -1.2], 0.012, 0.008, 0.025],
    [7, [0.15, 0.165, -0.44], [0.285, 0.15, -0.4], 0.07, 0.052, 0.04], [7, [0.285, 0.15, -0.4], [0.335, 0.045, -0.46], 0.046, 0.033, 0.03], [7, [0.337, 0.026, -0.47], [0.35, 0.02, -0.53], 0.034, 0.028, 0.02, [1, 0.6, 1]], ...[-1.1, -0.4, 0.35, 1.05].map(w => [7, [0.346, 0.018, -0.52], [0.352 + Math.sin(w) * 0.07, 0.01, -0.53 - Math.cos(w) * 0.065], 0.015, 0.0095, 0.01]),
    [9, [0.14, 0.165, 0.42], [0.29, 0.16, 0.36], 0.088, 0.062, 0.05], [9, [0.29, 0.16, 0.36], [0.335, 0.045, 0.45], 0.054, 0.036, 0.03], [9, [0.338, 0.026, 0.44], [0.355, 0.02, 0.35], 0.036, 0.03, 0.02, [1, 0.6, 1]], ...[-0.9, -0.3, 0.3, 0.9].map(w => [9, [0.352, 0.018, 0.36], [0.36 + Math.sin(w) * 0.075, 0.01, 0.345 - Math.cos(w) * 0.075], 0.016, 0.0095, 0.01])
  ], fein(x, y, z) { if (z < -0.95) return noise(x * 60, z * 60, 3) * 0.003; if (x > 0.27 || y < 0.17) return 0; const r = z > 0.62 ? 0.5 : 1, oben = smooth(0.2, 0.26, y + smooth(0.6, 1.4, z) * 0.04) * smooth(-0.78, -0.7, z); return oben * _platte(x + 0.0001, z, 0.058 * (r + (1 - r) * smooth(1.3, 0.62, z)), 0.075) * 0.019; },
  schnitt: (x, y, z, d) => (z < -0.82 ? Math.max(d, (0.156 - y) * 0.95) : d) }, { teile: [
    [5, [0, 0.14, -0.76], [0, 0.135, -0.98], 0.13, 0.106, 0.05, [1, 0.5, 1]], [5, [0, 0.135, -0.98], [0, 0.138, -1.34], 0.104, 0.074, 0.04, [1, 0.46, 1]]
  ], schnitt: (x, y, z, d) => Math.max(d, (y - 0.15) * 0.95) }],
  ton(x, y, z, nx, ny, nz, b, c) {
    const n = noise(x * 8 + 2, z * 7 + y * 5, 5) - 0.5, N = noise(x * 30, z * 26 + y * 20, 7) - 0.5, tief = b >= 6 ? 0.03 : b === 0 ? 0.1 : 0.12; c.copy(_hf(0x6a6a48)); c.lerp(_hf(0x363a28), smooth(0.18, 0.3, y + n * 0.06) * 0.75); c.lerp(_hf(0x2c3022), smooth(0.45, 0.62, Math.sin(z * 8.5 + n * 3) * 0.5 + 0.5) * smooth(0.5, 0.9, z + Math.abs(x)) * 0.55); if (b < 4) c.lerp(_hf(0xcabf94), smooth(tief + 0.03, tief - 0.03, y + n * 0.05) * 0.85);
    if (b === 4) { c.lerp(_hf(0xcabf94), smooth(0.19, 0.165, y) * 0.5); if (ny < -0.6 && z < -0.82 && y < 0.17) c.copy(_hf(0xcf9a88)); } if (b === 5) { c.copy(_hf(0xbfb48c)); c.lerp(_hf(0x5a5a40), smooth(0.11, 0.14, y) * 0.45 * (ny < 0.6 ? 1 : 0)); if (ny > 0.6) c.copy(_hf(0xd09a88)); } if (b >= 6) c.lerp(_hf(0x3a3c2a), 0.35); c.multiplyScalar(1.15 + n * 0.4 + N * 0.3);
  },
  hart(B, auf) {
    const zahn = new THREE.ConeGeometry(0.0085, 0.032, 6), F = 0xe8dfc4; for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) { const z = -0.95 - i * 0.034, { p } = auf(s * 0.13, 0.163, z), g = i % 4 === 1 ? 1.35 : 0.9; B(4).add(zahn, F, p[0] - s * 0.007, 0.15 - g * 0.004, z, Math.PI, 0, s * -0.12, g); if (i < 11) { const q = auf(s * 0.11, 0.142, z - 0.017, 1).p; B(5).add(zahn, F, q[0] - s * 0.012, 0.158, z - 0.017, 0, 0, s * -0.1, i % 4 === 2 ? 1.1 : 0.8); } }
      for (const [b, x, z, n] of [[s < 0 ? 6 : 7, 0.352, -0.53, [-1.1, -0.4, 0.35, 1.05]], [s < 0 ? 8 : 9, 0.36, 0.345, [-0.9, -0.3, 0.3, 0.9]]]) for (const w of n) { const k = new THREE.ConeGeometry(0.0075, 0.036, 6); B(b).add(k, 0x1e1a14, s * (x + Math.sin(w) * 0.077), 0.0115, z - Math.cos(w) * 0.073, -Math.PI / 2 - 0.12, 0, -s * w); }
      /* hoher Kamm auf dem Schwanz, erst zwei Reihen, dann eine */ for (let i = 0; i < 8; i++) { const z = 0.72 + i * 0.066, { p } = auf(s * (0.062 - i * 0.006), 0.3, z); B(z < 1.2 ? 1 : 2).add(new THREE.ConeGeometry(0.03, 0.062, 4), 0x34372a, p[0], p[1] + 0.012, p[2] + 0.008, 0.45, 0, s * -0.15, 0.4, 1, 1.15); } }
    for (let i = 0; i < 15; i++) { const z = 1.24 + i * 0.066, { p } = auf(0, 0.3, z), g = 1.15 - i * 0.035; B(z < 1.7 ? 2 : 3).add(new THREE.ConeGeometry(0.032, 0.085, 4), 0x34372a, 0, p[1] + 0.016 * g, z + 0.01, 0.45, 0, 0, 0.25 * g, g, 1.1 * g); }
    B(4).add(_ball, 0xb87868, 0, 0.158, -1.0, 0, 0, 0, 0.06, 0.006, 0.16); B(5).add(_ball, 0xc07a6c, 0, 0.152, -1.04, 0, 0, 0, 0.055, 0.012, 0.22);
  },
  glanz(B, auf) { const K = B(4); for (const s of [-1, 1]) { const { p, n } = auf(s * 0.12, 0.285, -0.895); K.add(_ball, 0xa88c30, p[0] - n[0] * 0.012, p[1] - n[1] * 0.012, p[2] - n[2] * 0.012, 0, 0, 0, 0.0205).add(_ball, 0x050402, p[0] + n[0] * 0.004, p[1] + n[1] * 0.004, p[2] + n[2] * 0.004, 0, s * 0.25, 0, 0.006, 0.014, 0.0045); const q = auf(s * 0.026, 0.27, -1.395).p; K.add(_ball, 0x0a0806, q[0], q[1], q[2], 0, s * 0.5, 0, 0.0095, 0.004, 0.006); } },
  an(m) { _nackt(m); return hautAn(m, 'alligator', 0, [m.leib, ...m.sw, m.kopf, m.kiefer, ...m.bein]); }
};
/* alte Formen ausblenden, die Gruppen darunter bleiben */
const _nackt = m => m.leib.traverse(q => { if (q.isMesh) { q.geometry = _leerGeo; q.castShadow = q.receiveShadow = false; } });

/* ---------- Hai ---------- */
HAUT.hai = {
  paar: 9, zelle: 0.021, fall: 0.2, weit: 24, uv: 1.2, my: 0, ao: 0.6, nz: 0.25, rau: 0.38, tex: _glatt,
  netze: [{ teile: [
    ...[[0.6, 0, 0.205], [0.32, 0, 0.262], [0.05, 0, 0.3], [-0.22, 0, 0.315], [-0.48, 0, 0.3], [-0.74, 0.01, 0.26], [-0.98, 0.022, 0.205], [-1.2, 0.042, 0.142], [-1.4, 0.06, 0.078]].map((p, i, L) => i && [0, [0, L[i - 1][1], L[i - 1][0]], [0, p[1], p[0]], L[i - 1][2], p[2], 0.05, [0.86, 1, 1]]).filter(Boolean), [0, [0, -0.1, -0.7], [0, -0.1, -1.05], 0.16, 0.11, 0.08], _punkt(0, [0, 0.07, -1.44], 0.055, 0.05, [1, 0.8, 1]),
    [1, [0, 0.0, 0.55], [0, 0.015, 1.15], 0.205, 0.11, 0.08, [0.8, 1, 1]], [1, [0, 0.015, 1.15], [0, 0.04, 1.62], 0.108, 0.055, 0.05, [0.75, 1, 1]], [1, [0.03, 0.03, 1.25], [0.045, 0.035, 1.6], 0.03, 0.03, 0.03, [1, 0.35, 1]]
  ], fein(x, y, z) { /* fünf Kiemenspalten */ if (z < -0.68 || z > -0.34 || y < -0.17 || y > 0.15) return 0; const k = (z + 0.66 - y * 0.12) / 0.064, f = k - Math.round(k); return Math.round(k) < 0 || Math.round(k) > 4 ? 0 : -0.014 * smooth(0.26, 0.05, Math.abs(f)) * smooth(0.15, 0.09, y) * smooth(-0.17, -0.1, y); },
  /* Maul: unter der Schnauze herausgenommen */ schnitt: (x, y, z, d) => Math.max(d, 0.03 - Math.hypot(x / 1.25, (y + 0.165) * 1.15, (z + 1.05) * 0.62) + 0.085) }],
  ton(x, y, z, nx, ny, nz, b, c) {
    const n = noise(x * 5 + 2, z * 5 + y * 4, 9) - 0.5, N = noise(x * 26, z * 22 + y * 22, 3) - 0.5, g = -0.06 + Math.sin(z * 5) * 0.018 + n * 0.07; c.copy(_hf(0xe8ebe6)); c.lerp(_hf(0x66747e), smooth(g - 0.015, g + 0.03, y)); c.lerp(_hf(0x3f4b55), smooth(0.05, 0.28, y) * 0.6); const in_ = Math.hypot(x / 1.25, (y + 0.165) * 1.15, (z + 1.05) * 0.62); c.lerp(_hf(0x8a3434), smooth(0.124, 0.112, in_) * (y > -0.3 ? 1 : 0)); if (z > -0.68 && z < -0.34 && Math.abs(y) < 0.15) { const k = (z + 0.66 - y * 0.12) / 0.064; if (k > -0.4 && k < 4.4) c.lerp(_hf(0x20282e), smooth(0.2, 0.06, Math.abs(k - Math.round(k))) * smooth(0.14, 0.08, y) * smooth(-0.16, -0.1, y) * 0.8); } c.multiplyScalar(1.25 + n * 0.18 + N * 0.12);
  },
  hart(B, auf) {
    const G = 0x5a6872, D = 0x46525c, W_ = 0xd8dcd8, flosse = (b, P, up, f) => B(b).add(loft(P, 12, { sub: 3, ...up }), f);
    /* Rücken, zweite Rückenflosse, Schwanz mit langem oberen Blatt, Brust und Bauch: dünn, nach hinten geschwungen */
    flosse(0, [[0, 0.24, 0.12, 0.03, 0.235], [0, 0.4, 0.21, 0.022, 0.18], [0, 0.56, 0.32, 0.014, 0.115], [0, 0.68, 0.42, 0.008, 0.062], [0, 0.735, 0.48, 0.003, 0.02]], UPV, G); flosse(1, [[0, 0.1, 1.2, 0.012, 0.05], [0, 0.17, 1.25, 0.007, 0.03], [0, 0.205, 1.29, 0.002, 0.01]], UPV, G); flosse(1, [[0, -0.06, 1.24, 0.01, 0.045], [0, -0.13, 1.29, 0.006, 0.028], [0, -0.165, 1.33, 0.002, 0.008]], UPV, W_);
    flosse(1, [[0, 0.03, 1.56, 0.032, 0.1], [0, 0.2, 1.68, 0.022, 0.105], [0, 0.4, 1.83, 0.014, 0.08], [0, 0.58, 1.97, 0.008, 0.045], [0, 0.67, 2.05, 0.002, 0.014]], UPV, G); flosse(1, [[0, 0.03, 1.56, 0.03, 0.09], [0, -0.14, 1.66, 0.02, 0.085], [0, -0.32, 1.78, 0.012, 0.055], [0, -0.45, 1.88, 0.003, 0.014]], UPV, G);
    for (const s of [-1, 1]) { flosse(0, [[s * 0.2, -0.13, -0.22, 0.17, 0.034], [s * 0.38, -0.2, -0.13, 0.145, 0.025], [s * 0.58, -0.275, 0.02, 0.1, 0.016], [s * 0.76, -0.335, 0.18, 0.05, 0.009], [s * 0.85, -0.36, 0.28, 0.014, 0.003]], { up: V3(0, 1, 0) }, D); flosse(1, [[s * 0.08, -0.15, 0.72, 0.075, 0.016], [s * 0.17, -0.22, 0.79, 0.045, 0.01], [s * 0.22, -0.26, 0.85, 0.012, 0.003]], { up: V3(0, 1, 0) }, G); }
    /* Kiefer mit Zähnen: oben fest, unten am Gelenk */ const zahn = new THREE.ConeGeometry(0.013, 0.042, 4); for (const [b, y, r, dreh] of [[0, -0.15, 1, Math.PI], [2, -0.2, 0.86, 0]]) for (let i = -7; i <= 7; i++) { const a = i * 0.19; B(b).add(zahn, 0xf6f4ee, Math.sin(a) * 0.118 * r, y + (b ? 0.018 : -0.012), -1.03 - Math.cos(a) * 0.125 * r, dreh + (b ? 0.25 : -0.1) * Math.cos(a), 0, 0, 1, 1, 0.5); }
    B(2).add(loft([[0, -0.2, -0.93, 0.115, 0.03], [0, -0.212, -1.03, 0.118, 0.032], [0, -0.212, -1.1, 0.09, 0.028], [0, -0.205, -1.155, 0.035, 0.014]], 14, { sub: 2 }), W_).add(_ball, 0x9a4444, 0, -0.192, -1.02, 0, 0, 0, 0.09, 0.022, 0.1);
  },
  glanz(B, auf) { for (const s of [-1, 1]) { const { p, n } = auf(s * 0.18, 0.06, -1.15); B(0).add(_ball, 0x030304, p[0] - n[0] * 0.012, p[1] - n[1] * 0.012, p[2] - n[2] * 0.012, 0, 0, 0, 0.026); const q = auf(s * 0.05, -0.0, -1.42).p; B(0).add(_ball, 0x14181c, q[0], q[1], q[2], 0, s * 0.6, 0, 0.013, 0.005, 0.006); } },
  an(m) { _nackt(m); return hautAn(m, 'hai', 0, [m.leib, m.schwanz, m.kopf]); }
};

/* ---------- Einbau ---------- */
for (const art of ['baer', 'schaf', 'schwein']) if (HAUT[art]) for (let i = 0; i < 12; i++) _tierCache[art + i] = _leerTeile;
{ const alt = Vierbeiner; Vierbeiner = function (art, fi = 0, sattel) { const m = new alt(art, fi, sattel); return HAUT[art] ? (m.ob ? _vierHaut(m, art, fi) : HAUT[art].an(m)) : m; }; }
/* nach dem Start nebenbei vorbauen, damit es beim ersten Auftreten nicht ruckelt */
const HAUTPLAN = [['schaf', 0], ['baer', 0], ['schwein', 0], ['alligator', 0], ['schaf', 1], ['schwein', 1], ['schaf', 2], ['schwein', 2], ['hai', 0]];
addEventListener('load', () => { const f = () => { if (!TEX.fur || !G.modus) return setTimeout(f, 500); const n = HAUTPLAN.shift(); if (!n) return; hautForm(...n); setTimeout(f, 160); }; setTimeout(f, 1500); });
