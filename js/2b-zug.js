'use strict';
/* Bahnstrecke und fahrender Zug. Das Gleis liegt genau in Ost-West-Richtung,
   weil Hindernisse nur achsparallele Kästen sein können. Die Lok zeigt nach Westen (-x)
   und schiebt den Zug auf dem Rückweg. Bauteile (lokBau …) nutzt auch der stehende Waffenzug. */

const GLEIS = {
  z: 60, west: -28, ost: 282, portal: 277,
  /* Schienenhöhe: Stadt 4 m, Bahnhof 6 m */
  y(x) { return lerp(4, 6, smooth(60, 202, x)); },
  /* Gelände: ebene Trasse, dahinter der Tunnelberg */
  form(x, z, h, rauh) {
    if (x > this.west - 14 && x < this.ost) h = lerp(this.y(x), h, Math.max(smooth(3.6, 20, Math.abs(z - this.z)), smooth(this.west, this.west - 14, x)));
    const b = smooth(278, 291, x) * (1 - smooth(18, 46, Math.abs(z - 55))); return b > 0 ? Math.max(h, 6 + (17 + rauh * 10) * b) : h;
  },
  nah(x, z, r) { return x > this.west - 4 - r && x < this.ost + r && Math.abs(z - this.z) < 2.6 + r; }
};
/* Haltepunkte: x = Lage der Lok, mitte = Bahnsteig */
const HALTE = { stadt: { name: 'Rotfels', x: -10, mitte: 12.6 }, bahnhof: { name: 'Verladebahnhof', x: 217, mitte: 239.6 }, tunnel: { x: 300 } };
const FAHRPLAN = [['bahnhof', 22], ['stadt', 25], ['bahnhof', 18], ['tunnel', 25]];

/* ---------- Bauteile ---------- */
const _zy = (rO, rU, l, n = 20) => new THREE.CylinderGeometry(rO, rU, l, n), _lokF = { schw: 0x2a2826, rot: 0x7a2418, ms: 0xb8924a };
function radGeo(ziel, x, y, gz, r) { for (const s of [-0.8, 0.8]) { ziel(new THREE.TorusGeometry(r, 0.06, 6, 24), x, y, gz + s, 0); for (let i = 0; i < 5; i++) ziel(new THREE.CylinderGeometry(0.03, 0.03, r * 1.95, 5), x, y, gz + s, (i * Math.PI) / 5); } }
Ort.prototype.rad = function (x, r, gz) { radGeo((g, a, b, c, rz) => this.geo('metal', g, 0x6a2018, a, b, c, 0, 0, rz), x, r + 0.24, gz, r); };
Ort.prototype.stange = function (x, gz) { for (const s of [-1, 1]) this.box('metal', 3.4, 0.09, 0.07, 0x9a9488, x, 1.0, gz + s * 0.92); };
/* Loknase bei x - 4.6, Führerhaus bei x + 3.4 */
function lokBau(o, x, gz) {
  const { schw, rot, ms } = _lokF, zy = _zy, q = Math.PI / 2; 
  o.geo('metal', zy(0.78, 0.78, 5.2, 28), schw, x, 2.25, gz, 0, 0, q).geo('metal', zy(0.84, 0.84, 0.9, 28), 0x1c1a19, x - 2.9, 2.25, gz, 0, 0, q); for (const k of [-1.4, 0, 1.4]) o.geo('metal', new THREE.TorusGeometry(0.79, 0.03, 6, 30), ms, x + k, 2.25, gz, 0, q); o.geo('metal', lathe([[0.2, 0], [0.22, 0.8], [0.55, 1.5], [0.6, 1.62], [0.42, 1.75], [0.3, 1.75]], 24), schw, x - 2.8, 2.95, gz).geo('metal', lathe([[0.34, 0], [0.34, 0.45], [0.2, 0.66], [0, 0.7]], 20), ms, x - 0.6, 2.95, gz).geo('metal', lathe([[0.28, 0], [0.28, 0.35], [0, 0.6]], 18), schw, x + 0.9, 2.95, gz).box('metal', 0.5, 0.5, 0.45, schw, x - 3.2, 3.35, gz).geo('metal', zy(0.17, 0.17, 0.06), 0xf0e0a0, x - 3.47, 3.35, gz, 0, 0, q);
    o.box('metal', 7.6, 0.3, 1.5, rot, x + 0.6, 1.2, gz).box('wood', 2.0, 2.0, 2.3, rot, x + 3.4, 2.4, gz, { vert: true }).box('wood', 2.5, 0.12, 2.7, 0x1c1a19, x + 3.4, 3.95, gz); for (const s of [-0.95, 0.95]) for (const k of [-0.75, 0.75]) o.box('wood', 0.14, 0.7, 0.14, rot, x + 3.4 + k, 3.6, gz + s); for (let i = 0; i < 9; i++) { const s = (i - 4) / 4; o.box('metal', 1.3, 0.07, 0.07, rot, x - 4.05 + Math.abs(s) * 0.35, 0.62, gz + s * 0.95, { rz: 0.62, ry: -s * 0.3 }); } o.rad(x - 2.4, 0.42, gz); o.rad(x - 1.2, 0.42, gz); o.rad(x + 0.6, 0.78, gz); o.rad(x + 2.5, 0.78, gz); for (const s of [-1, 1]) o.box('metal', 1.0, 0.42, 0.4, schw, x - 2.0, 0.98, gz + s * 0.85); o.col(8.2, 3.2, 2.2, x + 0.3, 1.6, gz, 'stein');  o.stange(x + 0.5, gz);
}
function tenderBau(o, x, gz) { const { schw, rot, ms } = _lokF, zy = _zy, q = Math.PI / 2; o.box('metal', 4.2, 1.5, 2.1, schw, x, 1.95, gz, { solid: true }).box('metal', 4.3, 0.12, 2.2, rot, x, 1.15, gz); for (let i = 0; i < 26; i++) o.geo('rock', steinGeo(i % 5, 0), 0x1a1614, x + ((i * 7) % 11 - 5) * 0.34, 2.72 + (i % 3) * 0.08, gz + ((i * 5) % 7 - 3) * 0.24, i, i, 0, 0.26); o.rad(x - 1.3, 0.42, gz); o.rad(x + 1.3, 0.42, gz);  }
function wagenBau(o, x, gz, col, off) {  o.box('wood', 7.4, 0.25, 2.3, 0x4a3626, x, 1.1, gz, { solid: true }); for (const k of [-2.6, 2.6]) o.rad(x + k, 0.42, gz); if (off) { for (const s of [-1.1, 1.1]) o.box('wood', 7.4, 0.55, 0.08, 0x7a5c40, x, 1.5, gz + s); return; } o.box('wood', 7.4, 2.5, 2.3, col, x, 2.45, gz, { vert: true, solid: true }).box('wood', 7.7, 0.14, 2.6, 0x3a322c, x, 3.78, gz); for (const s of [-1, 1]) { o.box('wood', 1.9, 2.1, 0.08, 0x5a3422, x, 2.35, gz + s * 1.19, { vert: true }).box('metal', 7.4, 0.08, 0.05, 0x2a2826, x, 3.5, gz + s * 1.2); for (const k of [-3.6, 3.6]) o.box('wood', 0.14, 2.5, 0.08, 0x3a2a20, x + k, 2.45, gz + s * 1.18); }  }

