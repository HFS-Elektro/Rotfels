'use strict';
/* Eselhase: ein durchgehender Körper aus weich verschmolzenen Formen, eigenes Skelett, Fell aus feinen Schichten */
const HKN = [['Becken', -1, 0, 0.17, 0.125], ['Lende', 0, 0, 0.195, 0.05], ['Brust', 1, 0, 0.185, -0.045], ['Hals', 2, 0, 0.2, -0.125], ['Kopf', 3, 0, 0.243, -0.165], ['OhrR', 4, 0.016, 0.286, -0.158], ['OhrL', 4, -0.016, 0.286, -0.158],
  ['VoR', 2, 0.034, 0.145, -0.1], ['VuR', 7, 0.038, 0.09, -0.08], ['VpR', 8, 0.034, 0.03, -0.108], ['VoL', 2, -0.034, 0.145, -0.1], ['VuL', 10, -0.038, 0.09, -0.08], ['VpL', 11, -0.034, 0.03, -0.108],
  ['HoR', 0, 0.042, 0.155, 0.13], ['HuR', 13, 0.064, 0.09, 0.045], ['HfR', 14, 0.06, 0.028, 0.168], ['HoL', 0, -0.042, 0.155, 0.13], ['HuL', 16, -0.064, 0.09, 0.045], ['HfL', 17, -0.06, 0.028, 0.168], ['Schwanz', 0, 0, 0.165, 0.2]];
