'use strict';
/* Gezähmte Tiere: Falke und Adler (Indianer), Kojote und Wolf (Cowboy).
   P1.zahm[art] = 1 heißt gezähmt, P1.mit ist der Begleiter, der gerade dabei ist. BEGL.da ist sein Körper in der Welt,
   BEGL.wild das noch scheue Tier einer Mission. Begleiter stehen nicht in G.tiere, man kann sie also nicht treffen. */
const TIERART = {
  /* hp = steckt er ein, bevor er liegen bleibt; heim = dort wartet er, wenn ihn niemand versorgt; welt = Welt seines Ortes (ohne Angabe das Tal) */
  kojote: { name: 'Kojote', akk: 'den Kojoten', heim: 'zu seinem Rudel westlich von Rotfels', seite: 'cowboy', modell: 'wolf', hp: 70, dmg: 30, biss: 1.15, wirr: 0.7, lauf: 10.5, sicht: 55, suche: 45, traegt: 1, ruhe: 45, pause: 10, scheu: 1, r: 0.19, ort: [-168, 78],
    kurz: 'Schlau und flink, aber nicht der Stärkste.', kann: ['Beißt den Gegner, auf den du zielst, und lenkt ihn ab', 'Fängt Hasen und bringt sie dir', 'Ohne Ziel: holt dir eine Beute oder Heilkraut aus der Nähe'] },
  wolf: { name: 'Wolf', akk: 'den Wolf', heim: 'zum Rudel in der Wolfssenke, ganz im Nordwesten', seite: 'cowboy', modell: 'grauwolf', hp: 190, dmg: 65, biss: 1, wirr: 1.1, lauf: 12.5, sicht: 80, suche: 70, traegt: 3, ruhe: 25, pause: 14, schnauf: 7, scheu: 1.4, selbst: 24, r: 0.23, ort: [-262, -165],
    kurz: 'Stark und treu. Kämpft auch ohne Befehl an deiner Seite.', kann: ['Reißt Gegner nieder, auch Reiter vom Pferd', 'Greift im Kampf von selbst an und verteidigt dich gegen wilde Tiere', 'Jagt auch Hirsche', 'Ohne Ziel: holt bis zu drei Beutestücke auf einmal'] },
  falke: { name: 'Falke', akk: 'den Falken', heim: 'zu seinem Horst am Fels westlich des Dorfes', seite: 'indianer', fliegt: 1, hp: 50, ruhe: 30, dmg: 0, wirr: 5, v: 21, sicht: 90, spaeh: 65, pause: 20, scheu: 1, hoch: 7, kreis: 9, ort: [-245, 182],
    kurz: 'Klein, schnell und lautlos. Dein Auge am Himmel.', kann: ['Ohne Ziel: späht im Umkreis von 65 Metern und markiert alle Gegner', 'Stößt auf den Gegner herab, auf den du zielst: Er sieht fünf Sekunden lang nichts, ohne Alarm', 'Fängt Hasen und bringt sie dir'] },
  adler: { name: 'Adler', akk: 'den Adler', heim: 'zu seinem Horst ganz im Süden', seite: 'indianer', fliegt: 1, hp: 120, ruhe: 30, dmg: 80, wirr: 3, v: 25, sicht: 140, spaeh: 130, pause: 12, scheu: 1.4, hoch: 11, kreis: 14, ort: [-5, 305],
    kurz: 'Der Herr des Himmels. Sieht doppelt so weit und schlägt hart zu.', kann: ['Ohne Ziel: späht im Umkreis von 130 Metern und markiert alle Gegner', 'Schlägt den Gegner, auf den du zielst. Ahnungslose überleben das selten', 'Holt Reiter vom Pferd', 'Jagt Hasen, Hirsche und Kojoten'] },
  baer: { name: 'Bär', akk: 'den Bären', heim: 'in den Wald hinter Salzhafen', seite: 'beide', welt: 'kueste', modell: 'baer', hp: 420, dmg: 150, biss: 1.9, wirr: 2, lauf: 9, sicht: 60, suche: 30, traegt: 1, ruhe: 40, pause: 32, schnauf: 14, scheu: 0.9, selbst: 12, r: 0.42, nah: 2.5, ort: [-262, 96],
    kurz: 'Langsam, schwer und stärker als alles andere an Land. Auf ein Schiff geht er nicht.', kann: ['Streckt fast jeden Gegner mit einem Hieb nieder, auch Reiter', 'Steckt mehr ein als jeder andere und stellt sich vor dich', 'Jagt alles, auch Wölfe und andere Bären', 'Braucht nach einem Angriff lange, bis er wieder bereit ist'] }
};
TM.grauwolf = { ...TM.wolf, sc: 1.2, ton: [0xffffff], hoch: 0.73 };
const nominativ = a => 'Der ' + TIERART[a].name, meiner = (T, seite) => T.seite === 'beide' || T.seite === seite;