/* Wie Ort, aber um den Nullpunkt gebaut; Kollisionen und Räder werden gesammelt statt fest eingetragen */
class ZugTeil extends Ort {
  constructor(ab, lang) { super(0, 0); this.o.set(0, 0, 0); this.at(0, 0, 0); Object.assign(this, { ab, lang, cols: [], raeder: [], stangen: [] }); }
  col(w, h, d, x, y, z, mat = 'holz') { const c = { t: 'b', rx0: x - w / 2, rx1: x + w / 2, ry0: y - h / 2, ry1: y + h / 2, z0: GLEIS.z + z - d / 2, z1: GLEIS.z + z + d / 2, x0: 0, x1: 0, y0: 0, y1: 0, mat, i0: 1, i1: 0 }; this.cols.push(c); return c; }
  deckung() {}
  rad(x, r) { this.raeder.push([x, r]); }
  stange(x) { this.stangen.push(x); }
  fertig() {
    const g = (this.g = super.fertig()); this.drehen = this.raeder.map(([x, r]) => { const b = new Batch(); radGeo((q, a, y, c, rz) => b.add(q, 0x6a2018, a, y, c, 0, 0, rz), 0, 0, 0, r); const m = b.mesh(M.metal, false); m.position.set(x, r + 0.24, 0); m.userData.r = r; g.add(m); return m; });
    this.kurbel = this.stangen.map(x => { const b = new Batch(); for (const s of [-1, 1]) b.box(2.3, 0.09, 0.07, 0x9a9488, 0, 0, s * 0.92); const m = b.mesh(M.metal, false); m.userData.x = x + 0.05; g.add(m); return m; }); return this;
  }
}

/* Platz des Tresors im Güterwagen (nur beim Zugüberfall da) */
const TRESOR = { wagen: 3, x: -1.75, z: -0.64 };

