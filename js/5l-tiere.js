'use strict';
/* Tiere im Tal und an der Küste, nur allein in der Geschichte (TIERLEBEN.gilt): Bären, Hoftiere, Schafherde, Wolfs- und Kojotenrudel, Alligatoren.
   Gebaut aus Formen wie die einfachen Tiere in 3-figuren.js: Maße in TIERE, Besonderheiten in extra(T, F, D). Huhn und Alligator haben eigene Körper.
   Alle stehen in G.tiere. Jede Gruppe ist ein Eintrag in HERDEN: Sie erscheint, wenn der Spieler nah ist, und geht wieder, wenn er weit weg ist.
   Was getötet wurde, kommt erst nach RUHE Sekunden wieder. Nichts davon wird gespeichert. */

/* ---------- Körper ---------- */
/* färbt alle Punkte eines Batch um, bei denen fn(x, y, z) etwas über 0 liefert (0 bis 1 = Anteil der neuen Farbe) */
const _umfarb = (b, farbe, fn) => { const c = new THREE.Color(farbe); for (let i = 0; i < b.p.length; i += 3) { const k = clamp(fn(b.p[i], b.p[i + 1], b.p[i + 2]), 0, 1); if (k > 0) { b.c[i] = lerp(b.c[i], c.r, k); b.c[i + 1] = lerp(b.c[i + 1], c.g, k); b.c[i + 2] = lerp(b.c[i + 2], c.b, k); } } };
const _ball = new THREE.SphereGeometry(1, 12, 9), _klein = new THREE.IcosahedronGeometry(1, 1);
Object.assign(TIERE, {
  grauwolf: TIERE.wolf,
  baer: { farbe: 0x6a4429, dunkel: 0x38241a, hoch: 0.62, l1: 0.3, l2: 0.32, sx: 0.215, zv: -0.52, zh: 0.58, leib: [[0, 0.78, 1.0, 0.05, 0.06], [0, 0.77, 0.92, 0.24, 0.25], [0, 0.78, 0.62, 0.365, 0.37], [0, 0.76, 0.1, 0.4, 0.4], [0, 0.82, -0.32, 0.38, 0.415], [0, 0.9, -0.58, 0.31, 0.36], [0, 0.87, -0.8, 0.19, 0.23], [0, 0.86, -0.88, 0.05, 0.06]], halsP: [0, 0.9, -0.66], hals: [[0, -0.05, 0.16, 0.25, 0.29], [0, 0, -0.1, 0.235, 0.255], [0, 0.03, -0.3, 0.19, 0.19], [0, 0.04, -0.38, 0.12, 0.12]], kopfP: [0, 0.05, -0.36], kopf: [[0, 0.03, 0.13, 0.09, 0.1], [0, 0.045, 0.02, 0.19, 0.18], [0, 0.035, -0.1, 0.168, 0.155], [0, -0.025, -0.2, 0.104, 0.1], [0, -0.045, -0.32, 0.08, 0.075], [0, -0.05, -0.38, 0.045, 0.045]], bein: [0.155, 0.205, 0.108, 0.1], ohr: [0.03, 0.05, 0.3], tuch: [0, 0.03, -0.14, 0.235], streich: 0.2,
    extra(T, F, D) {
      const k = T.kopf; for (const s of [-1, 1]) k.add(_ball, F, s * 0.135, 0.205, 0.0, 0.1, 0, -s * 0.3, 0.064, 0.07, 0.036).add(_ball, D, s * 0.135, 0.203, -0.024, 0.1, 0, -s * 0.3, 0.04, 0.046, 0.022); _umfarb(k, 0xa98560, (x, y, z) => smooth(-0.17, -0.25, z) * 0.85); k.add(_ball, 0x120c0a, 0, -0.03, -0.385, 0, 0, 0, 0.04, 0.03, 0.028);
      T.leib.add(_ball, F, 0, 0.88, 0.98, 0, 0, 0, 0.07, 0.07, 0.08);
      /* Zotteln: Strähnen nach hinten unten, sie verdecken die Nähte an Hals, Bauch, Schultern und Beinen. n = Richtung nach außen */
      const r = seeded(31), c = new THREE.Color(F), G = new THREE.ConeGeometry(1, 1, 5).toNonIndexed(), q = new THREE.Quaternion(), e = new THREE.Euler(), hoch = V3(0, 1, 0), zott = (b, x, y, z, nx, ny, l, br = 0.028) => { const w = V3(nx * 0.3, ny * 0.3 - 0.8, 0.55 + (r() - 0.5) * 0.3).normalize(); e.setFromQuaternion(q.setFromUnitVectors(hoch, w)); b.add(G, c.clone().multiplyScalar(0.84 + r() * 0.26).getHex(), x + w.x * l * 0.3, y + w.y * l * 0.3, z + w.z * l * 0.3, e.x, e.y, e.z, br, l, br); };
      for (let i = 0; i < 170; i++) { const a = r() * 6.28, z = -0.36 + r() * 0.46, R = lerp(0.165, 0.25, smooth(-0.36, 0.05, z)); zott(T.hals, Math.cos(a) * R * 0.95, 0.02 + Math.sin(a) * R, z, Math.cos(a), Math.sin(a), 0.11 + r() * 0.07); }
      for (let i = 0; i < 150; i++) { const z = -0.66 + r() * 1.5, a = -Math.PI / 2 + (r() - 0.5) * 2.6; zott(T.leib, Math.cos(a) * 0.35, 0.8 + Math.sin(a) * 0.365, z, Math.cos(a), Math.sin(a), 0.1 + r() * 0.08); }
      for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, z = S_ => S_ + (r() - 0.5) * 0.3; zott(T.leib, s * (0.255 + r() * 0.05), 0.5 + r() * 0.3, z(i % 4 < 2 ? -0.5 : 0.56), s, 0, 0.14 + r() * 0.07); }
      for (const n of ['vo', 'ho']) for (let i = 0; i < 44; i++) { const a = r() * 6.28, y = -0.27 + r() * 0.24; zott(T[n], Math.cos(a) * 0.085, y, Math.sin(a) * 0.1, Math.cos(a), 0, 0.1 + r() * 0.06); }
      for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; zott(k, s * (0.12 + r() * 0.04), -0.1 + r() * 0.16, 0.0 + r() * 0.08, s, 0, 0.1 + r() * 0.04, 0.024); } _umfarb(T.leib, D, (x, y, z) => smooth(0.62, 0.4, y) * 0.7); _umfarb(T.vo, D, (x, y) => smooth(-0.02, -0.34, y) * 0.75); _umfarb(T.ho, D, (x, y) => smooth(-0.02, -0.34, y) * 0.75); _umfarb(T.un, D, (x, y) => 0.75 + smooth(-0.05, -0.2, y) * 0.25);
      T.un.add(_ball, D, 0, -0.285, -0.05, 0, 0, 0, 0.12, 0.05, 0.16); for (let i = -2; i <= 2; i++) T.un.add(new THREE.ConeGeometry(0.013, 0.085, 6), 0x1a1512, i * 0.042, -0.285, -0.205 + Math.abs(i) * 0.012, -2.0, 0, 0);
    } },
  kuh: { farben: [[0xefe8dc, 0x2a221c], [0x8a4f2c, 0x3a2416], [0xefe8dc, 0x7a4526]], farbe: 0xefe8dc, dunkel: 0x2a221c, hoch: 0.76, l1: 0.38, l2: 0.42, sx: 0.2, zv: -0.58, zh: 0.66, leib: [[0, 1.12, 1.0, 0.04, 0.05], [0, 1.09, 0.93, 0.2, 0.24], [0, 1.05, 0.66, 0.32, 0.36], [0, 0.97, 0.15, 0.375, 0.42], [0, 0.98, -0.32, 0.33, 0.4], [0, 1.05, -0.66, 0.25, 0.33], [0, 1.08, -0.82, 0.13, 0.18], [0, 1.08, -0.88, 0.04, 0.05]], halsP: [0, 1.14, -0.7], hals: [[0, -0.1, 0.16, 0.16, 0.27], [0, 0.0, -0.12, 0.13, 0.22], [0, 0.1, -0.34, 0.105, 0.155]], kopfP: [0, 0.13, -0.36], kopf: [[0, 0.06, 0.08, 0.06, 0.07], [0, 0.05, 0, 0.115, 0.125], [0, 0.0, -0.13, 0.11, 0.12], [0, -0.1, -0.28, 0.08, 0.088], [0, -0.18, -0.4, 0.08, 0.075], [0, -0.2, -0.46, 0.04, 0.04]], bein: [0.085, 0.13, 0.05, 0.036], ohr: [0.001, 0.001, 0], nase: 0xc9988a,
    extra(T, F, D) {
      const bunt = F === 0xefe8dc; if (bunt) { for (const [n, v] of [['leib', 0], ['hals', 3], ['kopf', 7]]) _umfarb(T[n], D, (x, y, z) => smooth(0.5, 0.56, noise(x * 2.3 + 9 + v, z * 2.1 + y * 1.4 + 4, 41) )); _umfarb(T.un, 0xd8ccb8, () => 0.5); } else { _umfarb(T.un, 0xe8dcc8, (x, y) => smooth(-0.15, -0.25, y) * 0.8); _umfarb(T.kopf, 0xe8dcc8, (x, y, z) => smooth(0.05, 0.02, Math.abs(x))); }
      _umfarb(T.kopf, 0xc9988a, (x, y, z) => smooth(-0.33, -0.4, z)); for (const s of [-1, 1]) { T.kopf.add(loft([[s * 0.07, 0.15, 0, 0.026, 0.026], [s * 0.18, 0.19, -0.01, 0.021, 0.021], [s * 0.25, 0.28, -0.05, 0.013, 0.013], [s * 0.255, 0.34, -0.08, 0.003, 0.003]], 8, { up: V3(0, 0, 1) }), 0xd8ccb0).add(_ball, 0x1a1210, s * 0.035, -0.17, -0.48, 0, 0, 0, 0.014).add(_ball, bunt ? D : F, s * 0.185, 0.085, 0.02, 0.2, s * 0.25, s * -0.25, 0.085, 0.045, 0.022); }
      T.leib.add(_ball, 0xd8a294, 0, 0.6, 0.42, 0, 0, 0, 0.14, 0.11, 0.17); for (const a of [-0.06, 0.06]) for (const b of [0.34, 0.5]) T.leib.add(new THREE.CylinderGeometry(0.016, 0.013, 0.08, 7), 0xc98c7e, a, 0.48, b); T.schwanz.add(loft([[0, 0.02, 0, 0.022, 0.022], [0, -0.1, 0.08, 0.018, 0.018], [0, -0.45, 0.11, 0.013, 0.013], [0, -0.62, 0.1, 0.01, 0.01]], 7, UPV), F).add(_ball, D, 0, -0.68, 0.1, 0, 0, 0, 0.035, 0.1, 0.035);
    } },
  schwein: { farben: [[0xdba392, 0xc98878], [0xdba392, 0x4a3a36], [0x6a5048, 0x3a2c28]], farbe: 0xdba392, dunkel: 0xc98878, hoch: 0.37, l1: 0.18, l2: 0.19, sx: 0.125, zv: -0.33, zh: 0.36, leib: [[0, 0.55, 0.6, 0.03, 0.03], [0, 0.54, 0.55, 0.14, 0.15], [0, 0.53, 0.35, 0.215, 0.225], [0, 0.5, 0, 0.24, 0.245], [0, 0.52, -0.32, 0.215, 0.235], [0, 0.55, -0.5, 0.15, 0.17], [0, 0.55, -0.56, 0.04, 0.05]], halsP: [0, 0.57, -0.42], hals: [[0, -0.02, 0.1, 0.17, 0.19], [0, 0, -0.06, 0.155, 0.165], [0, 0, -0.16, 0.13, 0.135]], kopfP: [0, 0, -0.18], kopf: [[0, 0.02, 0.06, 0.07, 0.07], [0, 0.02, 0, 0.125, 0.125], [0, 0, -0.09, 0.1, 0.1], [0, -0.03, -0.18, 0.06, 0.062], [0, -0.04, -0.24, 0.052, 0.054], [0, -0.04, -0.255, 0.05, 0.052]], bein: [0.07, 0.095, 0.036, 0.03], ohr: [0.05, 0.12, 0.5], nase: 0xc98070,
    extra(T, F, D) { if (D !== 0xc98878) _umfarb(T.leib, D, (x, y, z) => smooth(0.56, 0.6, noise(x * 4 + 3, z * 3.4 + y * 2, 42))); T.kopf.add(new THREE.CylinderGeometry(0.052, 0.054, 0.02, 14), 0xd08c7c, 0, -0.04, -0.3, Math.PI / 2); for (const s of [-1, 1]) T.kopf.add(_ball, 0x6a3a34, s * 0.02, -0.038, -0.311, 0, 0, 0, 0.011, 0.015, 0.006); const L = []; for (let i = 0; i <= 12; i++) { const a = i * 0.9; L.push([Math.sin(a) * 0.035, Math.cos(a) * 0.035 - 0.035, i * 0.008, 0.011, 0.011]); } T.schwanz.add(loft(L, 6, { sub: 2, up: V3(0, 0, 1) }), F); } },
  schaf: { farben: [[0xe6dfcd, 0x2e2622], [0xd8ceb8, 0xcbb9a0], [0x6a5a4c, 0x2e2622]], farbe: 0xe6dfcd, dunkel: 0x2e2622, hoch: 0.43, l1: 0.2, l2: 0.25, sx: 0.115, zv: -0.27, zh: 0.3, leib: [[0, 0.68, 0.52, 0.05, 0.05], [0, 0.67, 0.45, 0.2, 0.2], [0, 0.66, 0.24, 0.265, 0.25], [0, 0.65, -0.05, 0.275, 0.26], [0, 0.67, -0.3, 0.24, 0.24], [0, 0.71, -0.44, 0.14, 0.15], [0, 0.72, -0.49, 0.05, 0.05]], halsP: [0, 0.77, -0.36], hals: [[0, -0.05, 0.08, 0.14, 0.16], [0, 0.06, -0.06, 0.12, 0.13], [0, 0.14, -0.15, 0.09, 0.1]], kopfP: [0, 0.15, -0.15], kopf: [[0, 0.03, 0.06, 0.05, 0.05], [0, 0.03, 0, 0.078, 0.082], [0, 0, -0.08, 0.066, 0.072], [0, -0.05, -0.17, 0.044, 0.048], [0, -0.07, -0.22, 0.025, 0.028]], bein: [0.05, 0.065, 0.024, 0.02], ohr: [0.001, 0.001, 0], nase: 0x1a1412,
    extra(T, F, D) { _umfarb(T.kopf, D, () => 1); _umfarb(T.un, D, () => 1); _umfarb(T.vo, D, (x, y) => smooth(-0.06, -0.14, y)); _umfarb(T.ho, D, (x, y) => smooth(-0.06, -0.14, y)); for (const s of [-1, 1]) T.kopf.add(_ball, 0xd8b050, s * 0.062, 0.03, -0.078, 0, 0, 0, 0.012).add(_ball, 0x0a0806, s * 0.068, 0.03, -0.083, 0, 0, 0, 0.008).add(_ball, D, s * 0.115, 0.05, 0.01, 0, s * 0.2, s * -0.35, 0.056, 0.026, 0.014);
      const r = seeded(77), c = new THREE.Color(F); for (let i = 0; i < 74; i++) { const z = -0.42 + r() * 0.92, a = -0.9 + r() * (Math.PI + 1.8), q = Math.sqrt(Math.max(0.1, 1 - ((z - 0.03) / 0.56) ** 2)), g = 0.075 + r() * 0.05; T.leib.add(_klein, c.clone().multiplyScalar(0.86 + r() * 0.2).getHex(), Math.cos(a) * 0.245 * q, 0.66 + Math.sin(a) * 0.235 * q, z, r() * 3, r() * 3, 0, g, g, g * 1.1); } for (let i = 0; i < 9; i++) T.kopf.add(_klein, F, (r() - 0.5) * 0.11, 0.09 + r() * 0.03, 0.04 - r() * 0.07, 0, r() * 3, 0, 0.042); for (let i = 0; i < 14; i++) { const t = r(), a = r() * 6.28; T.hals.add(_klein, F, Math.cos(a) * 0.11, 0.0 + t * 0.12 + Math.sin(a) * 0.1, 0.05 - t * 0.17, 0, r() * 3, 0, 0.062); } } },
  huhn: { sx: 0.07, hoch: 0.2 }, alligator: { sx: 0.16, hoch: 0.2 }
});
/* Huhn und Hahn: Leib, Kopf, zwei Beine */
const HUHNFARBEN = [[0xe8dcc8, 0xc8b898, 0], [0xa8683a, 0x5a3420, 0], [0x8a4a22, 0x1c2a24, 1], [0x4a4440, 0x2a2624, 0]], _huhnGeo = {};
function huhnTeile(fi) {
  if (_huhnGeo[fi]) return _huhnGeo[fi]; const [F, D, hahn] = HUHNFARBEN[fi], T = {}; let b = new Batch(); b.add(loft([[0, 0.34, 0.17, 0.02, 0.03], [0, 0.3, 0.12, 0.055, 0.06], [0, 0.27, 0.02, 0.085, 0.09], [0, 0.28, -0.08, 0.075, 0.085], [0, 0.34, -0.13, 0.042, 0.05], [0, 0.4, -0.145, 0.028, 0.03]], 14), F); for (const s of [-1, 1]) b.add(_ball, D, s * 0.08, 0.285, 0.02, 0.25, s * 0.1, 0, 0.022, 0.062, 0.11); for (let i = -2; i <= 2; i++) b.add(_ball, D, i * 0.016, hahn ? 0.42 : 0.38, 0.19, hahn ? -0.5 : -0.75, i * 0.12, 0, 0.012, hahn ? 0.13 : 0.085, 0.035); if (hahn) _umfarb(b, 0xd88a2a, (x, y, z) => smooth(0.3, 0.36, y) * smooth(-0.06, -0.1, z)); T.leib = b.geometry();
  b = new Batch(); b.add(_ball, hahn ? 0xd88a2a : F, 0, 0, 0, 0, 0, 0, 0.032, 0.036, 0.04).add(new THREE.ConeGeometry(0.013, 0.045, 7), 0xd8a030, 0, -0.005, -0.052, -Math.PI / 2); const g = hahn ? 1.6 : 0.9; for (let i = 0; i < 4; i++) b.add(_ball, 0xb8241c, 0, 0.038 + (i === 1 || i === 2 ? 0.006 : 0) * g, -0.024 + i * 0.016, 0, 0, 0, 0.005, 0.013 * g, 0.009); for (const s of [-1, 1]) b.add(_ball, 0x100a08, s * 0.027, 0.008, -0.018, 0, 0, 0, 0.006).add(_ball, 0xb8241c, s * 0.01, -0.034, -0.03, 0, 0, 0, 0.006, 0.014 * g, 0.006); T.kopf = b.geometry();
  b = new Batch(); b.add(new THREE.CylinderGeometry(0.024, 0.011, 0.07, 8), F, 0, -0.02, 0).add(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 6), 0xd09a3a, 0, -0.115, 0); for (const w of [-0.5, 0, 0.5]) b.add(_ball, 0xd09a3a, -Math.sin(w) * 0.022, -0.192, -Math.cos(w) * 0.022, 0, w, 0, 0.005, 0.005, 0.026); T.bein = b.geometry(); return (_huhnGeo[fi] = T);
}
const _netz = (g, par, p, mat = M.fell) => { const q = new THREE.Mesh(g, mat); q.castShadow = q.receiveShadow = true; q.position.set(...p); par.add(q); return q; };
class Huhn {
  constructor(art, fi = 0) { const T = huhnTeile(fi % 4); this.art = 'huhn'; this.root = new THREE.Group(); this.leib = new THREE.Group(); this.root.add(this.leib); _netz(T.leib, this.leib, [0, 0, 0]); this.kopf = _netz(T.kopf, this.leib, [0, 0.43, -0.155]); this.bein = [-1, 1].map(s => _netz(T.bein, this.leib, [s * 0.035, 0.2, 0])); this.t = Math.random() * 9; this.ph = 0; this.fall = 0; this.S = { zv: -0.1, zh: 0.12, leib: [0, 0, 0, [0, 0.28, 0, 0.1, 0.13]], kopf: [0, 0, [0, 0, 0, 0, 0.05], [0, -0.06, 0]] }; }
  pose(dt, v, o = {}) {
    this.t += dt; if (o.tot) { this.fall = Math.min(1, this.fall + dt * 2.5); this.leib.rotation.z = this.fall * 1.5; this.leib.position.set(-0.25 * this.fall, 0.06 * this.fall, 0); return; } this.ph += dt * (v > 0.05 ? 7 + v * 3.2 : 0); const A = clamp(v * 0.5, 0, 0.8); this.bein.forEach((b, i) => (b.rotation.x = Math.sin(this.ph + i * Math.PI) * A)); const pick_ = o.gras && Math.sin(this.t * 0.9) > 0.1 ? 1 : 0; this.pk = damp(this.pk || 0, pick_, 6, dt); const h = this.pk * (0.8 + 0.2 * Math.sin(this.t * 11));
    this.leib.rotation.x = -h * 0.75; this.leib.position.y = h * 0.03 + Math.abs(Math.sin(this.ph)) * A * 0.02; this.kopf.position.set(0, 0.43 - h * 0.05, -0.155 + Math.sin(this.ph * 2) * A * 0.03 - h * 0.03); this.kopf.rotation.set(-h * 0.5, v > 0.1 ? 0 : Math.round(Math.sin(this.t * 1.3) * 1.4) * 0.5 * (1 - h), 0);
  }
}
/* Alligator: flacher Leib, drei Schwanzstücke, Kiefer */
let _alliGeo;
function alliTeile() {
  if (_alliGeo) return _alliGeo; const F = 0x4c5138, D = 0x2e3324, B = 0xb0a67e, T = {}, zacken = (b, z0, z1, x, y, h, n) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; for (const s of x ? [-1, 1] : [0]) b.add(new THREE.ConeGeometry(0.03, h, 4), D, s * x * (1 - t * 0.35), y - t * 0.02, lerp(z0, z1, t), 0.25, 0, 0, 1, 1, 1.5); } }, bauch = b => _umfarb(b, B, (x, y, z) => smooth(0.1, 0.03, y) * 0.9);
  let b = new Batch(); b.add(loft([[0, 0.17, 0.72, 0.13, 0.115], [0, 0.17, 0.5, 0.2, 0.135], [0, 0.17, 0.05, 0.255, 0.155], [0, 0.175, -0.4, 0.22, 0.145], [0, 0.18, -0.62, 0.165, 0.125], [0, 0.18, -0.74, 0.14, 0.11]], 18), F); bauch(b); zacken(b, -0.55, 0.68, 0.055, 0.32, 0.075, 11); zacken(b, -0.45, 0.6, 0.15, 0.285, 0.055, 9); T.leib = b.geometry();
  const S = [[0.13, 0.115, 0.1, 0.1, 0.5], [0.1, 0.1, 0.066, 0.085, 0.5], [0.066, 0.085, 0.008, 0.02, 0.62]]; S.forEach(([a, c, d, e, l], i) => { const q = new Batch(); q.add(loft([[0, 0, -0.03, a, c], [0, 0, l * 0.5, (a + d) / 2, (c + e) / 2], [0, 0, l + 0.02, d, e]], 14), F); _umfarb(q, B, (x, y) => smooth(-0.05, -0.1, y) * 0.8); zacken(q, 0.02, l - 0.04, i < 1 ? 0.045 : 0, c + 0.015, 0.09, 5); T['s' + i] = q.geometry(); });
  b = new Batch(); b.add(loft([[0, 0.02, 0.1, 0.135, 0.09], [0, 0.03, -0.05, 0.155, 0.085], [0, 0.02, -0.2, 0.125, 0.06], [0, 0.005, -0.42, 0.095, 0.042], [0, 0.005, -0.6, 0.098, 0.045], [0, 0, -0.66, 0.05, 0.025]], 16), F); for (const s of [-1, 1]) { b.add(_ball, F, s * 0.082, 0.1, -0.07, 0, 0, 0, 0.042, 0.04, 0.05).add(_ball, 0xd8b840, s * 0.105, 0.11, -0.09, 0, 0, 0, 0.022).add(_ball, 0x080806, s * 0.118, 0.112, -0.098, 0, 0, 0, 0.007, 0.018, 0.01).add(_ball, D, s * 0.03, 0.05, -0.61, 0, 0, 0, 0.022, 0.014, 0.02); for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.01, 0.04, 5), 0xf0e8d4, s * lerp(0.115, 0.088, i / 8), -0.045, -0.2 - i * 0.05, Math.PI, 0, 0); } T.kopf = b.geometry();
  b = new Batch(); b.add(loft([[0, 0, 0.02, 0.13, 0.045], [0, 0, -0.16, 0.12, 0.04], [0, 0, -0.42, 0.085, 0.032], [0, 0, -0.6, 0.08, 0.03], [0, 0.005, -0.64, 0.04, 0.018]], 14), B); _umfarb(b, 0xa8685c, (x, y) => smooth(0.01, 0.025, y)); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(0.009, 0.036, 5), 0xf0e8d4, s * lerp(0.098, 0.07, i / 7), 0.035, -0.2 - i * 0.05); T.kiefer = b.geometry();
  b = new Batch(); b.add(loft([[0, 0, 0, 0.06, 0.065], [0.13, -0.02, 0, 0.05, 0.055], [0.195, -0.1, -0.015, 0.038, 0.042], [0.2, -0.16, -0.025, 0.032, 0.036]], 10, { up: V3(0, 0, 1) }), F).add(_ball, F, 0.2, -0.155, -0.05, 0, -0.3, 0, 0.055, 0.02, 0.085); for (const w of [-0.5, 0, 0.5]) b.add(new THREE.ConeGeometry(0.01, 0.05, 5), D, 0.215 + w * 0.06, -0.16, -0.14, -1.7, 0, 0); T.bein = b.geometry(); return (_alliGeo = T);
}
class Echse {
  constructor() { const T = alliTeile(); this.art = 'alligator'; this.root = new THREE.Group(); this.leib = new THREE.Group(); this.leib.scale.setScalar(1.25); this.root.add(this.leib); _netz(T.leib, this.leib, [0, 0, 0]); let p = this.leib, z = 0.7, y = 0.17; this.sw = [0, 1, 2].map(i => { const g = new THREE.Group(); g.position.set(0, y, z); p.add(g); _netz(T['s' + i], g, [0, 0, 0]); p = g; y = 0; z = 0.5; return g; }); this.kopf = new THREE.Group(); this.kopf.position.set(0, 0.18, -0.74); this.leib.add(this.kopf); _netz(T.kopf, this.kopf, [0, 0.03, 0]); this.kiefer = _netz(T.kiefer, this.kopf, [0, -0.045, 0]); this.bein = []; for (const zz of [-0.45, 0.45]) for (const s of [-1, 1]) { const q = _netz(T.bein, this.leib, [s * 0.16, 0.165, zz]); q.scale.x = s; this.bein.push(q); } this.t = Math.random() * 9; this.ph = 0; this.fall = 0; this.auf = 0; this.S = { zv: -0.6, zh: 0.9, leib: [0, 0, 0, [0, 0.2, 0, 0.2, 0.25]], kopf: [0, 0, [0, 0, 0, 0, 0.16], [0, 0, -0.6]] }; }
  /* o.maul 0..1 offen, o.schwimmt: Beine angelegt, Schwanz treibt */
  pose(dt, v, o = {}) {
    this.t += dt; if (o.tot) { this.fall = Math.min(1, this.fall + dt * 1.2); this.leib.rotation.z = this.fall * 3; this.leib.position.y = this.fall * 0.38; this.kiefer.rotation.x = this.fall * -0.35; return; } this.ph += dt * (1 + v * 2.6); const A = 0.08 + clamp(v * 0.11, 0, 0.42); this.sw.forEach((g, i) => (g.rotation.y = Math.sin(this.ph - i * 0.9) * A * (1 + i * 0.35))); this.leib.rotation.y = Math.sin(this.ph + 0.9) * A * 0.3; this.auf = damp(this.auf, o.maul || 0, 14, dt); this.kopf.rotation.set(this.auf * 0.35, Math.sin(this.ph + 1.6) * A * 0.5 + (o.dreh || 0), 0); this.kiefer.rotation.x = -this.auf * 0.75;
    this.bein.forEach((b, i) => { const w = Math.sin(this.ph * 1.6 + (i === 0 || i === 3 ? 0 : Math.PI)); b.rotation.y = o.schwimmt ? b.scale.x * -1.0 : w * clamp(v, 0, 1) * 0.5; b.rotation.z = o.schwimmt ? 0 : Math.max(0, Math.cos(this.ph * 1.6 + (i === 0 || i === 3 ? 0 : Math.PI))) * clamp(v, 0, 1) * 0.3 * b.scale.x; });
  }
}
{ const alt = Vierbeiner, NEU = { huhn: Huhn, alligator: Echse }; Vierbeiner = function (art, fi, sattel) { return NEU[art] ? new NEU[art](art, fi) : new alt(art, fi, sattel); }; }