/* ---------- Greifvogel: Körper, Kopf, zweiteilige Flügel aus einzelnen Federn. Blickt nach -Z ---------- */
const FEDERN = {
  falke: { sc: 1.15, rueck: 0x6a5140, dunkel: 0x33271f, bauch: 0xdcc8a4, kopf: 0x5d4a3c, schwanz: 0x7d5c42, spitze: 0x2a201a, schnabel: 0x3c4148, arm: 0.17, hand: 0.13, breit: 0.15, spitz: 0.3, lang: 0.24, dick: 1 },
  adler: { sc: 1.15, rueck: 0x3d2a1c, dunkel: 0x20150e, bauch: 0x48321f, kopf: 0xece4d2, schwanz: 0xe8e0ce, spitze: 0x17100b, schnabel: 0xe0a62c, arm: 0.36, hand: 0.26, breit: 0.31, spitz: 0.46, lang: 0.33, dick: 1.75 },
  /* wild, siehe 6p-voegel.js. kk = Kopfgröße, wachs und fuss = Farbe von Nasenhaut und Beinen, hals = Farbe unter dem Kopf, kragen = Halskrause */
  rabe: { sc: 1.1, rueck: 0x1b1c24, dunkel: 0x111117, bauch: 0x1d1d25, kopf: 0x17171e, schwanz: 0x14141b, spitze: 0x0c0c11, schnabel: 0x202024, wachs: 0x17171e, fuss: 0x1a1a1c, arm: 0.19, hand: 0.15, breit: 0.16, spitz: 0.27, lang: 0.2, dick: 1.12, kk: 1.02 },
  geier: { sc: 1.15, rueck: 0x523c2b, dunkel: 0x5e5142, bauch: 0x463427, kopf: 0xa83a2e, hals: 0x8a3a30, schwanz: 0x30241b, spitze: 0x1c1511, schnabel: 0xe2d4b4, wachs: 0xb04436, fuss: 0xc8a890, arm: 0.38, hand: 0.28, breit: 0.3, spitz: 0.44, lang: 0.28, dick: 1.65, kk: 0.72, kragen: 0x6a5440 }
};
const _vogelGeo = {};
function vogelTeile(art) {
  if (_vogelGeo[art]) return _vogelGeo[art]; const F = FEDERN[art], k = F.dick, T = {}, kugel = new THREE.SphereGeometry(1, 9, 6), r = seeded(art.length * 31), ton = (c, d) => new THREE.Color(c).multiplyScalar(1 + (r() - 0.5) * d).getHex();
  /* Feder von der Wurzel aus; w = Winkel nach außen, 0 zeigt nach hinten */
  const feder = (b, s, x, y, z, w, l, br, c) => b.add(kugel, ton(c, 0.25), s * (x + Math.sin(w) * l / 2), y, z + Math.cos(w) * l / 2, 0, s * w, 0, br / 2, 0.0035 * k, l / 2);
  { const b = new Batch(); b.add(loft([[0, 0.012 * k, 0.17 * k, 0.012, 0.01], [0, 0.006 * k, 0.12 * k, 0.034 * k, 0.026 * k], [0, 0, 0.03 * k, 0.058 * k, 0.05 * k], [0, -0.004 * k, -0.055 * k, 0.062 * k, 0.057 * k], [0, 0.004 * k, -0.115 * k, 0.044 * k, 0.044 * k], [0, 0.014 * k, -0.15 * k, 0.03 * k, 0.032 * k]], 16), F.rueck);
    b.add(loft([[0, -0.004 * k, 0.12 * k, 0.02 * k, 0.018 * k], [0, -0.014 * k, 0.03 * k, 0.049 * k, 0.043 * k], [0, -0.018 * k, -0.055 * k, 0.053 * k, 0.05 * k], [0, -0.006 * k, -0.125 * k, 0.034 * k, 0.036 * k]], 14), F.bauch);
    if (art === 'falke') for (let i = 0; i < 26; i++) { const a = (r() - 0.5) * 1.7, z = -0.1 + r() * 0.17, q = 0.054 - Math.abs(z + 0.04) * 0.1; b.add(kugel, F.dunkel, Math.sin(a) * q, -0.017 - Math.cos(a) * q * 0.93, z, 0, 0, 0, 0.0035, 0.0025, 0.008); }
    for (let i = -4; i <= 4; i++) feder(b, 1, i * 0.007 * k, 0.012 * k - Math.abs(i) * 0.0012 * k, 0.12 * k, i * 0.085, F.lang * (1 - Math.abs(i) * 0.02), 0.04 * k, F.schwanz); if (art === 'falke') for (let i = -4; i <= 4; i++) { const w = i * 0.085, l = F.lang * 0.86; b.add(kugel, F.spitze, i * 0.007 + Math.sin(w) * l, 0.0125 - Math.abs(i) * 0.0012, 0.12 + Math.cos(w) * l, 0, w, 0, 0.019, 0.0042, 0.011); } if (F.kragen) for (let i = 0; i < 30; i++) { const a = (i / 15) * 6.283 + (i > 14 ? 0.2 : 0), z = i > 14 ? -0.128 : -0.15, R = i > 14 ? 0.031 : 0.025; b.add(kugel, ton(F.kragen, 0.5), Math.sin(a) * R * k, (0.012 + Math.cos(a) * R) * k, z * k, 0, 0, -a, 0.01 * k, 0.014 * k, 0.019 * k); } T.leib = b.geometry(); }
  { const b = new Batch(), h = 0.036 * k * (F.kk || (art === 'adler' ? 0.92 : 1)); b.add(kugel, F.kopf, 0, 0, 0, 0, 0, 0, h * 0.92, h * 0.9, h * 1.08).add(loft([[0, -h * 0.1, h * 0.55, h * 0.75, h * 0.78], [0, -h * 0.4, h * 1.4, h * 0.95, h * 0.95], [0, -h * 0.75, h * 2.1, h * 0.7, h * 0.7]], 12), F.hals || F.kopf);
    b.add(loft([[0, h * 0.06, -h * 0.85, h * 0.36, h * 0.4], [0, h * 0.02, -h * 1.35, h * 0.24, h * 0.32], [0, -h * 0.22, -h * 1.66, h * 0.1, h * 0.17], [0, -h * 0.52, -h * 1.7, h * 0.02, h * 0.03]], 10), F.schnabel).add(kugel, F.wachs ?? 0xe2b437, 0, h * 0.12, -h * 0.92, 0, 0, 0, h * 0.36, h * 0.34, h * 0.16);
    for (const s of [-1, 1]) { b.add(kugel, art === 'adler' ? 0xd9b13a : 0x120c08, s * h * 0.68, h * 0.18, -h * 0.55, 0, 0, 0, h * 0.2).add(kugel, 0x0a0705, s * h * 0.8, h * 0.19, -h * 0.62, 0, 0, 0, h * 0.11).add(kugel, art === 'adler' ? 0xd8cdb8 : F.dunkel, s * h * 0.62, h * 0.42, -h * 0.58, 0.25, s * 0.3, 0, h * 0.26, h * 0.09, h * 0.42); if (art === 'falke') b.add(kugel, 0xe6d8bc, s * h * 0.6, -h * 0.3, -h * 0.3, 0, 0, 0, h * 0.4, h * 0.42, h * 0.5).add(kugel, F.dunkel, s * h * 0.8, -h * 0.28, -h * 0.55, 0.2, 0, 0, h * 0.17, h * 0.5, h * 0.15); } T.kopf = b.geometry(); }
  for (const s of [-1, 1]) {
    const i = new Batch(), o = new Batch(), a = F.arm, B = F.breit; i.add(loft([[0, 0, 0, 0.03 * k, 0.018 * k], [s * a * 0.5, 0, -0.016 * k, 0.027 * k, 0.014 * k], [s * a, 0, -0.022 * k, 0.02 * k, 0.01 * k]], 10, { up: V3(0, 1, 0) }), F.rueck);
    for (let n = 0; n < 9; n++) feder(i, s, a * (0.02 + n * 0.118), -0.002 * k, -0.01 * k, 0.04 + n * 0.015, B * (0.94 + n * 0.012), a * 0.23, F.dunkel); for (let n = 0; n < 8; n++) feder(i, s, a * (0.02 + n * 0.13), 0.003 * k, -0.016 * k, 0.05, B * 0.6, a * 0.24, F.rueck); for (let n = 0; n < 8; n++) feder(i, s, a * (0.03 + n * 0.13), 0.0065 * k, -0.02 * k, 0.08, B * 0.33, a * 0.22, F.rueck); if (art === 'falke') for (let n = 0; n < 8; n++) feder(i, s, a * (0.02 + n * 0.13), -0.0065, -0.014, 0.05, B * 0.72, a * 0.22, F.bauch);
    o.add(loft([[0, 0, 0, 0.02 * k, 0.01 * k], [s * F.hand * 0.6, 0, -0.004 * k, 0.014 * k, 0.007 * k], [s * F.hand, 0, 0.012 * k, 0.005 * k, 0.004 * k]], 10), F.rueck);
    for (let n = 0; n < 9; n++) { const f = n / 8, w = lerp(0.2, art === 'adler' || art === 'geier' ? 1.42 : 1.12, f), l = lerp(B * 1.02, F.spitz, smooth(0, 0.8, f)) * (n === 8 ? 0.93 : 1); feder(o, s, F.hand * (0.04 + f * 0.82), -0.001 * k * n * 0.4, -0.004 * k, w, l, (art === 'adler' ? 0.055 : 0.046) * (1.15 - f * 0.25), n > 4 ? F.spitze : F.dunkel); } for (let n = 0; n < 6; n++) feder(o, s, F.hand * (0.05 + n * 0.16), 0.0045 * k, -0.008 * k, 0.25 + n * 0.13, B * 0.45, 0.045 * k, F.rueck); if (art === 'falke') for (let n = 0; n < 6; n++) feder(o, s, F.hand * (0.04 + n * 0.14), -0.0065, -0.006, 0.25 + n * 0.12, B * 0.66, 0.04, F.bauch);
    T['i' + s] = i.geometry(); T['o' + s] = o.geometry();
  }
  { /* angelegte Flügel fürs Sitzen */ const b = new Batch(); for (const s of [-1, 1]) { b.add(loft([[s * 0.036 * k, 0.012 * k, -0.115 * k, 0.012 * k, 0.03 * k], [s * 0.058 * k, 0.012 * k, -0.05 * k, 0.017 * k, 0.05 * k], [s * 0.052 * k, 0.02 * k, 0.06 * k, 0.015 * k, 0.044 * k], [s * 0.028 * k, 0.026 * k, 0.17 * k, 0.01 * k, 0.026 * k], [s * 0.008 * k, 0.022 * k, 0.27 * k, 0.004, 0.008]], 12), F.rueck); for (let n = 0; n < 7; n++) b.add(kugel, ton(n < 3 ? F.spitze : F.dunkel, 0.2), s * (0.03 + n * 0.0052) * k, (0.012 + n * 0.0035) * k, (0.2 - n * 0.016) * k, -0.03 * n, -s * 0.13, 0, 0.004 * k, 0.012 * k, 0.1 * k); } T.zu = b.geometry(); }
  { const b = new Batch(); for (const s of [-1, 1]) { b.add(loft([[s * 0.026 * k, -0.02 * k, 0.03 * k, 0.024 * k, 0.024 * k], [s * 0.028 * k, -0.065 * k, 0.03 * k, 0.014 * k, 0.014 * k], [s * 0.028 * k, -0.085 * k, 0.026 * k, 0.007 * k, 0.007 * k]], 9, { up: V3(0, 0, 1) }), F.bauch).add(new THREE.CylinderGeometry(0.005 * k, 0.005 * k, 0.045 * k, 7), F.fuss ?? 0xd9a72e, s * 0.028 * k, -0.1 * k, 0.026 * k); for (const w of [-0.5, 0, 0.5, Math.PI]) b.add(kugel, F.fuss ?? 0xd9a72e, s * 0.028 * k - Math.sin(w) * 0.018 * k, -0.123 * k, 0.026 * k - Math.cos(w) * 0.018 * k, 0, w, 0, 0.0045 * k, 0.0045 * k, 0.019 * k).add(kugel, 0x17110c, s * 0.028 * k - Math.sin(w) * 0.037 * k, -0.127 * k, 0.026 * k - Math.cos(w) * 0.037 * k, 0.35, w, 0, 0.0025 * k, 0.0035 * k, 0.008 * k); } T.bein = b.geometry(); }
  return (_vogelGeo[art] = T);
}
class Vogel {
  constructor(art) {
    const T = vogelTeile(art), F = (this.F = FEDERN[art]), m = (g, p) => { const q = new THREE.Mesh(g, M.fell); q.castShadow = q.receiveShadow = true; p.add(q); return q; }, k = F.dick; this.art = art; this.root = new THREE.Group(); this.root.scale.setScalar(F.sc); this.leib = new THREE.Group(); this.root.add(this.leib); m(T.leib, this.leib); this.kopf = new THREE.Group(); this.kopf.position.set(0, 0.026 * k, -0.175 * k); this.leib.add(this.kopf); m(T.kopf, this.kopf); this.zu = m(T.zu, this.leib); this.bein = new THREE.Group(); this.leib.add(this.bein); m(T.bein, this.bein); this.t = Math.random() * 9; this.ph = 0; this.sitz = 0; this.schlag = 1;
    this.fl = [1, -1].map(s => { const i = new THREE.Group(), o = new THREE.Group(); i.position.set(s * 0.035 * k, 0.02 * k, -0.06 * k); o.position.set(s * F.arm, 0, -0.018 * k); i.add(o); m(T['i' + s], i); m(T['o' + s], o); this.leib.add(i); return { s, i, o }; });
  }
  /* o.sitz: hockt, o.schlag 0..1: segeln bis kräftig flattern, o.sturz: Flügel angelegt, o.quer: Schräglage, o.nick: Nase hoch, o.unruhe: Kopf zuckt */
  pose(dt, o = {}) {
    this.t += dt; this.sitz = damp(this.sitz, o.sitz ? 1 : 0, 7, dt); this.schlag = damp(this.schlag, o.schlag || 0, 4, dt); this.st = damp(this.st || 0, o.sturz ? 1 : 0, 6, dt); const si = this.sitz, sch = this.schlag * (1 - this.st), gr = this.F.dick; this.ph += dt * (gr > 1.3 ? 11 : 17) * lerp(0.35, 1, sch); const auf = Math.sin(this.ph), nach = Math.sin(this.ph - 0.9), offen = si < 0.55;
    this.leib.rotation.set((o.nick || 0) * (1 - si) + si * 0.95, 0, (o.quer || 0) * (1 - si)); this.leib.position.y = si * 0.135 * gr - auf * sch * 0.02 * gr * (1 - si);
    for (const { s, i, o: h } of this.fl) { i.visible = offen; i.rotation.set(0, s * (-this.st * 0.75 - si * 1.2), s * (0.1 + auf * 0.62 * sch + this.st * 0.15)); h.rotation.set(0, s * (-this.st * 1.15 - si), s * (-0.05 + nach * 0.55 * sch - 0.12 * sch)); }
    this.zu.visible = !offen; this.greif = damp(this.greif || 0, o.greif || 0, 9, dt); this.bein.rotation.x = lerp(lerp(-1.35, 0.7, this.greif), -0.95, si); const z = Math.sin(this.t * 0.9) + Math.sin(this.t * 2.3); this.kopf.rotation.set(-si * 0.95 - (o.nick || 0) * 0.6 * (1 - si), si * clamp(Math.round(z * 1.5) * 0.4 + (o.unruhe || 0) * Math.sin(this.t * 9) * 0.5, -1.1, 1.1), 0);
  }
}