const Zug = {
  x: 300, v: 0, plan: 0, halt: 6, teile: [], tempo: 10, weg: 0, puste: 0, pfiffT: 0,
  init() {
    const T = (ab, lang, fn) => { const o = new ZugTeil(ab, lang); fn(o); this.teile.push(o.fertig()); }, boden = o => { o.box('wood', 7.4, 0.25, 2.3, 0x4a3626, 0, 1.1, 0, { solid: true }); for (const k of [-2.6, 2.6]) o.rad(k, 0.42); }, steg = (o, x, l) => o.box('metal', l, 0.1, 1.2, 0x3a3632, x, 1.17, 0, { solid: true });
    const bord = (o, h = 0.5) => { for (const s of [-1.1, 1.1]) for (const k of [-2.45, 2.45]) o.box('wood', 2.5, h, 0.08, 0x7a5c40, k, 1.22 + h / 2, s); };
    T(0, 8.4, o => lokBau(o, 0, 0)); T(7.4, 4.3, o => { tenderBau(o, 0, 0); steg(o, 2.8, 1.4); });
    /* Flachwagen: über die gestapelten Kisten geht es aufs Dach */
    T(14.6, 7.4, o => { boden(o); bord(o); o.kiste(3.25, -0.75, 0.8, 1.225); o.kiste(3.25, -0.75, 0.8, 2.025); o.kiste(2.35, -0.75, 0.75, 1.225); o.kiste(-2.6, 0.6, 0.85, 1.225); o.kiste(-2.7, -0.6, 0.7, 1.225); steg(o, 4, 0.7); });
    /* Güterwagen: Schiebetüren offen, vorne und hinten ein Durchgang */
    T(22.6, 7.4, o => { const c = 0x8a3a26, w = 2.5, y = 2.46; boden(o);
      for (const s of [-1, 1]) { for (const k of [-2.45, 2.45]) o.box('wood', w, 2.48, 0.09, c, k, y, s * 1.11, { vert: true, solid: true }); o.box('wood', 2.4, 0.3, 0.09, c, 0, 3.55, s * 1.11); o.box('wood', 2, 2.1, 0.07, 0x5a3422, 2.3, 2.35, s * 1.2, { vert: true }).box('metal', 7.4, 0.08, 0.05, 0x2a2826, 0, 3.5, s * 1.23);
        for (const q of [-1, 1]) o.box('wood', 0.09, 2.48, 0.62, c, s * 3.65, y, q * 0.84, { vert: true, solid: true }); o.box('wood', 0.09, 0.3, 1.1, c, s * 3.65, 3.55, 0); for (const k of [-3.66, 3.66]) o.box('wood', 0.14, 2.5, 0.08, 0x3a2a20, k, 2.45, s * 1.18); }
      o.box('wood', 7.7, 0.14, 2.6, 0x3a322c, 0, 3.78, 0, { solid: true }); o.kiste(-3, -0.71, 0.7, 1.225); o.kiste(3, 0.6, 0.7, 1.225); steg(o, 4, 0.7); this.tresorCol = o.col(0.8, 0.9, 0.7, TRESOR.x, 1.675, TRESOR.z, 'stein'); });
    T(30.6, 7.4, o => { boden(o); bord(o); o.kiste(-1.2, 0.55, 0.9, 1.225); o.kiste(1.3, -0.6, 0.8, 1.225); o.kiste(2.9, 0.6, 0.75, 1.225); o.box('wood', 0.1, 0.9, 2.2, 0x7a5c40, 3.62, 1.67, 0, { solid: true }); });
    this.tresorBau(); this.neu();
  },
  neu() { Object.assign(this, { x: HALTE.tunnel.x, v: 0, plan: 0, halt: 6, faehrt: false, pfiffT: 0 }); P1.zug = false; this.stelle(); },
  tresorBau() {
    const g = (this.tresor = new THREE.Group()), h = new Batch(), t = new Batch(), s = new Batch(), T = (this.tresorTuer = new THREE.Group()), c = 0x8a9298, ms = 0xf0c868;
    for (const x of [-0.37, 0.37]) h.box(0.06, 0.9, 0.7, c, x, 0.45, 0); for (const y of [0.03, 0.45, 0.87]) h.box(0.72, y === 0.45 ? 0.03 : 0.06, 0.68, c, 0, y, 0); h.box(0.72, 0.86, 0.05, c, 0, 0.45, -0.32);
    t.box(0.74, 0.84, 0.06, 0xa0a8ac, 0.37, 0, 0); t.add(new THREE.TorusGeometry(0.1, 0.018, 8, 22), ms, 0.4, 0.04, 0.05); for (let i = 0; i < 3; i++) t.add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), ms, 0.4, 0.04, 0.05, 0, 0, (i * Math.PI) / 3); for (const y of [-0.3, 0.3]) t.box(0.68, 0.03, 0.02, ms, 0.37, y, 0.035);
    for (const [x, y] of [[-0.18, 0.06], [0.1, 0.06], [-0.05, 0.47], [0.2, 0.47]]) s.add(lathe([[0, 0], [0.11, 0.02], [0.13, 0.12], [0.05, 0.22], [0.07, 0.27], [0, 0.27]], 12), 0xc2a878, x, y, 0.02);
    this.tresorGeld = s.mesh(M.wood); T.add(t.mesh(M.metal)); T.position.set(-0.37, 0.45, 0.35); g.add(h.mesh(M.metal), T, this.tresorGeld); g.position.set(TRESOR.x, 1.225, TRESOR.z); this.teile[TRESOR.wagen].g.add(g); this.tresorAn(false);
  },
  tresorAn(an) { this.tresor.visible = an; this.tresorCol.off = !an; this.tresorGeld.visible = true; this.tresorTuer.rotation.y = 0; },
  tresorPos() { const x = this.x + this.teile[TRESOR.wagen].ab + TRESOR.x; return V3(x, GLEIS.y(x) + 1.3, GLEIS.z + TRESOR.z); },
  /* Wachen an Bord: g.bord = { x: Platz ab Lok, a, b: Laufstrecke, z: Spur, h: Höhe über dem Gleis }. Im Tunnel hängen sie fest am Zug, weil dort der Berg über ihnen liegt. */
  halte(g, dt) {
    const B = g.bord, x = this.x + B.x; if (x < 262) { B.x = g.pos.x - this.x; return false; }
    g.pos.set(x, GLEIS.y(x) + B.h, GLEIS.z + B.z); g.v.set(0, 0, 0); g.zust = 'wache'; g.wach = 0; g.sieht = g.duck = false; g.pose(dt, 0, 0); g.mensch.root.visible = x < 276 && g.pos.distanceTo(P1.pos) < 250; return true;
  },
  /* Aufspringen vom Pferd oder aus dem Lauf: Aktion für Taste E, sobald man nah genug und ähnlich schnell ist */
  sprung() {
    const p = P1.pos, h = P1.pferd, q = p.z - GLEIS.z, r = p.x - this.x, s = q < 0 ? -1 : 1; if (Math.abs(q) < 1.2 || Math.abs(q) > (h ? 3.8 : 2.7) || r < 9 || r > 36 || p.x > 256 || this.drauf(p) || Math.abs(p.y - GLEIS.y(p.x)) > 2) return null;
    if (Math.abs((h ? h.richtung().x * h.v : P1.vel.x) - this.v) > (h ? 6 : 4.5)) return null;
    let best = null, bd = 4; for (const [a, b] of [[11.6, 17.6], [21.8, 23.4], [27.6, 33.4]]) for (let e = a; e <= b; e += 0.3) { const k = Math.abs(e - r), x = this.x + e; if (k < bd && !W.schieben(V3(x, GLEIS.y(x) + 1.23, GLEIS.z + s * 0.55), 0.36)) { bd = k; best = e; } }
    if (best === null) return null;
    return { d: Math.abs(q), text: Math.abs(this.v) > 1 ? 'Auf den Zug springen' : 'Auf den Zug steigen', dauer: 0, fn: () => { if (h) { P1.pferd = null; h.reiter = null; } const x = this.x + best; P1.pos.set(x, GLEIS.y(x) + 1.45, GLEIS.z + s * 0.55); P1.vel.set(0, 0, 0); P1.vy = 1.2; P1.luft = true; P1.zug = true; P1.duck = false; Ton.play('schritt'); } };
  },
  /* Reisen: Fahrkarte an der Tafel am Bahnsteig, dann Abblenden und Ankunft im anderen Bahnhof samt Pferd */
  fahrkarte() {
    if (G.art === 'wellen') return null; for (const k of ['stadt', 'bahnhof']) { const d = dist2d(P1.pos.x, P1.pos.z, HALTE[k].mitte - 5, GLEIS.z + 3), n = k === 'stadt' ? 'bahnhof' : 'stadt'; if (d < (P1.pferd ? 5.5 : 2.8) && Math.abs(P1.pos.y - GLEIS.y(HALTE[k].mitte)) < 3) return { d, text: `Mit dem Zug ${n === 'stadt' ? 'nach' : 'zum'} ${HALTE[n].name} reisen (2 $)`, dauer: 0.5, fn: () => { const s = this.reiseSperre(n); s ? UI.meldung(s) : this.reise(n); } }; } return null;
  },
  reiseSperre(n) { const B = ORTE.bahnhof; return Auftrag.akt || Auftrag.warte ? 'Erst den laufenden Auftrag beenden' : G.gegner.some(g => !g.tot && g.zust === 'kampf') ? 'Erst die Banditen abschütteln' : G.gegner.some(g => !g.tot && dist2d(g.pos.x, g.pos.z, B.x, B.z) < 85) ? 'Banditen am Verladebahnhof: Der Zug fährt nicht' : P1.geld < 2 ? 'Die Fahrkarte kostet 2 $' : ''; },
  reise(n) {
    const H = HALTE[n]; Auftrag.warte = true; this.pfiffT = 0; this.pfiff(); UI.blende(() => {
      Auftrag.warte = false; if (P1.hp <= 0 || G.modus === 'menu' || Auftrag.akt) return; P1.geld -= 2; const h = P1.pferd || (P1.eigen && !P1.eigen.tot && P1.eigen.pos.distanceTo(P1.pos) < 90 ? P1.eigen : null); if (P1.pferd) P1.absitzen(); Object.assign(this, { x: H.x, v: 0, faehrt: false, halt: 25, plan: n === 'stadt' ? 2 : 3 }); this.stelle();
      const x = H.mitte - 2, z = GLEIS.z + 3; P1.pos.set(x, W.boden(x, z, GLEIS.y(x) + 1.2), z); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = false; P1.yaw = Math.PI; P1.pitch = 0; const neben = (p, dx) => { p.set(H.mitte + dx, 0, GLEIS.z + 7); W.schieben(p, 0.7); p.y = W.boden(p.x, p.z, W.hoehe(p.x, p.z) + 0.4); }; if (h) { neben(h.pos, -16); h.v = 0; h.ruf = false; h.scheu = 0; } if (BEGL.da) neben(BEGL.da.pos, -14.5);
      W.zeit = (W.zeit + 0.75) % 24; Ton.play('bremse', this.lokPos()); UI.gross(H.name, 'Angekommen'); Mission.speichern(Mission.pause > 0);
    });
  },
  /* Wagen und ihre Kollisionen an die aktuelle Stelle setzen */
  stelle() {
    for (const o of this.teile) {
      const x = this.x + o.ab, y = GLEIS.y(x); o.y = y; o.g.visible = x - o.lang / 2 < GLEIS.portal + 3; o.g.position.set(x, y, GLEIS.z); o.g.rotation.z = Math.atan2(GLEIS.y(x + 3) - GLEIS.y(x - 3), 6);
      for (const m of o.drehen) m.rotation.z = -this.weg / m.userData.r; for (const m of o.kurbel) m.position.set(m.userData.x, 1.02 + Math.sin(-this.weg / 0.78) * 0.34, 0), (m.position.x += Math.cos(-this.weg / 0.78) * 0.34);
      for (const c of o.cols) {
        c.x0 = x + c.rx0; c.x1 = x + c.rx1; c.y0 = y + c.ry0; c.y1 = y + c.ry1; const i0 = Math.floor(c.x0 / 16), i1 = Math.floor(c.x1 / 16); if (i0 === c.i0 && i1 === c.i1) continue;
        const k0 = Math.floor(c.z0 / 16), k1 = Math.floor(c.z1 / 16), je = (a, b, fn) => { for (let i = a; i <= b; i++) for (let k = k0; k <= k1; k++) fn(i * 1000 + k); };
        je(c.i0, c.i1, q => { const L = W.grid.get(q); L.splice(L.indexOf(c), 1); }); je(i0, i1, q => { if (!W.grid.has(q)) W.grid.set(q, []); W.grid.get(q).push(c); }); c.i0 = i0; c.i1 = i1;
      }
    }
  },
  /* Steht oder springt etwas auf dem Zug? */
  drauf(p) { return p.x > this.x - 4.6 && p.x < this.x + 34.6 && Math.abs(p.z - GLEIS.z) < 1.4 && p.y > GLEIS.y(p.x) + 0.95 && p.y < GLEIS.y(p.x) + 7; },
  steig(x) { return Object.values(HALTE).some(h => h.mitte !== undefined && Math.abs(x - h.mitte) < 14); },
  /* Alles, was mitfahren oder überfahren werden kann; Reiter hängen an ihrem Pferd */
  alle(fn) { if (!P1.pferd) fn(P1); for (const h of G.pferde) fn(h); if (NETZ.folgt) return; /* Gegner und Tiere rechnet der Gastgeber */ for (const g of [...G.gegner]) if (!g.pferd) fn(g); for (const f of G.freunde) fn(f); for (const t of G.tiere) fn(t); },
  abfahrtFrei() { const B = ORTE.bahnhof; return G.art !== 'wellen' && !G.gegner.some(g => !g.tot && !g.bord && dist2d(g.pos.x, g.pos.z, B.x, B.z) < 85); },
  lokPos() { return V3(this.x, GLEIS.y(this.x) + 2, GLEIS.z); },
  update(dt) {
    const [ort, warte] = FAHRPLAN[this.plan], H = HALTE[ort]; this.pfiffT -= dt;
    if (!this.faehrt) {
      this.v = 0; this.halt -= dt; if (this.halt <= 0) { if (this.x > 290 && !this.abfahrtFrei()) this.halt = 3; else { this.faehrt = true; if (this.x < 290) this.pfiff(); } }
    } else {
      const d = H.x - this.x, r = Math.sign(d), soll = Math.min(this.tempo, Math.sqrt(2 * 1.3 * Math.abs(d)) + 0.05) * r; this.v = this.v * r < soll * r ? Math.min(soll * r, this.v * r + 1.4 * dt) * r : soll;
      if (Math.abs(d) <= Math.abs(this.v * dt) + 0.01) { this.fahre(d); this.v = 0; this.faehrt = false; this.halt = warte; this.plan = (this.plan + 1) % FAHRPLAN.length; const n = HALTE[FAHRPLAN[this.plan][0]]; if (H.name) { Ton.play('bremse', this.lokPos()); if (this.nah(55)) UI.meldung(n.name ? `Der Zug nach ${n.name} fährt in ${warte} Sekunden ab` : 'Endstation: Der Zug fährt gleich in den Tunnel zurück'); } }
      else this.fahre(this.v * dt);
    }
    this.dampf(dt);
  },
  nah(r) { return dist2d(P1.pos.x, P1.pos.z, clamp(P1.pos.x, this.x, this.x + 34), GLEIS.z) < r; },
  pfiff() { if (this.pfiffT > 0) return; this.pfiffT = 5; Ton.play('pfeife', this.lokPos()); },
  fahre(dx) {
    const v = this.v; this.weg += dx; const mit = [], vor = []; this.alle(e => { if (this.drauf(e.pos)) mit.push(e); else if (Math.abs(v) > 0.5 && !e.tot) vor.push(e); });
    /* Lose Sachen an Bord: Dynamit, Messer, steckende Pfeile, Beutekisten, Flammen */
    const lose = []; for (const w of G.wuerfe) if ((w.art !== 'pfeil' || w.liegt) && this.drauf(w.pos)) lose.push([w.pos, () => {}]); for (const k of KISTEN) if (this.drauf(k.pos)) lose.push([k.pos, p => k.g.position.copy(p)]); for (const b of G.braende) if (this.drauf(b.pos.clone().setY(b.pos.y + 0.1))) lose.push([b.pos, () => { for (const m of b.m) m.position.x += dx; }]);
    this.x += dx; this.stelle();
    /* Mitfahren; Schwung bleibt beim Abspringen erhalten */
    for (const e of mit) { const y = GLEIS.y(e.pos.x); e.pos.x += dx; e.pos.y += GLEIS.y(e.pos.x) - y; if (e.heim && e !== P1) e.heim.x += dx; if (v > 0 && e.pos.x > 264 && !(e.bord && !e.tot)) { e.pos.x = 263; e.pos.z = GLEIS.z + 2.8; if (e === P1 || e === P1.pferd) UI.meldung('Vor dem Tunnel springst du ab'); } }
    for (const [p, fn] of lose) { const y = GLEIS.y(p.x); p.x += dx; p.y += GLEIS.y(p.x) - y; if (v > 0 && p.x > 264) { p.x = 263; p.z = GLEIS.z + 2.8; p.y = W.hoehe(p.x, p.z); } fn(p); }
    const da = !P1.pferd && mit.includes(P1) && this.drauf(P1.pos); if (da !== !!P1.zug) { if (!P1.pferd) P1.vel.x += da ? -v : v; P1.zug = da; }
    for (const e of vor) this.ramme(e, v);
    /* Warnpfiff, wenn jemand auf dem Gleis steht */
    const q = P1.pos, a = v < 0 ? this.x - 4.6 - q.x : q.x - this.x - 34.6; if (Math.abs(v) > 3 && Math.abs(q.z - GLEIS.z) < 3 && a > 0 && a < 60) this.pfiff();
  },
  ramme(e, v) {
    const p = e.pos, y = GLEIS.y(p.x), t = Math.abs(v), r = G.pferde.includes(e) ? 0.6 : 0.3; if (Math.abs(p.z - GLEIS.z) > 1.15 + r || p.x < this.x - 4.6 - r || p.x > this.x + 34.4 + r || p.y > y + 0.95) return;
    const s = p.z < GLEIS.z || this.steig(p.x) ? -1 : 1, dir = V3(Math.sign(v), 0, s).normalize(); p.z = GLEIS.z + s * (1.3 + r);
    if (e === P1) { if (t > 3) { P1.vel.set(v * 0.6, 0, s * 6); P1.vy = 3.5; P1.luft = true; Ton.play('treffer'); P1.schaden(t * 6, V3(p.x - v, p.y, GLEIS.z)); } }
    else if (G.pferde.includes(e)) { e.v = 0; if (t > 3) { if (e === P1.pferd) P1.schaden(t * 3, V3(p.x - v, p.y, GLEIS.z)); else if (!e.reiter) e.scheu = 3; } }
    else if (t > 3 && !e.freund && !e.boss) e.schaden(t * 30, dir, {});
  },
  dampf(dt) {
    const x = this.x, y = GLEIS.y(x); if (x > 272 || dist2d(x, GLEIS.z, P1.pos.x, P1.pos.z) > 230) return; const t = Math.abs(this.v), zieht = this.faehrt && t < this.tempo - 0.2;
    if (Math.random() < dt * (t > 0.3 ? (TOUCH.an ? 9 : 16) : 4)) FX.p(V3(x - 2.8, y + 4.75, GLEIS.z), V3(this.v * 0.35 + rand(-0.3, 0.3), rand(2, 3.4) + t * 0.12, rand(-0.3, 0.3)), zieht ? 0x4a4642 : 0x77716b, 0.9, 3.6, { w: 1.1, a: 0.36, z: 0.2 });
    if (t > 0.3) { this.puste += t * dt; if (this.puste > 2.45) { this.puste = 0; Ton.play('dampf', this.lokPos()); } }
  },
  /* Punkt auf Übersichts- und Eckkarte */
  punkt(g, f, s) { if (this.x > 280) return; const [x, y] = f(this.x + 15, GLEIS.z); g.fillStyle = '#f0e0b8'; g.fillRect(x - s * 1.5, y - s * 0.8, s * 3, s * 1.6); g.fillStyle = '#7a2418'; g.fillRect(x - s * 1.2, y - s * 0.5, s * 2.4, s); }
};

