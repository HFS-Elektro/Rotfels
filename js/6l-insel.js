'use strict';
/* Die Pirateninsel (Kapitel 2, Etappe 3): liegt in der Welt der Küste (6j-kueste.js), kein eigener Weltwechsel. KUESTE ruft hier an:
   form (Gelände), farbe, baue, grenze, karte, update, pflanzen, leute. Der zweite Liegeplatz des Schiffs steht in SEGLER.LIEG.insel (6k-schiff.js).
   Maße: Mitte M, R(a) = Uferlinie in Richtung a, d(x, z) = Meter landeinwärts vom Ufer (negativ = im Meer). Das Dorf und der Steg liegen auf KUEH.
   Merker stehen in P1.stat.insel (hat, merk). Die Höhle steht unten: ein Stollen (6f-minen.js) mit dem Auftrag NEBEN.insel_hoehle, am Eingang über PORTAL.rein. Nur allein, nicht in der Runde. */
const INSEL = {
  M: { x: 215, z: 70 }, DORF: { x: 173, z: 70, r: 20 }, BERG: { x: 222, z: 56, h: 24 }, LAGER: { x: 258, z: 113, r: 17 }, HOEHLE: { x: 222, z: 22, h: 4.6 }, RING: 30,
  /* Steg: x0 = Anfang an Land, x1 = Ende im Wasser (nach Westen), Form wie STEGE */
  STEG: { z: 70, b: 4, x0: 158, x1: 118, kopf: 16 },

  /* ---------- Gelände ---------- */
  R(a) { return 82 + 4 * Math.sin(3 * a + 1) + 3 * Math.sin(5 * a + 2.2) - 13 * Math.exp(-((wrapAngle(a - Math.PI) / 0.27) ** 2)); },
  d(x, z) { const a = x - this.M.x, b = z - this.M.z; return this.R(Math.atan2(b, a)) - Math.hypot(a, b); },
  /* Weg auf den Hügel: eine Dreivierteldrehung von Westen über Süden nach Nordosten; die Höhe folgt dem Hang, den es dort ohnehin gibt */
  hang(r) { return 2.6 + (this.BERG.h - 2.6) * (1 - smooth(5, 40, r)); },
  get STEIG() { return this._st || (this._st = Array.from({ length: 19 }, (_, i) => { const t = i / 18, a = Math.PI * (1 - 1.3 * t), r = lerp(38, 5, t); return [this.BERG.x + Math.cos(a) * r, this.BERG.z + Math.sin(a) * r, this.hang(r)]; })); },
  /* Hauptweg Dorf - Wrackstrand, Pfad zur Höhle */
  WEGE: [[[186, 76], [196, 95], [214, 107], [234, 111], [250, 112]], [[184, 60], [189, 42], [202, 28], [214, 16], [222, 15]]],
  strecke(L, x, z) { let b = 1e9, h = 0; for (let i = 1; i < L.length; i++) { const [ax, az, ah = 0] = L[i - 1], [bx, bz, bh = 0] = L[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < b) { b = q; h = lerp(ah, bh, t); } } return { d: b, h }; },
  weg(x, z) { return Math.min(this.strecke(this.STEIG, x, z).d, ...this.WEGE.map(L => this.strecke(L, x, z).d)); },
  /* Höhe oder -99 weit draußen */
  form(x, z) {
    const d = this.d(x, z); if (d < -75) return -99; const n = fbm(x * 0.03 + 11, z * 0.03 + 47, 3, 71) - 0.5, rau = fbm(x * 0.09 + 3, z * 0.09 + 8, 3, 72) - 0.5;
    if (d < 0) return _linie([[-75, -14], [-32, -8.5], [-11, -4.8], [-4, -2.3], [0, WASSER]], d) + n * 1.6 * smooth(-8, -25, d);
    let h = _linie([[0, WASSER], [6, 0.5], [15, 1.9], [28, 2.7]], d) + smooth(12, 30, d) * (n * 4 + rau * 1.2);
    const B = this.BERG, r = dist2d(x, z, B.x, B.z); if (r < 40) h = Math.max(h, this.hang(r) + rau * 3.4 * smooth(5, 14, r) * smooth(40, 30, r));
    if (r < 46) { const w = this.strecke(this.STEIG, x, z); h = lerp(w.h, h, smooth(2.6, 7, w.d)); } const H = this.HOEHLE; h = lerp(H.h, h, smooth(6.5, 11, dist2d(x, z, H.x, H.z - 3)));
    const L = this.LAGER; h = lerp(2.4, h, smooth(L.r - 2, L.r + 9, dist2d(x, z, L.x, L.z))); const D = this.DORF; return lerp(KUEH, h, Math.max(smooth(D.r, D.r + 9, dist2d(x, z, D.x, D.z)), 1 - smooth(2, 5, d)));
  },
  /* färbt einen Punkt des Geländenetzes; c = Farbe, die KUESTE schon gesetzt hat. Gibt zurück, wie viel Gras dort wächst */
  farbe(c, C, x, z, h, ny) {
    const d = this.d(x, z); if (d < -6) return 0; const n = fbm(x * 0.05 + 31, z * 0.05 + 7, 3, 73), strand = 1 - smooth(9, 17, d + n * 5), w = this.weg(x, z), D = this.DORF, L = this.LAGER, platz = Math.max(1 - smooth(D.r - 5, D.r + 3, dist2d(x, z, D.x, D.z)), 0.8 * (1 - smooth(L.r - 6, L.r + 2, dist2d(x, z, L.x, L.z)))), pfad = Math.max(1 - smooth(1.2, 3.4, w), platz * (0.55 + n * 0.5)), f = smooth(0.84, 0.66, ny) * smooth(1, 4, h);
    const q = C.blatt.clone().lerp(C.moos, smooth(0.35, 0.65, n)).lerp(C.sand, strand).lerp(C.erde, clamp(pfad, 0, 1) * 0.85 * (1 - strand * 0.7)).lerp(Math.sin(h * 1.5 + n * 6) > 0 ? C.fels : C.fels2, f); q.lerp(C.nass, smooth(-0.2, -1.1, h)); c.lerp(q, smooth(-6, 0, d)); return clamp((0.5 + n * 0.8) * (1 - strand) * (1 - pfad * 1.5) * (1 - f * 1.5), 0, 1);
  },

  /* ---------- Grenzen ---------- */
  /* an Land oder im flachen Ring darum */
  nah(p) { return p.x > 60 && this.d(p.x, p.z) > -this.RING; },
  /* trägt dieser Platz zur Insel bei? Entscheidet, an welchem Steg das Schiff liegt und wo das Pferd bleibt */
  seite: p => p.x > 50,
  grenze(p) { const a = p.x - this.M.x, b = p.z - this.M.z, l = Math.hypot(a, b) || 1, m = this.R(Math.atan2(b, a)) + this.RING; if (l > m) { p.x = this.M.x + (a / l) * m; p.z = this.M.z + (b / l) * m; } },
  /* Wegpunkt für ein Schiff, dem die Insel im Weg liegt; sonst das Ziel selbst. Im Osten ist die Durchfahrt schmal, deshalb bleibt der Punkt auf der Karte */
  umweg(x, z, tx, tz) {
    const M_ = this.M, dx = tx - x, dz = tz - z, t = clamp(((M_.x - x) * dx + (M_.z - z) * dz) / (dx * dx + dz * dz || 1), 0, 1), frei = Math.min(106, dist2d(x, z, M_.x, M_.z) - 0.5, dist2d(tx, tz, M_.x, M_.z) - 0.5);
    if (dist2d(x + dx * t, z + dz * t, M_.x, M_.z) >= frei) return [tx, tz]; const a = Math.atan2(z - M_.z, x - M_.x), b = a + Math.sign(wrapAngle(Math.atan2(tz - M_.z, tx - M_.x) - a) || 1) * 0.5, X = M_.x + Math.cos(b) * 118, Z = M_.z + Math.sin(b) * 118, k = Math.min(1, 320 / Math.hypot(X, Z)); return [X * k, Z * k];
  },

  /* ---------- Bauten ---------- */
  /* Strohdach: zwei Lagen, Form wie ein Zelt mit vier Seiten */
  stroh(o, w, d, h, y, f = 0xb09a5e) {
    const k = this._dach || (this._dach = (() => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; })());
    for (const [s, a, b] of [[1, 0, 0.62], [0.74, 0.26, 0.9]]) { const g = k.clone(); g.scale(w * s, h * b, d * s); o.geo('wood', g, f, 0, y + h * a + (h * b) / 2, 0); } for (const s of [-1, 1]) o.box('wood', w * 0.98, 0.1, 0.1, 0x6a5232, 0, y + 0.02, s * d * 0.47).box('wood', 0.1, 0.1, d * 0.98, 0x6a5232, s * w * 0.47, y + 0.02, 0);
  },
  /* Hütte aus Brettern mit Strohdach, Tür örtlich nach +z. rot nur in Vierteldrehungen, sonst stimmt der Kollisionskasten nicht */
  huette(o, x, z, rot, { w = 6, d = 5, farbe = 0x8c7452, tuer = 0x3f6a6a, dach = true } = {}) {
    o.at(x, z, rot); o.box('wood', w, 2.9, d, farbe, 0, 1.05, 0, { solid: true, vert: true, vary: 0.1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) o.geo('wood', new THREE.CylinderGeometry(0.13, 0.15, 3.1, 9), 0x6a5036, (a * w) / 2, 1.1, (b * d) / 2);
    const f = d / 2; o.tuer(0, f, 1.15, tuer); o.fenster(w * 0.33, 1.5, f, 0.8, 0.9); for (const s of [-1, 1]) o.box('glass', 0.04, 0.8, 0.9, 0xffffff, s * (w / 2 + 0.02), 1.55, 0).box('wood', 0.1, 0.1, 1.1, 0xa08a62, s * (w / 2 + 0.03), 2, 0).box('wood', 0.12, 0.1, 1.1, 0xa08a62, s * (w / 2 + 0.03), 1.1, 0);
    o.box('wood', 2, 0.16, 1, 0x7a6244, 0, 0.1, f + 0.5); o.laterne(-1.05, 2.15, f + 0.16); if (dach) this.stroh(o, w + 1.7, d + 1.9, 2.5, 2.4);
  },
  dorf(scene) {
    const D = this.DORF, o = new Ort(D.x, D.z), E_ = Math.PI; o.o.y = KUEH; o.at(0, 0, 0); o.feuer(0, 0); for (const [x, z, r] of [[-2.3, -0.9, 0.35], [0.4, -2.5, 1.5], [2.4, 0.3, 0.1], [0.3, 2.5, 1.7]]) o.geo('wood', new THREE.CylinderGeometry(0.21, 0.23, 1.9, 10), 0x7a6650, x, 0.2, z, Math.PI / 2, 0, r);
    /* Kochstelle am Feuer */ for (const s of [-0.8, 0.8]) o.box('metal', 0.05, 1.5, 0.05, 0x3a3632, s, 0.75, 0); o.box('metal', 1.7, 0.05, 0.05, 0x3a3632, 0, 1.45, 0).geo('metal', new THREE.SphereGeometry(0.28, 16, 10, 0, 7, 1.2, 2), 0x2a2826, 0, 1, 0);
    this.huette(o, -11, -13, 0, { farbe: 0x8f7a58 }); this.huette(o, 8, -17, 0, { w: 5.4, farbe: 0x7f8a72, tuer: 0x8c3a28 }); this.huette(o, -11, 14, E_, { farbe: 0x8a6c4e, tuer: 0xb08a3a }); this.huette(o, 17, -2, -E_ / 2, { w: 5.6, farbe: 0x8a8068, tuer: 0x4a5a7a });
    /* Hütte aus einem umgedrehten Rumpf: niedrige Wände, der Kiel ist der First */
    o.at(-1.5, -16.5, 0); o.box('wood', 7.4, 1.9, 3.9, 0x6a543c, 0, 0.75, 0, { solid: true, vert: true, vary: 0.1 }); o.col(7, 3, 2, 0, 2.3, 0); o.tuer(0, 1.95, 1.05, 0x2f6f6a); for (const s of [-2.3, 2.3]) o.geo('glass', new THREE.CylinderGeometry(0.27, 0.27, 0.05, 18), 0xffffff, s, 1.15, 1.96, E_ / 2).geo('metal', new THREE.TorusGeometry(0.28, 0.04, 8, 20), 0xb08a40, s, 1.15, 1.98);
    { const b = new Batch(); KUESTE.rumpf(b, 9.6, 5.4, 2.3, 0x4a6a70); const m = b.mesh(M.cloth); m.rotation.set(E_, 0, 0); m.position.copy(o.welt(0, 3.95, 0)); scene.add(m); } o.box('wood', 9.4, 0.22, 0.24, 0x4a3826, 0, 3.98, 0); o.laterne(-0.95, 2.05, 2.1); o.box('metal', 0.34, 1.3, 0.34, 0x3a3632, 2.6, 4, -0.6);
    /* Laden in einem abgesägten Schiffsheck: Fensterreihe, Goldleisten, Reling, schiefer Mast mit Segel als Vordach */
    o.at(-1, 17.2, E_); o.box('wood', 8, 2.7, 5, 0x5a3c2a, 0, 1.15, 0, { solid: true, vary: 0.08 }).box('wood', 8.7, 1.9, 5.5, 0x6e4a30, 0, 3.35, 0.1, { solid: true, vary: 0.08 }); for (const [y, w] of [[2.42, 8.8], [4.3, 8.9]]) o.box('wood', w, 0.16, 5.7, 0xb58a3c, 0, y, 0.1); for (let i = -2; i <= 2; i++) o.fenster(i * 1.6, 3.35, 2.85, 1, 1.05); for (let i = -2; i < 2; i++) o.geo('wood', new THREE.CylinderGeometry(0.09, 0.09, 1.5, 9), 0xb58a3c, (i + 0.5) * 1.6, 3.35, 2.95);
    for (const s of [-1, 1]) { o.box('wood', 8.8, 0.1, 0.12, 0x8a6a48, 0, 5.05, s * 2.7 + 0.1); for (let i = -5; i <= 5; i++) o.geo('wood', new THREE.CylinderGeometry(0.05, 0.07, 0.72, 8), 0x8a6a48, i * 0.84, 4.72, s * 2.7 + 0.1); o.box('wood', 0.12, 0.1, 5.5, 0x8a6a48, s * 4.35, 5.05, 0.1); o.laterne(s * 4.2, 5.4, 2.7); }
    o.tuer(0, 2.5, 1.3, 0x2f5f6a); o.geo('wood', new THREE.CylinderGeometry(0.13, 0.17, 8.5, 12), 0x7a6046, 3.3, 6, -1.4, 0.05, 0, -0.1); o.box('cloth', 8.2, 0.05, 2.7, 0xcfc3a4, 0, 2.55, 4, { rx: 0.17 }); for (const s of [-3.9, 3.9]) { o.geo('wood', new THREE.CylinderGeometry(0.06, 0.07, 2.4, 8), 0x7a6046, s, 1.2, 5.2); const p = o.welt(s, 0, 5.2); W.cyl(p.x, p.z, 0.12, 2.3, p.y); } o.schild('KIELWASSER KRAM UND HANDEL', 5.4, 0.62, 0, 2.05, 5.28); o.box('wood', 2.6, 0.95, 0.7, 0x8a6a48, 2.3, 0.48, 3.5, { solid: true }); o.fass(-3.2, 3.2); o.fass(-2.5, 3.1); o.kiste(-3, 4.3, 0.7); W.laeden.push({ x: D.x - 1, y: 0, z: D.z + 12.6, name: 'In Kielwasser einkaufen' });
    /* Werkbank unter einem Strohdach */
    o.at(9.5, 13.5, E_); for (const x of [-2.2, 2.2]) for (const z of [-1.7, 1.7]) { o.geo('wood', new THREE.CylinderGeometry(0.1, 0.12, 2.7, 9), 0x7a6046, x, 1.3, z); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.14, 2.6, p.y); } this.stroh(o, 5.8, 4.8, 1.7, 2.5); o.box('wood', 2.7, 0.1, 0.85, 0x9a744c, -0.3, 0.95, -1, { solid: true }).box('wood', 2.5, 0.85, 0.1, 0x6a5038, -0.3, 0.45, -1.3); o.box('wood', 0.45, 0.5, 0.45, 0x5a4230, 1.3, 0.25, 0.1, { solid: true }).box('metal', 0.66, 0.22, 0.24, 0x4a4644, 1.3, 0.72, 0.1).box('metal', 0.3, 0.16, 0.18, 0x4a4644, 1.3, 0.55, 0.1); for (const [x, c] of [[-1.2, 0x9aa0a6], [-0.6, 0x7a4a2a], [0.2, 0x9aa0a6]]) o.box('metal', 0.07, 0.05, 0.42, c, x, 1.03, -1);
    /* Fischgestelle, Netze, Fässer, Laternenpfähle */
    o.at(0, 0, 0); for (const z of [-7, 6.4]) { for (const s of [-1.5, 1.5]) o.box('wood', 0.1, 2, 0.1, 0x7a6046, -13, 1, z + s); o.box('wood', 0.08, 0.08, 3.2, 0x7a6046, -13, 1.95, z); z < 0 ? o.box('cloth', 0.03, 1.4, 2.9, 0x8a8468, -12.95, 1.2, z, { rz: 0.07 }) : [-1, -0.5, 0, 0.5, 1].forEach(s => o.geo('cloth', new THREE.SphereGeometry(0.1, 9, 7), 0x9aa8a8, -13, 1.62, z + s, 0, 0, 0, 0.45, 2.4, 0.9)); }
    for (const [x, z] of [[-6.6, -11.4], [-5.9, -11.9], [12.6, -12], [12.4, 2.6], [-15, 9.6], [4.9, 11.6]]) o.fass(x, z); for (const [x, z, s] of [[-15.6, -9.5, 0.9], [-14.5, -9.3, 0.7], [4.4, -12.8, 0.8], [13.4, 11.6, 0.9]]) o.kiste(x, z, s); for (const [x, z] of [[-13.5, 2.6], [-6, 6.5], [6.5, -6.5], [12.5, 5]]) { o.geo('wood', new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8), 0x6a5036, x, 1.3, z); o.laterne(x, 2.85, z); } o.fertig();
  },
  /* Hochsitz auf dem Hügel, oben offen nach allen Seiten */
  ausguck() {
    const B = this.BERG, o = new Ort(B.x, B.z), T = 5; for (const x of [-1.35, 1.35]) for (const z of [-1.35, 1.35]) { o.geo('wood', new THREE.CylinderGeometry(0.11, 0.14, 7.6, 9), 0x7a6046, x, 3.5, z); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.16, T, p.y); }
    o.box('wood', 3.3, 0.18, 3.3, 0x8a6c4a, 0, T - 0.09, 0, { solid: true, vary: 0.1 }); for (const y of [T + 0.55, T + 1]) { o.box('wood', 3.2, 0.08, 0.08, 0xa08460, 0, y, -1.6); for (const s of [-1, 1]) o.box('wood', 0.08, 0.08, 3.2, 0xa08460, s * 1.6, y, 0).box('wood', 1.1, 0.08, 0.08, 0xa08460, s * 1.1, y, 1.6); } for (const s of [-1, 1]) for (const z of [-1.38, 1.38]) o.box('wood', 0.09, 3.9, 0.09, 0x6a5036, 0, 2.4, z, { rz: s * 0.72 });
    LEITER.bau(o, 0, 1.68, 0, 1, T); this.stroh(o, 4.3, 4.3, 1.5, T + 2.3); o.geo('metal', new THREE.CylinderGeometry(0.045, 0.06, 0.8, 12), 0xb08a40, 0.9, T + 1.25, -1.2, 1.35, 0, 0).geo('wood', new THREE.CylinderGeometry(0.04, 0.05, 1.2, 8), 0x6a5036, 0.9, T + 0.6, -1.2); o.box('cloth', 1.5, 0.8, 0.02, 0x2f8a86, 0.78, T + 4.6, 0).geo('wood', new THREE.CylinderGeometry(0.04, 0.05, 2.2, 8), 0x6a5036, 0, T + 4, 0); this.oben = o.o.y + T; o.kiste(-2.9, -2.2, 0.8); o.fass(-3.2, -1.1); o.fertig();
  },
  /* Lager der Krähenleute und das gestrandete Schiff */
  WRACK: { x: 271, z: 133, l: 25 },
  wrack(scene) {
    const L = this.LAGER, K = this.WRACK, a = Math.atan2(K.z - this.M.z, K.x - this.M.x), dreh = Math.atan2(Math.sin(a), -Math.cos(a)), s = new Batch(), h = new Batch(), e = new Batch(), g = new THREE.Group(); KUESTE.rumpf(s, K.l, 7.4, 4.3, 0x4a3a30); h.box(K.l * 0.72, 0.12, 5, 0x6a5440, -1.6, 2.7, 0).box(K.l * 0.3, 0.14, 5.4, 0x75604a, -8.4, 4.5, 0); for (const z of [-1, 1]) h.box(7.4, 0.12, 0.12, 0xb58a3c, -8.4, 5.5, z * 2.7); for (let i = 0; i < 8; i++) for (const z of [-1, 1]) h.add(new THREE.CylinderGeometry(0.05, 0.06, 1, 7), 0x6a5440, -11.8 + i * 0.98, 5, z * 2.7);
    /* Spanten, wo die Planken fehlen, Maststumpf, Bugspriet */ for (let i = 0; i < 6; i++) for (const z of [-1, 1]) h.box(0.2, 3.6, 0.24, 0x3e3026, 2 + i * 1.35, 2.5, z * lerp(3.5, 2.3, i / 5), { rx: z * 0.22 }); h.add(new THREE.CylinderGeometry(0.3, 0.36, 4.6, 12), 0x6a5036, 1.2, 4.6, 0, 0.12, 0, 0.16).add(new THREE.CylinderGeometry(0.26, 0.3, 3, 12), 0x6a5036, -6, 5.8, 0).add(new THREE.CylinderGeometry(0.1, 0.2, 6.5, 10), 0x6a5036, K.l / 2 + 1.6, 6.4, 0, 0, 0, -1.2); e.add(new THREE.TorusGeometry(0.5, 0.07, 8, 20), 0x3a3836, K.l / 2 - 3, 3.6, 2.9); g.add(s.mesh(M.cloth), h.mesh(M.wood), e.mesh(M.metal)); g.rotation.set(0.2, dreh, 0.13, 'YXZ'); g.position.set(K.x, -2.9, K.z); scene.add(g); g.updateMatrixWorld(true);
    for (let x = -11; x <= 11; x += 2.2) { const p = g.localToWorld(V3(x, 0, 0)); W.cyl(p.x, p.z, x > 7 ? 1.9 : 3.1, 9, -6); }
    const o = new Ort(L.x, L.z); o.o.y = 2.4; o.at(0, 0, 0); o.feuer(0, 0); for (const [x, z, f] of [[-7.5, -9, 0xb8a888], [1.5, -11, 0x8a3a30], [10, -6.5, 0xa89c84], [9.5, 3.5, 0xb8a888]]) o.zelt(x, z, f); for (const [x, z] of [[-10.5, 4], [-9.6, 4.6], [5.5, -6], [-3.5, 8.5], [6.6, 7.4], [-13, -3.6]]) o.fass(x, z); for (const [x, z, k] of [[-11, -2.4, 1], [-4.6, -5.6, 0.9], [4.4, 4.6, 1], [5.5, 5.1, 0.8], [-2.4, 9.6, 1], [13, -1.5, 1]]) o.kiste(x, z, k); o.kiste(-11, -2.4, 0.75, 1); for (const [x, z, r] of [[-2.2, 0.5, 0.2], [0.7, -2.3, 1.6], [1.9, 1.5, 0.8]]) o.geo('wood', new THREE.CylinderGeometry(0.2, 0.22, 1.9, 9), 0x7a6650, x, 0.2, z, Math.PI / 2, 0, r);
    /* Brustwehr aus Schiffsplanken zum Weg hin */ for (const [x, z, w, d] of [[-14.2, -7.4, 0.3, 4.4], [-14.2, 5.4, 0.3, 5]]) { o.box('wood', w, 1.25, d, 0x5a4634, x, 0.55, z, { solid: true, vary: 0.2 }); o.deckung(x, z - 1.2, 0.9); o.deckung(x, z + 1.2, 0.9); }
    o.geo('wood', new THREE.CylinderGeometry(0.16, 0.24, 9.5, 11), 0x6a5036, 3.5, 0.25, 11.5, 0, 0.35, Math.PI / 2 - 0.03); o.box('cloth', 4.2, 0.06, 2.6, 0xcfc3a4, 2.2, 0.16, 13, { ry: 0.3, rz: 0.02 }); o.geo('wood', new THREE.CylinderGeometry(0.07, 0.09, 6.4, 9), 0x6a5036, -3.6, 3.2, 2.6); o.fertig();
    const f = (this.fahne = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.25, 8, 1), new THREE.MeshStandardMaterial({ color: 0x16161c, side: THREE.DoubleSide, roughness: 1, normalMap: TEX.cloth.normalMap }))); f.position.copy(o.welt(-2.55, 5.7, 2.6)); f.castShadow = true; scene.add(f);
  },
  /* Eingang der Höhle: Felsen um eine dunkle Öffnung, Vorderseite nach Norden */
  eingang() {
    const H = this.HOEHLE, m = new Ort(H.x, H.z), F = [0x7d7a72, 0x8b877c, 0x6c6a64]; m.at(0, 0, Math.PI);
    for (const s of [-1, 1]) { m.box('rock', 3, 3.8, 5, F[2], s * 3.2, 1.2, -2.2, { solid: true, cm: 'stein' }); for (let i = 0; i < 7; i++) m.geo('rock', steinGeo(i + 3, 2), pick(F), s * (3.1 + (i % 3) * 1.25), 0.4 + (i % 3) * 1.1, 0.2 - i * 1.05, i, i * 2, 0, 1.9 + (i % 2) * 0.7); m.geo('wood', new THREE.CylinderGeometry(0.16, 0.2, 3.2, 10), 0x5a4634, s * 1.55, 1.5, 0.4, 0, 0, s * 0.05); }
    m.box('rock', 3.6, 1.3, 4.6, F[2], 0, 3.75, -2.2, { solid: true, cm: 'stein' }).box('rock', 4, 4, 0.4, 0x08080a, 0, 1.5, -2.6, { solid: true, cm: 'stein' }).geo('wood', new THREE.CylinderGeometry(0.17, 0.17, 4, 10), 0x5a4634, 0, 3.1, 0.4, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) m.geo('rock', steinGeo(i, 2), pick(F), ((i % 3) - 1) * 2.1, 4.2 + (i % 2) * 0.6, -0.5 - i * 0.75, i, i, 0, 2.1);
    m.fass(2.6, 2.2); m.kiste(-2.7, 2, 0.8); W.feuer.push(m.welt(-1.95, 1.5, 1)); m.geo('wood', new THREE.CylinderGeometry(0.05, 0.05, 1.5, 7), 0x4a3826, -1.95, 0.7, 1); m.geo('metal', new THREE.CylinderGeometry(0.17, 0.1, 0.18, 10), 0x3a3632, -1.95, 1.42, 1); m.fertig();
    this.tor = m.welt(0, 0, 0.9); this.tor.y = W.hoehe(this.tor.x, this.tor.z); this.davor = m.welt(0, 0, 3.4); this.davor.y = W.hoehe(this.davor.x, this.davor.z);
    this.P = { k: 'insel_hoehle', eng: true, ton: 'tor', davor: this.davor, yaw: Math.PI, auftrag: 'insel_hoehle', mitte: MINEN.insel.o, welt: () => MINEN.insel, waffen: MINEN.insel.waffen, tod: 'Du wachst im nassen Sand der Höhle auf.' };
  },
  /* Truhen: hinter dem Hügel, im Süden im Dickicht, am Nordoststrand, beim Wrack, versunken vor der Südwestküste */
  TRUHEN: [[247, 47], [217, 137], [268, 20], [252, 122], [148, 144]],
  baue(scene) {
    const o = new Ort(this.DORF.x, 0); o.o.y = KUEH; o.at(0, 0, 0); KUESTE.steg(o, this.STEG, -this.DORF.x); o.fertig(); this.dorf(scene); this.ausguck(); this.wrack(scene); this.eingang();
    this.truhen = this.TRUHEN.map(([x, z], i) => { const t = truhe(new Ort(x, z), 0, 0, 'insel' + i); W.truhen.pop(); return t; }); this.neu();
  },

  /* ---------- Pflanzen ---------- */
  frei(x, z, r = 0) { const H = this.HOEHLE, B = this.BERG, L = this.LAGER, K = this.WRACK; return this.weg(x, z) > 2 + r && dist2d(x, z, this.DORF.x, this.DORF.z) > 21 + r && dist2d(x, z, L.x, L.z) > L.r + r && dist2d(x, z, H.x, H.z - 1) > 8 + r && dist2d(x, z, B.x, B.z) > 5.5 + r && dist2d(x, z, K.x, K.z) > 15 && this.TRUHEN.every(t => dist2d(x, z, t[0], t[1]) > 1.6 + r) && !(x < 165 && Math.abs(z - 70) < 8); },
  pflanzen(scene, palme) {
    const r = seeded(4711), k = TOUCH.an ? 0.45 : 1, streu = (n, ok, fn) => { const L = []; for (let i = 0; i < n * 30 && L.length < n; i++) { const x = 128 + r() * 176, z = -18 + r() * 176, d = this.d(x, z); if (d < 1) continue; const y = W.hoehe(x, z); if (ok(x, y, z, d)) L.push(fn(x, y, z)); } return L; }, flach = (x, z, n) => W.normale(x, z).y > n;
    palme([...streu(Math.round(185 * k), (x, y, z, d) => y > 0.6 && (d > 13 || r() < 0.3) && this.frei(x, z, 0.6) && flach(x, z, 0.8), (x, y, z) => ({ x, y, z, s: 0.75 + r() * 0.65, r: r() * 6.28 })), ...[[161, 62.5], [159, 79], [181.5, 55.5], [190, 83], [166, 86.5]].map(([x, z]) => ({ x, y: W.hoehe(x, z), z, s: 1 + r() * 0.25, r: r() * 6.28 }))]);
    /* Farne: gebogene Wedel aus schmalen Streifen */
    const pos = [], nor = [], farb = [], v = (a, t, q) => { const l = 1.05 * t, y = 0.1 + 0.85 * Math.sin(t * 2.1) - 0.35 * t * t, b = 0.085 * Math.sin(Math.min(1, t * 0.9 + 0.12) * Math.PI) + 0.008; return [Math.cos(a) * l - Math.sin(a) * b * q, y - Math.abs(q) * 0.04, Math.sin(a) * l + Math.cos(a) * b * q]; }; for (let w = 0; w < 15; w++) { const a = w * 0.419 + (w % 3) * 0.16; for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const A_ = v(a, i / 4, 0), B = v(a, (i + 1) / 4, 0), D = v(a, i / 4, q), E_ = v(a, (i + 1) / 4, q), h = (0.55 + 0.17 * i) * (w % 2 ? 1 : 0.8); for (const t of [A_, B, D, B, E_, D]) { pos.push(...t); nor.push(0.2 * Math.cos(a), 0.95, 0.2 * Math.sin(a)); farb.push(0.045 * h, 0.12 * h, 0.022 * h); } } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(farb, 3)); const fm = windMat(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.01);
    inst(scene, fg, fm, streu(Math.round(620 * k), (x, y, z, d) => d > 15 && this.frei(x, z) && flach(x, z, 0.74), (x, y, z) => ({ x, y: y - 0.05, z, s: 0.55 + r() * 0.6, r: r() * 6.28, c: pick([0xffffff, 0xe8f0c0, 0xc0d4a8]) })), false, null, 150);
    inst(scene, karten(11, 0.5, 0.95, 3).geometry(), M.busch, streu(Math.round(280 * k), (x, y, z, d) => d > 9 && this.frei(x, z) && flach(x, z, 0.78), (x, y, z) => ({ x, y: y + 0.28, z, s: 0.7 + r() * 1.1, r: r() * 6.28, c: pick([0xb8d890, 0x9cc078, 0xc8e0a0]) })), !TOUCH.an, null, 170);
    for (let q = 0; q < 2; q++) { const F = streu(Math.round(42 * k), (x, y, z, d) => this.frei(x, z, 1.2) && flach(x, z, 0.6), (x, y, z) => ({ x, y: y - 0.1, z, s: r() < 0.3 ? 1.3 + r() * 1.8 : 0.35 + r() * 0.8, r: r() * 6.28, c: pick([0x8b877c, 0x7d7a72, 0x9a9484]) })); inst(scene, weiss(steinGeo(q + 11)), M.rock, F, true, null, 200); for (const p of F) if (p.s > 0.6) { W.cyl(p.x, p.z, p.s * 0.82, p.s * 0.68, p.y, 'stein'); if (p.s > 0.9 && p.s < 2.6) W.cover.push({ x: p.x, z: p.z, r: p.s * 0.85 }); } }
  },

  /* ---------- Leute: wie in Salzhafen nicht zu treffen ---------- */
  leute() {
    const D = this.DORF, da = (pal, name, x, z, yaw, L) => { x += D.x; z += D.z; const m = new Mensch(pal, null), p = V3(x, W.boden(x, z, KUEH + 0.6), z); m.root.position.copy(p); m.root.rotation.y = yaw; W.scene.add(m.root); let i = 0; const n = { name, pos: p, m, yaw, reden: () => { UI.dialog(L[i++ % L.length].map(t => (Array.isArray(t) ? t : [name, t]))); } }; G.npcs.push(n); return n; }, E_ = Math.PI;
    da('insler0', 'Tolk', 1.6, 12.9, 0, [['Kram und Handel, das halbe Dorf ist aus gesunkenen Schiffen. Der Laden auch.'], ['Ich nehme Felle, Kräuter und alles, was glänzt. Fragen stelle ich keine.']]);
    W.schmiede.push(da('insler1', 'Zimmermann Pock', 9.2, 12.6, 0, [['Alles hier war einmal Schiff. Meine Werkbank auch, nimm sie ruhig.'], ['Die Krähe hat am Südoststrand ihr erstes Schiff verloren. Jetzt sitzen ihre Leute im Wrack und lassen keinen an das gute Holz.']]).pos);
    da('buerger', 'Alter Brack', -3, -1.9, -2, [['Setz dich ans Feuer. Auf der Insel schläft man besser als auf jedem Schiff.'], ['In dem Hügel ist eine Höhle, der Eingang liegt im Norden. Früher haben wir dort eine Kanone versteckt. Jetzt hat der Steuermann der Krähe den Schlüssel.', 'Nur braucht der keinen Schlüssel. Er hat Balken davorgenagelt, so dick wie mein Bein.'], ['Eine Kanone braucht Pulver, dann eine Kugel, und einer muss zielen. In der Reihenfolge. Ich kannte einen, der es anders herum gemacht hat.']]);
    da('insler1', 'Koch', 1.9, -1.9, 2.3, [['Fischsuppe. Gestern Fischsuppe, morgen Fischsuppe.'], ['Wer zu den Krähenleuten will, sollte vorher essen. Und schlafen.']]);
    da('insler0', 'Fischer Hinnerk', -14, 3.9, E_ / 2, [['Dein Schiff liegt gut da draußen. Die Bucht hält jeden Sturm ab.'], ['Vor der Südwestküste blinkt etwas am Grund. Ich tauche nicht mehr, meine Ohren.']]);
    da('buerger', 'Lütt', 12.2, -7.4, -2.3, [['Steig auf den Ausguck! Der Weg fängt gleich hier hinter dem Dorf an.', 'Von oben siehst du die ganze Insel. Auch das, was andere vergraben haben.'], ['Zwei Streifen laufen durch den Wald, immer zu dritt. Wenn du dich duckst, gehen sie vorbei.']]);
  },

  /* ---------- Merker: Bitmaske in P1.stat.insel, 0 bis 4 Truhen, 5 Lager, 6 Ausguck ---------- */
  hat: i => !!((P1.stat.insel | 0) & (1 << i)), merk(i) { P1.stat.insel = (P1.stat.insel | 0) | (1 << i); },
  rest() { return this.TRUHEN.filter((_, i) => !this.hat(i)).length; },
  hier() { return WELT.ort === 'kueste' && this.nah(P1.pos); },

  /* ---------- Gegner ---------- */
  /* Streifen gehen ihren Weg hin und her, warten nach einer Niederlage RUHE Sekunden und kommen erst wieder, wenn niemand in der Nähe ist */
  RUHE: 300, STREIF: [{ weg: [[200, 98], [214, 107], [230, 111]], wer: ['revolver', 'gewehr', 'revolver'] }, { weg: [[194, 37], [202, 28], [213, 17]], wer: ['revolver', 'flinte', 'gewehr'] }],
  LEUTE: [['revolver', -3, 3], ['revolver', 3, -3], ['gewehr', -10, -5.5], ['flinte', -8, 8], ['revolver', 7, -9], ['gewehr', 11, 6], ['flinte', 2, 7], ['revolver', -12, 1], ['werfer', 8, 0]],
  neu() { this.S = this.STREIF.map(() => ({ L: null, t: 0, s: 0, r: 1 })); this.L = null; },
  punkt(L, s) { for (let i = 1; i < L.length; i++) { const l = dist2d(...L[i - 1], ...L[i]); if (s <= l || i === L.length - 1) { const t = Math.min(1, s / l); return [lerp(L[i - 1][0], L[i][0], t), lerp(L[i - 1][1], L[i][1], t), s > l]; } s -= l; } },
  stell(typ, x, z, o, n) { const p = V3(x, 0, z); W.schieben(p, 0.5); return new Gegner(STUFE.typ(typ, o), p.x, p.z, { ...o, ...kraehenLook(n) }); },
  banden(dt) {
    const p = P1.pos, dorf = dist2d(p.x, p.z, this.DORF.x, this.DORF.z) < 23, weg = L => { entferne(g => L.includes(g)); }, still = L => L.every(g => g.tot || g.zust === 'wache'); this.S.forEach((S, i) => {
      const T = this.STREIF[i], [x, z, ende] = this.punkt(T.weg, S.s), d = dist2d(p.x, p.z, x, z); if (!S.L) { if ((S.t -= dt) < 0 && d > 34 && d < 130) S.L = T.wer.map((t, n) => this.stell(t, x + (n - 1) * 1.6, z + (n % 2) * 1.8, { gruppe: 'insel_streif' + i }, i + n)); return; }
      if (S.L.every(g => g.tot)) { S.L = null; S.t = this.RUHE; return; } if (d > 190 && still(S.L)) { weg(S.L); S.L = null; S.t = 1; return; }
      if (dorf) for (const g of S.L) if (g.zust !== 'kampf') { g.wach = 0; g.zust = 'wache'; } /* im Dorf lassen sie jeden in Ruhe */
      if (still(S.L)) { S.s += S.r * dt * 0.95; if (S.s < 0) S.r = 1; if (ende) S.r = -1; S.L.forEach((g, n) => { if (!g.tot) { g.heim.set(x, 0, z); if (!g.zl || dist2d(g.zl.x, g.zl.z, x, z) > 4) { g.zl = V3(x + (n - 1) * 1.5, 0, z + (n % 2) * 1.6); g.t = 6; } } }); }
    });
    const L = this.LAGER, d = dist2d(p.x, p.z, L.x, L.z); if (this.hat(5)) { if (this.L) { weg(this.L.filter(g => !g.tot)); this.L = null; } return; }
    if (!this.L) { if (d > 30 && d < 112) this.L = this.LEUTE.map(([t, x, z], n) => this.stell(t, L.x + x, L.z + z, { gruppe: 'insel_lager' }, n)); return; }
    if (this.L.every(g => g.tot)) { this.L = null; this.merk(5); P1.geld += 40; Ton.play('geld'); P1.punkt(); UI.gross('Wrackstrand befreit', 'Die Leute der Krähe sind fort · +40 $'); Mission.speichern(); } else if (d > 190 && still(this.L)) { weg(this.L); this.L = null; }
  },

  /* ---------- jedes Bild, nur an der Küste ---------- */
  update(dt) {
    const fern = P1.pos.x < 20; if (!fern || this.L || this.S.some(S => S.L)) this.banden(dt); if (fern) return;
    this.truhen.forEach((t, i) => { const auf = this.hat(i); t.deckel.rotation.x = damp(t.deckel.rotation.x, auf ? -1.7 : 0, 6, dt); if (i === 4 && !auf && Math.random() < dt * 2.5) FX.p(t.pos.clone().add(V3(rand(-0.6, 0.6), rand(0.4, 1), rand(-0.4, 0.4))), V3(0, 0.3, 0), 0xffe08a, 0.05, 1.3, { a: 0.9, z: 0.4 }); });
    { const f = this.fahne, P = f.geometry.attributes.position; f.material.color.set(this.hat(5) ? 0x2a5f8a : 0x16161c); for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 3 - G.t * 5) * 0.12 * (P.getX(i) + 1)); P.needsUpdate = true; }
    const p = P1.pos, B = this.BERG; if (!this.hat(6) && p.y > this.oben - 0.5 && dist2d(p.x, p.z, B.x, B.z) < 3) { this.merk(6); Ton.play('erfolg'); UI.gross('Ausguck', `Von hier oben siehst du alles: ${this.rest()} Truhen, das Lager am Wrack und die Höhle im Norden stehen jetzt auf deiner Karte`); Mission.speichern(); }
    if (!this.da && !P1.deck && this.d(p.x, p.z) > 3) { this.da = true; if (!(P1.stat.insel | 0) && !Auftrag.siege('insel_hoehle')) UI.dialog([['Du', 'Eine ganze Insel, und auf keiner Karte. Hütten, Rauch, ein Feuer. Und keiner schießt.'], ['Du', 'Mal sehen, wer hier wohnt.']]); }
  },
  aktion(add) {
    if (G.art !== 'story' || !this.hier()) return; this.truhen.forEach((t, i) => { if (!this.hat(i)) add(t.pos, 2.4, i === 4 ? 'Versunkene Truhe öffnen' : 'Truhe öffnen', () => { if (i === 3 && !this.hat(5)) return UI.meldung('Erst die Leute der Krähe am Wrackstrand ausschalten'); this.merk(i); P1.geld += 45; P1.gib('pulver', 2); P1.gib('metall', 2); P1.gib('stoff', 2); Ton.play('geld'); const n = this.rest(); UI.meldung('+45 $, 2 Schwarzpulver, 2 Altmetall, 2 Stoff' + (n ? `, noch ${n} ${n === 1 ? 'Truhe' : 'Truhen'} auf der Insel` : '')); if (!n) UI.gross('Alle Truhen gefunden', 'Auf dieser Insel ist nichts mehr vergraben'); Mission.speichern(); }, 0.9); });
    add(this.tor, 2.6, 'In die Höhle gehen', () => { const s = PORTAL.sperre(); s ? UI.meldung(s) : PORTAL.rein(this.P); });
  },

  /* ---------- Karte und Auftragszeile ---------- */
  orte() { const H = this.HOEHLE, B = this.BERG, L = this.LAGER; return [['Kielwasser', this.DORF.x - 6, this.DORF.z + 4], ...(this.hat(6) ? [['Ausguck', B.x, B.z], ['Wrackstrand', L.x, L.z + 6], ['Höhle', H.x, H.z]] : [])]; },
  punkte(P, s) { if (this.hat(6)) { this.TRUHEN.forEach(([x, z], i) => { if (!this.hat(i)) P({ x, z }, '#e0b04a', s * 0.9); }); P(this.HOEHLE, '#3a3a4a', s * 1.1); } if (this.hat(5) || this.hat(6)) P(this.LAGER, this.hat(5) ? '#4f86c8' : '#b3261a', s * 1.3); },
  ziel() { if (!this.hier() || P1.deck) return null; const B = this.BERG; return !this.hat(6) ? V3(B.x, this.oben, B.z) : !this.hat(5) ? V3(this.LAGER.x, 2.4, this.LAGER.z) : !Auftrag.siege('insel_hoehle') ? this.tor : null; },
  text() {
    if (!this.hier() || P1.deck) return ''; const n = lebt('insel_lager'), k = this.rest(); if (!this.hat(5) && this.L && this.L.some(g => g.zust === 'kampf')) return `Räum das Lager am Wrackstrand: noch ${n}`;
    return !this.hat(6) ? 'Pirateninsel: Sieh dich in Kielwasser um und steig auf den Ausguck' : !this.hat(5) ? 'Pirateninsel: Vertreibe die Leute der Krähe vom Wrackstrand' : !Auftrag.siege('insel_hoehle') ? 'Pirateninsel: Räum die Höhle auf der Nordseite des Hügels' : k ? `Pirateninsel: ${k === 1 ? 'Eine Truhe ist' : k + ' Truhen sind'} noch zu finden` : 'Pirateninsel: Hier ist alles getan. Dein Schiff liegt am Steg';
  }
};

