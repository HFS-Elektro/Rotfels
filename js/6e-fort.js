'use strict';
/* Eigenes Fort: Bauplatz wählen, stufenweise ausbauen, Vorräte, Wachen, Drehgeschütz und Überfälle.
   P1.forts ist die Liste aller Forts, eins je Bauplatz. P1.fort ist immer das nächstgelegene davon (oder null); nur dieses lebt: Wachen, Tor, Geschütz.
   Die übrigen stehen fertig gebaut im Tal, ihr Zustand liegt solange in FORT.bauten. Ein Fort = { ort, teile: { id: 1 heil, 2 beschädigt }, wachen, vorrat (Stunden), ruhe (Stunden seit dem letzten Überfall), pferd (Farbe) }.
   Örtliche Maße: Mitte 0/0, Tor bei z = +15, Mauern bei x = ±17 und z = ±15. rot nur in Vierteldrehungen, weil Kollisionskästen achsparallel sind. */
const FORTE = [
  { k: 'fluss', name: 'Flussblick', x: 125, z: 102, h: 3, rot: -Math.PI / 2, info: 'Zwischen Rotfels und dem Verladebahnhof, mit Blick auf den Fluss.' },
  { k: 'west', name: 'Westweide', x: -265, z: -112, h: 4.5, rot: Math.PI / 2, info: 'Weites Land im Westen, hinter der Sullivan-Ranch.' },
  { k: 'nord', name: 'Nordkuppe', x: 38, z: -162, h: 7.4, rot: 0, info: 'Auf der Anhöhe nördlich von Rotfels, nah am Geierfels.' },
  { k: 'ost', name: 'Ostwacht', x: 200, z: -216, h: 4.1, rot: 0, info: 'Im Nordosten, zwischen Geierfels und Kojotenlager.' },
  { k: 'furt', name: 'Falkenruh', x: -284, z: 84, h: 4.2, rot: Math.PI / 2, info: 'Im Westen am Fluss, nördlich vom Dorf am Adlerfels.' }
];
/* braucht = Teil, das zuerst heil stehen muss */
const FORTTEILE = {
  lager: { name: 'Lagerplatz', text: 'Feuer zum Rasten, Zelt, Fahne und der Bautisch.', geld: 30, kosten: { holz: 3 } },
  palisade: { name: 'Palisade mit Tor', text: 'Drei Meter hohe Wand rundum. Das Tor hält Angreifer eine Weile auf.', geld: 80, kosten: { holz: 10 }, braucht: 'lager' },
  wehrgang: { name: 'Wehrgang', text: 'Auf ihm schaust und schießt du über die Palisade. Geduckt bist du ganz in Deckung.', geld: 60, kosten: { holz: 6 }, braucht: 'palisade' },
  turm: { name: 'Wachturm', text: 'Steht an der Ecke neben dem Tor. Vom Wehrgang führt eine Treppe hinauf, vom Hof eine Leiter.', geld: 80, kosten: { holz: 6, metall: 2 }, braucht: 'wehrgang' },
  geschuetz: { name: 'Drehgeschütz', text: 'Steht auf dem Wachturm und schießt, so lange du abdrückst, bis die Läufe zu heiß sind. Braucht keine eigene Munition.', geld: 180, kosten: { metall: 6, pulver: 4 }, braucht: 'turm' },
  truhe: { name: 'Vorratskiste', text: 'Deine Leute legen alle paar Stunden Patronen und Material hinein, auch wenn du unterwegs bist.', geld: 25, kosten: { holz: 2 }, braucht: 'lager' },
  garten: { name: 'Kräutergarten', text: 'Bringt Heilkraut und Verbände in die Vorratskiste.', geld: 20, kosten: { holz: 1, kraut: 2 }, braucht: 'truhe' },
  haus: { get name() { return OPT.seite === 'indianer' ? 'Tipi' : 'Blockhaus'; }, text: 'Dein Bett: bis zum Morgen oder bis zum Abend schlafen. Das heilt und speichert.', geld: 90, kosten: { holz: 8, stoff: 2 }, braucht: 'lager' },
  werk: { name: 'Werkbank', text: 'Waffen umbauen und färben wie beim Waffenschmied.', geld: 70, kosten: { holz: 4, metall: 3 }, braucht: 'lager' },
  stall: { name: 'Stall', text: 'Fünf Pferde zur Auswahl. Dein Pferd wird überall langsamer müde.', geld: 60, kosten: { holz: 5 }, braucht: 'lager' }
};
const WACHPREIS = 45, UMZUG = 60, VORRATMAX = 48, FORTPLATZ = [[-7.5, 14.05], [7.5, 14.05], [-16.05, 1], [3, -14.05]];