/* Bausteine: Knochen, Anfang, Ende, Radius am Anfang und Ende, Weichheit des Übergangs. x > 0 wird gespiegelt */
const HTEILE = [
  [0, [0, 0.158, 0.125], [0, 0.165, 0.09], 0.07, 0.07, 0.02], [0, [0, 0.15, 0.165], [0, 0.16, 0.17], 0.05, 0.05, 0.03], [1, [0, 0.158, 0.06], [0, 0.155, 0.015], 0.074, 0.07, 0.03], [2, [0, 0.15, -0.03], [0, 0.155, -0.085], 0.064, 0.055, 0.03], [2, [0, 0.14, -0.1], [0, 0.158, -0.112], 0.037, 0.034, 0.025],
  [3, [0, 0.178, -0.115], [0, 0.222, -0.15], 0.047, 0.036, 0.03], [4, [0, 0.25, -0.168], [0, 0.247, -0.19], 0.0345, 0.0315, 0.016], [4, [0, 0.241, -0.2], [0, 0.231, -0.243], 0.0245, 0.0155, 0.017], [4, [0.011, 0.23, -0.236], [0.006, 0.229, -0.243], 0.0095, 0.009, 0.008], [4, [0.017, 0.232, -0.195], [0.014, 0.226, -0.215], 0.0195, 0.0145, 0.012], [4, [0, 0.217, -0.205], [0, 0.216, -0.228], 0.011, 0.007, 0.009], [4, [0.017, 0.266, -0.2], [0.021, 0.264, -0.182], 0.0085, 0.0095, 0.009],
  [7, [0.03, 0.155, -0.095], [0.036, 0.115, -0.09], 0.03, 0.02, 0.016], [8, [0.037, 0.095, -0.081], [0.035, 0.035, -0.104], 0.0135, 0.0092, 0.01], [9, [0.034, 0.024, -0.112], [0.034, 0.0105, -0.135], 0.0105, 0.0095, 0.008], [9, [0.0395, 0.0095, -0.132], [0.0405, 0.0085, -0.146], 0.0062, 0.0056, 0.004], [9, [0.0295, 0.0095, -0.132], [0.0288, 0.0085, -0.146], 0.0062, 0.0056, 0.004],
  [13, [0.04, 0.145, 0.125], [0.058, 0.105, 0.062], 0.053, 0.034, 0.02], [13, [0.05, 0.12, 0.13], [0.058, 0.098, 0.09], 0.04, 0.032, 0.02], [14, [0.062, 0.088, 0.058], [0.061, 0.045, 0.145], 0.024, 0.0125, 0.013], [15, [0.06, 0.028, 0.17], [0.06, 0.0145, 0.11], 0.0135, 0.0135, 0.009], [15, [0.06, 0.0145, 0.11], [0.06, 0.012, 0.055], 0.0135, 0.0125, 0.008], [15, [0.067, 0.0105, 0.05], [0.068, 0.0095, 0.03], 0.0075, 0.0065, 0.004], [15, [0.054, 0.0105, 0.05], [0.053, 0.0095, 0.03], 0.0075, 0.0065, 0.004],
  [19, [0, 0.172, 0.205], [0, 0.152, 0.236], 0.017, 0.013, 0.01]
];
const _kegel = (x, y, z, T) => { const [, a, b, ra, rb] = T, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };
function hasenFeld(x, y, z) { x = Math.abs(x); let d = 9; for (const T of HTEILE) { const e = _kegel(x, y, z, T), k = T[5], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } /* Augenhöhle, Nasenspalte */ const o = Math.hypot(x - 0.0355, y - 0.259, z + 0.196) - 0.0095; return Math.max(d, -o); }
const _hfarbe = { ruecken: 0x5f4e3a, flanke: 0x9b8058, bauch: 0xe6ddcc, kehle: 0xb09674, pfote: 0xb8a07a, dunkel: 0x17120e, wange: 0xa08c6e, ring: 0xd9cab0, ohr: 0x94805f, rosa: 0xc99c86 };
for (const k in _hfarbe) _hfarbe[k] = new THREE.Color(_hfarbe[k]);
function hasenTon(x, y, z, ny, b, c) {
  const F = _hfarbe, ax = Math.abs(x), n = noise(x * 90 + 9, z * 90 + y * 70, 5) - 0.5; c.copy(F.flanke).lerp(F.ruecken, smooth(0.15, 0.225, y + n * 0.02) * (b < 4 ? 1 : 0.4));
  if (b < 3) c.lerp(F.bauch, smooth(-0.35, -0.8, ny + n * 0.3) * smooth(0.15, 0.115, y)); if (b === 3 || (b === 2 && z < -0.1)) c.lerp(F.kehle, smooth(0.1, -0.6, ny) * 0.8);
  if (b === 4) { c.lerp(F.wange, 0.6); c.lerp(F.bauch, smooth(-0.2, -0.75, ny) * 0.9); c.lerp(F.ring, smooth(-0.226, -0.242, z) * 0.55); const e = Math.hypot(ax - 0.031, y - 0.259, z + 0.196); c.lerp(F.ring, smooth(0.021, 0.0155, e) * 0.85); c.lerp(F.dunkel, smooth(0.0145, 0.0118, e)); if (ax < 0.0022 && z < -0.236 && y < 0.232) c.lerp(F.dunkel, 0.7); c.lerp(F.ruecken, smooth(0.262, 0.28, y) * 0.5); }
  if (b >= 7 && b < 19) { c.lerp(F.pfote, smooth(0.09, 0.03, y) * 0.85); c.lerp(F.bauch, (x * (HKN[b][2] > 0 ? 1 : -1) < 0.03 && b < 13 ? 0.35 : 0) + (b % 3 === 0 || b === 9 || b === 12 ? 0 : 0)); }
  if (b === 19) c.copy(F.bauch).lerp(F.dunkel, smooth(-0.1, 0.45, ny + (z - 0.21) * 4)); return c.multiplyScalar(0.92 + n * 0.5);
}
/* Oberfläche aus dem Feld ziehen (Surface Nets), dann genau auf die Form schieben */
function hasenNetz(zelle) {
  const x0 = -Math.ceil(0.105 / zelle), y0 = -1, z0 = -Math.ceil(0.272 / zelle), nx = -2 * x0 + 1, ny = Math.ceil(0.3 / zelle) + 2, nz = Math.ceil(0.272 / zelle) + Math.ceil(0.262 / zelle) + 1, V = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k), idx = new Int32Array(nx * ny * nz).fill(-1), P = [], L = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i <= -x0; i++) { const v = hasenFeld((i + x0) * zelle, (j + y0) * zelle, (k + z0) * zelle); V[I(i, j, k)] = V[I(nx - 1 - i, j, k)] = v; }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, s = 0; const c = []; for (let q = 0; q < 8; q++) { c[q] = V[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
    idx[I(i, j, k)] = P.length / 3; P.push((i + x0 + sx / s) * zelle, (j + y0 + sy / s) * zelle, (k + z0 + sz / s) * zelle);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = V[I(i, j, k)] < 0; for (const [di, dj, dk, a, b, c, d] of [[1, 0, 0, I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k)], [0, 1, 0, I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1)], [0, 0, 1, I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k)]]) { if (v === V[I(i + di, j + dj, k + dk)] < 0) continue; const q = [idx[a], idx[b], idx[c], idx[d]]; if (!v) q.reverse(); L.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const N = [], h = 0.0012, g = (x, y, z) => { const a = hasenFeld(x + h, y, z) - hasenFeld(x - h, y, z), b = hasenFeld(x, y + h, z) - hasenFeld(x, y - h, z), c = hasenFeld(x, y, z + h) - hasenFeld(x, y, z - h), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let i = 0; i < P.length; i += 3) { for (let s = 0; s < 2; s++) { const n = g(P[i], P[i + 1], P[i + 2]), d = hasenFeld(P[i], P[i + 1], P[i + 2]); for (let q = 0; q < 3; q++) P[i + q] -= n[q] * d * 0.9; } N.push(...g(P[i], P[i + 1], P[i + 2])); }
  return { P, N, L };
}
let _hase;
function hasenForm() {
  if (_hase) return _hase; const K = HKN.map(k => ({ n: k[0], p: k[1], r: V3(k[2], k[3], k[4]) })), id = {}; K.forEach((k, i) => (id[k.n] = i)); const c = new THREE.Color(), F = { K, id, ord: K.map((_, i) => i) };
  const bau = (zelle, glatt) => {
    const { P, N, L } = hasenNetz(zelle), T = { p: P, n: N, c: [], si: [], sw: [], l: [], ix: L };
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], w = new Map(); for (const q of HTEILE) { const d = _kegel(Math.abs(x), y, z, q), k = Math.max(0, 1 - d / 0.024) ** 3; if (k <= 0) continue; let b = q[0]; if (x < 0 && b >= 7 && b < 19) b += 3; w.set(b, Math.max(w.get(b) || 0, k)); }
      const W4 = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = W4.reduce((a, b) => a + b[1], 0); while (W4.length < 4) W4.push([0, 0]); for (const [b, k] of W4) { T.si.push(b); T.sw.push(s ? k / s : 0); } if (!s) T.sw[T.sw.length - 4] = 1;
      const b = W4[0][0]; hasenTon(x, y, z, N[i + 1], b, c); T.c.push(c.r, c.g, c.b); T.l.push(b < 3 ? 0.0105 : b === 3 ? 0.0095 : b === 4 ? 0.0032 * smooth(-0.245, -0.19, z) + 0.0012 : b === 19 ? 0.015 : b === 9 || b === 12 || b === 15 || b === 18 ? 0.0034 : 0.0035 + 0.005 * smooth(0.05, 0.12, y));
    }
    /* Ohren: lange, vorn offene Tüten mit schwarzer Spitze */
    for (const s of [1, -1]) for (const innen of [0, 1]) { const o = T.p.length / 3, nu = glatt ? 16 : 7, nt = glatt ? 9 : 5, b = s > 0 ? 5 : 6; for (let u = 0; u <= nu; u++) for (let t = 0; t <= nt; t++) { const U = u / nu, a = (t / nt - 0.5) * 2, br = 0.0215 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.16 + U * 0.81)), 0.75), w = a * lerp(2.0, 0.95, Math.min(1, U * 1.6)), lx = Math.sin(w) * br, lz = (1 - Math.cos(w)) * br * -0.95, q = V3(lx * 0.95, U * 0.142, lz + U * U * 0.012).applyEuler(new THREE.Euler(0.2, s * -0.75, s * -0.13)); const nn = V3(Math.sin(w) * (innen ? -1 : 1), 0, Math.cos(w) * (innen ? -1 : 1)).applyEuler(new THREE.Euler(0.2, s * -0.75, s * -0.13)); q.addScaledVector(nn, innen ? 0.0002 : 0.0011); T.p.push(s * 0.0165 + q.x, 0.27 + q.y, -0.157 + q.z); T.n.push(nn.x, nn.y, nn.z); if (innen) c.copy(_hfarbe.rosa).lerp(_hfarbe.ring, 0.35 + Math.abs(a) * 0.45); else c.copy(_hfarbe.ohr).lerp(_hfarbe.ruecken, 0.3 * (1 - Math.abs(a))); c.lerp(_hfarbe.dunkel, smooth(innen ? 0.9 : 0.8, 0.93, U)).multiplyScalar(0.95 + noise(U * 40, t * 3, 8) * 0.12); T.c.push(c.r, c.g, c.b); T.si.push(b, 4, 0, 0); const k = smooth(0, 0.1, U); T.sw.push(k, 1 - k, 0, 0); T.l.push(innen ? 0.0008 : 0.0018); }
      for (let u = 0; u < nu; u++) for (let t = 0; t < nt; t++) { const q = o + u * (nt + 1) + t, r = q + nt + 1; innen ? T.ix.push(q, r, q + 1, q + 1, r, r + 1) : T.ix.push(q, q + 1, r, q + 1, r + 1, r); } }
    const g = new THREE.BufferGeometry(), n = T.p.length / 3; for (const [k, a, m] of [['position', T.p, 3], ['normal', T.n, 3], ['color', T.c, 3], ['skinWeight', T.sw, 4], ['fl', T.l, 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), m)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(T.si), 4)); const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = T.p[i * 3 + 2] * 7; uv[i * 2 + 1] = Math.atan2(T.p[i * 3] , T.p[i * 3 + 1] - 0.13) * 0.32; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(T.ix); return g;
  };
  F.g = bau(0.0068, true); F.fern = bau(0.0135, false);
  /* Fellschichten als ein Netz: jede Schicht liegt etwas weiter außen und lässt nur die Haare stehen */
  { const S = 14, a = F.g, n = a.attributes.position.count, m = a.index.count, g = new THREE.BufferGeometry(); for (const k in a.attributes) { const q = a.attributes[k], A = new q.array.constructor(q.array.length * S); for (let s = 0; s < S; s++) A.set(q.array, s * q.array.length); g.setAttribute(k, new THREE.BufferAttribute(A, q.itemSize)); } const L = new Float32Array(n * S), ix = new Uint32Array(m * S); for (let s = 0; s < S; s++) { L.fill((s + 1) / S, s * n, (s + 1) * n); for (let i = 0; i < m; i++) ix[s * m + i] = a.index.array[i] + s * n; } g.setAttribute('sch', new THREE.BufferAttribute(L, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); F.fell = g; }
  /* Augen, Nase, Schnurrhaare hängen am Kopf */
  const au = new Batch(), k = K[4].r, sp = (r, q, x, y, z, ...a) => au.add(new THREE.SphereGeometry(r, 18, 14), q, x - k.x, y - k.y, z - k.z, ...a); for (const s of [1, -1]) sp(0.0098, 0x6b431a, s * 0.0268, 0.259, -0.196).add(new THREE.SphereGeometry(0.0067, 16, 12), 0x050403, s * 0.0305 - k.x, 0.2593 - k.y, -0.1972 - k.z);
  sp(0.0052, 0x6e4a42, 0, 0.2365, -0.2575, 0, 0, 0, 1.15, 0.75, 0.7); F.augen = au.geometry(); const wb = new Batch(); for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const l = 0.045 + (i % 3) * 0.012, q = new THREE.ConeGeometry(0.00028, l, 3); q.translate(0, l / 2, 0); wb.add(q, i % 2 ? 0xf0e8dc : 0x2a221c, s * 0.0165, 0.229 + (i % 4) * 0.0024 - k.y, -0.236 - k.z + (i >> 2) * 0.005, (i % 4) * 0.12 - 0.15, 0, s * -(1.35 + (i % 4) * 0.12)); } F.bart = wb.geometry();
  F.mat = new THREE.MeshStandardMaterial({ ...TEX.fur, vertexColors: true, roughness: 0.9, normalScale: new THREE.Vector2(0.5, 0.5) });
  F.haar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); F.haar.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sch; attribute float fl; varying float vS; varying vec3 vO;').replace('#include <begin_vertex>', 'vS=sch; vO=position; vec3 transformed=position+normal*fl*sch*0.75+vec3(0.,-0.25,0.85)*fl*sch*sch;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; varying vec3 vO; float hz(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }').replace('#include <color_fragment>', '#include <color_fragment>\n vec3 q=vO*620.; vec3 zq=floor(q); float r1=hz(zq), r2=hz(zq+17.); vec3 f=fract(q)-.5-(vec3(r1,r2,hz(zq+5.))-.5)*.45; float hoch=.35+.65*r1; if(vS>hoch || length(f)>.62*(1.-vS/hoch*.72)) discard; float band=smoothstep(.55,.72,vS)*step(.45,r2); diffuseColor.rgb*=mix(.5,1.2,vS)*(.85+.3*r2); diffuseColor.rgb=mix(diffuseColor.rgb, r2>.8?vec3(.03,.025,.02):vec3(.5,.4,.26), band*.3);');
  };
  F.auge = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0 }); F.barthaar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); return (_hase = F);
}
class HaseModell {
  constructor() {
    const F = hasenForm(); this.art = 'hase'; this.S = TIERE.hase; this.root = new THREE.Group(); this.leib = new THREE.Group(); this.root.add(this.leib); this.kopf = new THREE.Group(); this.leib.add(this.kopf); this.H = new Haut(F, this.leib, [[F.g, F.mat], [F.fell, F.haar]]); this.H.netze[1].castShadow = false; for (const m of this.H.netze) m.boundingSphere = new THREE.Sphere(V3(0, 0.15, 0), 0.6);
    this.klein = [[F.augen, F.auge], [F.bart, F.barthaar]].map(([g, m]) => { const q = new THREE.Mesh(g, m); this.kopf.add(q); return q; }); this.root.scale.setScalar(1.06); this.ph = Math.random() * 6; this.v = 0; this.fall = 0; this.t = Math.random() * 20; this.gr = 0; this.hoch = 0; this.pose(0, 0);
  }
  pose(dt, v, o = {}) {
    const H = this.H, D = H.D, F = H.F, X = (i, a) => D[i].setFromAxisAngle(XA, a); this.t += dt; this.v = damp(this.v, v, 9, dt); const c = MAIN.cam; if (c) { const d = this.root.position.distanceTo(c.position) * (c.fov / 72), nah = d < 7 && this.root.position.distanceTo(c.position) < 25; H.netze[1].visible = nah; for (const k of this.klein) k.visible = d < 16; H.netze[0].geometry = d < 11 ? F.g : F.fern; }
    const e = o.tot ? 1 - Math.pow(1 - (this.fall = Math.min(1, this.fall + dt * 2.4)), 3) : 0, lauf = smooth(1.5, 5, this.v), geht = smooth(0.08, 0.6, this.v) * (1 - e), A = geht * lerp(0.42, 1, lauf); this.ph += dt * (this.v > 0.05 ? (6.283 * this.v) / lerp(0.5, 2.15, lauf) : 0);
    /* E = 1: gestreckter Sprung, E = -1: Hinterläufe greifen vor die Vorderläufe */
    const E = Math.sin(this.ph), V = Math.sin(this.ph + 0.75), m = (r, g, s, q) => lerp(r, lerp(g, s, q * 0.5 + 0.5), A);
    /* Ruhe: fressen, sichern (Männchen machen halb), Ohren spielen */
    const wach = o.tot || geht > 0.3 ? 0 : o.gras ? (this.t % 11 > 7.5 ? 0.75 : 0) : 0.5; this.hoch = damp(this.hoch, wach, 4, dt); this.gr = damp(this.gr, o.gras && wach < 0.5 && geht < 0.3 ? 1 : 0, 3, dt); const h = this.hoch * (1 - A), G = this.gr * (1 - A), atem = Math.sin(this.t * 9) * 0.012 * (1 - A) * (1 - e), mampf = G * Math.sin(this.t * 13) * 0.05;
    X(0, m(h * 0.16, 0.6, -0.28, E)); X(1, m(h * 0.4 + atem, 0.22, 0.02, E)); X(2, m(h * 0.55 - G * 0.18 + atem, -0.4, 0.2, V)); X(3, m(h * 0.3 - G * 0.95, 0.05, -0.25, V) - e * 0.3); X(4, m(h * 0.12 - G * 1.0 + mampf, 0.1, 0.02, V) - e * 0.4); const dr = (Math.sin(this.t * 0.7) * 0.35 * h + (o.dreh || 0)) * (1 - e); D[3].premultiply(achse(YA, dr * 0.5)); D[4].premultiply(achse(YA, dr));
    for (const [i, s] of [[5, 1], [6, -1]]) D[i].copy(D[4]).multiply(achse(XA, m(G * 0.75 + (Math.sin(this.t * 1.3 + s) > 0.8 ? 0.35 : 0), 1.15, 1.3, E) + e * 0.9)).multiply(achse(YA, s * Math.sin(this.t * 0.9 + s * 2) * 0.35 * h));
    for (const b of [7, 10]) { const q = Math.sin(this.ph + 0.75 + (b === 7 ? 0.35 : 0)); X(b, m(-h * 0.1 - G * 0.1, -0.85, 1.05, q) + e * 0.5); X(b + 1, m(-h * 0.05, -1.35, 1.3, q) + e * 0.7); X(b + 2, m(0, -2.0, 0.5, q) - e * 0.6); }
    for (const b of [13, 16]) { const q = Math.sin(this.ph + (b === 13 ? 0.18 : 0)); X(b, m(0, 0.35, -1.75, q) - e * 0.9); X(b + 1, m(0, 1.35, -0.1, q) - e * 0.1); X(b + 2, m(0, -0.35, -2.35, q) - e * 1.3); }
    X(19, m(h * 0.2, 0.5, 0.1, E));
    const y = A * (0.035 + lauf * 0.035) + Math.max(0, Math.sin(this.ph + 0.5)) * A * lerp(0.05, 0.1, lauf); H.P[0].copy(F.K[0].r); H.P[0].y += y - h * 0.012; H.kette();
    /* Alle vier Pfoten bleiben im Sitzen am Boden */ const pv = Math.min(H.P[9].y - 0.02 * Math.cos(0), H.P[12].y - 0.02), ph = Math.min(H.P[15].y, H.P[18].y) - 0.018, kipp = -Math.atan2(pv - ph, 0.27) * (1 - A) * (1 - e); this.kipp = damp(this.kipp || 0, kipp, 12, dt);
    this.leib.rotation.set((o.neig || 0) + this.kipp, 0, e * 1.5 * (this.seite || (this.seite = Math.random() < 0.5 ? 1 : -1))); this.leib.position.set((this.seite || 1) * e * 0.13, e * 0.062 + Math.sin(this.kipp) * 0.15, 0); H.schreib(); this.kopf.position.copy(H.P[4]); this.kopf.quaternion.copy(D[4]);
  }
}
const VierMitHase = Vierbeiner;
Vierbeiner = function (art, fi = 0, sattel = false) { return art === 'hase' ? new HaseModell() : VierMitHase(art, fi, sattel); };