/* ---------- Die Höhle: ein Stollen wie die Minen im Tal (6f-minen.js), draußen ruht solange alles ---------- */
GTYP.steuermann = { hp: 660, w: 'gewehr', dmg: 9, pause: [0.55, 1.15], nah: 11, mag: 10, lauf: 4, wirft: true, gr: 1.07, pal: 'steuermann', name: 'Der Steuermann', boss: true };
MINEN.insel = new Stollen({
  k: 'insel', name: 'Höhle auf der Pirateninsel', o: [195, 300, 20], waffen: ['entermesser'], fels: [0x7d7a72, 0x8b877c, 0x6c6a64], grund: 0xa08f70,
  karte_: ['###############', '####ooooooo####', '####ooooooo####', '####ooooooo####', '####ooooooo####', '####ooooooo####', '#######.#######', '#######.#######', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '#########.#####', '#####.....#####', '#####.#########', '####oooooo#####', '####oooooo#####', '####oooooo#####', '####oooooo#####', '######.########', '######.########', '######.########', '######.########', '###############'],
  licht: [[6, 22], [5, 17.5], [8.4, 18.4], [5, 14.5], [8.6, 14], [9.8, 11.4], [4, 9.4], [10.6, 8.8], [7, 6.4], [5, 2.6], [9, 3.4]],
  kisten: [[5.2, 17.2], [8.4, 17], [8.3, 16.7, 0.7], [7.6, 10.3], [10.4, 10.7, 1.1], [9.6, 8.8, 0.8], [2.4, 10.4, 0.8], [5.2, 3.8, 1.1], [8.9, 4.1, 1.1], [7, 3.1, 0.9]],
  /* Kanone: KANONE = Platz, ZIEL = Raste, in der sie auf die Sperre zeigt, eine Raste = DREH */
  KANONE: [4.5, 11.3], ZIEL: 3, DREH: 0.176, FASS: [11.4, 8.7], KUGELN: [2.6, 8.7],
  gegner(typ, c, q, o = {}) { return Stollen.prototype.gegner.call(this, typ, c, q, { ...kraehenLook(c * 3 + q), ...o }); },
  extra() {
    this.tor('sperre', 7, 7, 'balken'); const s = new Batch(), h = new Batch(), [x, z] = this.m(...this.KANONE);
    s.add(lathe([[0, -1.05], [0.07, -1.02], [0.09, -0.95], [0.05, -0.9], [0.2, -0.86], [0.24, -0.8], [0.235, -0.3], [0.26, -0.27], [0.26, -0.2], [0.2, -0.16], [0.155, 0.9], [0.2, 0.96], [0.2, 1.08], [0.09, 1.1], [0.085, 0.8], [0, 0.79]], 22), 0x3c3e42, 0, 0.82, -0.25, -Math.PI / 2).add(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 12), 0x3c3e42, 0, 0.8, -0.3, 0, 0, Math.PI / 2); for (const a of [-1, 1]) { h.box(0.13, 0.5, 1.5, 0x6e4a30, a * 0.34, 0.52, 0.1).box(0.13, 0.2, 0.7, 0x6e4a30, a * 0.34, 0.84, -0.3); for (const b of [-0.45, 0.6]) { h.add(new THREE.CylinderGeometry(0.22, 0.22, 0.13, 18), 0x54402c, a * 0.5, 0.22, b, 0, 0, Math.PI / 2); s.add(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), 0x3c3e42, a * 0.5, 0.22, b, 0, 0, Math.PI / 2); } } h.box(0.6, 0.12, 1.2, 0x5a3c28, 0, 0.34, 0.1);
    this.rohr = new THREE.Group(); this.rohr.add(s.mesh(M.metal), h.mesh(M.wood)); this.rohr.position.set(x, 0, z); this.rohr.scale.setScalar(1.25); this.g.add(this.rohr); this.col(1.5, 1.4, 1.5, x, 0.7, z, 'eisen'); const kp = this.p(...this.KANONE); this.cover.push({ x: kp.x, z: kp.z, r: 1.1 });
    /* Pulverfass mit Schaufel, Kugelstapel */
    const fass = (c, q, f = 0x8a6038) => { const [a, b] = this.m(c, q); (this.B.wood || (this.B.wood = new Batch())).add(lathe([[0, 0], [0.27, 0], [0.34, 0.3], [0.36, 0.48], [0.34, 0.66], [0.27, 0.95], [0.25, 0.95], [0.25, 0.9], [0, 0.9]], 14), f, a, 0, b); for (const y of [0.16, 0.8]) this.B.metal.add(new THREE.CylinderGeometry(0.335, 0.335, 0.05, 16, 1, true), 0x5a5048, a, y, b); this.col(0.7, 0.95, 0.7, a, 0.48, b, 'holz'); };
    fass(...this.FASS, 0x8c2f22); fass(11.75, 9.05); fass(11.8, 8.45); fass(4.2, 19); fass(4.5, 19.2); fass(9.6, 2); { const [a, b] = this.m(...this.FASS); this.B.rock.add(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), 0x1a1a1c, a, 0.92, b); const [c, d] = this.m(...this.KUGELN); for (const [i, j, y] of [[-1, -1, 0], [0, -1, 0], [1, -1, 0], [-1, 0, 0], [0, 0, 0], [1, 0, 0], [-1, 1, 0], [0, 1, 0], [1, 1, 0], [-0.5, -0.5, 1], [0.5, -0.5, 1], [-0.5, 0.5, 1], [0.5, 0.5, 1], [0, 0, 2]]) this.B.metal.add(new THREE.SphereGeometry(0.13, 14, 10), 0x2c2e32, c + i * 0.26, 0.13 + y * 0.19, d + j * 0.26); this.col(0.8, 0.5, 0.8, c, 0.25, d, 'eisen'); }
    /* Halle des Steuermanns: Beute, Ruderboot, Hängematte */
    { const [a, b] = this.m(5, 1.6), t = new Batch(); KUESTE.rumpf(t, 4.6, 1.7, 0.8, 0x4a6a70); const m = t.mesh(M.cloth); m.position.set(a + 0.6, 0.06, b); m.rotation.y = 0.5; this.g.add(m); this.col(3.4, 0.8, 1.9, a + 0.6, 0.4, b); for (let i = 0; i < 46; i++) { const w = i * 2.4, l = Math.sqrt(i) * 0.11, [u, v] = this.m(8.3, 1.5); this.B.metal.add(new THREE.CylinderGeometry(0.05, 0.05, 0.014, 10), 0xe0b040, u + Math.cos(w) * l, 0.02 + Math.max(0, 0.34 - l * 0.45) * ((i % 5) / 4), v + Math.sin(w) * l, (i % 3) * 0.3, i, 0); } }
    this.fund(7, 1.4, waffenModell('entermesser'), 0); this.schacht(9.7, 1.5);
  },
  richte(a) { this.rohr.rotation.y = a.yaw = damp(a.yaw, -a.raste * this.DREH, 7, a.dt || 0); this.rohr.position.z = this.m(...this.KANONE)[1] + (a.rueck || 0) * 0.5 * Math.cos(a.yaw); this.rohr.position.x = this.m(...this.KANONE)[0] + (a.rueck || 0) * 0.5 * Math.sin(a.yaw); },
  /* Plätze an der Kanone: hinten und an den Seiten, drehen sich mit */
  platz(a, seite, vor) { const p = this.p(...this.KANONE), y = -a.raste * this.DREH; return V3(p.x + Math.cos(y) * seite - Math.sin(y) * vor, p.y, p.z - Math.sin(y) * seite - Math.cos(y) * vor); },
  feuer(a) {
    const y = -a.raste * this.DREH, d = V3(-Math.sin(y), 0, -Math.cos(y)), o = this.p(...this.KANONE, 1.03).addScaledVector(d, 1.5), r = W.strahl(o, d, 60), p = o.clone().addScaledVector(d, Math.max(0, r.t - 0.4)); a.pulver = a.kugel = false; a.rueck = 1; Ton.play('bumm', o); G.wackel = Math.max(G.wackel, 0.5); FX.muendung(o, d, 2.4); for (let i = 0; i < 9; i++) FX.staub(o.clone().addScaledVector(d, i * 0.35), d, 3, 0x9a9488, 2); laerm(o, 60);
    const gut = a.raste === this.ZIEL; explosion(p, 3.4, 90); if (gut) this.sperr('sperre', false); else UI.meldung(a.raste < this.ZIEL ? 'Zu weit links! Lade neu und dreh die Kanone nach rechts' : 'Zu weit rechts! Lade neu und dreh die Kanone nach links');
  },
  knall(pos) { if (this.tore.sperre.zu && this.p(7, 7, 1).distanceTo(pos) < 4.5) setTimeout(() => { if (this.tore.sperre.zu) UI.meldung('Das Dynamit kratzt nur am Eisen. Die alte Schiffskanone hätte mehr Wucht'); }, 500); }
});
stollenAuftrag('insel_hoehle', MINEN.insel, [
  { cp: [6, 22.4, 0], text: () => `Leute der Krähe! Räum die Vorhöhle: noch ${_mineZahl()}`, ziel: () => MINEN.insel.p(6.5, 18, 1), start() { _trupp(MINEN.insel, [['revolver', 5, 17.4], ['gewehr', 8.6, 16.2], ['revolver', 7.4, 18.6]]); }, fertig: () => !_mineZahl() },
  { cp: [5, 15, 0], text: a => { const n = _mineZahl(); return a.zuend ? 'Die Lunte brennt, Ohren zu!' : n ? `Räum die Halle mit der Kanone: noch ${n}` : a.hand ? (a.hand === 'pulver' ? 'Lade das Pulver in die Kanone' : 'Lade die Kugel in die Kanone') : !a.pulver ? 'Eiserne Balken versperren den Gang im Norden. Hol Pulver aus dem roten Fass und lade die alte Schiffskanone' : !a.kugel ? 'Das Pulver ist drin. Hol eine Kugel vom Stapel' : 'Dreh die Kanone, bis das Rohr auf die Balkensperre zeigt, dann zünde von hinten die Lunte'; },
    ziel: a => { const S = MINEN.insel; return _mineZahl() || a.zuend ? null : !a.hand && !a.pulver ? S.p(...S.FASS) : !a.hand && !a.kugel ? S.p(...S.KUGELN) : S.p(...S.KANONE); },
    start(a) { const S = MINEN.insel; S.sperr('sperre', true, true); Object.assign(a, { raste: -1, yaw: S.DREH, rueck: 0, pulver: false, kugel: false, hand: '', zuend: 0 }); S.richte(a); _trupp(S, [['flinte', 9, 9.4], ['revolver', 4, 9.6], ['revolver', 11, 11.4], ['doppel', 6.4, 8.8]]); },
    aktion(a, add) {
      const S = MINEN.insel; if (a.zuend) return; const K = S.p(...S.KANONE); if (a.hand) { add(K, 2.9, a.hand === 'pulver' ? 'Pulver laden' : 'Kugel laden', () => { if (a.hand === 'kugel' && !a.pulver) return UI.meldung('Erst das Pulver, dann die Kugel'); a[a.hand] = true; a.hand = ''; Ton.play('klick'); UI.meldung(a.kugel ? 'Die Kanone ist geladen' : 'Jetzt noch eine Kugel'); }, 0.8); }
      if (a.hand !== 'pulver' && !a.pulver) add(S.p(...S.FASS), 2, 'Pulver nehmen', () => { a.hand = 'pulver'; Ton.play('haut'); }, 0.4); if (a.hand !== 'kugel' && !a.kugel) add(S.p(...S.KUGELN), 2, 'Kanonenkugel nehmen', () => { a.hand = 'kugel'; Ton.play('klick'); }, 0.4); if (a.hand) return;
      if (a.pulver && a.kugel) add(S.platz(a, 0, -1.9), 1.5, 'Lunte anzünden', () => { a.zuend = 1.7; Ton.play('lunte', K); }, 0.5); const dreh = n => () => { a.raste = clamp(a.raste + n, -2, 6); Ton.play('hebel', K); }; add(S.platz(a, 1.7, 0), 1.45, 'Kanone nach rechts drehen', dreh(1), 0.25); add(S.platz(a, -1.7, 0), 1.45, 'Kanone nach links drehen', dreh(-1), 0.25);
    },
    immer(a, dt) { const S = MINEN.insel; a.dt = dt; a.rueck = damp(a.rueck, 0, 2.5, dt); S.richte(a); if (a.zuend > 0) { FX.funken(S.platz(a, 0, -0.7).add(V3(0, 1.3, 0)), V3(0, 1, 0), 0xffc040, 1); if ((a.zuend -= dt) <= 0) { a.zuend = 0; S.feuer(a); } } }, fertig: () => !MINEN.insel.tore.sperre.zu },
  ...mineEnde('insel', 'sperre', [7, 9, 0], ['steuermann', 7, 2.3], [['revolver', 5.2, 4.6], ['gewehr', 9.2, 2.6]], 'Mit unserer eigenen Kanone? Der Käpten wird dich kielholen lassen. Falls ich etwas übrig lasse!', { text: 'Das Entermesser gehört dir', still: 'Die Höhle ist wieder still', gib() { P1.gibWaffe('entermesser'); P1.nimm('entermesser', true); UI.meldung('Dazu links der Revolver: Wechsel im Waffenrad'); } })
], () => !P1.waffen.entermesser, 'Die Höhle verlassen');