const FORT = {
  g: null, sig: '', cols: [], listen: {}, tor: { hp: 1, auf: true, w: 1 }, gat: null, leute: [], zeit: null, warte: false, akt: null, bauten: new Map(),
  /* ---------- Mehrere Forts: alles, was zu einem gebauten Fort gehört, wandert beim Wechsel in bauten und zurück ---------- */
  leer: () => ({ g: null, sig: '', cols: [], listen: {}, tor: { hp: 1, auf: true, w: 1 }, gat: null, torCol: null, fluegel: null, fahne: null }),
  wechsel(F) {
    if (F === this.akt) return; this.leuteWeg(); P1.mg = false; if (this.akt) { const Z = {}; for (const k in this.leer()) Z[k] = this[k]; this.bauten.set(this.akt, Z); }
    Object.assign(this, (F && this.bauten.get(F)) || this.leer()); this.akt = F; if (F && !this.bauten.has(F)) this.bauten.set(F, this.leer()); P1.fortNr = Math.max(0, P1.forts.indexOf(F));
  },
  platz: F => FORTE.find(S => S.k === F.ort),
  besitzt: k => P1.forts.some(F => F.ort === k),
  /* Abstand des Spielers zu einem Fort */
  fern(F) { const S = this.platz(F); return dist2d(P1.pos.x, P1.pos.z, S.x, S.z); },
  /* das nächste Fort, mit etwas Trägheit; im Überfall bleibt es beim angegriffenen */
  naechstes(L) { if (this.akt && L.includes(this.akt) && Auftrag.akt && Auftrag.akt.id === 'fort') return this.akt; let b = null, d = 1e9; for (const F of L) { const e = this.fern(F) - (F === this.akt ? 12 : 0); if (e < d) { d = e; b = F; } } return b; },
  /* irgendeins der Forts hat dieses Teil heil */
  irgend: t => P1.forts.some(F => F.teile[t] === 1),
  /* ---------- Gelände: alle Bauplätze sind eben, damit sie jederzeit wählbar sind ---------- */
  form(x, z, h) { for (const S of FORTE) { const d = dist2d(x, z, S.x, S.z); if (d < 39) h = lerp(S.h, h, smooth(25, 39, d)); } return h; },
  nah(x, z, r) { return FORTE.some(S => dist2d(x, z, S.x, S.z) < 27 + r); },
  /* ---------- Orte umrechnen ---------- */
  get S() { return P1.fort && !WELT.fern ? FORTE.find(S => S.k === P1.fort.ort) : null; },
  p(x, y, z, S = this.S) { const c = Math.cos(S.rot), s = Math.sin(S.rot); return V3(S.x + x * c + z * s, S.h + y, S.z - x * s + z * c); },
  lok(x, z, S = this.S) { const c = Math.cos(S.rot), s = Math.sin(S.rot), a = x - S.x, b = z - S.z; return [a * c - b * s, a * s + b * c]; },
  /* ohne Fort immer false: beim Wechsel des Spielstands steht für ein Bild noch das alte Tor (torCol) */
  drin(x, z) { if (!this.S) return false; const [a, b] = this.lok(x, z); return Math.abs(a) < 17 && Math.abs(b) < 15; },
  /* auf oder in der Palisade */
  wand(x, z) { if (!this.S) return false; const [a, b] = this.lok(x, z), i = Math.abs(a), k = Math.abs(b); return i < 18.2 && k < 16.2 && (i > 15 || k > 13); },
  weit() { const S = this.S; return S ? dist2d(P1.pos.x, P1.pos.z, S.x, S.z) : 1e9; },
  /* Teil steht und ist heil */
  an(t) { return !!(P1.fort && P1.fort.teile[t] === 1); },
  hat(t) { return !!(P1.fort && P1.fort.teile[t]); },
  futter() { return this.irgend('stall') ? 0.65 : 1; },
  /* ---------- Bauen ---------- */
  init() {
    this.schild = FORTE.map(S => {
      const alt = W.scene, g = (W.scene = new THREE.Group()), o = new Ort(S.x, S.z); o.at(0, 0, S.rot);
      for (const s of [-0.8, 0.8]) o.box('wood', 0.13, 2, 0.13, 0x6a4e36, s, 1, 0); o.box('wood', 1.9, 0.8, 0.08, 0x8a6a48, 0, 1.55, 0); o.schild('BAUPLATZ', 1.7, 0.6, 0, 1.55, 0.05);
      for (const x of [-17, 0, 17]) for (const z of [-15, 15]) o.box('wood', 0.1, 1, 0.1, 0x8a6a48, x, 0.4, z).box('cloth', 0.3, 0.2, 0.02, 0xa8341f, x + 0.18, 0.78, z); o.fertig(); W.scene = alt; alt.add(g); S.pos = V3(S.x, S.h, S.z); return g;
    });
  },
  abbau() {
    if (!this.g) return; W.scene.remove(this.g); this.g.traverse(m => { if (m.isMesh && m.geometry !== W.flammeGeo) { m.geometry.dispose(); if (m.userData.eigen) { m.material.map && m.material.map.dispose(); m.material.dispose(); } } });
    const C = new Set(this.cols); for (const [k, L] of W.grid) if (L.some(c => C.has(c))) W.grid.set(k, L.filter(c => !C.has(c))); for (const k in this.listen) { const X = new Set(this.listen[k]); W[k] = W[k].filter(q => !X.has(q)); }
    this.g = null; this.cols = []; this.gat = this.torCol = this.fluegel = this.fahne = null; this.listen = {}; P1.mg = false; this.leuteWeg();
  },
  bau() {
    this.abbau(); if (!P1.fort || G.art === 'wellen') return; const S = this.S, T = P1.fort.teile, alt = W.scene, vor = {}; for (const k of ['cover', 'feuer', 'rast', 'schmiede']) vor[k] = W[k].length;
    const g = (this.g = new THREE.Group()), o = new Ort(S.x, S.z); W.sammel = this.cols = []; W.scene = g; try { o.at(0, 0, S.rot); for (const t in T) this.TEIL[t].call(this, o, T[t] === 2 ? () => 0x2c2420 : c => c, T[t] === 2); o.at(0, 0, S.rot); o.fertig(); } finally { W.scene = alt; W.sammel = null; }
    this.listen = {}; for (const k in vor) this.listen[k] = W[k].slice(vor[k]); for (const c of this.listen.cover) c.y = S.h; for (const f of this.listen.feuer) { const q = new THREE.Mesh(W.flammeGeo, M.flamme); q.position.copy(f); g.add(q); }
    g.traverse(m => { if (m.isMesh && m.material.map && !Object.values(M).includes(m.material)) m.userData.eigen = 1; }); alt.add(g); this.torHeil(); this.platzMachen();
  },
  /* Wer jetzt in einer Wand steht, wird herausgeschoben */
  platzMachen() { if (this.weit() > 40) return; const L = [[P1.pos, 0.4]]; for (const h of G.pferde) L.push([h.pos, 0.8]); for (const [q, r] of L) if (dist2d(q.x, q.z, this.S.x, this.S.z) < 26) { for (let i = 0; i < 6 && W.schieben(q, r); i++); q.y = W.boden(q.x, q.z, q.y + 0.3); } },
  /* Schutt neben einem beschädigten Teil */
  schutt(o, x, z) { for (let i = 0; i < 6; i++) o.box('wood', 0.16, 0.14, 1.2 + (i % 3) * 0.5, 0x3a2c22, x + Math.cos(i * 1.9) * 1.1, 0.14 + (i % 2) * 0.12, z + Math.sin(i * 1.9) * 0.9, { ry: i * 1.3, rz: (i % 2) * 0.2 }); },
  TEIL: {
    lager(o) {
      o.feuer(0, 3); if (!FORT.hat('haus')) o.zelt(-7, -6, 0xd8c8a4); for (const [x, z] of [[-2.1, 3.4], [1.9, 4.2]]) { o.geo('wood', new THREE.CylinderGeometry(0.24, 0.26, 1.7, 9), 0x6a4e36, x, 0.24, z, Math.PI / 2, 0, 0.3); }
      /* Bautisch mit Plan */
      o.box('wood', 1.9, 0.1, 1, 0x9a744c, 5, 0.9, 0.5, { solid: true }); for (const a of [-0.8, 0.8]) for (const b of [-0.38, 0.38]) o.box('wood', 0.1, 0.88, 0.1, 0x7a5c40, 5 + a, 0.44, 0.5 + b); o.box('cloth', 1.1, 0.012, 0.7, 0xe8dcc0, 5, 0.96, 0.5, { ry: 0.12 }); for (const [x, z, l, r] of [[5, 0.3, 0.8, 0.12], [5, 0.7, 0.8, 0.12], [4.62, 0.5, 0.42, 1.69], [5.38, 0.5, 0.42, 1.69]]) o.box('cloth', l, 0.006, 0.02, 0x2a5a7a, x, 0.972, z, { ry: r });
      o.kiste(7, -0.4, 0.8); o.fass(7.3, 0.7);
      /* Fahne */
      o.box('wood', 0.12, 8, 0.12, 0x7a5c40, 2.6, 4, -1.4); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1, 8, 1), new THREE.MeshStandardMaterial({ color: OPT.seite === 'indianer' ? 0xc89a34 : 0x2c5a9a, side: THREE.DoubleSide, roughness: 1, normalMap: TEX.cloth.normalMap })); f.position.copy(o.welt(2.6, 7.4, -1.4)).x += 1; f.castShadow = true; W.scene.add(f); FORT.fahne = f;
    },
    palisade(o, c) {
      const r = seeded(5), pf = (x, z) => { const h = 2.85 + r() * 0.3, d = 0.2 + r() * 0.03; o.geo('wood', new THREE.CylinderGeometry(d * 0.92, d, h + 0.3, 7, 1, true), c(pick([0x7a5a3c, 0x86643f, 0x6e5238])), x, h / 2 - 0.15, z, 0, r() * 6, 0); o.geo('wood', new THREE.ConeGeometry(d * 0.92, 0.4, 7, 1, true), c(0xa88a64), x, h + 0.2, z); };
      const reihe = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.4), quer = Math.abs(x1 - x0) > 0.1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ix = quer ? 0 : -Math.sign(mx) * 0.26, iz = quer ? -Math.sign(mz) * 0.26 : 0; for (let i = 0; i <= n; i++) pf(lerp(x0, x1, i / n), lerp(z0, z1, i / n)); for (const y of [0.8, 1.7]) o.box('wood', quer ? l : 0.13, 0.17, quer ? 0.13 : l, c(0x8a6a48), mx + ix, y, mz + iz); o.col(quer ? l + 0.4 : 0.44, 4, quer ? 0.44 : l + 0.4, mx, 1, mz); };
      reihe(-17, -15, 17, -15); reihe(-17, -15, -17, 15); reihe(17, -15, 17, 15); reihe(-17, 15, -2.4, 15); reihe(2.4, 15, 17, 15);
      for (const s of [-1, 1]) { o.box('wood', 0.42, 4.5, 0.42, c(0x5e4630), s * 2.4, 2.1, 15, { solid: true }); o.box('wood', 0.16, 0.5, 0.16, c(0x5e4630), s * 2.4, 4.5, 15); } o.box('wood', 5.6, 0.4, 0.46, c(0x5e4630), 0, 4.2, 15); o.schild(FORT.S.name.toUpperCase(), 3.4, 0.62, 0, 3.72, 15.12);
      /* Torflügel: eigene Gruppen, damit sie sich drehen; der Kasten gilt nur bei geschlossenem Tor */
      FORT.fluegel = [-1, 1].map(s => { const b = new Batch(), m = new Batch(), G_ = new THREE.Group(); for (let i = 0; i < 6; i++) b.box(0.34, 2.9, 0.12, c(i % 2 ? 0x86643f : 0x7a5a3c), -s * (0.2 + i * 0.36), 1.5, 0); for (const y of [0.5, 2.5]) { b.box(2.15, 0.2, 0.1, c(0x5e4630), -s * 1.1, y, -0.1); m.box(0.9, 0.08, 0.03, 0x4a4644, -s * 0.5, y, 0.08); } b.box(2.7, 0.18, 0.09, c(0x5e4630), -s * 1.1, 1.5, -0.1, { rz: s * 0.72 }); G_.add(b.mesh(M.wood), m.mesh(M.metal)); const n = new THREE.Group(); n.position.copy(o.welt(s * 2.2, 0, 15)); n.rotation.y = o.rot; G_.userData.s = s; n.add(G_); W.scene.add(n); return G_; });
      FORT.torCol = o.col(4.4, 4, 0.34, 0, 1, 15);
      /* Alarmglocke am Torpfosten */
      o.box('wood', 0.14, 2.2, 0.14, 0x5e4630, 3.9, 1.1, 11).box('wood', 0.8, 0.12, 0.12, 0x5e4630, 3.6, 2.2, 11); o.geo('metal', lathe([[0, 0.3], [0.07, 0.29], [0.11, 0.12], [0.18, 0], [0.16, 0]], 14), 0xb8924a, 3.35, 1.78, 11);
    },
    wehrgang(o, c) {
      const y = 1.95, brett = (x, z, w, d) => { o.box('wood', w, 0.14, d, c(0x94744e), x, y - 0.07, z, { solid: true }); }, steh = (x, z) => o.box('wood', 0.15, y - 0.1, 0.15, c(0x6a4e36), x, (y - 0.1) / 2, z);
      brett(0, -14.05, 33.5, 1.4); brett(-16.05, 0.35, 1.4, 27.4); brett(16.05, 0.35, 1.4, 27.4); brett(-9.55, 14.05, 11.6, 1.4); brett(9.55, 14.05, 11.6, 1.4);
      for (let x = -15.2; x <= 15.3; x += 3.8) steh(x, -13.45); for (let z = -10; z <= 12; z += 3.6) for (const s of [-1, 1]) steh(s * 15.45, z); for (const x of [4, 8, 12]) for (const s of [-1, 1]) steh(s * x, 13.45);
      /* Treppen links und rechts vom Tor */
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = 0.39 * (i + 1); o.box('wood', 0.86, h, 1.2, c(i % 2 ? 0x8a6a48 : 0x94744e), s * (5 + i * 0.85), h / 2, 12.72, { solid: true }); }
      /* eigene Treppe zum rechten Wehrgang, dort beginnt der Aufgang zum Turm */
      for (let i = 0; i < 4; i++) { const h = 0.39 * (i + 1); o.box('wood', 1.2, h, 0.86, c(i % 2 ? 0x8a6a48 : 0x94744e), 14.7, h / 2, 9.2 - i * 0.85, { solid: true }); }
    },
    turm(o, c, k) {
      const y = 4.45, X = 14.9, Z = 13.3; o.box('wood', 4, 0.16, 3.8, c(0x94744e), X, y - 0.08, Z, { solid: true });
      for (const a of [-1.85, 1.85]) for (const b of [-1.75, 1.75]) { o.box('wood', 0.24, 7.2, 0.24, c(0x5e4630), X + a, 3.6, Z + b); if (a < 0) { const p = o.welt(X + a, 0, Z + b); W.cyl(p.x, p.z, 0.16, y, p.y); } }
      /* Brüstung, zur Treppe hin offen; Dach */
      const w = 0.68, bru = (x, z, l, quer) => { /* niedrig, damit das Geschütz darüber hinweg nach unten schießen kann */ for (let i = 0; i < 2; i++) o.box('wood', quer ? l : 0.1, 0.3, quer ? 0.1 : l, c(i % 2 ? 0x86643f : 0x7a5a3c), x, y + 0.18 + i * 0.33, z); o.col(quer ? l : 0.12, w, quer ? 0.12 : l, x, y + w / 2, z); };
      bru(X, Z + 1.85, 4, true); bru(X - 1.95, Z, 3.8, false); bru(X + 1.95, Z, 3.8, false); bru(X - 0.8, Z - 1.85, 2.2, true); if (!k) for (const s of [-1, 1]) o.box('wood', 4.8, 0.12, 2.5, 0x6a5a50, X, 7.5, Z + s * 1.1, { rx: s * 0.32, vert: true });
      LEITER.bau(o, 12.78, 12.35, -1, 0, y, c);
      for (let i = 0; i < 6; i++) { const h = 1.95 + ((i + 1) * 2.5) / 7; o.box('wood', 1.25, 0.12, 0.72, c(0x8a6a48), 16.1, h - 0.06, 7.3 + i * 0.71, { solid: true }); } for (const x of [15.5]) o.box('wood', 0.09, 0.2, 5.1, c(0x5e4630), x, 3.1, 9.1, { rx: -0.46 }); if (k) FORT.schutt(o, 12, 10.4);
    },
    geschuetz(o, c, k) {
      const g = new THREE.Group(), kipp = new THREE.Group(), lauf = new THREE.Group(), b = new Batch(), m = new Batch(), L = new Batch(), F = o.welt(14.9, 4.45, 14.35); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.add(new THREE.CylinderGeometry(0.035, 0.05, 1.1, 7), c(0x6a4e36), Math.sin(a) * 0.26, 0.5, Math.cos(a) * 0.26, -Math.cos(a) * -0.45, 0, Math.sin(a) * -0.45 * -1); } m.add(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 12), 0x4a4644, 0, 1.02, 0);
      const st = new Batch(); for (let i = 0; i < 6; i++) { const a = i * 1.0472; L.add(new THREE.CylinderGeometry(0.021, 0.021, 1.0, 9), c(0x5a5a60), Math.cos(a) * 0.055, Math.sin(a) * 0.055, -0.62, Math.PI / 2); } for (const z of [-0.3, -0.72, -1.08]) L.add(new THREE.CylinderGeometry(0.092, 0.092, 0.045, 16), c(0xa88a48), 0, 0, z, Math.PI / 2);
      st.add(new THREE.CylinderGeometry(0.115, 0.115, 0.42, 18), c(0xb8924a), 0, 0, 0.02, Math.PI / 2).add(new THREE.SphereGeometry(0.115, 16, 10), c(0xb8924a), 0, 0, 0.23).add(new THREE.BoxGeometry(0.3, 0.06, 0.1), c(0x4a4644), -0.24, 0.05, -0.03, 0, 0, -0.3).add(new THREE.BoxGeometry(0.012, 0.05, 0.02), 0x4a4644, 0, 0.13, -0.16).add(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), 0x4a4644, 0.2, 0, 0.1, 0, 0, Math.PI / 2).add(new THREE.BoxGeometry(0.02, 0.16, 0.03), 0x4a4644, 0.29, -0.06, 0.1); for (const s of [-1, 1]) st.add(new THREE.BoxGeometry(0.03, 0.2, 0.08), 0x4a4644, s * 0.135, -0.09, -0.02);
      lauf.add(L.mesh(M.stahl)); kipp.add(lauf, st.mesh(M.stahl)); kipp.position.y = 1.14; g.add(b.mesh(M.wood), m.mesh(M.metal), kipp); g.position.copy(F); g.rotation.y = o.rot + Math.PI; W.scene.add(g); if (k) kipp.rotation.x = -0.6; else FORT.gat = { g, kipp, lauf, pos: F, heiss: 0, sperr: false, t: 0 };
    },
    truhe(o, c, k) {
      o.box('wood', 1.5, 0.75, 0.85, c(0x7a4c2a), -2.6, 0.38, -5.6, { solid: true }).box('wood', 1.56, 0.14, 0.92, c(0x8a5a34), -2.6, 0.82, -5.6); for (const s of [-0.55, 0.55]) o.box('metal', 0.08, 0.9, 0.95, 0xa08850, -2.6 + s, 0.45, -5.6); o.box('metal', 0.16, 0.2, 0.04, 0xd0b060, -2.6, 0.62, -5.15); if (k) FORT.schutt(o, -2.4, -4.2); else { o.kiste(-1.1, -6.1, 0.7); for (const y of [0, 0.3]) o.geo('cloth', new THREE.SphereGeometry(0.36, 10, 7), 0xb8a27e, -4.1 + y * 0.4, 0.22 + y, -5.7, 0, y * 4, 0, 1); }
    },
    garten(o, c, k) {
      const X = -11.3, Z = 6.2; o.zaun(X - 2.6, Z - 2.2, X + 2.6, Z - 2.2); o.zaun(X - 2.6, Z + 2.2, X + 2.6, Z + 2.2); o.zaun(X - 2.6, Z - 2.2, X - 2.6, Z + 2.2);
      for (let i = 0; i < 4; i++) { const x = X - 1.8 + i * 1.2; o.box('rock', 0.75, 0.16, 3.6, 0x5a3e2a, x, 0.06, Z); if (!k) for (let j = 0; j < 7; j++) { const z = Z - 1.5 + j * 0.5; for (let q = 0; q < 5; q++) o.geo('cloth', new THREE.ConeGeometry(0.05, 0.34, 4), i % 2 ? 0x5f7a3a : 0x7a8f48, x + Math.cos(q * 1.26) * 0.09, 0.28, z + Math.sin(q * 1.26) * 0.09, Math.sin(q * 1.26) * 0.5, 0, -Math.cos(q * 1.26) * 0.5); if ((i + j) % 2) o.geo('cloth', new THREE.SphereGeometry(0.05, 6, 5), 0xd0483a, x, 0.42, z); } } if (k) FORT.schutt(o, X, Z);
    },
    haus(o, c, k) {
      if (OPT.seite === 'indianer') { tipiBau(o, seeded(9), -8.2, -7.6, 1.35, c(0x2a5f78), c(0xc89a34), 0.75); if (k) FORT.schutt(o, -5, -4.6); return; }
      /* Blockhaus aus runden Stämmen, Tür nach vorn */
      const X = -8.6, Z = -8.6, w = 7.4, d = 5.6, n = 8, s_ = 0.36; for (let i = 0; i < n; i++) { const y = 0.2 + i * s_, f = c(i % 2 ? 0x7e5c3c : 0x8a6644); for (const s of [-1, 1]) { o.geo('wood', new THREE.CylinderGeometry(0.19, 0.19, w + 0.7, 9), f, X, y, Z + s * d / 2, 0, 0, Math.PI / 2); o.geo('wood', new THREE.CylinderGeometry(0.19, 0.19, d + 0.7, 9), f, X + s * w / 2, y + 0.16, Z, Math.PI / 2, 0, 0); } }
      o.box('wood', w - 0.1, n * s_, d - 0.1, c(0x5a4230), X, n * s_ / 2, Z); o.col(w + 0.4, 3.4, d + 0.4, X, 1.6, Z);
      const h = n * s_ + 0.15, rh = 1.9, l = Math.hypot(d / 2 + 0.6, rh), a = Math.atan2(rh, d / 2 + 0.6); for (const s of [-1, 1]) o.box('wood', w + 1.2, 0.14, l, c(0x5f4e42), X, h + rh / 2 - 0.12, Z + s * (d / 4 + 0.3), { rx: s * a, vert: true }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = h + 0.1 + i * 0.36, q = d * (1 - (i + 0.4) / 5.3); o.geo('wood', new THREE.CylinderGeometry(0.17, 0.17, q, 8), c(0x7e5c3c), X + s * (w / 2 - 0.02), y, Z, Math.PI / 2, 0, 0); }
      if (!k) o.box('rock', 0.9, 5.6, 0.9, 0x8a7a70, X - w / 2 - 0.4, 2.8, Z - 0.6, { solid: true, cm: 'stein' }); o.tuer(X + 0.6, Z + d / 2 + 0.16); o.fenster(X - 2, 1.7, Z + d / 2 + 0.18, 1, 1); o.laterne(X + 1.8, 2.2, Z + d / 2 + 0.3); o.box('wood', 2, 0.22, 1, c(0x8a6a48), X + 0.6, 0.11, Z + d / 2 + 0.7, { solid: true }); if (k) FORT.schutt(o, X + 3, Z + 4.4);
    },
    werk(o, c, k) {
      const X = 8.6, Z = -9.4; for (const x of [-2.8, 2.8]) for (const z of [-1.9, 1.9]) { o.box('wood', 0.2, 3, 0.2, c(0x7a5c40), X + x, 1.5, Z + z); const p = o.welt(X + x, 0, Z + z); W.cyl(p.x, p.z, 0.13, 3, p.y); } if (!k) o.box('wood', 6.6, 0.13, 4.9, 0x6a5a50, X, 3.1, Z, { rx: 0.13, vert: true });
      o.box('wood', 5.6, 2.4, 0.12, c(0x86684a), X, 1.2, Z - 1.95, { solid: true }).box('wood', 2.8, 0.12, 0.95, c(0x9a744c), X - 1, 0.95, Z - 1.3, { solid: true }); for (const s of [-1.25, 1.25]) o.box('wood', 0.12, 0.9, 0.8, c(0x6a4e36), X - 1 + s, 0.45, Z - 1.3); for (let i = 0; i < 6; i++) o.box('metal', 0.05, 0.4 + (i % 3) * 0.12, 0.03, 0x6a6668, X - 2.1 + i * 0.42, 1.75, Z - 1.86).box('wood', 0.06, 0.2, 0.05, 0x7a5030, X - 2.1 + i * 0.42, 1.45, Z - 1.86);
      o.box('metal', 0.7, 0.24, 0.26, 0x4a4644, X + 1.6, 0.86, Z + 0.2).box('metal', 0.34, 0.3, 0.2, 0x4a4644, X + 1.6, 0.62, Z + 0.2).box('wood', 0.5, 0.5, 0.5, 0x5a4230, X + 1.6, 0.25, Z + 0.2, { solid: true }); if (k) FORT.schutt(o, X, Z + 1); else W.schmiede.push(o.welt(X - 1, 0, Z - 0.1));
    },
    stall(o, c, k) {
      /* offen zur Hofmitte (−x) */
      const X = 11.6, Z = 1.4; for (const x of [-2.5, 2.5]) for (const z of [-3.4, 0, 3.4]) { o.box('wood', 0.2, 3, 0.2, c(0x7a5c40), X + x, 1.5, Z + z); if (x < 0) { const p = o.welt(X + x, 0, Z + z); W.cyl(p.x, p.z, 0.13, 3, p.y); } } if (!k) o.box('wood', 5.7, 0.13, 7.6, 0x6a5a50, X, 3.15, Z, { rz: -0.1 });
      o.box('wood', 0.12, 2.4, 6.8, c(0x8c4a34), X + 2.5, 1.2, Z, { solid: true }); for (const s of [-1, 1]) o.box('wood', 5, 1.5, 0.12, c(0x8c4a34), X, 0.75, Z + s * 3.4, { solid: true }); o.box('wood', 3.4, 1.2, 0.1, c(0x86643f), X + 0.8, 0.6, Z, { solid: true }); o.box('wood', 0.7, 0.55, 2, c(0x6a4e36), X + 1.95, 0.5, Z + 1.7, { solid: true }); if (!k) { o.box('cloth', 0.6, 0.2, 1.9, 0xc9a850, X + 1.95, 0.82, Z + 1.7); o.geo('cloth', new THREE.CylinderGeometry(0.6, 0.6, 1, 14), 0xc9a850, X + 1.6, 0.6, Z - 1.6, Math.PI / 2, 0, 0.4); } else FORT.schutt(o, X, Z);
    }
  },
  /* ---------- Tor ---------- */
  torSetz(auf, still) { const T = this.tor; if (T.hp <= 0 && !auf) return; if (T.auf !== auf && !still) Ton.play('tor', this.p(0, 1, 15)); T.auf = auf; if (this.torCol) this.torCol.off = auf; },
  torHeil(auf = true) { this.tor = { hp: 300, auf: true, w: 1, max: 300 }; if (!this.hat('palisade')) this.torCol = this.fluegel = null; else { for (const f of this.fluegel) f.visible = true; this.torSetz(auf, true); if (!auf) this.tor.w = 0; } },
  torTreffer(d) { const T = this.tor; if (!this.torCol || T.hp <= 0) return; T.hp -= d; if (T.hp <= 0) { const p = this.p(0, 1.4, 15); T.hp = 0; this.torSetz(true, true); for (const f of this.fluegel) f.visible = false; FX.staub(p, V3(0, 1, 0), 26, 0x7a5a40, 2.4); for (let i = 0; i < 4; i++) FX.splitter(p, V3(rand(-1, 1), 1, rand(-1, 1)), 0x7a5a3c); Ton.play('crash', p); UI.meldung('Das Tor ist durchbrochen!'); } },
  /* ---------- Wegfindung der Angreifer um die Palisade herum; null = normal weiter ---------- */
  /* steht das geschlossene Tor zwischen den beiden? */
  trennt(p, q) { return !!this.torCol && !this.tor.auf && this.drin(p.x, p.z) !== this.drin(q.x, q.z); },
  lenk(g, x, z) {
    if (!this.torCol || !this.S) return null; const S = this.S, [ax, az] = this.lok(g.pos.x, g.pos.z), [bx, bz] = this.lok(x, z), inn = (a, b) => Math.abs(a) < 16.9 && Math.abs(b) < 14.9, drin = inn(ax, az), hin = inn(bx, bz); if (drin === hin) return null; const w = (a, b) => { const p = this.p(a, 0, b, S); return [p.x, p.z]; };
    if (drin) return Math.abs(ax) < 1.7 && az > 10 ? w(0, 19) : w(0, 12.4); /* hinaus durch das offene Tor */
    if (!this.tor.auf && g.sieht && !g.sturm) { const d = Math.hypot(ax, az) || 1, k = clamp(d, 24, 36) / d; return w(ax * k, az * k); }
    if (az < 15.3) { const s = Math.sign(ax) || 1; return Math.abs(ax) < 19 ? w(s * 20.5, az) : w(s * 20.5, 19.5); }
    if (!this.tor.auf) return w(g.platz || 0, 16); return Math.abs(ax) > 1.6 ? w(0, 18) : w(ax * 0.5, 11.5);
  },
  /* ---------- Drehgeschütz ---------- */
  mg(P, dt) {
    const q = this.gat; if (!q || P.hp <= 0) { P.mg = false; return false; } if (E.neu.Space) { E.neu.Space = false; this.ab(); return false; }
    const vorn = this.S.rot + Math.PI; P.yaw = vorn + clamp(wrapAngle(P.yaw - vorn), -2, 2); P.pitch = clamp(P.pitch, -0.8, 0.45); const s = Math.sin(P.yaw), c = Math.cos(P.yaw); P.pos.set(q.pos.x + s * 0.72, q.pos.y, q.pos.z + c * 0.72); P.vel.set(0, 0, 0); P.vy = 0; P.tempo = 0; P.luft = P.duck = false; P.takt = Math.max(P.takt, 0.25); P.ziel = 0; for (const k of ['KeyF', 'KeyG', 'KeyC', 'KeyR']) E.neu[k] = false;
    q.g.rotation.y = P.yaw; q.kipp.rotation.x = P.pitch; q.t -= dt; const feuer = E.links && !q.sperr; if (feuer) q.lauf.rotation.z += dt * 14; else q.heiss = Math.max(0, q.heiss - dt * 0.3); if (q.sperr && q.heiss < 0.35) q.sperr = false;
    if (feuer && q.t <= 0) {
      q.t = 0.1; q.heiss += 0.027; if (q.heiss >= 1) { q.sperr = true; Ton.play('dampf'); UI.meldung('Die Läufe sind zu heiß. Kurz abkühlen lassen'); } const cam = MAIN.cam, d = cam.getWorldDirection(V3()), m = q.pos.clone().add(V3(0, 1.14, 0)).addScaledVector(d, 1.2), r = treffer(cam.position.clone().addScaledVector(d, 1.6), d, 220), z = cam.position.clone().addScaledVector(d, r.t + 1.6).sub(m).normalize(), v = () => (Math.random() + Math.random() - 1) * 0.015; if (z.dot(d) < 0.6) z.copy(d);
      schuss(m, z.add(V3(v(), v(), v())).normalize(), { ...WAFFEN.gewehr, dmg: 27, reichw: 160, spreng: false }, null, m); FX.muendung(m, d, 0.8); Ton.play('schuss'); laerm(P.pos, 90); G.wackel = Math.max(G.wackel, 0.07); P.ruckP += 0.0015;
    } else if (q.heiss > 0.6 && Math.random() < dt * 12) FX.p(q.pos.clone().add(V3(-s * 0.9, 1.3, -c * 0.9)), V3(0, 0.8, 0), 0xa8a29a, 0.12, 1.2, { w: 0.4, a: 0.3, z: 0.2 });
    return true;
  },
  ran() { P1.mg = true; P1.yaw = this.S.rot + Math.PI; P1.pitch = -0.12; Ton.play('klick'); UI.meldung('Drehgeschütz: schießen und halten' + (TOUCH.an ? ', Springen verlässt es' : ', E verlässt es')); },
  ab() { P1.mg = false; const p = this.p(14.9, 4.45, 13); P1.pos.copy(p); P1.vel.set(0, 0, 0); P1.vy = 0; },
  hinweis() { return TOUCH.an ? null /* am Handy läge der Hinweis mitten im Bild: Springen steigt ab */ : { d: 0, text: 'Geschütz verlassen', dauer: 0, fn: () => this.ab() }; },
  /* ---------- Benutzen (Taste E) ---------- */
  aktion(add) {
    if (G.art === 'wellen') return; for (const S of FORTE) if (!this.besitzt(S.k)) add(S.pos, 3, 'Bauplatz ansehen', () => UI.inventar('fort')); if (!P1.fort || !this.g || this.weit() > 32) return; const F = P1.fort, los = Auftrag.akt && Auftrag.akt.id === 'fort';
    add(this.p(5, 0, 0.5), 2.4, 'Bauplan ansehen', () => UI.inventar('fort'));
    if (this.an('palisade')) {
      const T = this.tor, t = this.p(0, 0, 15); if (T.hp >= T.max || !los) add(t, 3.2, T.auf ? 'Tor schließen' : 'Tor öffnen', () => this.torSetz(!T.auf)); else add(t, 3.4, 'Tor ausbessern (1 Treibholz)', () => { if (!(P1.inv.holz > 0)) return UI.meldung('Dafür brauchst du Treibholz'); P1.inv.holz--; T.hp = Math.min(T.max, T.hp + 150); for (const f of this.fluegel) f.visible = true; this.torSetz(false, true); W.schieben(P1.pos, 0.35); Ton.play('bau'); }, 2);
      if (!los) add(this.p(3.6, 0, 11), 2, 'Alarmglocke läuten (Überfall herausfordern)', () => { const s = this.sperre(); s ? UI.meldung(s) : this.ueberfall(12); }, 1);
    }
    if (this.an('truhe')) { const n = this.portionen(); add(this.p(-2.6, 0, -5.2), 2.2, n ? 'Vorräte herausnehmen' : 'Vorratskiste (noch leer)', () => this.leeren()); }
    if (this.an('haus') && !los) { const ab = W.zeit >= 19 || W.zeit < 5.5; add(OPT.seite === 'indianer' ? this.p(-6.2, 0, -5.4) : this.p(-8, 0, -4.9), 2.6, ab ? 'Bis zum Morgen schlafen' : 'Bis zum Abend ausruhen', () => this.schlaf(ab ? 6.5 : 19.5)); }
    if (this.an('stall') && !los) add(this.p(9.2, 0, 1.4), 3, P1.eigen && !P1.eigen.tot && P1.eigen.pos.distanceTo(P1.pos) < 25 ? 'Anderes Pferd satteln' : 'Pferd aus dem Stall holen', () => this.pferd());
    if (this.gat) add(this.gat.pos, 1.9, 'Drehgeschütz bedienen', () => this.ran());
  },
  portionen() { return Math.floor(P1.fort.vorrat / 6); },
  leeren() {
    const n = this.portionen(), F = P1.fort, S = {}; if (!n) return UI.meldung(`Noch nichts drin. In etwa ${Math.ceil(6 - F.vorrat)} Stunden liegt etwas bereit`); F.vorrat -= n * 6; const gib = (k, m) => { S[k] = (S[k] || 0) + m; }, eigen = Object.keys(WAFFEN).filter(k => P1.waffen[k] && !WAFFEN[k].nah && !WAFFEN[k].strahl);
    for (let i = 0; i < n; i++) { const w = WAFFEN[pick(eigen)], a = w.munition, v = P1.mun[a] || 0; P1.gibMun(a, { rev: 12, gew: 12, schrot: 6, sharps: 4, pfeil: 6, neun: 24, nato: 4, bolzen: 4, kette: 30 }[a] || 6); if (P1.mun[a] > v) gib(w.name + '-Munition', P1.mun[a] - v); const d = pick(['holz', 'metall', 'stoff', 'pulver', 'holz']); P1.gib(d, 1); gib(DING[d][0], 1); if (this.an('garten')) { P1.gib('kraut', 1); gib('Heilkraut', 1); if (i % 2 && P1.verband < (P1.up.tasche ? 10 : 5)) { P1.verband++; gib('Verband', 1); } } }
    Ton.play('geld'); UI.meldung('+ ' + Object.entries(S).map(([k, m]) => (m > 1 ? m + '× ' : '') + k).join(', ')); Mission.speichern();
  },
  schlaf(bis) { if (G.gegner.some(g => !g.tot && g.zust === 'kampf')) return UI.meldung('Nicht, solange Banditen in der Nähe sind'); UI.blende(() => { if (P1.hp <= 0 || G.modus === 'menu') return; W.zeit = bis; P1.hp = P1.maxHp; Mission.speichern(); UI.meldung('Ausgeruht und gespeichert'); }); },
  pferd() { const h = P1.eigen, da = h && !h.tot && !h.weg && h.pos.distanceTo(P1.pos) < 25, F = P1.fort; if (da) { const f = ((F.pferd || 0) + 1) % 5; for (const q of P1.forts) q.pferd = f; h.weg = true; } const n = da || !h || h.tot || h.weg ? new Pferd(P1.pos.x, P1.pos.z, F.pferd || 0) : h, p = this.p(7.4, 0, -1.6); n.pos.copy(p); n.v = 0; n.ruf = false; n.scheu = 0; n.kraft = 100; n.yaw = this.S.rot + Math.PI; P1.eigen = n; for (let i = 0; i < 4 && W.schieben(n.pos, 0.8); i++); Ton.play('wiehern', n.pos); Mission.speichern(); },
  /* ---------- Wachen: nur da, wenn der Spieler in der Nähe ist ---------- */
  leuteWeg() { for (const f of this.leute) { W.scene.remove(f.mensch.root); const i = G.freunde.indexOf(f); if (i >= 0) G.freunde.splice(i, 1); } this.leute = []; },
  wachen() {
    this.leute = this.leute.filter(f => G.freunde.includes(f)); const soll = this.an('wehrgang') && this.weit() < 85 ? P1.fort.wachen || 0 : 0; if (this.leute.length > soll) this.leuteWeg();
    while (this.leute.length < soll) { const i = this.leute.length, q = this.p(FORTPLATZ[i][0], 1.96, FORTPLATZ[i][1]), f = new Freund(OPT.seite === 'indianer' ? 'krieger' + (i % 3) : 'buerger', OPT.seite === 'indianer' && i === 2 ? 'bogen' : 'gewehr', q.x, q.z, false); f.fort = true; f.pos.copy(q); f.heim.copy(q); f.yaw = Math.atan2(-(q.x - this.S.x), -(q.z - this.S.z)); f.mensch.root.position.copy(q); this.leute.push(f); }
  },
  /* ---------- Überfall ---------- */
  sperre() { return Auftrag.sperre() || (Mission.s && Mission.s.immer ? 'Erst die laufende Aufgabe beenden' : ''); },
  ueberfall(zeit) { Ton.play('glocke'); const a = { id: 'fort', brett: null, t: 0, zeit }; Auftrag.akt = a; NEBEN.fort.start(a); },
  /* Verlorener Kampf: die Vorräte sind weg, bis zu zwei Gebäude beschädigt */
  verlust() { const F = P1.fort; if (!F) return; F.vorrat = 0; const L = ['garten', 'stall', 'werk', 'haus', 'truhe'].filter(t => F.teile[t] === 1).sort(() => Math.random() - 0.5).slice(0, 2); for (const t of L) F.teile[t] = 2; this.nachricht = L.length ? 'Die Banditen haben beschädigt: ' + L.map(t => FORTTEILE[t].name).join(', ') + '. Am Bautisch kannst du ausbessern.' : 'Die Banditen haben deine Vorräte mitgenommen.'; },
  /* Nach dem Tod im Überfall geht es am Fort weiter */
  zurueck() { const q = this.neuBei; this.neuBei = null; return q; },
  /* ---------- Jeden Schritt, nur im Tal ---------- */
  update(dt) {
    const L = G.art === 'wellen' ? [] : P1.forts, zeichen = F => F.ort + JSON.stringify(F.teile) + OPT.seite;
    /* abreißen, was es nicht mehr gibt (anderer Spielstand, Überlebenskampf); neu bauen, was sich geändert hat */
    for (const F of [...this.bauten.keys()]) if (!L.includes(F)) { this.wechsel(F); this.abbau(); this.akt = null; this.bauten.delete(F); Object.assign(this, this.leer()); W.grasX = 1e9; }
    for (const F of L) { const Z = F === this.akt ? this : this.bauten.get(F); if (!Z || Z.sig !== zeichen(F)) { this.wechsel(F); this.sig = zeichen(F); this.bau(); W.grasX = 1e9; } }
    this.wechsel(this.naechstes(L)); const F = this.akt; for (const [q, Z] of this.bauten) if (q !== F && Z.g) Z.g.visible = this.fern(q) < 330;
    FORTE.forEach((S, i) => { this.schild[i].visible = G.art !== 'wellen' && !L.some(q => q.ort === S.k) && dist2d(P1.pos.x, P1.pos.z, S.x, S.z) < 220; }); if (!this.g) { if (G.art !== 'wellen' && G.art !== 'netz' && !this.tipp && FORTE.some(S => dist2d(P1.pos.x, P1.pos.z, S.x, S.z) < 14)) { this.tipp = true; UI.meldung('Hier kannst du dein eigenes Fort bauen'); } this.zeit = W.zeit; return; }
    if (this.zeit !== null) { const d = (W.zeit - this.zeit + 24) % 24; if (d < 16) for (const q of L) { q.vorrat = q.teile.truhe === 1 ? Math.min(VORRATMAX, q.vorrat + d) : 0; q.ruhe = Math.min(999, q.ruhe + d); } } this.zeit = W.zeit;
    const d = this.weit(); this.g.visible = d < 330; if (this.nachricht && P1.hp > 0 && d < 60) { UI.meldung(this.nachricht); this.nachricht = ''; } if (d > 120) { if (this.leute.length) this.leuteWeg(); return; } this.wachen();
    if (this.fluegel) { const T = this.tor; T.w = damp(T.w, T.auf ? 1 : 0, 5, dt); for (const f of this.fluegel) f.rotation.y = -f.userData.s * T.w * 1.75; } if (this.fahne) { const P = this.fahne.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 3 - G.t * 5) * 0.12 * (P.getX(i) + 0.95)); P.needsUpdate = true; }
    if (this.gat && !P1.mg) this.gat.heiss = Math.max(0, this.gat.heiss - dt * 0.3);
    /* Von selbst höchstens einmal am Tag, nur wenn der Spieler zu Hause ist */
    if (d < 30 && F.ruhe > 24 && this.an('wehrgang') && Math.random() < dt / 70 && !this.sperre()) this.ueberfall(30);
  },
  /* ---------- Karte ---------- */
  karte(P, s) { if (G.art === 'wellen') return; for (const S of FORTE) if (this.besitzt(S.k)) P(S, '#e8873a', s * 1.3, 1); else P(S, '#a88a64', s * 0.9, 1); },
  namen() { return G.art === 'wellen' ? [] : P1.forts.map(F => this.platz(F)).map(S => ({ name: 'Fort ' + S.name, x: S.x, z: S.z })); },
  /* ---------- Bauplan im Inventar ---------- */
  nahePlatz() { return FORTE.find(S => dist2d(P1.pos.x, P1.pos.z, S.x, S.z) < 26); },
  preis(t, F = P1.fort) { const T = FORTTEILE[t], halb = F && F.teile[t] === 2, k = {}; for (const d in T.kosten) k[d] = halb ? Math.ceil(T.kosten[d] / 3) : T.kosten[d]; return { geld: halb ? Math.ceil(T.geld / 3) : T.geld, kosten: k }; },
  reicht(p) { return P1.geld >= p.geld && Object.entries(p.kosten || {}).every(([d, n]) => (P1.inv[d] || 0) >= n); },
  karten() {
    if (G.art === 'wellen') return '<div class="breit whinweis">Im Überlebenskampf gibt es kein Fort.</div>'; const F = P1.fort, hier = this.nahePlatz(), sp = this.warte || Auftrag.akt || G.gegner.some(g => !g.tot && g.zust === 'kampf'), kost = p => `<div class="kosten"><span class="${P1.geld >= p.geld ? 'da' : 'fehlt'}">${p.geld} $</span>${Object.entries(p.kosten || {}).map(([d, n]) => `<span class="${(P1.inv[d] || 0) >= n ? 'da' : 'fehlt'}">${DING[d][1]} ${DING[d][0]} ${P1.inv[d] || 0}/${n}</span>`).join('')}</div>`;
    const karte = (id, n, t, p, ok, kn, hat) => `<div class="karte ${hat ? 'hat' : ok ? 'geht' : ''}"><h3>${n}</h3><p>${t}</p>${p ? kost(p) : ''}<button data-fort="${id}" ${ok ? '' : 'disabled'}>${kn}</button></div>`, m = S => Math.round(dist2d(P1.pos.x, P1.pos.z, S.x, S.z)) + ' m entfernt';
    if (!F) { const p = this.preis('lager'); return `<div class="breit whinweis">Such dir einen von ${FORTE.length} Bauplätzen aus. Vor Ort gründest du ein Lager und baust es Stück für Stück zum Fort aus. Auf jedem Platz darf ein eigenes Fort stehen. Treibholz liegt an den Ufern und im Laden.</div>` + FORTE.map(S => karte('neu:' + S.k, S.name, S.info, p, S === hier && !sp && this.reicht(p), S === hier ? 'Lager gründen' : m(S))).join(''); }
    const alle = P1.forts.map(q => `${this.platz(q).name} (${m(this.platz(q)).replace(' entfernt', '')})`).join(', '), frei = FORTE.filter(S => !this.besitzt(S.k));
    /* Auf einem freien Platz geht es ums Gründen oder Umziehen, der Bauplan des nächsten Forts gehört nicht hierher */
    if (hier && !this.besitzt(hier.k)) { const p = this.preis('lager', null); return `<div class="breit whinweis">Hier ist noch Platz für ein weiteres Fort. Deine Forts: ${alle}.</div>` + karte('neu:' + hier.k, hier.name, hier.info, p, !sp && this.reicht(p), 'Lager gründen') + karte('zug', this.S.name + ' hierher umziehen', `Alles, was dort steht, zieht nach ${hier.name} um.`, { geld: UMZUG }, !sp && P1.geld >= UMZUG, 'Umziehen'); }
    const da = hier === this.S, n = F.wachen || 0, w = { geld: WACHPREIS }, siege = Auftrag.siege('fort');
    return `<div class="breit whinweis">Fort ${this.S.name}, ${da ? (sp ? 'im Kampf wird nicht gebaut.' : 'was soll als Nächstes entstehen?') : m(this.S) + '. Gebaut wird nur vor Ort.'} ${siege ? `Überfälle abgewehrt: ${siege}.` : ''}${P1.forts.length > 1 ? ` Deine Forts: ${alle}.` : ''}${frei.length ? ` Freie Bauplätze: ${frei.map(S => S.name).join(', ')}.` : ''}</div>` + Object.entries(FORTTEILE).map(([t, T]) => { const s = F.teile[t], p = this.preis(t), frei = !T.braucht || F.teile[T.braucht] === 1; return karte('bau:' + t, T.name + (s === 2 ? ' <small>beschädigt</small>' : ''), T.text, s === 1 ? null : p, s !== 1 && frei && da && !sp && this.reicht(p), s === 1 ? 'Steht' : !frei ? 'Erst: ' + FORTTEILE[T.braucht].name : s === 2 ? 'Ausbessern' : 'Bauen', s === 1); }).join('')
      + karte('wache', `Wache <small>${n} von ${FORTPLATZ.length}</small>`, 'Steht auf dem Wehrgang und schießt bei Überfällen mit.', n < FORTPLATZ.length ? w : null, n < FORTPLATZ.length && this.an('wehrgang') && da && !sp && this.reicht(w), n >= FORTPLATZ.length ? 'Alle Plätze besetzt' : this.an('wehrgang') ? 'Anwerben' : 'Erst: Wehrgang', n >= FORTPLATZ.length);
  },
  klick(id) {
    if (this.warte || Auftrag.akt || G.art === 'wellen') return; const [a, b] = id.split(':'), hier = this.nahePlatz(), F = P1.fort; if (!hier) return; const zahl = p => { P1.geld -= p.geld; for (const d in p.kosten || {}) P1.inv[d] -= p.kosten[d]; };
    if (a === 'wache') { const p = { geld: WACHPREIS }; if (!F || hier !== this.S || !this.an('wehrgang') || F.wachen >= FORTPLATZ.length || !this.reicht(p)) return; zahl(p); F.wachen++; Ton.play('geld'); Mission.speichern(); return UI.inventar(); }
    let tu, name, p;
    if (a === 'neu') { p = this.preis('lager', null); if (this.besitzt(b) || hier.k !== b) return; name = 'Fort ' + hier.name; tu = () => { P1.forts.push({ ort: hier.k, teile: { lager: 1 }, wachen: 0, vorrat: 0, ruhe: 0, pferd: F ? F.pferd : 0 }); }; }
    else if (a === 'zug') { p = { geld: UMZUG }; if (!F || this.besitzt(hier.k)) return; name = 'Fort ' + hier.name; tu = () => { F.ort = hier.k; }; }
    else { const T = FORTTEILE[b]; if (!F || !T || hier !== this.S || F.teile[b] === 1 || (T.braucht && F.teile[T.braucht] !== 1)) return; p = this.preis(b); name = T.name; tu = () => { F.teile[b] = 1; }; }
    if (!this.reicht(p)) return; zahl(p); this.warte = true; MAIN.modus('spiel'); Ton.play('bau'); UI.blende(() => { this.warte = false; tu(); if (G.modus === 'menu') return; W.zeit = (W.zeit + 1) % 24; Ton.play('bau'); this.update(0); UI.gross(name, a === 'neu' ? 'Am Bautisch baust du weiter aus' : a === 'zug' ? 'Umgezogen' : 'Fertig gebaut'); Mission.speichern(); });
  },
  /* fremde Spielstände: z = Zahl in Grenzen. Stände bis v 2 kennen nur ein Fort (p.fort) */
  pruefeAlle(p, z) { const da = new Set(); return (Array.isArray(p.forts) ? p.forts : [p.fort]).slice(0, 20).map(f => this.pruefe(f, z)).filter(f => f && !da.has(f.ort) && da.add(f.ort)); },
  pruefe(f, z) { if (!f || typeof f !== 'object' || !FORTE.some(S => S.k === f.ort)) return null; const teile = {}; for (const t in FORTTEILE) { const v = f.teile && Object.hasOwn(f.teile, t) ? f.teile[t] : 0, b = FORTTEILE[t].braucht; if ((v === 1 || v === 2) && (!b || teile[b])) teile[t] = v; } teile.lager = 1; return { ort: f.ort, teile, wachen: Math.floor(z(f.wachen, 0, FORTPLATZ.length)), vorrat: z(f.vorrat, 0, VORRATMAX), ruhe: z(f.ruhe, 0, 999), pferd: Math.floor(z(f.pferd, 0, 4)) }; }
};