/* ---------- Werte ---------- */
Object.assign(WILD, {
  baer: { name: 'Bär', akk: 'einen Bären', hp: 430, lauf: 8.8, sinn: 27, beute: { baerfell: 1, fleisch: 4 } }, kuh: { name: 'Kuh', hp: 170, lauf: 5.2, sinn: 2.2, beute: { leder: 2, fleisch: 4 } }, schwein: { name: 'Schwein', hp: 80, lauf: 5, sinn: 2, beute: { fleisch: 3 } },
  schaf: { name: 'Schaf', hp: 50, lauf: 6, sinn: 3, beute: { wolle: 2, fleisch: 2 } }, huhn: { name: 'Huhn', tun: ' rupfen', hp: 8, lauf: 4.2, sinn: 1.7, beute: { feder: 2, fleisch: 1 } }, alligator: { name: 'Alligator', hp: 210, lauf: 4.8, sinn: 15, beute: { leder: 2, fleisch: 2 } }
});
const HOFTIERE = ['kuh', 'schwein', 'schaf', 'huhn'];
/* kind: hof = bleibt auf dem Platz, herde = zieht gemeinsam umher, rudel, baer, alli. ruf = Gruppe, die es übel nimmt. zahm = Rudel des Begleiters: Wer dort ein Tier gewonnen hat, den lassen sie in Ruhe */
const HERDEN = [
  { kind: 'hof', welt: 'tal', ort: [-204, -26], r: 12, L: { kuh: 4 }, ruf: 'stadt' }, { kind: 'hof', welt: 'tal', ort: [-231, -28], r: 7, L: { schwein: 3, huhn: 3 }, ruf: 'stadt' },
  { kind: 'hof', welt: 'tal', ort: [-38, 34], r: 8, L: { huhn: 5 }, ruf: 'stadt' }, { kind: 'hof', welt: 'tal', ort: [34, -36], r: 9, L: { schaf: 3, huhn: 2 }, ruf: 'stadt' },
  { kind: 'hof', welt: 'tal', ort: [-110, 152], r: 8, L: { huhn: 4, schaf: 2 }, ruf: 'siedler' }, { kind: 'hof', welt: 'tal', ort: [-176, 196], r: 8, L: { huhn: 4, schaf: 3 }, ruf: 'dorf' },
  { kind: 'herde', welt: 'tal', ort: [-8, -130], r: 20, L: { schaf: 10 }, ruf: 'stadt' },
  { kind: 'rudel', welt: 'tal', ort: [-262, -165], r: 16, n: 5, zahm: 'wolf', modell: 'grauwolf', d: { name: 'Wolf', hp: 100, lauf: 9.6, sinn: 21, beute: { wolf: 1, fleisch: 1 } }, biss: 13 }, { kind: 'rudel', welt: 'tal', ort: [-168, 78], r: 14, n: 4, zahm: 'kojote', modell: 'wolf', d: { name: 'Kojote', hp: 70, lauf: 8.6, sinn: 17, beute: { wolf: 1, fleisch: 1 } }, biss: 9 },
  /* kleines Rudel, das um die Schafweide streift */ { kind: 'rudel', welt: 'tal', ort: [72, -112], r: 12, n: 3, zahm: 'wolf', modell: 'grauwolf', d: { name: 'Wolf', hp: 100, lauf: 9.6, sinn: 19, beute: { wolf: 1, fleisch: 1 } }, biss: 13 },
  { kind: 'baer', welt: 'tal', ort: [95, -205], r: 18, L: { baer: 1 } }, { kind: 'baer', welt: 'tal', ort: [-290, 15], r: 16, L: { baer: 1 } }, { kind: 'baer', welt: 'tal', ort: [140, 262], r: 18, L: { baer: 1 } },
  { kind: 'alli', welt: 'tal', ort: [20, 0], r: 16, L: { alligator: 2 } }, { kind: 'alli', welt: 'tal', ort: [225, 0], r: 16, L: { alligator: 2 } }
];