/* ---------- Strecke ---------- */
function baueStrecke() {
  const Z = GLEIS.z, neig = x => Math.atan2(GLEIS.y(x + 2) - GLEIS.y(x - 2), 4);
  for (let a = GLEIS.west; a < GLEIS.ost; a += 62) { const o = new Ort(a, Z), y0 = o.o.y, e = Math.min(GLEIS.ost, a + 62);
    for (let x = a; x < e; x += 1) o.box('wood', 0.24, 0.14, 2.4, 0x55402e, x - a, GLEIS.y(x) - y0 + 0.07, 0);
    for (let x = a; x < e; x += 4) { const l = Math.min(4, e - x), m = x + l / 2, h = GLEIS.y(m) - y0, rz = neig(m); o.box('rock', l + 0.02, 0.2, 3, 0x9a8468, m - a, h - 0.04, 0, { rz, vary: 0.05 }); for (const s of [-0.72, 0.72]) o.box('metal', l + 0.03, 0.12, 0.08, 0x8a8078, m - a, h + 0.2, s, { rz }); }
    o.fertig(); }
  /* Prellbock und Bohlenübergang am Weg zum Fluss */
  let o = new Ort(GLEIS.west, Z); o.box('wood', 0.5, 1.3, 2.6, 0x6a4a30, 0, 0.75, 0, { solid: true }); for (const s of [-0.9, 0.9]) o.box('wood', 2, 0.25, 0.25, 0x6a4a30, -0.9, 0.6, s, { rz: 0.6 }); o.fertig();
  o = new Ort(43.5, Z); for (let i = 0; i < 40; i++) o.box('wood', 0.3, 0.1, 1.24, 0x8a6a48, -6.2 + i * 0.32, 0.2, 0).box('wood', 0.3, 0.1, 0.7, 0x8a6a48, -6.2 + i * 0.32, 0.18, 1.2).box('wood', 0.3, 0.1, 0.7, 0x8a6a48, -6.2 + i * 0.32, 0.18, -1.2);
  for (const [x, z, r] of [[-8, -4, Math.PI], [8, 4, 0]]) { o.at(x, z, r); o.box('wood', 0.16, 2.6, 0.16, 0x7a5c40, 0, 1.3, 0); o.box('wood', 2.1, 0.6, 0.06, 0x3a2618, 0, 2.3, 0.09); o.schild('ACHTUNG ZUG', 2, 0.5, 0, 2.3, 0.13); } o.fertig();
  /* Bahnsteige: 70 cm hoch, davor eine Stufe */
  const steig = (h, tief) => { o = new Ort(h.mitte, Z); o.box('wood', 25, 0.7, tief, 0x94744e, 0, 0.35, 1.5 + tief / 2, { solid: true, vert: true }).box('wood', 25.2, 0.08, 0.2, 0xc9ae80, 0, 0.68, 1.6); for (const s of [-1, 1]) o.box('wood', 0.7, 0.35, tief, 0x7a5c40, s * 12.85, 0.175, 1.5 + tief / 2, { solid: true });
    for (const x of [-10, 10]) { o.box('wood', 0.14, 2.6, 0.14, 0x5a4230, x, 2, 1.2 + tief); o.laterne(x, 3.1, 1 + tief); } o.at(-5, 1.25 + tief, Math.PI); for (const s of [-0.9, 0.9]) o.box('wood', 0.1, 1.7, 0.1, 0x5a4230, s, 1.5, 0); o.box('wood', 2.1, 0.75, 0.08, 0x3a2618, 0, 2.1, 0.04); o.schild('FAHRKARTEN', 1.9, 0.6, 0, 2.1, 0.1); o.at(5, 1.25 + tief, Math.PI); for (const s of [-0.9, 0.9]) o.box('wood', 0.1, 1.7, 0.1, 0x5a4230, s, 1.5, 0); o.box('wood', 2.1, 0.75, 0.08, 0x24424c, 0, 2.1, 0.04); o.schild('ZUR KÜSTE', 1.9, 0.6, 0, 2.1, 0.1, '#1f3c46'); /* Fahrkarte: WELT.karte */ o.at(0, 0, 0); return o; };
  steig(HALTE.bahnhof, 2.6); o.box('wood', 24, 0.35, 0.6, 0x7a5c40, 0, 0.175, 4.4, { solid: true }); for (const s of [-1.6, 1.6]) o.box('wood', 0.14, 2.9, 0.14, 0x5a4230, s, 2.1, 3.9); o.at(0, 3.9, Math.PI); o.box('wood', 3.6, 0.8, 0.08, 0x3a2618, 0, 3, 0.05); o.schild('NACH ROTFELS', 3.4, 0.7, 0, 3, 0.1); o.at(0, 0, 0); o.kiste(8, 3.3, 0.8, 0.7); o.fertig();
  steig(HALTE.stadt, 3); for (const x of [-9, 9]) o.box('wood', 5.5, 0.35, 0.6, 0x7a5c40, x, 0.175, 4.8, { solid: true }); o.kiste(7.5, 3.7, 0.8, 0.7); o.at(0, 10.2, Math.PI).haus('ROTFELS', 11, 6, 4.2, 0x8a5a40); o.fertig();
  /* Tunnelmund: die Lok taucht durch die schwarze Fläche in den Berg */
  o = new Ort(240, Z); const F = [0xa5664a, 0xb07a58]; o.box('rock', 11, 8, 6, 0x8f5a42, 35, 2.6, 4.9, { solid: true, cm: 'stein' }).box('rock', 11, 8, 1.4, 0x8f5a42, 35, 2.6, -2.5, { solid: true, cm: 'stein' }).box('rock', 11, 3.4, 6.6, 0x7a4c3a, 35, 6.9, 0.2, { solid: true, cm: 'stein' });
  for (let i = 0; i < 4; i++) o.geo('rock', steinGeo(i + 3, 2), pick(F), 30.8 + i * 2.6, 1.6 + (i % 2) * 2, 5.4 + (i % 2), i, i, 0, 3).geo('rock', steinGeo(i + 1, 2), pick(F), 31.4 + i * 2.6, 8.2, i % 2 ? 1.6 : -1.2, i, i, 0, 2.6);
  for (const s of [-1.72, 1.72]) o.box('wood', 0.4, 5.1, 0.4, 0x6a4a30, 29.4, 2.55, s); o.box('wood', 0.45, 0.45, 4.4, 0x6a4a30, 29.4, 5.25, 0); o.col(1, 6, 4, GLEIS.portal - 240 + 0.6, 3, 0, 'stein'); o.fertig();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), M.schwarz); m.position.set(GLEIS.portal, 8.6, Z); m.rotation.y = -Math.PI / 2; W.scene.add(m);
  Zug.init();
}
/* Schienen auf der Karte */
function streckeKarte(g) { const y = (GLEIS.z + HALF) / CELL, a = (GLEIS.west + HALF) / CELL, b = (GLEIS.portal + HALF) / CELL; g.fillStyle = '#4a2c1c'; g.fillRect(a, y - 0.35, b - a, 0.7); for (let x = a; x < b; x += 2.4) g.fillRect(x, y - 1.1, 0.7, 2.2); }