/* Überfall auf das Fort. fort = steht nicht am Anschlagbrett */
NEBEN.fort = {
  name: 'Überfall', fort: true, sieg: 'Fort verteidigt', einsatz: 0, info: () => '',
  start(a) {
    a.L = Auftrag.siege('fort'); a.n = 2 + Math.min(2, Math.floor(a.L / 2)); a.w = 0; a.uhr = a.zeit; a.hack = 0; FORT.torHeil(!FORT.drin(P1.pos.x, P1.pos.z)); P1.fort.ruhe = 0;
    a.seiten = [[0, 1], [1, 0.3], [-1, 0.3], [0, -1]].filter(([x, z]) => { const p = FORT.p(x * 58, 0, z * 58); return Math.hypot(p.x, p.z) < 335 && W.hoehe(p.x, p.z) > 0.3 && W.hoehe(p.x, p.z) < FORT.S.h + 13; }); if (!a.seiten.length) a.seiten = [[0, 1]]; UI.gross('Überfall!', 'Banditen reiten auf dein Fort zu'); UI.dialog([[OPT.seite === 'indianer' ? 'Roter Mond' : 'Wache', 'Staub am Horizont! Alle auf den Wehrgang, das Tor zu!']]);
  },
  welle(a) {
    const w = ++a.w, n = Math.min(11, 3 + w + Math.min(5, a.L)), F = 1 + Math.min(8, a.L) * 0.05, zahl = w < 2 ? 1 : Math.min(a.seiten.length, w), s0 = w < 2 ? 0 : Math.floor(rand(a.seiten.length)); Ton.play('alarm'); a.seit = 0;
    for (let i = 0; i < n; i++) { const [x, z] = a.seiten[(s0 + (i % zahl)) % a.seiten.length], p = FORT.p(x * 58, 0, z * 58), r = Math.random(); let t = r < 0.5 ? 'revolver' : r < 0.8 ? 'gewehr' : 'flinte'; if (i && i % 4 === 0 && w > 1) t = 'r:' + (t === 'flinte' ? 'revolver' : t); const [g] = trupp([t], p.x, p.z, { jagd: 1, gruppe: 'fort', hpF: F }, 8); g.sturm = i % 3 === 0; g.platz = ((i % 5) - 2) * 0.8; }
    const boss = w === a.n && a.L % 3 === 2; if (boss) { const [x, z] = a.seiten[0], p = FORT.p(x * 58, 0, z * 58), [g] = trupp(['jack'], p.x, p.z, { jagd: 1, gruppe: 'fort', hpF: 0.4 + a.L * 0.03 }, 6); g.name = 'Bandenführer'; g.sturm = true; g.platz = 0; } UI.gross(`Angriff ${w} von ${a.n}`, boss ? 'Ihr Anführer ist dabei' : n + ' Banditen');
  },
  update(a, dt) {
    const d = FORT.weit(), n = lebt('fort'), T = FORT.tor; if (d > 150) return Auftrag.ende(false, 'Du hast dein Fort im Stich gelassen');
    if (a.uhr > 0) { a.uhr -= dt; if (E.neu.KeyN) a.uhr = 0; if (a.uhr <= 0) this.welle(a); }
    else if (!n) { if (a.w >= a.n) return Auftrag.ende(true, `${a.n} Angriffe abgewehrt`, 50 + Math.min(6, a.L) * 15); a.uhr = 16; Ton.play('erfolg'); P1.gibMun('rev', 12); if (P1.waffen.gewehr) P1.gibMun('gew', 8); if (P1.waffen.bogen) P1.gibMun('pfeil', 6); if (P1.verband < 5) P1.verband++; UI.gross('Abgewehrt', 'Munition und ein Verband. Bessere das Tor aus, wenn du kannst'); }
    /* Am geschlossenen Tor hacken sie mit Beilen; wer sich unterwegs verläuft, kommt nach einer Weile vor dem Tor an */
    a.seit += dt; if (FORT.torCol && !T.auf) { let k = 0; for (const g of G.gegner) if (g.gruppe === 'fort' && !g.tot && !g.pferd) { const [x, z] = FORT.lok(g.pos.x, g.pos.z); if (Math.abs(x) < 3 && z > 14.5 && z < 17.4) k++; } if (k) { FORT.torTreffer(k * 5 * dt); if ((a.hack -= dt) <= 0) { a.hack = 0.7 / Math.min(3, k); const p = FORT.p(rand(-1.5, 1.5), 1.3, 15.2); Ton.play('einschlag', p); FX.splitter(p, V3(0, 0.4, 0), 0x9a7448); if (!a.warn) { a.warn = true; UI.meldung('Sie schlagen das Tor ein!'); } } } }
    if (a.seit > 80) { a.seit = 45; for (const g of G.gegner) if (g.gruppe === 'fort' && !g.tot && !g.sieht && dist2d(g.pos.x, g.pos.z, FORT.S.x, FORT.S.z) > 32 && g.pos.distanceTo(P1.pos) > 32) { const p = FORT.p(rand(-6, 6), 0, 34), q = freiePos(p.x, p.z, 3); (g.pferd || g).pos.copy(q); g.pos.copy(q); } }
  },
  knall(a, pos, r) { const p = FORT.S && FORT.p(0, 1, 15); if (p && pos.distanceTo(p) < r) FORT.torTreffer(170 * (1 - (pos.distanceTo(p) / r) * 0.6)); },
  text(a) { const T = FORT.tor, t = FORT.torCol ? (T.hp <= 0 ? ' · Tor zerstört' : T.hp < T.max ? ` · Tor ${Math.ceil((T.hp / T.max) * 100)} %` : '') : ''; return a.uhr > 0 ? `${a.w ? 'Nächster Angriff' : 'Die Banditen kommen'} in ${Math.ceil(a.uhr)} s – N startet sofort${t}` : `Verteidige dein Fort: Angriff ${a.w} von ${a.n}, noch ${lebt('fort')} Banditen${t}`; },
  ziel() { return FORT.weit() > 30 ? FORT.S.pos : null; },
  weg(a, sieg) { entferne(g => g.gruppe === 'fort' && !g.tot); if (!P1.fort) return; if (!sieg && a.w > 0) { FORT.verlust(); if (P1.hp <= 0) { const p = FORT.p(0, 0, 6.5); FORT.neuBei = { x: p.x, z: p.z, yaw: FORT.S.rot + Math.PI }; } } FORT.torHeil(); }
};