/* ---------- Ein Tier, das zu einer Gruppe gehört ---------- */
class Wesen extends Tier {
  constructor(art, x, z, H, fi = 0) { super(art, x, z, H.modell, fi); this.H = H; if (H.d) { this.d = H.d; this.hp = H.d.hp; } this.auf = 0; this.maul = 0; this.ruft = rand(4, 30); this.ziel = [x, z]; if (H.kind === 'alli') this.pos.y = WASSER - 0.33; if (H.kind === 'hai') this.pos.y = WASSER - 1.5; }
  pose(dt) {
    if (!this.H) return super.pose(dt); const m = this.modell, k = this.H.kind; m.root.position.copy(this.pos); m.root.rotation.y = this.yaw; if (!this.tot && this.fern > 55 && (this.takt = !this.takt)) return;
    m.pose(dt, this.v, { gras: this.frisst || (k !== 'rudel' && this.zust === 'ruhe' && this.v < 0.1 && !this.wittert), tot: this.tot, maul: this.maul, schwimmt: k === 'alli' && this.pos.y < WASSER - 0.25 && W.hoehe(this.pos.x, this.pos.z) < WASSER - 0.5, nick: this.nick, quer: this.quer }); this.maul = Math.max(0, this.maul - dt * 2.4);
    /* Bär: aufrichten um die Hinterpfoten */
    if (this.art === 'baer' && !this.tot) { this.hoch = damp(this.hoch || 0, this.auf, 4, dt); baerHoch(m, this.hoch); }
  }
  /* o.tier = von einem Tier gebissen, sonst war es der Spieler oder sein Gefecht */
  schaden(d, dir, o) {
    const tier = o && o.tier, H = this.H; this.hp -= d; Ton.play('treffer', this.pos); if (this.hp <= 0 && !this.tot) { this.tot = true; this.v = 0; this.tZeit = 0; H.tot[this.art] = (H.tot[this.art] || 0) + 1; H.ruhe = G.t; if (H.kind === 'rudel' || this.art === 'baer') Ton.play(this.art === 'baer' ? 'brumm' : 'knurr', this.pos); if (H.kind === 'alli') this.pos.y = Math.max(this.pos.y, WASSER - 0.5); if (!tier && HOFTIERE.includes(this.art)) TIERLEBEN.strafe(this); }
    if (tier) { if (!this.tot && H.kind !== 'rudel') this.flieh(tier); return; } if (H.kind === 'rudel') { H.wut = 30; H.beute = null; } else if (this.art === 'baer') { this.wut = 12; this.zust = 'jagd'; } else if (H.kind === 'alli') this.pause = 0; else if (H.kind === 'hai') { this.scheu = 11; this.kreis = 0; TIERLEBEN.abgewehrt = (TIERLEBEN.abgewehrt || 0) + 1; } else this.flieh(P1.pos);
  }
  flieh(p) {
    const H = this.H, k = H && H.kind; if (k === 'rudel' || k === 'baer' || k === 'alli' || k === 'hai' || this.tot) return; const neu = this.zust !== 'flucht'; super.flieh(p); if (neu && Math.random() < 0.5) TIERLEBEN.laut(this); this.t = rand(2.5, 4.5); if (k === 'herde' && neu) for (const t of H.da) if (!t.tot && t.zust !== 'flucht' && t.pos.distanceTo(this.pos) < 16) { t.zust = 'flucht'; t.t = this.t + rand(-0.6, 0.6); t.fw = this.fw + rand(-0.25, 0.25); }
  }
  update(dt) {
    if (this.weg || !this.H.da) { this.weg = true; return; } const d = (this.fern = this.pos.distanceTo(P1.pos)), H = this.H; this.t -= dt; this.modell.root.visible = d < (TOUCH.an ? 95 : 150); if (this.tot) { this.tZeit += dt; if (H.kind === 'alli' || H.kind === 'hai') this.pos.y = Math.max(W.hoehe(this.pos.x, this.pos.z), damp(this.pos.y, WASSER - 0.5, 1, dt)); this.pose(dt); if (this.leer || this.tZeit > 150) this.weg = true; return; }
    if ((this.ruft -= dt) < 0) { this.ruft = rand(14, 50); if (d < 45 && H.kind !== 'alli' && H.kind !== 'hai') TIERLEBEN.laut(this); } TIERLEBEN[H.kind](this, dt, d); if (H.kind !== 'alli' && H.kind !== 'hai') this.pos.y = damp(this.pos.y, W.hoehe(this.pos.x, this.pos.z), 20, dt); this.pose(dt);
  }
  /* grasen und umherziehen im Kreis um (x, z) */
  weide(dt, x, z, r, v) {
    if (this.zust === 'flucht') { this.geh(dt, this.fw, this.d.lauf); if (this.t < 0) this.zust = 'ruhe'; return; } this.zust = 'ruhe'; if (this.t < 0) { this.t = rand(3, 11); this.wander = Math.random() < 0.55; if (dist2d(this.pos.x, this.pos.z, x, z) > r) this.wander = true; const a = rand(6.28), q = Math.sqrt(Math.random()) * r; this.ziel = [x + Math.cos(a) * q, z + Math.sin(a) * q]; }
    if (this.wander) { const [a, b] = this.ziel, e = dist2d(a, b, this.pos.x, this.pos.z); if (e < 0.8 || !this.geh(dt, Math.atan2(-(a - this.pos.x), -(b - this.pos.z)), e > r * 1.6 ? v * 2.4 : v)) this.wander = false; } else this.v = damp(this.v, 0, 6, dt);
  }
  zu(dt, p, v) { return this.geh(dt, this.um > 0 ? this.fw : Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)), v) || ((this.um = 0.5), false); }
}
/* k = 0 steht auf allen vieren, 1 aufgerichtet; die Hinterpfoten bleiben stehen */
function baerHoch(m, k) { if (k < 0.01) return; const a = k * 1.12, s = Math.sin(a), c = Math.cos(a), h = TIERE.baer.hoch, z = TIERE.baer.zh; m.leib.rotation.x += a; m.leib.position.y += h - h * c + z * s; m.leib.position.z = z * (1 - c) - h * s; for (const i of [2, 3]) { m.ob[i].rotation.x = -a * 0.95; m.un[i].rotation.x = 0; } for (const i of [0, 1]) { m.ob[i].rotation.x = -0.5 * k + Math.sin(m.t * 3 + i) * 0.14 * k; m.un[i].rotation.x = 0.7 * k; } m.hals.rotation.x = -a * 0.55; m.kopf.rotation.x = -a * 0.3; }