/* ---------- Kojote und Wolf mit Halstuch, damit man sie von wilden unterscheidet ---------- */
let _tuchGeo;
function tuch() { if (!_tuchGeo) { const b = new Batch(); b.add(new THREE.TorusGeometry(1, 0.2, 8, 26), 0xa8281c, 0, 0, 0, 0, 0, 0, 1, 1, 1.5).add(new THREE.ConeGeometry(0.75, 1.15, 4), 0xa8281c, 0, -1.25, -0.22, Math.PI + 0.12, 0, 0, 1, 1, 0.22).add(new THREE.SphereGeometry(0.24, 9, 7), 0x8a1e14, 0, 1.08, 0.1); _tuchGeo = b.geometry(); } const m = new THREE.Mesh(_tuchGeo, M.mensch); m.castShadow = true; return m; }

const BEGL = {
  da: null, wild: null, spuren: [], getan: { spaeh: 0, stoss: 0, biss: 0, holt: 0 },
  A(b = this.da) { return TIERART[b.art]; },
  koerper(art, zahm) {
    const T = TIERART[art], m = T.fliegt ? new Vogel(art) : new Vierbeiner(T.modell); if (zahm) this.schmuck(m, T); W.scene.add(m.root); return m;
  },
  schmuck(m, T) { if (m.tuch || T.fliegt) return; m.tuch = tuch(); if (m.H) return m.leib.add(m.tuch); const q = m.S.tuch; m.hals.add(m.tuch); m.tuch.position.set(q[0], q[1], q[2]); m.tuch.scale.setScalar(q[3]); },
  /* Halstuch sitzt am Halsansatz und folgt dem Knochen */
  tuchSitz(m) { if (!m.tuch || !m.H) return; const H = m.H, id = H.F.id, sc = m.T.sc, a = H.P[id.Neck], b = H.P[id.Head]; m.tuch.position.copy(a).lerp(b, 0.42).multiplyScalar(sc); m.tuch.quaternion.setFromUnitVectors(V3(0, 0, -1), V3().subVectors(b, a).normalize()); m.tuch.scale.setScalar(0.112 * sc); },

  /* ---------- Begleiter kommt und geht ---------- */
  weg() { P1.streich = null; if (this.da) W.scene.remove(this.da.m.root); this.da = null; this.wildWeg(); },
  wildWeg() { const w = this.wild; if (w) { W.scene.remove(w.m.root, w.g); } this.wild = null; for (const s of this.spuren) W.scene.remove(s.m); this.spuren = []; },
  hinter(d) { if (WELT.fern) return WELT.hinter(d); const p = P1.pos; for (let i = 0; i < 10; i++) { const a = P1.yaw + Math.PI + rand(-0.4, 0.4) * i * 0.6, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (W.hoehe(x, z) > WASSER - 0.4 && Math.abs(W.hoehe(x, z) - W.hoehe(p.x, p.z)) < 6) { const q = freiePos(x, z, 3); if (!FORT.torCol || (q && FORT.drin(q.x, q.z) === FORT.drin(p.x, p.z) && !FORT.wand(q.x, q.z))) return q; } } return FORT.torCol && FORT.drin(p.x, p.z) ? FORT.p(0, 0, 7) : null; /* im Fort: Platz hinter dem Tor */ },
  hole() {
    const art = P1.mit, T = TIERART[art]; if (this.istFort(art)) { P1.mit = ''; return; } if (this.wartet({ art })) return; let q = null; if (T.fliegt) q = P1.pos.clone().add(V3(rand(-14, 14), 13, rand(-14, 14))); else if (!P1.zug && !P1.boot && !P1.schwimmt) q = this.hinter(9); if (!q) return;
    this.da = { art, m: this.koerper(art, true), pos: q, yaw: P1.yaw, v: 0, vel: V3(), hp: T.hp || 1, tun: 'folgt', t: 0, pause: 0, biss: 0, w: rand(6.28), last: [] }; this.da.pos.y = T.fliegt ? q.y : WELT.h(q.x, q.z, q.y);
  },
  /* aus dem wilden Tier wird der Begleiter, ohne dass es im Bild springt */
  zaehme(art) {
    P1.zahm[art] = 1; P1.mit = art; this.setzFort(art, false); const alt = this.wild && this.wild.heim_; if (this.da) { W.scene.remove(this.da.m.root); this.da = null; } const w = this.wild; if (w && w.art === art) { this.schmuck(w.m, TIERART[art]); this.da = { art, m: w.m, pos: w.pos.clone(), yaw: w.yaw, v: 0, vel: V3(0, 2, 0), hp: TIERART[art].hp || 1, tun: 'folgt', t: 0, pause: 0, biss: 0, w: 0, last: [] }; W.scene.remove(w.g); this.wild = null; }
    Ton.play(TIERART[art].fliegt ? 'falke' : 'heulen', this.da && this.da.pos); UI.gross(TIERART[art].name + (alt ? ' ist wieder bei dir' : ' gezähmt'), TOUCH.an ? 'Der Pfoten-Knopf gibt ihm Befehle' : 'Taste Y gibt ihm Befehle');
  },
  waehle(art) { if (art && !P1.zahm[art]) return; if (art && this.istFort(art)) return UI.meldung(`${nominativ(art)} ist heimgelaufen: ${TIERART[art].heim}`); if (this.da && this.da.tun === 'liegt') return UI.meldung('Erst das verletzte Tier versorgen'); P1.mit = art; if (this.da) { W.scene.remove(this.da.m.root); this.da = null; } Ton.play(art && TIERART[art].fliegt ? 'falke' : 'pfiff'); Mission.speichern(Mission.pause > 0); },

  /* ---------- Befehl (Taste Y) ---------- */
  /* worauf der Spieler schaut: erst Gegner, dann Wild */
  visier() {
    const T = this.A(), c = MAIN.cam, o = P1.auge(), d = c.getWorldDirection(V3()); let best = null, bb = 1; const pruef = (e, y, breit) => { const q = V3(e.pos.x, e.pos.y + y, e.pos.z), v = q.clone().sub(c.position), l = v.length(); if (l > T.sicht || l < 0.5) return; const w = Math.acos(clamp(v.dot(d) / l, -1, 1)) / Math.max(0.055, breit / l); if (w < bb && W.sicht(o, q)) { bb = w; best = e; } };
    for (const g of G.gegner) if (!g.tot && !g.duell) pruef(g, g.pferd ? 1.7 : 1.1, 1.5); if (best) return best; for (const t of G.tiere) if (!t.tot) pruef(t, 0.4, 1.5); return best;
  },
  befehl(z) {
    const b = this.da; if (P1.hp <= 0 || P1.griff || P1.streich || (Auftrag.akt && (Auftrag.akt.fest || G.gegner.some(g => g.duell && !g.tot)))) return; if (!b) return UI.meldung(P1.mit ? TIERART[P1.mit].name + ' ist gerade nicht bei dir' : Object.keys(P1.zahm).length ? 'Kein Begleiter dabei, wähle einen unter Begleiter (Tab)' : 'Du hast noch kein Tier gezähmt');
    const T = this.A(), der = nominativ(b.art); if (b.tun === 'ruht') return UI.meldung(`${der} ruht sich noch ${Math.ceil(b.t)} s aus`); if (b.tun === 'liegt') return UI.meldung(`${der} ist verletzt, versorge ihn`); if (b.tun === 'heim') return; if (this.wartet(b)) return UI.meldung(der + ' wartet an Land auf dich'); if (b.tun !== 'folgt') { if (b.tun === 'bringt') return; this.folge(b); Ton.play('pfiff'); return UI.meldung(der + ' kommt zurück'); } if (b.pause > 0) return UI.meldung(`${der} ist in ${Math.ceil(b.pause)} s wieder bereit`);
    z = z || this.visier(); Ton.play('pfiff'); if (z && !(z instanceof Gegner) && HOFTIERE.includes(z.art)) return UI.meldung('Das Tier gehört jemandem'); if (z && z.art === 'hai') return; if (z && !(z instanceof Gegner) && z.art !== 'hase' && !(z.art === 'wolf' && T.dmg > 0) && !(T.dmg > (z.art === 'hirsch' ? 60 : 100))) { UI.meldung(`Das ist zu groß für ${T.akk}`); return; }
    if (z) { b.z = z; b.t = 0; b.befohlen = true; b.tun = T.fliegt ? 'stoss' : 'greift'; UI.meldung(`${der} greift an`); return; }
    if (T.fliegt) { b.tun = 'spaeht'; b.t = 0; b.liste = null; b.n = 0; Ton.play('falke', b.pos); UI.meldung(der + ' späht'); return; }
    this.suche(b);
  },
  folge(b) { const T = this.A(b), halb = (b.froh > 0 ? 0.5 : 1) * (P1.koennen.rudel && !NETZ.drin ? 2 / 3 : 1); /* frisch gestreichelt */ if (b.tun === 'stoss' || b.tun === 'spaeht') b.pause = T.pause * halb; /* Kojote und Wolf müssen nur verschnaufen, wenn sie wirklich gebissen oder etwas geholt haben; nach einem Angriff aus eigenem Antrieb wartet der Wolf mit dem nächsten */ else if ((b.tun === 'greift' && b.biss_) || (b.tun === 'bringt' && !T.fliegt)) b.befohlen || b.tun === 'bringt' ? (b.pause = T.pause * halb) : (b.schnauf = (T.schnauf || 0) * halb); b.biss_ = false; b.tun = b.last.length ? 'bringt' : 'folgt'; b.z = null; b.t = 0; b.steck = 0; },
  /* Beute und Heilkraut in der Nähe */
  suche(b) {
    const T = this.A(b), L = [], nah = (q, wert) => { const d = q.distanceTo(P1.pos); if (d < T.suche && d > 3 && Math.abs(q.y - W.hoehe(q.x, q.z)) < 1.2) L.push([d + wert, q]); return L[L.length - 1]; }, dazu = (q, wert, da, nimm) => { const n = L.length; nah(q, wert); if (L.length > n) Object.assign(L[n], { da, nimm }); };
    for (const g of G.gegner) if (g.tot && !g.leer) dazu(g.pos, 0, () => !g.leer && !g.weg, () => { g.leer = true; g.tZeit = Math.max(g.tZeit, TOTZEIT - 60); return () => beute([g.T]); });
    for (const k of KISTEN) dazu(k.pos, 0, () => KISTEN.includes(k), () => { kisteWeg(k); return () => beute(k.T); });
    W.kraeuter.forEach((k, i) => { if (k.da) dazu(V3(k.x, k.y, k.z), 100, () => k.da, () => { k.da = false; k.t = 180; W.krautMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); W.krautMesh.instanceMatrix.needsUpdate = true; return () => { P1.gib('kraut', 2); UI.meldung('+2 Heilkraut'); }; }); });
    if (!L.length) return UI.meldung(nominativ(b.art) + ' wittert hier nichts'); L.sort((x, y) => x[0] - y[0]); b.liste = L.slice(0, T.traegt); b.tun = 'holt'; b.t = 0; UI.meldung(nominativ(b.art) + ' hat etwas gewittert');
  },
  bring(b) { for (const f of b.last) f(); b.last = []; this.getan.holt++; this.folge(b); },
  /* Erlegtes Wild: Hasen bringt er mit, Größeres bleibt für dich liegen */
  erlegt(b, t) {
    if (t.art === 'hase') { t.leer = true; b.last.push(() => { P1.stat.haeute++; P1.stat.hase = (P1.stat.hase || 0) + 1; UI.meldung(nominativ(b.art) + ' bringt: ' + Object.entries(t.d.beute).map(([k, n]) => { P1.gib(k, n); return n + ' ' + DING[k][0]; }).join(', ')); }); b.pause = (this.A(b).pause || 0) * (b.froh > 0 ? 0.5 : 1); b.tun = 'bringt'; b.z = null; b.t = 0; } else { UI.meldung(`${nominativ(b.art)} hat ${t.d.akk || 'einen ' + (t.d.name === 'Kojote' ? 'Kojoten' : t.d.name)} erlegt`); this.folge(b); }
  },

  /* ---------- jedes Bild ---------- */
  update(dt) {
    this.heimat(dt); this.wildUpdate(dt); if (E.neu.KeyZ || E.neu.KeyY) this.befehl(); const mit = P1.mit && !(this.wild && this.wild.art === P1.mit) ? P1.mit : ''; if (this.da && this.da.art !== mit) { W.scene.remove(this.da.m.root); this.da = null; }
    if (!mit) return; if (!this.da) { if ((this.ht = (this.ht || 0) - dt) < 0) { this.ht = 1; this.hole(); } return; } const b = this.da; b.t += b.tun === 'ruht' || b.tun === 'liegt' ? -dt : dt; this.gefahr(b, dt); b.pause = Math.max(0, b.pause - dt); b.schnauf = Math.max(0, (b.schnauf || 0) - dt); b.froh = Math.max(0, (b.froh || 0) - dt); b.genug = Math.max(0, (b.genug || 0) - dt); b.biss -= dt; if (b.z && b.tun !== 'bringt' && (b.z.weg || (b.z.tot && b.tun !== 'greift'))) this.folge(b); this.A(b).fliegt ? this.flieg(b, dt) : this.lauf(b, dt);
  },

  /* ---------- am Boden ---------- */
  geh(b, dt, x, z, v) {
    /* zwischen drinnen und draußen liegt die Palisade: erst vor das offene Tor, dann gerade hindurch */
    if (v > 0 && FORT.torCol && FORT.tor.auf && !TIERART[b.art].fliegt) { const r = FORT.drin(b.pos.x, b.pos.z); if (r !== FORT.drin(x, z)) { const [lx, lz] = FORT.lok(b.pos.x, b.pos.z), q = lx < 0 ? -1 : 1, t = r ? (Math.abs(lx) > 1.3 && lz < 14.1 ? [0, 12.8] : [0, 17.5]) : lz < -14 && Math.abs(lx) < 18.6 ? [q * 19.5, lz] : lz < 15.9 ? [q * 19.5, 17.5] : Math.abs(lx) > 1.3 ? [0, 17.2] : [0, 12.5], o = FORT.p(t[0], 0, t[1]); x = o.x; z = o.z; } }
    const T = this.A(b), tor = FORT.lenk(b, x, z); if (tor) [x, z] = tor; /* ins Fort und hinaus nur durch das Tor */ let w = Math.atan2(-(x - b.pos.x), -(z - b.pos.z)); if (b.um > 0) { b.um -= dt; w += b.umS * 1.25; } b.yaw = dampAngle(b.yaw, w, v > 0 ? 8 : 3, dt); b.v = damp(b.v, v, 4.5, dt); const o = V3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), ox = b.pos.x, oz = b.pos.z; bewege(b.pos, o.x * b.v * dt, o.z * b.v * dt, T.r, 0.8);
    if (v > 1 && dist2d(ox, oz, b.pos.x, b.pos.z) < b.v * dt * 0.35) { b.steck = (b.steck || 0) + dt; if (!(b.um > 0)) { b.um = rand(0.5, 1.1); b.umS = Math.random() < 0.3 ? -(b.umS || 1) : b.umS || 1; } } else b.steck = Math.max(0, (b.steck || 0) - dt * 0.5);
    b.pos.y = damp(b.pos.y, Math.max(W.boden(b.pos.x, b.pos.z, b.pos.y), WASSER - 0.42), 16, dt);
  },
  lauf(b, dt) {
    if (b.tun === 'liegt') return this.liegt(b, dt); if (b.tun === 'heim') return this.laeuftHeim(b, dt); if (this.wartet(b)) { b.m.root.visible = false; b.wart = true; if (b.tun !== 'folgt') this.folge(b); return; } if (b.wart) { const q = this.hinter(9); if (!q) return; b.wart = false; b.pos.copy(q); }
    const T = this.A(b), p = P1.pos, d = b.pos.distanceTo(p), oben = P1.zug || P1.boot || P1.schwimmt; b.m.root.visible = d < 200 && b.tun !== 'ruht'; if (P1.streich && P1.streich.b === b) return this.haelt(b, dt);
    if (b.tun === 'ruht') { if (b.t <= 0) { b.hp = T.hp; b.t = 0; b.tun = 'folgt'; const q = this.hinter(16); if (q) b.pos.copy(q); UI.meldung(nominativ(b.art) + ' ist wieder bei Kräften'); } return; }
    if (b.tun === 'folgt') {
      b.hp = Math.min(T.hp, b.hp + dt * 4); if ((d > 62 || (b.steck > 3.5 && d > 14)) && !oben) { const q = this.hinter(d > 62 ? 20 : 9); if (q) { b.pos.copy(q); b.steck = 0; b.v = 4; } }
      const s = Math.sin(P1.yaw), c = Math.cos(P1.yaw), zur = P1.pferd ? 4.5 : 1.3 + Math.min(2, P1.tempo * 0.3), breit = T.nah || 2, x = p.x + c * breit + s * zur, z = p.z - s * breit + c * zur, e = dist2d(x, z, b.pos.x, b.pos.z); const bleibt = d < (T.nah ? 4.6 : 3.6) && P1.tempo < 0.3 && !P1.pferd && !oben && !FORT.trennt(b.pos, p) && Math.abs(b.pos.y - p.y) < 1.5; /* steht der Spieler, bleibt er stehen und schaut ihn an, auch wenn der sich umdreht */ b.an = !bleibt && e > (b.an ? 0.7 : 2.4); const schleich = P1.duck && e < 9; const wart = WELT.h(p.x, p.z, p.y) < WASSER - 0.1 && WELT.h(b.pos.x, b.pos.z, b.pos.y) > WASSER - 0.4 && [1.2, 1.2 + b.v * 0.45].some(l => WELT.h(b.pos.x + ((x - b.pos.x) / (e || 1)) * l, b.pos.z + ((z - b.pos.z) / (e || 1)) * l, b.pos.y) < WASSER); /* ist der Spieler im Wasser, bleibt er am Ufer und kommt nach, sobald drüben jemand steht */ bleibt ? this.geh(b, dt, p.x, p.z, 0) : this.geh(b, dt, x, z, b.an && !wart && !(oben && d > 40) ? clamp(e * 1.6, 1.2, P1.pferd ? 18 : schleich ? 3 : T.lauf) : 0);
      if ((T.selbst || G.tiere.some(t => t.herr)) && !(b.schnauf > 0) && !(b.pause > 0) && (b.denk = (b.denk || 0) - dt) < 0) { b.denk = 0.4; if (!oben && !(Auftrag.akt && Auftrag.akt.fest)) { let best = null, bd = T.selbst || 18; /* der Kojote stellt sich von selbst nur Tieren der Banditen */ for (const g of [...G.gegner, ...G.tiere]) if (!g.tot && (T.selbst || g.herr) && !g.duell && !g.bord && !FORT.trennt(b.pos, g.pos) && (g instanceof Gegner ? g.zust === 'kampf' && !g.fest : (g.art === 'wolf' || (g.art === 'baer' && T.dmg > 60)) && g.zust === 'jagd')) { const q = g.pos.distanceTo(p); if (q < bd && Math.abs(g.pos.y - p.y) < 5) { bd = q; best = g; } } if (best) { b.z = best; b.tun = 'greift'; b.t = 0; b.befohlen = false; } } }
    } else if (b.tun === 'greift') {
      const z = b.z; if (!z || z.weg) return this.folge(b); if (z.tot) { if (z instanceof Tier) return this.erlegt(b, z); return this.folge(b); } const e = dist2d(z.pos.x, z.pos.z, b.pos.x, b.pos.z), dy = Math.abs(z.pos.y - b.pos.y); this.geh(b, dt, z.pos.x, z.pos.z, e > 1.25 ? T.lauf + (z.pferd ? 1.5 : 0) : 0);
      if (e < (T.nah || 2) && dy < 2 && b.biss <= 0 && !FORT.trennt(b.pos, z.pos)) this.beiss(b, z, T); else if (b.t > (T.nah ? 22 : 15) || FORT.trennt(b.pos, z.pos) || (e < 4 && dy > 2.4 && b.t > 2) || d > 110) { if (b.befohlen) UI.meldung(`Da kommt ${'d' + nominativ(b.art).slice(1)} nicht hin`); this.folge(b); }
    } else if (b.tun === 'holt') {
      const l = b.liste && b.liste[0]; if (!l) return this.folge(b); if (!l.da() || b.t > 14) { b.liste.shift(); b.t = 0; } else { this.geh(b, dt, l[1].x, l[1].z, T.lauf); if (dist2d(l[1].x, l[1].z, b.pos.x, b.pos.z) < 1.5) { b.last.push(l.nimm()); b.liste.shift(); b.t = 0; Ton.play('haut', b.pos); } }
    } else if (b.tun === 'bringt') { this.geh(b, dt, p.x, p.z, d > 1.8 ? T.lauf : 0); if (d < 3.4 || b.t > 12) this.bring(b); }
    this.zeig(b, dt);
  },
  beiss(b, z, T) {
    b.biss = T.biss; b.biss_ = true; b.t = Math.min(b.t, 9); this.getan.biss++; Ton.play('knurr', b.pos); const r = V3().subVectors(z.pos, b.pos).setY(0).normalize(); FX.blut(z.pos.clone().add(V3(0, 0.8, 0)), r); if (!(z instanceof Gegner)) { z.schaden(T.dmg, r, { tier: b.pos }); if (!z.tot && z.H && z.H.kind !== 'hof') { if (z.art === 'baer') z.wut = 10; this.verletzt(b, z.art === 'baer' ? rand(22, 36) : rand(4, 10)); } return; }
    const kampf = z.zust === 'kampf'; if (z.pferd && T.dmg > 60 && !z.boss) z.absteigen(); z.schaden(T.dmg * (z.boss ? 0.5 : 1), r, { leise: true }); if (z.tot) return; z.wirr = Math.max(z.wirr || 0, z.boss ? 0.2 : T.wirr);
    /* wer nicht fällt, schlägt zurück */ if (kampf) { this.verletzt(b, rand(5, 13)); }
  },
  /* nur in der Geschichte bleibt er liegen und muss versorgt werden; in der Runde, im Überlebenskampf und im Portal ruht er sich wie früher aus */
  ernst: () => G.art === 'story' && !NETZ.drin && !PORTAL.innen,
  /* Der Bär geht auf kein Schiff und wartet an Land */
  wartet: b => b.art === 'baer' && WELT.fern && (!!P1.deck || !!P1.steuer || INSEL.nah(P1.pos)),
  /* wer sich mitten unter wache Gegner wagt, bekommt etwas ab */
  gefahr(b, dt) { if (!this.ernst() || !['greift', 'holt', 'stoss', 'spaeht'].includes(b.tun)) return; let n = 0; for (const g of G.gegner) if (!g.tot && g.zust === 'kampf' && !(g.wirr > 0) && g !== b.z && g.pos.distanceTo(b.pos) < 14) n++; if (n && Math.random() < dt * 0.2 * Math.min(3, n)) { FX.blut(b.pos.clone().add(V3(0, 0.4, 0)), V3(0, 1, 0)); this.verletzt(b, rand(6, 13)); } },
  knall(pos, r, dmg) { const b = this.da; if (!b || !this.ernst() || ['liegt', 'heim', 'ruht'].includes(b.tun) || b.wart) return; const d = b.pos.distanceTo(pos); if (d < r) this.verletzt(b, dmg * (1 - d / r) * 0.6); },
  liegt(b, dt) {
    const m = b.m, T = this.A(b), g = Math.max(W.boden(b.pos.x, b.pos.z, b.pos.y + 0.3), T.fliegt ? WASSER : WASSER - 0.3); b.v = 0; b.pos.y = damp(b.pos.y, g, T.fliegt ? 4 : 12, dt); m.root.visible = b.pos.distanceTo(P1.pos) < 200; m.root.position.copy(b.pos); m.root.rotation.set(0, b.yaw, T.fliegt ? 0.45 : 0); T.fliegt ? m.pose(dt, { sitz: b.pos.y < g + 0.4, schlag: 0.9, unruhe: 1 }) : m.pose(dt, 0, { tot: true }); this.tuchSitz(m);
    if (T.fliegt && Math.random() < dt * 0.5) Ton.play('gurr', b.pos); if (!T.fliegt && Math.random() < dt * 0.35) Ton.play('hechel', b.pos); if (b.t <= 0) { this.steh(b); b.tun = 'heim'; b.t = 0; this.setzFort(b.art, true); UI.meldung(`${nominativ(b.art)} schleppt sich nach Hause: ${T.heim}. Dort kannst du ihn wieder holen`); Mission.speichern(Mission.pause > 0); }
  },
  steh(b) { const m = b.m; m.root.rotation.z = 0; if (!this.A(b).fliegt) { m.fall = 0; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); } },
  versorge(b) { if (P1.inv.kraut > 0) P1.inv.kraut--; else if (P1.verband > 0) P1.verband--; else return UI.meldung('Dafür brauchst du Heilkraut oder einen Verband'); this.steh(b); const T = this.A(b); b.hp = T.hp * 0.6; b.tun = 'folgt'; b.t = 0; b.pause = T.ruhe; if (T.fliegt) b.vel.set(0, 4, 0); Ton.play('heil'); UI.meldung(`${nominativ(b.art)} steht wieder auf und braucht noch ${T.ruhe} Sekunden Schonung`); },
  /* weg vom Spieler, dann verschwindet er */
  laeuftHeim(b, dt) { const T = this.A(b), O = T.ort, w = (T.welt || 'tal') === WELT.ort ? Math.atan2(-(O[0] - b.pos.x), -(O[1] - b.pos.z)) : Math.atan2(-(b.pos.x - P1.pos.x), -(b.pos.z - P1.pos.z)), x = b.pos.x - Math.sin(w) * 9, z = b.pos.z - Math.cos(w) * 9; if (T.fliegt) { b.pos.x -= Math.sin(w) * 7 * dt; b.pos.z -= Math.cos(w) * 7 * dt; b.pos.y += 3 * dt; b.yaw = dampAngle(b.yaw, w, 6, dt); b.m.root.position.copy(b.pos); b.m.root.rotation.set(0, b.yaw, 0); b.m.pose(dt, { schlag: 1 }); } else { this.geh(b, dt, x, z, 2.6); this.zeig(b, dt); } if (b.t > 9) { W.scene.remove(b.m.root); this.da = null; P1.mit = ''; } },

  /* ---------- Heimgelaufen: P1.stat.fort ist eine Bitmaske in der Reihenfolge von TIERART ---------- */
  bit: a => 1 << Object.keys(TIERART).indexOf(a),
  istFort(a) { return !!((P1.stat.fort | 0) & this.bit(a)); },
  setzFort(a, ja) { P1.stat.fort = ja ? (P1.stat.fort | 0) | this.bit(a) : (P1.stat.fort | 0) & ~this.bit(a); },
  /* Aufträge, die ihn brauchen: er kommt von selbst zurück */
  zurueck(a) { if (!P1.zahm[a]) return; this.setzFort(a, false); if (P1.mit !== a) P1.mit = a; if (this.da && this.da.tun === 'heim') { W.scene.remove(this.da.m.root); this.da = null; } },
  platz: a => V3(TIERART[a].ort[0], W.hoehe(TIERART[a].ort[0], TIERART[a].ort[1]), TIERART[a].ort[1]),
  heimat(dt) {
    if ((this.heimT = (this.heimT || 0) - dt) > 0) return; this.heimT = 0.7; const w = this.wild; if (w && w.heim_) { if (w.pos.distanceTo(P1.pos) > 170 || !this.istFort(w.art)) this.wildWeg(); return; } if (w || !P1.stat.fort || !this.ernst() || (Mission.aktiv && Mission.m && Mission.m.zahm)) return;
    for (const a in TIERART) if (this.istFort(a) && P1.zahm[a] && (TIERART[a].welt || 'tal') === WELT.ort && dist2d(P1.pos.x, P1.pos.z, TIERART[a].ort[0], TIERART[a].ort[1]) < 110) { this.stelle(a, 1, true).heim_ = true; UI.meldung(`Hier ist ${TIERART[a].name === 'Bär' ? 'dein Bär' : 'dein ' + TIERART[a].name}. Nähere dich geduckt (${TOUCH.an ? 'Ducken-Knopf' : 'C'})`); break; }
  },
  verletzt(b, n) { if (b.tun === 'liegt' || b.tun === 'heim' || (TIERART[b.art].fliegt && !this.ernst())) return; b.hp -= n * (P1.koennen.rudel && !NETZ.drin ? 0.6 : 1); if (b.hp <= 0 && this.ernst()) { b.tun = 'liegt'; b.t = 60; b.z = null; b.last = []; b.liste = null; b.hp = 0; if (P1.streich) this.streichAus(); return UI.meldung(`${nominativ(b.art)} ist schwer verletzt! Versorge ihn mit Heilkraut oder einem Verband`); } if (b.hp <= 0) { b.tun = 'ruht'; b.t = this.A(b).ruhe; b.z = null; b.last = []; FX.staub(b.pos, V3(0, 1, 0), 8); UI.meldung(`${nominativ(b.art)} ist verletzt und zieht sich zurück`); } },
  zeig(b, dt, froh = 0) { const m = b.m; m.root.position.copy(b.pos); m.root.rotation.y = b.yaw; m.pose(dt, b.v, { froh }); this.tuchSitz(m); },

  /* ---------- in der Luft ---------- */
  flieg(b, dt) {
    if (b.tun === 'liegt') return this.liegt(b, dt); if (b.tun === 'heim') return this.laeuftHeim(b, dt); if (b.tun === 'folgt') b.hp = Math.min(this.A(b).hp, b.hp + dt * 2);
    const T = this.A(b), p = P1.pos; let Z, v, zieh = 2.4, sturz = false, greif = 0; if (P1.streich && P1.streich.b === b) return this.haelt(b, dt); const ueber = (x, z) => Math.max(W.hoehe(x, z), p.y); if (b.pos.distanceTo(p) > 170) { b.pos.set(p.x + 12, ueber(p.x, p.z) + 15, p.z + 12); if (b.tun !== 'folgt') this.folge(b); }
    if (b.tun === 'folgt') { b.w += dt * (T.v * 0.42 / T.kreis); const x = p.x + Math.cos(b.w) * T.kreis, z = p.z + Math.sin(b.w) * T.kreis; Z = V3(x, ueber(x, z) + T.hoch + Math.sin(G.t * 0.4) * 1.2, z); v = clamp(b.pos.distanceTo(Z) * 1.1, T.v * 0.4, T.v); }
    else if (b.tun === 'spaeht') { b.w += dt * 1.05; const R = T.kreis * 1.9, x = p.x + Math.cos(b.w) * R, z = p.z + Math.sin(b.w) * R; Z = V3(x, ueber(x, z) + T.hoch * 2.4, z); v = T.v * 0.85; this.spaehe(b, T); }
    else if (b.tun === 'bringt') { Z = V3(p.x, p.y + 2.1, p.z); v = clamp(b.pos.distanceTo(Z) * 1.8, 5, T.v); zieh = 5; if (b.pos.distanceTo(Z) < 2.6 || b.t > 12) this.bring(b); }
    else { const z = b.z; if (!z || b.t > 11) { this.folge(b); return; } Z = z.pos.clone(); Z.y += z instanceof Gegner ? (z.pferd ? 2.3 : 1.55) : 0.25; const l = b.pos.distanceTo(Z); v = T.v * 1.25; zieh = 3 + 10 / Math.max(1, l * 0.25); sturz = l > 4; greif = l < 5 ? 1 : 0; if (l > 14 && b.pos.y - Z.y < l * 0.25) Z.y += l * 0.3; if (l < 1.3) { this.schlage(b, z, T); if (b.tun === 'stoss') this.folge(b); b.vel.y = 7; } }
    const r = Z.clone().sub(b.pos), l = r.length() || 1; r.multiplyScalar(v / l); for (const k of ['x', 'y', 'z']) b.vel[k] = damp(b.vel[k], r[k], zieh, dt); b.pos.addScaledVector(b.vel, dt); const u = W.hoehe(b.pos.x, b.pos.z) + (greif ? 0.2 : 1.6); if (b.pos.y < u) { b.pos.y = u; b.vel.y = Math.max(b.vel.y, 1); }
    const y0 = b.yaw, h = Math.hypot(b.vel.x, b.vel.z); if (h > 0.5) b.yaw = dampAngle(b.yaw, Math.atan2(-b.vel.x, -b.vel.z), 7, dt); b.quer = damp(b.quer || 0, clamp(wrapAngle(b.yaw - y0) / Math.max(dt, 0.001) * 0.42, -0.95, 0.95), 4, dt); const steig = Math.atan2(b.vel.y, h || 1), segel = b.tun !== 'bringt' && steig < 0.12 && Math.sin(G.t * 0.7 + 2) > (T.dmg ? -0.35 : 0.15);
    const m = b.m; m.root.visible = true; m.root.position.copy(b.pos); m.root.rotation.y = b.yaw; m.pose(dt, { schlag: segel ? 0.04 : 0.9, sturz, greif, quer: b.quer, nick: clamp(steig, -0.95, 0.7) });
  },
  spaehe(b, T) {
    if (b.t < 1.4) return; if (!b.liste) b.liste = G.gegner.filter(g => !g.tot && g.pos.distanceTo(P1.pos) < T.spaeh).sort((x, y) => x.pos.distanceTo(P1.pos) - y.pos.distanceTo(P1.pos)); while (b.n < b.liste.length && b.t > 1.4 + b.n * 0.22) { b.liste[b.n++].markiert = true; Ton.play('klick'); }
    if (b.t > 4 && b.n >= b.liste.length) { this.getan.spaeh++; UI.meldung(b.n ? `${nominativ(b.art)} hat ${b.n === 1 ? 'einen' : b.n} Gegner entdeckt` : `Kein Gegner im Umkreis von ${T.spaeh} Metern`); this.folge(b); }
  },
  schlage(b, z, T) {
    this.getan.stoss++; Ton.play('falke', b.pos); const r = b.vel.clone().setY(0).normalize(); for (let i = 0; i < 7; i++) FX.p(b.pos, V3(rand(-2, 2), rand(0, 2), rand(-2, 2)), FEDERN[b.art].rueck, 0.05, 0.9, { g: 1.5, a: 0.9, z: 2 });
    if (!(z instanceof Gegner)) { z.schaden(T.dmg || 40, r, z.H ? { tier: b.pos } : undefined); if (z.tot) return this.erlegt(b, z); if (z.art === 'hirsch') UI.meldung('Der Hirsch ist angeschlagen'); return; }
    if (z.zust === 'kampf') this.verletzt(b, rand(7, 15)); if (T.dmg) { if (z.pferd && !z.boss) z.absteigen(); z.schaden(T.dmg * (z.boss ? 0.6 : 1), r, { leise: true }); FX.blut(z.pos.clone().add(V3(0, 1.5, 0)), r); UI.treffer(false, z.tot); } if (!z.tot) { z.wirr = Math.max(z.wirr || 0, T.wirr * (z.boss ? 0.35 : 1)); if (!T.dmg) UI.meldung(z.zust === 'kampf' ? 'Er sieht nichts mehr, jetzt!' : 'Er ist abgelenkt, schleich dich an'); }
  },

  /* ---------- Streicheln: P1.streich ersetzt solange die Bewegung des Spielers ---------- */
  FROH: 120, FROHFEUER: 300, /* Sekunden, in denen er nur halb so lange Pausen braucht */
  amFeuer: () => W.rast.some(r => dist2d(r.x, r.z, P1.pos.x, P1.pos.z) < 6),
  /* Kojote und Wolf: ansehen. Falke und Adler: am Feuer stehen oder nach oben schauen */
  streichbar() {
    const b = this.da, p = P1; if (!b || G.art !== 'story' || b.tun !== 'folgt' || b.last.length || b.genug > 0 || p.hp <= 0 || p.pferd || p.boot || p.steuer || p.zug || p.schwimmt || p.luft || p.tempo > 0.5 || p.ladenT > 0 || p.heilT > 0 || E.rechts || SEE.nass(p) || G.gegner.some(g => !g.tot && g.zust === 'kampf' && g.pos.distanceTo(p.pos) < 90)) return false;
    if (this.A(b).fliegt) return p.pitch > 0.35 || this.amFeuer(); const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z; return Math.hypot(dx, dz) < (b.art === 'baer' ? 4.2 : 3.3) && Math.abs(b.pos.y - p.pos.y) < 1 && Math.abs(wrapAngle(Math.atan2(-dx, -dz) - p.yaw)) < 0.6;
  },
  streichle() { const b = this.da, p = P1, vogel = !!this.A(b).fliegt; p.streich = { b, vogel, t: 0, s: 0, da: false, hp: p.hp, duck: p.duck, yaw: vogel ? p.yaw : Math.atan2(-(b.pos.x - p.pos.x), -(b.pos.z - p.pos.z)), ton: 0 }; p.vel.set(0, 0, 0); if (vogel) Ton.play('pfiff'); },
  /* false = abgebrochen, der Spieler bewegt sich wieder selbst */
  streichSchritt(dt) {
    const p = P1, a = p.streich, b = a.b, t = E.t; a.t += dt;
    if (b !== this.da || b.tun !== 'folgt' || p.hp < a.hp || p.drohne || p.pferd || E.linksNeu || E.rechts || Math.abs(TOUCH.vor) + Math.abs(TOUCH.seit) > 0.3 || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(k => t[k]) || (!a.da && a.t > 5) || G.gegner.some(g => !g.tot && g.zust === 'kampf' && g.pos.distanceTo(p.pos) < 90)) { this.streichAus(); return false; }
    p.tempo = 0; p.sprint = false; p.vel.set(0, 0, 0); p.ruhe += dt; p.schussT += dt; p.takt = Math.max(p.takt, 0.15); p.hieb = Math.max(0, p.hieb - dt); p.wechsel -= dt; p.ziel = damp(p.ziel, 0, 13, dt); p.duck = !a.vogel; p.hoeheA = damp(p.hoeheA || 1.64, a.vogel ? 1.64 : 1.12, 6, dt); p.yaw = dampAngle(p.yaw, a.yaw, 7, dt);
    const A = p.auge(), K = a.vogel ? this.faust().add(V3(0, 0.12, 0)) : this.fell(b, 0.4); p.pitch = damp(p.pitch, clamp(Math.atan2(K.y - A.y, Math.max(0.3, Math.hypot(K.x - A.x, K.z - A.z))) + (a.vogel ? 0.12 : 0.1), -1.1, 0.4), 6, dt);
    if (!a.da) { a.da = a.vogel ? b.pos.distanceTo(this.faust()) < 0.12 : a.bereit; return true; } a.s += dt; if ((a.ton -= dt) < 0) { a.ton = 1.1; Ton.play(a.vogel ? 'gurr' : 'hechel', b.pos); }
    if (a.s > 3.2) { const f = this.amFeuer(); b.pause = b.schnauf = 0; b.hp = this.A(b).hp || 1; b.froh = f ? this.FROHFEUER : this.FROH; b.genug = 20; UI.meldung(`${nominativ(b.art)} ist zufrieden und braucht ${f ? 'fünf' : 'zwei'} Minuten lang nur halb so lange Pausen${f ? '' : '. Am Lagerfeuer hält es länger an'}`); this.streichAus(); }
    return true;
  },
  streichAus() { const a = P1.streich; P1.streich = null; if (!a) return; P1.duck = a.duck; if (a.vogel) a.b.vel.set(0, 5, 0); },
  /* das Tier während des Streichelns */
  haelt(b, dt) {
    const a = P1.streich, p = P1; if (!a.vogel) { const W_ = b.art === 'baer' ? 1.75 : 1.02, x = p.pos.x - Math.sin(a.yaw) * W_, z = p.pos.z - Math.cos(a.yaw) * W_, e = dist2d(x, z, b.pos.x, b.pos.z); if (!a.nah && (e < 0.22 || (a.t > 2 && b.pos.distanceTo(p.pos) < W_ + 0.7))) a.nah = true; a.nah ? this.geh(b, dt, p.pos.x, p.pos.z, 0) : this.geh(b, dt, x, z, clamp(e * 2, 0.7, 2.4)); if (a.nah) { b.v = damp(b.v, 0, 12, dt); if (Math.abs(wrapAngle(Math.atan2(-(p.pos.x - b.pos.x), -(p.pos.z - b.pos.z)) - b.yaw)) < 0.35) a.bereit = true; } return this.zeig(b, dt, a.da ? 1 : 0); }
    const Z = this.faust(), l = b.pos.distanceTo(Z), m = b.m, sitzt = l < 0.5; if (sitzt) { for (const k of ['x', 'y', 'z']) b.pos[k] = damp(b.pos[k], Z[k], 9, dt); b.yaw = dampAngle(b.yaw, p.yaw - 2, 6, dt); } else { const r = Z.clone().sub(b.pos).multiplyScalar(clamp(l * 2.2, 3, 14) / l); for (const k of ['x', 'y', 'z']) b.vel[k] = damp(b.vel[k], r[k], 7, dt); b.pos.addScaledVector(b.vel, dt); b.yaw = dampAngle(b.yaw, Math.atan2(-b.vel.x, -b.vel.z), 7, dt); }
    m.root.visible = true; m.root.position.copy(b.pos); m.root.rotation.y = b.yaw; m.pose(dt, { sitz: sitzt, schlag: sitzt ? 0 : 0.9, greif: l < 3 ? 1 : 0 });
  },
  /* Punkte in der Welt: linke Faust, auf der der Vogel sitzt; Fell zwischen Kopf (0) und Schulter (1) */
  faust() { const p = P1, s = Math.sin(p.yaw), c = Math.cos(p.yaw), gross = p.streich && p.streich.b.art === 'adler', x = gross ? -0.27 : -0.18, z = gross ? -0.64 : -0.54; return V3(p.pos.x + c * x + s * z, p.pos.y + (gross ? 1.06 : 1.3), p.pos.z - s * x + c * z); },
  fell(b, f) { const m = b.m, H = m.H; if (!H) { m.root.updateWorldMatrix(true, true); return m.kopf.localToWorld(V3(0, 0.2, 0.06)).lerp(m.hals.localToWorld(V3(0, 0.27, -0.08)), f); } const id = H.F.id; m.koerper.updateWorldMatrix(true, false); return m.koerper.localToWorld(H.P[id.Head].clone().lerp(H.P[id.Spine2], f)).add(V3(0, lerp(0.1, 0.13, f), 0)); },
  hand(b) { const a = P1.streich, w = 0.5 - 0.5 * Math.cos(a.s * 3.9); if (!a.vogel) { /* an der Wange entlang zum Hals, links vom Spieler aus */ const q = this.fell(b, 0.05 + w * 0.55), s = 0.11; return q.add(V3(-Math.cos(P1.yaw) * s, -0.09, Math.sin(P1.yaw) * s)); } /* vorn über die Brust */ const k = FEDERN[b.art].dick, r = b.yaw; return b.pos.clone().add(V3(-Math.sin(r) * 0.085 * k, (0.29 - w * 0.12) * k, -Math.cos(r) * 0.085 * k)); },
  flach: i => (i ? paarDreh(HAND[1].f, HAND[1].n, V3(0.1, 0.45, -0.9), V3(0.9, -0.35, 0)) : paarDreh(HAND[0].f, HAND[0].n, V3(-0.55, 0.6, -0.6), V3(-0.8, -0.2, 0.2))), halte: () => paarDreh(HAND[1].f, HAND[1].n, V3(0.75, 0.1, -0.6), V3(0, -1, 0)),
  /* Schulterblick, gerufen aus Mensch.folge */
  figur(H, leib) { const a = P1.streich; if (!a) return; leib.updateWorldMatrix(true, false); const zu = p => leib.worldToLocal(p); if (a.vogel) armLoesen(H, 1, zu(this.faust().add(V3(0, -0.03, 0))), this.halte(), V3(-0.8, -1, 0.3)); if (a.da) { const i = a.vogel ? 0 : 1; armLoesen(H, i, zu(this.hand(a.b)), this.flach(i), V3(i ? -0.8 : 0.8, -0.6, 0.3)); } },
  /* Ego-Sicht: die Arme haben eine eigene Kamera mit engerem Blickwinkel */
  arme(EA, A, V, V2, cam) {
    const a = P1.streich, q = cam.quaternion.clone().invert(), k = Math.tan(MAIN.vmCam.fov * Math.PI / 360) / Math.tan(cam.fov * Math.PI / 360), zu = p => { const r = p.sub(cam.position).applyQuaternion(q); r.x *= k; r.y *= k; return r.multiplyScalar(0.5 / Math.max(0.3, -r.z)); /* gleiche Stelle im Bild, aber in Reichweite */ }, dreh = r => q.clone().multiply(QT().setFromAxisAngle(YA, P1.yaw)).multiply(r); if (a.vogel) { V.visible = V2.visible = false; EA.setze(1, V3(-0.24, -0.34, 0.02), zu(this.faust().add(V3(0, -0.03, 0))), dreh(this.halte()), V3(-0.8, -1, 0.3)); }
    const i = a.vogel ? 0 : 1, s = i ? -1 : 1, f = smooth(0, 0.35, a.s); EA.setze(i, a.vogel ? V3(0.3, -0.42, -0.08) : V3(-0.24, -0.36, -0.04), V3(s * 0.3, -0.6, -0.15).lerp(zu(this.hand(a.b)), f), dreh(this.flach(i)), V3(s * 0.8, -1, 0.2));
  },

  /* ---------- Zähmen: geduckt nähern, füttern, nicht erschrecken ---------- */
  stelle(art, n, offen) {
    if (!this.wild || this.wild.art !== art) {
      this.wildWeg(); const T = TIERART[art], g = new THREE.Group(), plaetze = []; W.scene.add(g); for (let i = 0; i < (T.fliegt ? 4 : 1); i++) { let q; for (let k = 0; k < 12; k++) { const a = i * 1.6 + k; q = freiePos(T.ort[0] + (i ? Math.cos(a) * 11 : 0), T.ort[1] + (i ? Math.sin(a) * 11 : 0), 2); if (plaetze.every(o => dist2d(o.x, o.z, q.x, q.z) > 5)) break; } if (T.fliegt) { const s = new THREE.Mesh(weiss(steinGeo(i + 3)), M.rock), h = 0.75 + i * 0.1; s.geometry.computeBoundingBox(); const B = s.geometry.boundingBox; s.scale.set(0.62, h / (B.max.y - B.min.y), 0.62); s.position.set(q.x, q.y - 0.12 - B.min.y * s.scale.y, q.z); s.castShadow = s.receiveShadow = true; g.add(s); const r = new THREE.Raycaster(V3(q.x, q.y + 6, q.z), V3(0, -1, 0)); s.updateMatrixWorld(true); const tr = r.intersectObject(s)[0]; if (tr) q.y = tr.point.y - 0.02; } plaetze.push(q); }
      this.wild = { art, g, plaetze, m: this.koerper(art), pos: plaetze[0].clone(), heim: plaetze[0].clone(), yaw: rand(6.28), v: 0, zutrauen: 0, scheu: 0, platz: 0, n };
    }
    const w = this.wild; w.n = n; w.offen = !!offen; w.heim_ = false; w.zutrauen = 0; w.scheu = 0; return w;
  },
  /* kurz = es hat gefressen und geht nur ein Stück, sonst erschrickt es */
  ausweichen(w, kurz) {
    const T = TIERART[w.art]; let best = null, bw = -1e9; if (T.fliegt) w.plaetze.forEach((q, i) => { if (i === w.platz) return; const s = -Math.abs(q.distanceTo(P1.pos) - (kurz ? 9 : 17)) + rand(2); if (s > bw) { bw = s; best = i; } }); else for (let i = 0; i < 14; i++) { const q = freiePos(w.heim.x, w.heim.z, kurz ? 9 : 15), s = -Math.abs(q.distanceTo(P1.pos) - (kurz ? 7 : 15)); if (s > bw) { bw = s; best = q; } }
    if (T.fliegt) { w.platz = best; best = w.plaetze[best]; } w.flug = { von: w.pos.clone(), nach: best.clone(), t: 0, d: Math.max(1.2, w.pos.distanceTo(best) / (T.fliegt ? 7 : kurz ? 3 : 7)) }; Ton.play(T.fliegt ? 'falke' : 'knurr', w.pos);
  },
  wildUpdate(dt) {
    const w = this.wild; if (!w) return; const T = TIERART[w.art], p = P1.pos, d = w.pos.distanceTo(p); w.g.visible = w.m.root.visible = d < 220; if (d > 220) return; const zu = Math.atan2(-(p.x - w.pos.x), -(p.z - w.pos.z)), f = w.flug;
    if (f) {
      if (T.fliegt) { f.t += dt / f.d; const e = Math.min(1, f.t), h = Math.sin(e * Math.PI); w.pos.lerpVectors(f.von, f.nach, smooth(0, 1, e)); w.pos.y += h * 3.2; w.yaw = dampAngle(w.yaw, Math.atan2(-(f.nach.x - f.von.x), -(f.nach.z - f.von.z)), 8, dt); if (e >= 1) { w.pos.copy(f.nach); w.flug = null; } } else { f.t += dt; const e = dist2d(f.nach.x, f.nach.z, w.pos.x, w.pos.z); this.geh(w, dt, f.nach.x, f.nach.z, f.d > 2.5 ? 3 : 6.5); if (e < 0.8 || f.t > 6) w.flug = null; }
    } else {
      w.v = damp(w.v, 0, 6, dt); if (d < 26) w.yaw = dampAngle(w.yaw, zu, 2.5, dt); if (!T.fliegt) w.pos.y = damp(w.pos.y, W.hoehe(w.pos.x, w.pos.z), 12, dt);
      if (w.offen && P1.hp > 0) { let u = -0.22; if (d < 17) u = P1.pferd ? 0.9 : P1.tempo > 3 ? 0.75 : !P1.duck && P1.tempo > 0.4 ? 0.4 : !P1.duck && d < 6 ? 0.3 : -0.22; if (d < 45 && P1.schussT < 0.3 && P1.waffe !== 'bogen') u = 4; w.scheu = clamp(w.scheu + u * (u > 0 ? T.scheu : 1) * dt, 0, 1); if (w.scheu >= 1) { w.scheu = 0.35; this.ausweichen(w); UI.meldung(P1.pferd ? 'Dein Pferd macht ihm Angst, sitz ab' : 'Zu hastig! Nähere dich geduckt (C)'); } }
    }
    const m = w.m; m.root.position.copy(w.pos); m.root.rotation.y = w.yaw; if (T.fliegt) m.pose(dt, { sitz: !w.flug || w.flug.t > 0.9, schlag: w.flug ? 1 : 0, unruhe: w.scheu }); else m.pose(dt, w.v, { gras: w.friss > 0 }); w.friss = Math.max(0, (w.friss || 0) - dt);
  },
  /* Taste E, aufgerufen aus findeAktion */
  aktion(add) {
    /* mit Abstand 3 kommt alles andere zuerst dran */ if (this.streichbar()) add({ x: P1.pos.x + 3, y: P1.pos.y, z: P1.pos.z }, 3.1, `D${this.A().akk.slice(1)} streicheln`, () => this.streichle());
    const v = this.da; if (v && v.tun === 'liegt') add(v.pos, 2.8, `${TIERART[v.art].name} versorgen (${P1.inv.kraut > 0 ? 'Heilkraut' : P1.verband > 0 ? 'Verband' : 'Heilkraut oder Verband fehlt'})`, () => this.versorge(v), 1.4);
    const w = this.wild; if (w && w.heim_ && !w.flug && P1.duck) add(w.pos, w.art === 'baer' ? 3.6 : 2.9, 'Beruhigen und mitnehmen', () => { const a = w.art; this.zaehme(a); Mission.speichern(Mission.pause > 0); }, 1.3); for (const s of this.spuren) if (s.offen && !s.da) add(s.pos, 2.4, 'Spur untersuchen', () => { s.da = true; Ton.play('haut'); UI.meldung(s.text); }, 0.6);
    if (!w || !w.offen || w.heim_ || w.flug || w.friss > 0 || w.zutrauen >= w.n || !P1.duck || !(P1.inv.fleisch > 0 || (w.art === 'baer' && P1.inv.fisch > 0))) return; add(w.pos, w.art === 'baer' ? 3.6 : 2.9, 'Füttern', () => { if (w.art === 'baer' && P1.inv.fisch > 0) P1.inv.fisch--; else P1.inv.fleisch--; w.zutrauen++; w.scheu = 0; w.friss = 1.6; Ton.play('haut', w.pos); if (w.zutrauen < w.n) { UI.meldung(w.zutrauen === 1 ? 'Er frisst, bleibt aber wachsam' : 'Er fasst Vertrauen'); setTimeout(() => { if (this.wild === w && w.offen && !w.flug && w.zutrauen < w.n) this.ausweichen(w, true); }, 1700); } }, 1.3);
  },
  /* Fährte vom Spieler weg zum Tier */
  faehrte(art, x, z, texte) {
    for (const s of this.spuren) W.scene.remove(s.m); const O = TIERART[art].ort, n = texte.length; if (!this._pf) { const b = new Batch(), k = new THREE.SphereGeometry(1, 7, 5); for (const [px, pz] of [[-0.13, 0.5], [0.12, 0.2], [-0.12, -0.12], [0.13, -0.42]]) { b.add(k, 0x2e1c12, px, 0, pz, 0, 0, 0, 0.042, 0.01, 0.036); for (const [q, r] of [[-0.036, -0.036], [-0.013, -0.056], [0.013, -0.056], [0.036, -0.036]]) b.add(k, 0x2e1c12, px + q, 0, pz + r, 0, 0, 0, 0.013, 0.009, 0.019); } this._pf = b.geometry(); }
    this.spuren = texte.map((text, i) => { const f = (i + 1) / (n + 1), q = freiePos(lerp(x, O[0], f), lerp(z, O[1], f), 3), m = new THREE.Mesh(this._pf, M.mensch), N = W.normale(q.x, q.z); m.position.copy(q).addScaledVector(N, 0.02); m.quaternion.setFromUnitVectors(V3(0, 1, 0), N).multiply(QT().setFromAxisAngle(YA, Math.atan2(-(O[0] - x), -(O[1] - z)))); m.scale.setScalar(1.5); m.receiveShadow = true; W.scene.add(m); return { pos: q, m, text, da: false, offen: true }; });
  },
  naechsteSpur() { return this.spuren.find(s => !s.da); },

  /* ---------- Bausteine für Missionen ---------- */
  schrittSpur: (art, von, texte, dialog) => ({ text: () => `Folge der Spur (${BEGL.spuren.filter(s => s.da).length}/${texte.length})`, ziel: () => { const s = BEGL.naechsteSpur(); return s && s.pos; }, start() { if (dialog) UI.dialog(dialog); BEGL.faehrte(art, ORTE[von].x, ORTE[von].z, texte); }, fertig: () => !BEGL.naechsteSpur() }),
  schrittZaehmen: (art, n, dialog) => ({
    text: () => { const w = BEGL.wild; return !w ? '' : w.scheu > 0.55 ? 'Er wird unruhig, bleib geduckt stehen!' : `Gewinne sein Vertrauen (${w.zutrauen}/${n}): geduckt nähern (C), dann füttern`; }, ziel: () => BEGL.wild && BEGL.wild.pos,
    start() { if (dialog) UI.dialog(dialog); BEGL.stelle(art, n, true); P1.inv.fleisch = Math.max(P1.inv.fleisch || 0, n); }, immer() { const w = BEGL.wild; if (!w) BEGL.stelle(art, n, true); else if (w.zutrauen < n && !(P1.inv.fleisch > 0) && !(w.art === 'baer' && P1.inv.fisch > 0)) { P1.inv.fleisch = 1; UI.meldung('Ein letztes Stück Fleisch gefunden'); } },
    fertig: () => { const w = BEGL.wild; if (!w || w.zutrauen < n || w.friss > 0) return false; BEGL.zaehme(art); return true; }
  }),
  hinOrt: (text, art, r, L) => { const O = TIERART[art].ort; return { text, ziel: () => V3(O[0], W.hoehe(O[0], O[1]), O[1]), start() { if (L) UI.dialog(L); BEGL.stelle(art, 1); }, fertig: () => dist2d(P1.pos.x, P1.pos.z, O[0], O[1]) < r }; },
  /* erster Befehl zum Üben; was = Zähler in getan */
  schrittBefehl: (art, text, was, gruppe, stell) => ({ text: () => (BEGL.da && BEGL.da.tun === 'liegt' ? `Versorge ${TIERART[art].akk} mit Heilkraut oder einem Verband` : BEGL.da && BEGL.da.tun === 'ruht' ? nominativ(art) + ' ruht sich kurz aus' : text), ziel: () => { const g = G.gegner.find(g => g.gruppe === gruppe && !g.tot); return g && g.pos; }, start() { BEGL.zurueck(art); this.alt = BEGL.getan[was]; if (!lebt(gruppe)) stell(); }, /* es muss immer jemand da sein, an dem man üben kann */ immer() { if (BEGL.istFort(art)) BEGL.zurueck(art); if (!lebt(gruppe)) stell(); }, fertig() { return BEGL.getan[was] > this.alt; } }),

  /* ---------- Anzeigen ---------- */
  anzeige() { const b = this.da; if (!P1.mit) return ''; const n = TIERART[P1.mit].name; return !b ? '' : b.tun === 'ruht' ? `${n} ruht ${Math.ceil(b.t)} s` : b.tun === 'liegt' ? `${n} verletzt! ${Math.ceil(b.t)} s` : b.tun === 'heim' ? '' : b.wart ? n + ' wartet an Land' : P1.streich ? n + ' ♥' : b.tun !== 'folgt' ? n + { spaeht: ' späht', stoss: ' greift an', greift: ' greift an', holt: ' sucht', bringt: ' kommt' }[b.tun] : b.pause > 0 ? `${n} ${Math.ceil(b.pause)} s` : n + (b.froh > 0 ? ' ♥' : '') + (TOUCH.an ? ' bereit' : ' bereit (Y)'); },
  karten() {
    const L = Object.entries(TIERART).filter(([a, t]) => meiner(t, OPT.seite === 'indianer' ? 'indianer' : 'cowboy') && (a !== 'baer' || P1.zahm.baer || WELT.frei()));
    return `<div class="breit whinweis"><span>${TOUCH.an ? 'Der Pfoten-Knopf gibt deinem Begleiter einen Befehl' : 'Taste Y gibt deinem Begleiter einen Befehl'}: Ziele auf einen Gegner oder ein Tier, dann greift er an. Ein zweiter Befehl ruft ihn zurück. Streicheln macht ihn sofort wieder bereit, und eine Weile braucht er nur halb so lange Pausen, am Lagerfeuer am längsten: Bleib stehen und sieh ${OPT.seite === 'indianer' ? 'nach oben, am Feuer genügt es zu stehen' : 'ihn an'}, dann ${TOUCH.an ? 'tippe den Hinweis an' : 'drück E'}.</span></div>` + L.map(([a, t]) => { const hat = P1.zahm[a], mit = P1.mit === a, fort = hat && this.istFort(a), i = MISSIONEN.findIndex(m => m.zahm === a); return `<div class="karte ${hat ? 'geht' : ''}"><h3>${t.name}${mit ? ' <small>dabei</small>' : ''}</h3><p>${t.kurz}</p><ul>${t.kann.map(k => `<li>${k}</li>`).join('')}</ul>${fort ? `<div class="kosten"><span class="fehlt">Verletzt heimgelaufen: ${t.heim}. Hol ihn dort ab</span></div>` : hat ? '' : `<div class="kosten"><span class="fehlt">${i < 0 ? 'Lebt im Wald hinter Salzhafen' : `Zähmst du in Mission ${i + 1}: ${MISSIONEN[i].titel}`}</span></div>`}<button data-tier="${mit ? '' : a}" ${hat && !fort ? '' : 'disabled'}>${!hat ? 'Noch wild' : fort ? 'Nicht hier' : mit ? 'Ausruhen lassen' : 'Mitnehmen'}</button></div>`; }).join('');
  }
};