const TIERLEBEN = {
  takt: 0,
  gilt: () => G.art === 'story' && !PORTAL.innen && !NETZ.drin,
  neu() { for (const H of HERDEN) { H.da = null; H.tot = {}; H.wut = 0; H.beute = null; } this.gesagt = {}; },
  /* Tier einer Zähm-Mission: solange ist das Rudel fort */
  stoert(H) { if (!H.zahm) return false; const w = BEGL.wild; return (w && w.art === H.zahm && !w.heim_) || (Mission.aktiv && Mission.m && Mission.m.zahm === H.zahm); },
  vertraut: H => !!P1.zahm[H.zahm],
  update(dt) {
    if (!this.gilt()) return; for (const H of HERDEN) if (H.da && H.welt === WELT.ort) { H.wut = Math.max(0, (H.wut || 0) - dt); if (H.kind === 'herde') this.zieh(H, dt); if (H.kind === 'rudel') this.lenk(H, dt); }
    if ((this.takt -= dt) > 0) return; this.takt = 0.5;
    for (const H of HERDEN) { if (H.welt !== WELT.ort) continue; H.tot = H.tot || {}; const d = dist2d(P1.pos.x, P1.pos.z, H.ort[0], H.kind === 'alli' ? flussZ(H.ort[0]) : H.ort[1]); if (H.da) { H.da = H.da.filter(t => !t.weg); if (d > 205 + H.r || this.stoert(H)) { for (const t of H.da) t.weg = true; H.da = null; } } else if (d < 165 + H.r && !this.stoert(H) && !(H.wenn && !H.wenn())) this.stell(H); if (!H.da && G.t - (H.ruhe || 0) > 300) H.tot = {}; }
  },
  stell(H) {
    H.da = []; H.mitte = [...H.ort]; if (H.wer) VOEGEL.vorher(H); H.zugT = 0; H.hunger = rand(25, 90); H.beute = null; const L = H.L || { wolf: H.n }, k = TOUCH.an ? 0.6 : 1; for (const art in L) for (let i = 0, n = Math.ceil(L[art] * (L[art] > 2 ? k : 1)) - (H.tot[art] || 0); i < n; i++) { let p; if (H.kind === 'alli') { const x = H.ort[0] + (i * 2 - 1) * 8; p = V3(x, 0, flussZ(x)); } else if (H.kind === 'hai') p = V3(H.ort[0] + (i ? 5 : -5), 0, H.ort[1] + H.r * (i ? 1 : -1)); else p = freiePos(H.ort[0], H.ort[1], H.r * 0.8); const t = new (H.wer || Wesen)(art, p.x, p.z, H, art === 'huhn' ? (i === 0 ? 2 : i % 2 ? 1 : 0) : art === 'schaf' ? (i % 4 === 3 ? 1 : i === 5 ? 2 : 0) : art === 'kuh' ? i % 3 : art === 'schwein' ? i : 0); H.da.push(t); }
  },
  laut(t) { const k = { kuh: 'muh', schwein: 'grunz', schaf: 'maeh', huhn: 'gack', baer: 'brumm' }[t.art] || (t.H.kind === 'rudel' && Himmel.nacht > 0.5 ? 'heulen' : ''); if (k) Ton.play(k, t.pos); },
  sag(k, text) { this.gesagt = this.gesagt || {}; if (this.gesagt[k]) return; this.gesagt[k] = 1; UI.meldung(text); },
  /* ein Hoftier ist durch den Spieler gestorben. Im Gefecht nimmt das niemand übel */
  strafe(t) {
    if (G.gegner.some(g => !g.tot && g.zust === 'kampf' && g.pos.distanceTo(P1.pos) < 90)) return; const k = t.art === 'huhn' ? 2 : 5, H = t.H; if (RUF.gilt() && H.ruf) { RUF.plus(H.ruf, -k); return this.sag('hof', 'Das Tier gehörte jemandem. So etwas spricht sich herum'); }
    if (WELT.fern) { const $ = Math.min(P1.geld, k * 2); P1.geld -= $; UI.meldung(`Das Tier gehörte jemandem: ${$} $ Strafe`); }
  },

  /* ---------- Hof und Herde ---------- */
  hof(t, dt, d) { const H = t.H; if (d < t.d.sinn && P1.tempo > 1.2 && P1.hp > 0 && t.zust !== 'flucht') { t.fw = Math.atan2(-(t.pos.x - P1.pos.x), -(t.pos.z - P1.pos.z)) + rand(-0.5, 0.5); t.zust = 'flucht'; t.t = rand(0.6, 1.2); if (t.art === 'huhn') Ton.play('gack', t.pos); } t.weide(dt, H.ort[0], H.ort[1], H.r, t.art === 'huhn' ? 0.55 : 0.8); },
  zieh(H, dt) { if ((H.zugT -= dt) < 0) { H.zugT = rand(25, 60); const a = rand(6.28), r = Math.sqrt(Math.random()) * H.r; H.nach = [H.ort[0] + Math.cos(a) * r, H.ort[1] + Math.sin(a) * r]; } const n = H.nach, e = dist2d(n[0], n[1], H.mitte[0], H.mitte[1]); if (e > 0.5) { H.mitte[0] += ((n[0] - H.mitte[0]) / e) * dt * 0.55; H.mitte[1] += ((n[1] - H.mitte[1]) / e) * dt * 0.55; } },
  herde(t, dt, d) { const H = t.H; if (d < t.d.sinn && P1.tempo > 2 && t.zust !== 'flucht') t.flieh(P1.pos); t.weide(dt, H.mitte[0], H.mitte[1], 7, 0.85); },

  /* ---------- Rudel ---------- */
  lenk(H, dt) {
    const L = H.da.filter(t => !t.tot); if (!L.length) return; const p = P1.pos, heim = dist2d(p.x, p.z, H.ort[0], H.ort[1]), nah = L.some(t => t.pos.distanceTo(p) < t.d.sinn * (P1.duck ? 0.5 : 1)), gut = this.vertraut(H) && !(H.wut > 0);
    const weit = Math.min(...L.map(t => t.pos.distanceTo(p))); if (H.jagt) { if (P1.hp <= 0 || weit > 48 || heim > 110 || gut) { H.jagt = false; H.satt = 12; } } else if (!gut && P1.hp > 0 && !P1.drohne && (H.wut > 0 || (nah && !((H.satt = (H.satt || 0) - dt) > 0)))) { H.jagt = true; H.beute = null; Ton.play('knurr', L[0].pos); this.sag('rudel' + H.zahm, H.zahm === 'wolf' ? 'Ein Wolfsrudel! Bleib nicht stehen, oder kämpfe' : 'Ein Kojotenrudel verteidigt seinen Platz'); } else if (gut && nah) this.sag('gut' + H.zahm, 'Das Rudel kennt dich und lässt dich in Ruhe');
    /* Hunger: Wild in der Nähe oder die Schafherde */
    if (!H.jagt && !H.beute && (H.hunger -= dt) < 0) { H.hunger = rand(70, 150); const herde = H.zahm === 'wolf' && HERDEN.find(q => q.kind === 'herde' && q.welt === H.welt); H.beute = [...G.tiere].filter(t => !t.tot && !t.herr && ['hirsch', 'hase', 'schaf', 'huhn'].includes(t.art) && (!t.H || t.H === herde || t.H.kind !== 'hof') && dist2d(t.pos.x, t.pos.z, H.ort[0], H.ort[1]) < (t.H === herde ? 210 : 60)).sort((a, b) => (b.H === herde) - (a.H === herde) || a.pos.distanceTo(L[0].pos) - b.pos.distanceTo(L[0].pos))[0] || null; H.hatz = 0; if (H.beute) { Ton.play('heulen', L[0].pos); if (H.beute.H === herde && herde && dist2d(p.x, p.z, H.beute.pos.x, H.beute.pos.z) < 90) UI.meldung('Wölfe an der Schafherde!'); } }
    const b = H.beute; if (b) { H.hatz += dt; if (b.weg || H.hatz > 60 || H.jagt) H.beute = null; else if (b.tot) { if ((H.mahl = (H.mahl || 0) + dt) > 14) { b.leer = true; H.beute = null; H.mahl = 0; } } else H.mahl = 0; }
  },
  rudel(t, dt, d) {
    const H = t.H, i = H.da.indexOf(t); t.beiss = (t.beiss || 0) - dt; t.um = (t.um || 0) - dt; t.frisst = false;
    if (H.jagt) { t.zust = 'jagd'; const p = P1.pos, a = i * 1.7 + G.t * 0.25, ring = t.beiss > 0.5 ? 4.5 : 0, w = Math.atan2(-(p.x - t.pos.x), -(p.z - t.pos.z)); if (d > 1.6 && t.nass(w, 1.6)) { t.v = 0; t.yaw = dampAngle(t.yaw, w, 7, dt); } else t.zu(dt, { x: p.x + Math.cos(a) * ring, z: p.z + Math.sin(a) * ring }, d > 1.5 || ring ? t.d.lauf : 0); if (d < 2 && t.beiss <= 0 && P1.hp > 0) { t.beiss = rand(1.8, 2.6); Ton.play('knurr', t.pos); P1.schaden(H.biss, t.pos); } return; }
    const b = H.beute; if (b) { t.zust = 'hatz'; const e = t.pos.distanceTo(b.pos); if (b.tot) { if (e > 1.3) t.zu(dt, b.pos, 2.5); else { t.v = damp(t.v, 0, 8, dt); t.yaw = dampAngle(t.yaw, Math.atan2(-(b.pos.x - t.pos.x), -(b.pos.z - t.pos.z)), 6, dt); t.frisst = true; } return; } t.zu(dt, b.pos, e > 40 ? 5 : t.d.lauf + 1.5); if (e < 14 && b.zust !== 'flucht') b.flieh(t.pos); if (e < 1.8 && t.beiss <= 0) { t.beiss = 1.2; Ton.play('knurr', t.pos); b.schaden(24, V3(1, 0, 0), { tier: t.pos }); } return; }
    if (t.zust !== 'ruhe') { t.zust = 'ruhe'; t.t = 0; } t.weide(dt, H.ort[0], H.ort[1], H.r, dist2d(t.pos.x, t.pos.z, H.ort[0], H.ort[1]) > H.r * 1.5 ? 2.2 : 1);
  },

  /* ---------- Bär: richtet sich erst auf, greift nur an, wer trotzdem näher kommt ---------- */
  baer(t, dt, d) {
    const H = t.H, p = P1, mag = t.d.sinn * (p.duck ? 0.5 : 1); t.beiss = (t.beiss || 0) - dt; t.um = (t.um || 0) - dt; t.wut = Math.max(0, (t.wut || 0) - dt); t.auf = 0; t.wittert = false; const w = Math.atan2(-(p.pos.x - t.pos.x), -(p.pos.z - t.pos.z)), heim = dist2d(t.pos.x, t.pos.z, H.ort[0], H.ort[1]), da = p.hp > 0 && !p.drohne;
    if (t.zust === 'jagd') { if (!da || d > 46 || (heim > 75 && !t.wut) || t.satt > 0) { t.zust = 'ruhe'; t.t = 0; t.warn = 0; t.satt = 10; return; } if (d > 1.9 && t.nass(w, 1.6)) { t.v = 0; if ((t.ufer_ = (t.ufer_ || 0) + dt) > 5) { t.ufer_ = 0; t.satt = 20; } } else t.zu(dt, p.pos, d > 1.9 ? t.d.lauf : 0); if (d < 2.5 && t.beiss <= 0) { t.beiss = 1.9; t.auf = 1; t.hoch = 0.5; Ton.play('brumm', t.pos); p.schaden(p.pferd ? 16 : 32, t.pos); } return; }
    t.satt = Math.max(0, (t.satt || 0) - dt); if (da && d < mag && !t.satt) { t.wittert = true; t.v = damp(t.v, 0, 6, dt); t.yaw = dampAngle(t.yaw, w, 4, dt); t.auf = 1; if (!t.warn) { t.warn = 0.01; Ton.play('brumm', t.pos); this.sag('baer', 'Ein Bär richtet sich auf: Geh langsam zurück, dann lässt er dich in Ruhe'); } t.warn += dt; if (d < 9 || (t.warn > 4.5 && d < 17)) { t.zust = 'jagd'; Ton.play('brumm', t.pos); } return; }
    if (d > mag + 6) t.warn = 0; t.weide(dt, H.ort[0], H.ort[1], H.r, 1);
  },

  /* ---------- Alligator: liegt an der Oberfläche, schnappt nach allem im flachen Wasser. Wer reitet oder im Boot sitzt, ist sicher ---------- */
  nass: p => W.hoehe(p.x, p.z) < WASSER - 0.1 && p.y < WASSER + 0.15,
  alli(t, dt, d) {
    const H = t.H, p = P1, x0 = H.ort[0], i = H.da.indexOf(t); t.beiss = (t.beiss || 0) - dt; t.pause = Math.max(0, (t.pause || 0) - dt); let z = null, v = 0; const sicher = p.pferd || p.boot || p.kutsche || p.drohne || p.hp <= 0;
    if (d < 38 && !sicher) this.sag('alli', 'Alligatoren im Fluss! Zu Pferd kommst du sicher hinüber');
    if (!t.pause) { if (!sicher && ((d < t.d.sinn && this.nass(p.pos)) || (d < 5 && W.hoehe(p.pos.x, p.pos.z) < WASSER + 0.9)) && Math.abs(p.pos.y - t.pos.y) < 3) z = p; else { if (!(t.sucht > 0)) { t.sucht = 0.6; t.opfer = G.tiere.find(q => !q.tot && q !== t && q.art !== 'alligator' && q.art !== 'hase' && !q.vel && q.pos.distanceTo(t.pos) < 9 && W.hoehe(q.pos.x, q.pos.z) < WASSER + 0.7) || null; } t.sucht -= dt; if (t.opfer && !t.opfer.tot && t.opfer.pos.distanceTo(t.pos) < 12) z = t.opfer; } }
    let w; const tiefe = WASSER - W.hoehe(t.pos.x, t.pos.z); if (z) { t.zust = 'jagd'; const e = dist2d(z.pos.x, z.pos.z, t.pos.x, t.pos.z); w = Math.atan2(-(z.pos.x - t.pos.x), -(z.pos.z - t.pos.z)); v = e > 7 ? 2.2 : tiefe > 0.25 ? 5.2 : 1.7; if (e < 2.4 && Math.abs(wrapAngle(w - t.yaw)) < 0.7) { v = 0; if (t.beiss <= 0) { t.beiss = 1.5; t.maul = 1.3; Ton.play('schnapp', t.pos); SEE.platsch(t.pos, 1.3); if (z === p) { p.schaden(25, t.pos); t.pause = 3.2; } else { z.schaden(45, V3(1, 0, 0), { tier: t.pos }); if (z.tot) t.pause = 20; } } } else if (e < 4) t.maul = Math.max(t.maul, 0.6); }
    else { t.zust = 'ruhe'; if (t.t < 0) { t.t = rand(6, 16); t.zx = x0 + (i * 2 - 1) * 6 + rand(-9, 9); t.treibt = Math.random() < 0.5; } const zz = flussZ(t.zx || t.pos.x), e = dist2d(t.zx || t.pos.x, zz, t.pos.x, t.pos.z); w = Math.atan2(-((t.zx || t.pos.x) - t.pos.x), -(zz - t.pos.z)); v = e < 1 || (t.treibt && tiefe > 0.6) ? 0 : 0.9; if (e < 1) w = t.yaw; }
    t.yaw = dampAngle(t.yaw, w, v > 3 ? 4 : 1.6, dt); t.v = damp(t.v, v, 4, dt); const ax = t.pos.x, az = t.pos.z; bewege(t.pos, -Math.sin(t.yaw) * t.v * dt, -Math.cos(t.yaw) * t.v * dt, 0.3, 0.8, true); if (W.hoehe(t.pos.x, t.pos.z) > WASSER + 1 && W.hoehe(t.pos.x, t.pos.z) > W.hoehe(ax, az)) { t.pos.x = ax; t.pos.z = az; } t.pos.y = damp(t.pos.y, Math.max(W.hoehe(t.pos.x, t.pos.z), WASSER - 0.33 + Math.sin(G.t * 1.3 + i) * 0.02), 6, dt);
  },

  /* ---------- Hirsche trinken am Fluss und sehen vorher nach, ob dort etwas liegt. true = hat die Bewegung übernommen ---------- */
  trinkt(t, dt) {
    if (WELT.fern || !this.gilt()) return false; t.durst = (t.durst ?? rand(5, 60)) - dt; if (t.durst > 0) return false; const x = t.pos.x;
    if (!t.tr) { const z = flussZ(x), s = t.pos.z < z ? -1 : 1; if (Math.abs(t.pos.z - z) > 75) { t.durst = 20; return false; } let q = null; for (let r = 2; r < 26; r += 0.5) if (W.hoehe(x, z + s * r) > WASSER + 0.05) { q = [x, z + s * r]; break; } if (!q) { t.durst = 30; return false; } t.tr = { q, s, t: 0, acht: Math.random() > 0.3 }; }
    const T = t.tr, e = dist2d(T.q[0], T.q[1], t.pos.x, t.pos.z), w = Math.atan2(-(T.q[0] - t.pos.x), -(T.q[1] - t.pos.z)), alli = r => G.tiere.find(a => a.art === 'alligator' && !a.tot && dist2d(a.pos.x, a.pos.z, T.q[0], T.q[1]) < r), fort = a => { t.tr = null; t.durst = rand(60, 120); if (a) t.flieh(a.pos); return true; }; T.t += dt; if (T.t > 60) return fort();
    if (e > 7) { t.geh(dt, w, 2.2); return true; } if (!T.sah) { T.sah = T.t; } if (T.t - T.sah < 2.6) { /* steht und prüft das Ufer */ t.wittert = true; t.v = damp(t.v, 0, 8, dt); t.yaw = dampAngle(t.yaw, w + Math.sin(T.t * 2) * 0.5, 3, dt); return true; } t.wittert = false; const a = T.acht ? alli(17) : alli(3.2); if (a) return fort(a);
    if (e > 0.9) { t.geh(dt, w, 1.1); return true; } T.da = (T.da || 0) + dt; t.v = damp(t.v, 0, 8, dt); if (T.da > 8) return fort(); return true;
  }
};
