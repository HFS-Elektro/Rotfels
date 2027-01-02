'use strict';
/* Die drei Minen in den Bergen (Eingänge in 2d-berge.js) und die Schatzkarten.
   Eine Mine ist eine eigene Welt bei y = 300 und läuft über PORTAL (rein, raus, nochmal), steht aber nicht in PORTALE: kein Summen, kein Level.
   Ihr Grundriss ist eine Karte aus Zeichen, ein Feld ist C Meter groß: # Fels, . Stollen (niedrig), o Raum (hoch). Norden (-z) ist oben.
   Plätze immer als [Spalte, Reihe], auch mit Bruchteilen; ganze Zahlen sind die Feldmitte.
   eng = Gänge: Schall trägt weniger weit, Jetpack und Drohne ruhen, Gegner suchen ihren Weg über die Felder (MINE.lenk). Nur allein, nicht in der Runde. */
class Stollen {
  constructor(d) { Object.assign(this, { C: 3, g: null, cols: [], cover: [], lampen: [], tore: {}, nebel: [14, 95], weit: 0 }, d); this.b = this.karte_[0].length; this.t = this.karte_.length; }
  feld(c, r) { const z = this.karte_[r]; return (z && z[c]) || '#'; }
  p(c, r, y = 0) { return V3(this.o[0] + (c + 0.5) * this.C, this.o[1] + y, this.o[2] + (r + 0.5) * this.C); }
  zelle(p) { return [Math.floor((p.x - this.o[0]) / this.C), Math.floor((p.z - this.o[2]) / this.C)]; }
  hoch(c, r) { return this.feld(c, r) === 'o' ? 5.4 : 3.1; }
  kasten(mat, w, h, d, f, x, y, z, fest = true, o = {}) { (this.B[mat] || (this.B[mat] = new Batch())).box(w, h, d, f, x, y, z, { scale: mat === 'rock' ? 0.14 : 0.6, ...o }); if (fest) this.col(w, h, d, x, y, z, mat === 'rock' ? 'stein' : 'holz'); }
  col(w, h, d, x, y, z, mat = 'stein') { const [a, b, e] = this.o, c = W.addCol({ t: 'b', x0: a + x - w / 2, x1: a + x + w / 2, y0: b + y - h / 2, y1: b + y + h / 2, z0: e + z - d / 2, z1: e + z + d / 2, mat, off: true }); this.cols.push(c); return c; }
  /* Platz im Modell (ohne o) */
  m(c, r) { return [(c + 0.5) * this.C, (r + 0.5) * this.C]; }
  baue() {
    const C = this.C, F = this.fels || [0xa58a78, 0x9a7f6e, 0x8e7566], r = seeded(this.k.length * 77); this.g = new THREE.Group(); this.g.position.set(...this.o); this.B = {}; W.scene.add(this.g);
    const offen = (c, q) => this.feld(c, q) !== '#', lauf = (q, ok, fn) => { for (let c = 0; c < this.b; c++) if (ok(c, q)) { const a = c, k = this.hoch(c, q); while (c + 1 < this.b && ok(c + 1, q) && this.hoch(c + 1, q) === k) c++; fn(a, c, k); } };
    for (let q = 0; q < this.t; q++) {
      const z = (q + 0.5) * C; lauf(q, (c, y) => !offen(c, y) && [-1, 0, 1].some(i => [-1, 0, 1].some(k => offen(c + i, y + k))), (a, e) => this.kasten('rock', (e - a + 1) * C, 6, C, pick(F), ((a + e + 1) / 2) * C, 2.9, z));
      lauf(q, offen, (a, e, h) => { const w = (e - a + 1) * C, x = ((a + e + 1) / 2) * C; this.kasten('rock', w, 0.6, C, this.grund || 0x8e7460, x, -0.3, z, true, { vary: 0.03 }); this.kasten('rock', w, 6.2 - h, C, this.fels ? F[2] : 0x84705f, x, h + (6.2 - h) / 2, z, true); });
    }
    /* Felsnasen an Wänden und Decken, nur zum Ansehen */
    for (let q = 0; q < this.t; q++) for (let c = 0; c < this.b; c++) if (offen(c, q)) {
      const [x, z] = this.m(c, q), h = this.hoch(c, q); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!offen(c + i, q + k)) for (let y = 0.5; y < h + 0.4; y += 1.45) for (const l of [-0.8, 0.8]) { /* flache, breite Buckel, die ineinanderlaufen */ const s = 1.25 + r() * 0.6, t = (h > 4 ? 0.62 : 0.5) + r() * 0.24, L_ = l + (r() - 0.5) * 0.5; this.B.rock.add(steinGeo(Math.floor(r() * 9), TOUCH.an ? 1 : 2), pick(F), x + i * (C / 2 + 0.34) + k * L_, y + r() * 0.5, z + k * (C / 2 + 0.34) + i * L_, 0, r() < 0.5 ? Math.PI : 0, 0, i ? t : s, s * 0.9, k ? t : s); }
      if (r() < 0.7) this.B.rock.add(steinGeo(Math.floor(r() * 9), 1), pick(F), x + (r() - 0.5) * 2, h + 0.3, z + (r() - 0.5) * 2, Math.PI, r() * 6, 0, 1.5 + r() * 0.6, 0.5 + r() * 0.3, 1.5 + r() * 0.5);
      if (this.feld(c, q) === '.' && (c + q) % 2 === 0) { const quer = !offen(c - 1, q) && !offen(c + 1, q), lang = !offen(c, q - 1) && !offen(c, q + 1); if (quer || lang) { for (const s of [-1, 1]) this.kasten('wood', 0.24, 3, 0.24, 0x7a5c40, x + (quer ? s * 1.3 : 0), 1.5, z + (quer ? 0 : s * 1.3), false); this.kasten('wood', quer ? 2.9 : 0.26, 0.26, quer ? 0.26 : 2.9, 0x6a4e36, x, 2.9, z, false); } }
    }
    for (const [c, q] of this.licht) { const [x, z] = this.m(c, q), h = this.hoch(Math.round(c), Math.round(q)) - 0.9; this.kasten('metal', 0.02, 0.75, 0.02, 0x3a3430, x, h + 0.5, z, false); this.kasten('metal', 0.24, 0.05, 0.24, 0x3a3430, x, h + 0.17, z, false); (this.B.licht || (this.B.licht = new Batch())).add(new THREE.BoxGeometry(0.15, 0.24, 0.15), 0xffb45a, x, h, z); this.lampen.push(this.p(c, q, h - 0.3)); }
    for (const [c, q, s = 1] of this.kisten) { const [x, z] = this.m(c, q); this.kasten('wood', s, s, s, 0xa37848, x, s / 2, z); this.kasten('wood', s + 0.05, 0.09, s + 0.05, 0x77522f, x, s * 0.9, z, false); this.kasten('wood', s + 0.05, 0.09, s + 0.05, 0x77522f, x, s * 0.12, z, false); const p = this.p(c, q); this.cover.push({ x: p.x, z: p.z, r: s * 0.6 }); }
    this.extra(); for (const k in this.B) this.g.add(this.B[k].mesh(M[k], k !== 'licht')); this.B = {};
    for (const o of this.cols) o.off = true;
  }
  /* Etwas, das den Weg versperrt und verschwinden kann: gitter, geroell oder balken (beschlagene Bohlen) */
  tor(id, c, q, art) {
    const [x, z] = this.m(c, q), b = new Batch(), e = new Batch(), h = this.hoch(c, q), r = seeded(c * 9 + q), quer = this.feld(c, q - 1) !== '#' || this.feld(c, q + 1) !== '#', g = new THREE.Group();
    if (art === 'geroell') { for (let i = 0; i < 17; i++) b.add(steinGeo(i % 9, 1), pick([0x94604a, 0x85523c, 0xa5664a]), (r() - 0.5) * (quer ? 2.6 : 1.5), 0.3 + (i / 17) * 2.5, (r() - 0.5) * (quer ? 1.5 : 2.6), r() * 6, r() * 6, 0, 0.6 + r() * 0.45); g.add(b.mesh(M.rock)); }
    else if (art === 'balken') { for (let i = 0; i < 7; i++) b.box(quer ? 3.1 : 0.3, 0.42, quer ? 0.3 : 3.1, pick([0x6a4a30, 0x5c3f28, 0x775436]), 0, 0.23 + i * 0.44, 0, { rz: quer ? (r() - 0.5) * 0.05 : 0 }); for (const s of [-1, 1]) { e.box(quer ? 0.16 : 0.42, 3, quer ? 0.42 : 0.16, 0x4a4644, quer ? s * 0.95 : 0, 1.55, quer ? 0 : s * 0.95); for (let y = 0.25; y < 3; y += 0.44) e.add(new THREE.SphereGeometry(0.045, 8, 6), 0x8a8480, quer ? s * 0.95 : 0.21, y, quer ? 0.21 : s * 0.95); } g.add(b.mesh(M.wood), e.mesh(M.metal)); }
    else { for (let i = -3; i <= 3; i++) e.add(new THREE.CylinderGeometry(0.04, 0.04, h, 8), 0x4a4440, quer ? i * 0.45 : 0, h / 2, quer ? 0 : i * 0.45); for (const y of [0.5, 1.6, 2.7]) e.box(quer ? 3 : 0.09, 0.1, quer ? 0.09 : 3, 0x5a5048, 0, y, 0); g.add(e.mesh(M.metal)); }
    g.position.set(x, 0, z); this.g.add(g); this.tore[id] = { c, q, h, g, art, zu: true, k: 0, col: this.col(quer ? 3 : art === 'geroell' ? 1.8 : 0.3, 3.1, quer ? (art === 'geroell' ? 1.8 : 0.3) : 3, x, 1.55, z, art === 'geroell' ? 'stein' : 'eisen') };
  }
  sperr(id, zu, sofort) { const t = this.tore[id]; const weich = t.art !== 'gitter'; if (!sofort && t.zu !== zu) { if (weich) { const p = this.p(t.c, t.q, 1.2); for (let i = 0; i < 5; i++) FX.staub(p.clone().add(V3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), V3(0, 1, 0), 8, 0xa07a60, 2); } Ton.play(weich ? 'crash' : 'tor', this.p(t.c, t.q)); } t.zu = zu; t.col.off = !zu; if (weich) t.g.visible = zu; else if (sofort) t.g.position.y = zu ? 0 : 3.3; this.felder = null; }
  tick(dt) { for (const k in this.tore) { const t = this.tore[k]; if (t.art === 'gitter') t.g.position.y = damp(t.g.position.y, t.zu ? 0 : Math.min(3.3, t.h + 0.1), 3, dt); } }
  /* Truhe mit der Waffe der Mine und der Schacht nach draußen */
  fund(c, q, bild, rot = 0) { const [x, z] = this.m(c, q); this.kasten('wood', 1.3, 0.55, 0.75, 0x6a4128, x, 0.28, z); for (const s of [-0.5, 0.5]) this.kasten('metal', 0.07, 0.6, 0.8, 0xb08a40, x + s, 0.3, z, false); this.fundM = bild; bild.position.set(x, 0.85, z); bild.rotation.set(0, rot, 0.25); bild.scale.setScalar(1.5); this.g.add(bild); this.fundP = this.p(c, q); }
  schacht(c, q) { const [x, z] = this.m(c, q); for (const s of [-0.3, 0.3]) this.kasten('wood', 0.09, 5.4, 0.09, 0x8a6a48, x + s, 2.7, z, false); for (let y = 0.35; y < 5.3; y += 0.42) this.kasten('wood', 0.62, 0.06, 0.06, 0x8a6a48, x, y, z, false); (this.B.licht || (this.B.licht = new Batch())).add(new THREE.CircleGeometry(0.75, 20), 0xfff2d8, x, 5.37, z, Math.PI / 2); this.lampen.push(this.p(c, q, 4.4)); this.schachtP = this.p(c, q); }
  an() {
    if (!this.g) this.baue(); this.g.visible = true; for (const c of this.cols) c.off = false; for (const k in this.tore) this.tore[k].col.off = !this.tore[k].zu; W.cover = this.cover; this.felder = null;
    MINE.envBau();
    MAIN.scene.environment = MAIN.vmScene.environment = MINE.env;
  }
  aus() { this.g.visible = false; for (const c of this.cols) c.off = true; }
  blick() { W.scene.fog.color.set(0x140c08); Himmel.sonne.intensity = 0; Himmel.hemi.intensity = 1.35; Himmel.hemi.color.set(0xffe8d0); Himmel.nacht = 0.6; const v = MAIN.vmL; v.color.set(0xffd2a0); v.intensity = 1.2; v.position.set(0.3, 1, 0.4); if (Himmel.envNeu) { MAIN.scene.environment = MAIN.vmScene.environment = MINE.env; Himmel.envNeu = false; } }
  lampe(l, i) { if (!i) this.nahL = this.lampen.map(p => [p, p.distanceToSquared(P1.pos)]).sort((a, b) => a[1] - b[1]); const q = this.nahL[Math.min(i, this.nahL.length - 1)]; l.position.copy(q[0]); /* im engen Stollen schwächer, sonst überstrahlt es die Wände */ l.color.set(0xffc890); l.intensity = (q[0].y - this.o[1] < 2.4 ? 9 : 40) * (0.93 + Math.sin(G.t * 11 + i * 3) * 0.07); }
  /* Karte: fx rechnet Felder in Bildpunkte um */
  plan(g, fx, k, s) {
    for (let q = 0; q < this.t; q++) for (let c = 0; c < this.b; c++) if (this.feld(c, q) !== '#') { const [x, y] = fx(c - 0.5, q - 0.5); g.fillStyle = this.feld(c, q) === 'o' ? '#6a4a34' : '#573b2a'; g.fillRect(x - 0.5, y - 0.5, k + 1, k + 1); }
    const P = (c, q, f, r) => { const [x, y] = fx(c, q); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, W2 = p => [(p.x - this.o[0]) / this.C - 0.5, (p.z - this.o[2]) / this.C - 0.5]; for (const t of Object.values(this.tore)) if (t.zu) P(t.c, t.q, '#c9b090', s * 0.7); for (const e of G.gegner) if (!e.tot && (e.markiert || e.zust === 'kampf')) P(...W2(e.pos), '#e2492e', s * 0.8); const z = Mission.ziel(); if (z) P(...W2(z), '#f3c14b', s); return W2(P1.pos);
  }
  mini(g) { const S = 180, k = 9.6, x = (P1.pos.x - this.o[0]) / this.C - 0.5, z = (P1.pos.z - this.o[2]) / this.C - 0.5; g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip(); g.fillStyle = '#1e130c'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); g.rotate(P1.yaw); this.plan(g, (c, q) => [(c - x) * k, (q - z) * k], k, 5); g.restore(); }
  karte(g, S) { const k = (S - 120) / Math.max(this.b, this.t), x0 = (S - this.b * k) / 2, y0 = (S - this.t * k) / 2; g.fillStyle = '#1e130c'; g.fillRect(0, 0, S, S); const f = (c, q) => [x0 + (c + 0.5) * k, y0 + (q + 0.5) * k], [x, y] = f(...this.plan(g, f, k, 9)); g.save(); g.translate(x, y); g.rotate(-P1.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 6); g.lineTo(-10, 11); g.closePath(); g.fill(); g.restore(); g.textAlign = 'center'; g.font = 'bold 30px Georgia,serif'; g.fillStyle = '#f6e7c4'; g.fillText(this.name, S / 2, 42); }
  gegner(typ, c, q, o = {}) { const p = this.p(c, q); W.schieben(p, 0.45); const g = new Gegner(typ, p.x, p.z, { y: p.y + 0.5, gruppe: 'mine', ...o }); g.leer = false; return g; }
}

/* Die Anführer in den Minen */
Object.assign(GTYP, {
  steiger: { hp: 620, w: 'flinte', dmg: 7, pause: [1.2, 2.1], nah: 6, mag: 4, kugeln: 6, platte: true, gr: 1.1, pal: 'schlaeger', name: 'Der Steiger', boss: true },
  raeuber: { hp: 640, w: 'revolver', dmg: 8, pause: [0.3, 0.6], nah: 10, mag: 12, zwei: true, pal: 'doppel', name: 'Der Grabräuber', boss: true },
  sprengmeister: { hp: 700, w: 'revolver', dmg: 8, pause: [0.8, 1.6], nah: 15, mag: 6, wirft: true, gr: 1.06, pal: 'werfer', name: 'Der Sprengmeister', boss: true }
});

const MINE = {
  env: null, da: {},
  /* warmes Licht für alles, was drinnen glänzt; auch für die Innenräume der Hafengeschichte */
  envBau() { if (!MINE.env) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: 0x4a4038, side: THREE.BackSide }))); for (const [x, y, z, w, h, d] of [[0, 4.6, 0, 4, 0.3, 4], [9.6, 2, 3, 0.3, 1.2, 2], [-9.6, 2, -3, 0.3, 1.2, 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc080).multiplyScalar(5) })); m.position.set(x, y, z); s.add(m); } MINE.env = Himmel.pmrem.fromScene(s, 0.02, 0.1, 60).texture; } },
  /* Gegner laufen über die Felder, wenn sie ihr Ziel nicht geradewegs erreichen */
  lenk(g, x, z) {
    const S = PORTAL.innen.welt(); if (g.wegT > G.t && g.wegP) return g.wegP; const A = S.zelle(g.pos), B = S.zelle({ x, z }); g.wegP = null; if (A[0] === B[0] && A[1] === B[1]) return [x, z]; g.wegT = G.t + rand(0.25, 0.45);
    if (W.sicht(g.pos.clone().add(V3(0, 0.8, 0)), V3(x, g.pos.y + 0.8, z))) return [x, z];
    if (!S.felder) S.felder = {}; const key = B[1] * 100 + B[0], zu = (c, q) => S.feld(c, q) === '#' || Object.values(S.tore).some(t => t.zu && t.c === c && t.q === q); let D = S.felder[key];
    if (!D) { D = S.felder[key] = new Map([[key, 0]]); for (const L = [B]; L.length;) { const [c, q] = L.shift(), d = D.get(q * 100 + c); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (q + k) * 100 + c + i; if (!D.has(n) && !zu(c + i, q + k)) { D.set(n, d + 1); L.push([c + i, q + k]); } } } }
    let best = 1e9, n = null; for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = D.get((A[1] + k) * 100 + A[0] + i); if (d !== undefined && d < best) { best = d; n = [A[0] + i, A[1] + k]; } } if (!n) return [x, z]; const p = S.p(...n); return (g.wegP = [p.x, p.z]);
  },
  aktion(add) { if (G.art !== 'story') return; BERGE.forEach((B, i) => add(B.tor, 2.6, 'In die Mine gehen', () => { const s = PORTAL.sperre(); if (s) return UI.meldung(s); PORTAL.rein(this.P(i)); })); },
  P(i) { const B = BERGE[i], S = MINEN[B.k]; return this.da[B.k] || (this.da[B.k] = { k: 'mine_' + B.k, eng: true, ton: 'tor', davor: B.davor, yaw: B.mine[3], auftrag: 'mine_' + B.k, mitte: S.o, welt: () => S, waffen: S.waffen, tod: 'Du rappelst dich im Dunkeln wieder auf.' }); }
};

/* ---------- Grundrisse ---------- */
const MINEN = {
  silber: new Stollen({
    k: 'silber', name: 'Mine im Silberkamm', o: [-160, 300, 170], waffen: ['armbrust'],
    karte_: ['###############', '####ooooooo####', '####ooooooo####', '####ooooooo####', '####ooooooo####', '####ooooooo####', '#######.#######', '#######.#######', '##oooooo#######', '##oooooo#######', '##oooooo#######', '##oooooo#######', '#####.#########', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '##ooooooooooo##', '#########.#####', '#########.#####', '#####oooooo####', '#####oooooo####', '#####oooooo####', '#####oooooo####', '#######.#######', '#######.#######', '#######.#######', '#######.#######', '###############'],
    licht: [[7, 27], [7.5, 22.5], [9, 19.5], [9.5, 15.5], [4.5, 15.5], [5, 12], [4.5, 9.5], [7, 6.5], [5.5, 3], [8.8, 3]],
    kisten: [[5.6, 22.4], [9.2, 23], [9.2, 21.4, 0.8], [12, 13.4], [2.2, 15.6], [3, 9.4], [6, 10.2], [5.9, 9.85, 0.7], [5.3, 3.6, 1.1], [8.7, 3.6, 1.1], [7, 1.8, 0.9]],
    /* Gleise: Hauptstrecke und an jeder Weiche ein falscher Ast mit Prellbock */
    WEG: [[11, 17.9], [11, 15.7], [7.4, 15.9], [6, 14.8], [5, 13.7], [5, 12.5]], WEICHE: [{ i: 1, falsch: [[11, 13.6]], h: [11.75, 15.9] }, { i: 2, falsch: [[5.6, 17], [3.2, 17.7]], h: [7.6, 16.7] }, { i: 3, falsch: [[4, 15], [2.4, 14]], h: [6.7, 14.1] }],
    extra() {
      const gleis = (a, b) => { const [x0, z0] = this.m(...a), [x1, z1] = this.m(...b), l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), nx = Math.cos(ry) * 0.42, nz = -Math.sin(ry) * 0.42; for (const s of [-1, 1]) this.B.metal.box(0.07, 0.1, l + 0.1, 0x8a8078, (x0 + x1) / 2 + nx * s, 0.1, (z0 + z1) / 2 + nz * s, { ry }); for (let d = 0.3; d < l; d += 0.75) this.B.wood.box(1.3, 0.07, 0.2, 0x5e4630, lerp(x0, x1, d / l), 0.035, lerp(z0, z1, d / l), { ry }); };
      for (let i = 1; i < this.WEG.length; i++) gleis(this.WEG[i - 1], this.WEG[i]); this.hebel = [];
      for (const w of this.WEICHE) { [this.WEG[w.i], ...w.falsch].forEach((p, i, L) => { if (i) gleis(L[i - 1], p); }); const e = w.falsch[w.falsch.length - 1], [x, z] = this.m(...e); this.kasten('wood', 1.5, 0.8, 0.4, 0x7a2a1c, x, 0.6, z - 0.1, true); const g = new THREE.Group(), h = new Batch(), b = new Batch(), [hx, hz] = this.m(...w.h); this.kasten('metal', 0.5, 0.3, 0.5, 0x4a4440, hx, 0.15, hz); h.add(new THREE.CylinderGeometry(0.035, 0.045, 1.2, 10), 0x8a8078, 0, 0.6, 0).add(new THREE.SphereGeometry(0.1, 14, 10), 0xc0392b, 0, 1.25, 0); g.add(h.mesh(M.metal)); g.position.set(hx, 0.25, hz); this.g.add(g); b.box(0.16, 0.05, 1.5, 0xf3c14b, 0, 0, -0.95).add(new THREE.ConeGeometry(0.3, 0.55, 3), 0xf3c14b, 0, 0, -1.85, -Math.PI / 2, 0, 0, 1, 1, 0.15); const z_ = b.mesh(M.licht, false), [wx, wz] = this.m(...this.WEG[w.i]); z_.position.set(wx, 0.24, wz); this.g.add(z_); this.hebel.push({ g, z: z_ }); }
      const l = new Batch(), e = new Batch(); l.box(1.15, 0.7, 1.7, 0x6a5040, 0, 0.75, 0).box(1.25, 0.09, 1.8, 0x3a3430, 0, 1.12, 0); for (let i = 0; i < 9; i++) l.add(steinGeo(i, 1), 0x9a8f88, (i % 3 - 1) * 0.32, 1.12, (Math.floor(i / 3) - 1) * 0.5, i, 0, 0, 0.32); for (const x of [-0.45, 0.45]) for (const z of [-0.55, 0.55]) e.add(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 18), 0x5a5450, x, 0.33, z, 0, 0, Math.PI / 2); this.lore = new THREE.Group(); this.lore.add(l.mesh(M.wood), e.mesh(M.metal)); this.g.add(this.lore);
      this.tor('mitte', 5, 12, 'geroell'); this.tor('chef', 7, 7, 'gitter'); this.fund(7, 1.35, waffenModell('armbrust'), 1.2); this.schacht(9.6, 1.5);
    },
    stelle(a) { this.hebel.forEach((h, i) => { const w = this.WEICHE[i], A = this.WEG[w.i], B = a.w[i] ? this.WEG[w.i + 1] : w.falsch[0]; h.g.rotation.z = a.w[i] ? -0.5 : 0.5; h.z.rotation.y = Math.atan2(-(B[0] - A[0]), -(B[1] - A[1])); }); },
    /* Strecke der Lore nach den Weichen */
    strecke(a) { const L = [this.WEG[0]]; for (let i = 1; i < this.WEG.length; i++) { L.push(this.WEG[i]); const k = this.WEICHE.findIndex(w => w.i === i); if (k >= 0 && !a.w[k]) { L.push(...this.WEICHE[k].falsch); a.gut = false; return L; } } a.gut = true; return L; },
    fahr(a, dt) {
      if (a.lv) { a.lv = a.lv > 0 ? Math.min(11, a.lv + dt * 5) : a.lv; a.ls = Math.max(0, a.ls + a.lv * dt); if (Math.random() < dt * 20) FX.funken(this.lore.getWorldPosition(V3()).add(V3(0, 0.1, 0)), V3(0, 1, 0), 0xffb040, 2); if ((a.lt = (a.lt || 0) - dt) < 0) { a.lt = 0.35; Ton.play('huf', this.lore.getWorldPosition(V3())); } }
      let s = a.ls; const L = a.lp, C = this.C; let i = 1, l = 0; for (; i < L.length; i++) { l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) * C; if (s <= l || i === L.length - 1) break; s -= l; } const t = Math.min(1, s / l), A = L[i - 1], B = L[i], [x, z] = this.m(lerp(A[0], B[0], t), lerp(A[1], B[1], t)); this.lore.position.set(x, 0, z); this.lore.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]);
      if (a.lv > 0 && i === L.length - 1 && s >= l - 1) { const p = this.p(...B, 1); Ton.play('crash', p); G.wackel = Math.max(G.wackel, 0.3); FX.funken(p, V3(0, 1, 0), 0xffb040, 20); if (a.gut) { a.lv = 0; a.durch = true; this.lore.visible = false; this.sperr('mitte', false); } else { a.lv = -5; UI.meldung('Ein Prellbock! Die Lore rollt zurück. Der gelbe Pfeil an der Weiche zeigt, wohin sie fährt'); } } if (a.lv < 0 && a.ls <= 0) a.lv = 0;
      const d = dist2d(P1.pos.x, P1.pos.z, this.o[0] + x, this.o[2] + z); if (a.lv > 3 && d < 1.1 && !(a.stossT > G.t)) { a.stossT = G.t + 1; P1.schaden(25); }
    }
  }),
  adler: new Stollen({
    k: 'adler', name: 'Höhle in der Adlerhöhe', o: [60, 300, 190], waffen: [],
    karte_: ['#################', '##ooooo##########', '##ooooo##########', '##ooooo##########', '##ooooo##########', '##ooooo##########', '####.############', '####.############', '##ooooooo########', '##ooooooo########', '##ooooooo....####', '##ooooooo###.####', '##ooooooo###.####', '##ooooooo###.####', '############.####', '#########oooooo##', '#########oooooo##', '#########oooooo##', '#########oooooo##', '#########oooooo##', '##########.######', '#######....######', '#######.#########', '#####ooooo#######', '#####ooooo#######', '#####ooooo#######', '#####ooooo#######', '#######.#########', '#######.#########', '#######.#########', '#################'],
    licht: [[7, 28.5], [7, 24.5], [8.5, 21], [10.3, 16], [13, 18], [12, 12], [7, 10.5], [3.6, 10.5], [4, 6.5], [3, 3], [5.3, 3]], kisten: [[5.6, 24.2], [8.6, 24], [11.6, 17.2], [13.6, 16.4, 0.8], [9.6, 18.4, 0.8], [3.2, 3.6], [5.4, 2.8]],
    ZEICHEN: ['Sonne', 'Wasser', 'Feder', 'Berg'], STEIN: [[3, 9], [7, 9], [3, 12], [7, 12]], BILD: [[9.15, 14.56], [9.85, 14.56], [10.55, 14.56], [11.2, 14.56]],
    bild(n, hell) {
      const key = n + (hell ? 1 : 0); this.tex = this.tex || {}; if (this.tex[key]) return this.tex[key]; const t = makeCanvasTex(256, 256, (g, S) => {
        g.fillStyle = hell ? '#e8c48a' : '#a87a58'; g.fillRect(0, 0, S, S); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${i % 2 ? '70,40,26' : '236,200,160'},.13)`; g.fillRect(Math.random() * S, Math.random() * S, 9, 5); } g.strokeStyle = g.fillStyle = hell ? '#7a1408' : '#5e1e12'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; const z = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
        if (n === 0) { g.beginPath(); g.arc(128, 128, 42, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * 0.785; z([128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66], [128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94]); } }
        if (n === 1) for (const y of [78, 128, 178]) { g.beginPath(); g.moveTo(36, y); for (let x = 36; x <= 220; x += 6) g.lineTo(x, y + Math.sin((x - 36) * 0.068) * 16); g.stroke(); }
        if (n === 2) { z([70, 214], [190, 42]); g.beginPath(); g.moveTo(104, 164); g.quadraticCurveTo(86, 84, 190, 42); g.quadraticCurveTo(206, 126, 104, 164); g.stroke(); for (const i of [0.3, 0.52, 0.74]) { const x = lerp(104, 190, i), y = lerp(164, 42, i); z([x, y], [x - 24, y + 1]); z([x, y], [x + 24, y + 4]); } }
        if (n === 3) { z([26, 200], [92, 74], [130, 142], [168, 92], [230, 200], [26, 200]); }
      }); return (this.tex[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, emissive: hell ? 0xff9a40 : 0x000000, emissiveMap: hell ? t : null, emissiveIntensity: 0.8 }));
    },
    extra() {
      const P = new THREE.PlaneGeometry(1, 1); this.stein = this.STEIN.map((q, n) => { const [x, z] = this.m(...q); this.kasten('rock', 1.3, 2, 1.3, 0xa5664a, x, 1, z); this.kasten('rock', 1.55, 0.25, 1.55, 0x8f5a42, x, 2.1, z, false); const p = this.p(...q); this.cover.push({ x: p.x, z: p.z, r: 0.95 }); return [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(P, this.bild(n, false)); m.scale.setScalar(1.05); m.position.set(x + Math.sin(i * 1.571) * 0.662, 1.3, z + Math.cos(i * 1.571) * 0.662); m.rotation.y = i * 1.571; this.g.add(m); return m; }); });
      this.wand = this.BILD.map(q => { const [x, z] = this.m(...q); const m = new THREE.Mesh(P, this.bild(0, false)); m.scale.setScalar(1.6); m.position.set(x, 2, z + 0.62); this.g.add(m); return m; }); const [x, z] = this.m(10.18, 14.5); this.kasten('rock', 8.2, 2.5, 0.5, 0x9a6850, x, 2, z + 0.3, true);
      this.tor('hinten', 10, 20, 'gitter'); this.tor('grab', 4, 7, 'geroell'); this.fund(4, 1.4, this.axt(), 1.57); this.schacht(5.8, 1.5);
    },
    axt() { const b = new Batch(), s = new Batch(); b.add(new THREE.CylinderGeometry(0.014, 0.017, 0.42, 8), 0x7a4a28, 0, 0, 0.02, Math.PI / 2); s.add(new THREE.BoxGeometry(0.014, 0.15, 0.07), 0xb8bec4, 0, 0.05, -0.15).add(new THREE.BoxGeometry(0.006, 0.03, 0.11), 0xd8dce0, 0, 0.125, -0.15); const g = new THREE.Group(); g.add(b.mesh(M.schaft), s.mesh(M.stahl)); return g; },
    zeig(a) { this.wand.forEach((m, i) => { m.material = this.bild(a.folge[i], false); }); this.stein.forEach((L, n) => L.forEach(m => { m.material = this.bild(n, a.an.includes(n)); })); }
  }),
  donner: new Stollen({
    k: 'donner', name: 'Mine in der Donnerkuppe', o: [-40, 300, -240], waffen: ['gatling'],
    karte_: ['###############', '####oooooo#####', '####oooooo#####', '####oooooo#####', '####oooooo#####', '####oooooo#####', '######.########', '######.########', '###oooooooo####', '###oooooooo####', '###oooooooo####', '###oooooooo####', '###oooooooo####', '#########.#####', '#####.....#####', '#####.#########', '#####.#########', '###ooooo#######', '###ooooo#######', '###ooooo#######', '###ooooo#######', '###ooooo#######', '#####.#########', '#####.#########', '#####.#########', '#####.#########', '###############'],
    licht: [[5, 24.5], [5, 19], [5.5, 14.5], [8.5, 14], [8.5, 10], [4.5, 10], [6, 6.5], [5, 3], [8, 3]], kisten: [[3.5, 18.4], [6.4, 19.6], [7.3, 8.5], [5, 11], [8.7, 11.2, 0.9], [4.6, 2.8, 1.1], [7.7, 3.4, 1.1], [6.1, 4.3, 0.9]], GEROELL: ['a', 'b', 'c'],
    extra() {
      this.tor('ein', 5, 23, 'geroell'); this.tor('a', 5, 16, 'geroell'); this.tor('b', 9, 13, 'geroell'); this.tor('c', 6, 7, 'geroell');
      const b = new Batch(), r = new Batch(), [x, z] = this.m(3.1, 9.5); this.kasten('metal', 0.9, 2.2, 0.9, 0x5a5048, x - 0.6, 1.1, z); this.kasten('metal', 0.3, 5.2, 0.3, 0x6a5a50, x - 0.7, 2.6, z - 1, false); r.add(new THREE.TorusGeometry(0.42, 0.05, 10, 28), 0xc0392b, 0, 0, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), 0xc0392b, 0, 0, 0).add(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), 0xc0392b, 0, 0, 0, Math.PI / 2); this.rad = new THREE.Group(); this.rad.add(r.mesh(M.metal)); this.rad.position.set(x, 1.35, z); this.g.add(this.rad); this.radP = this.p(3.3, 9.5);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(this.b * this.C, this.t * this.C), M.wasser.clone()); w.material.color.set(0x4a5a50); w.rotation.x = -Math.PI / 2; w.position.set((this.b * this.C) / 2, -1, (this.t * this.C) / 2); this.g.add(w); this.wasser = w; const [kx, kz] = this.m(6.8, 17.3); this.kasten('wood', 1.3, 0.7, 0.8, 0x8a241a, kx, 0.35, kz); this.kasten('wood', 0.8, 0.3, 0.05, 0xe8dcc0, kx, 0.4, kz + 0.41, false); this.kisteP = this.p(6.8, 17.3);
      b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), 0xb3261a, 0, 0, 0).add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), 0xb3261a, 0.075, 0, 0).add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), 0xb3261a, 0.037, 0, 0.065); this.ladung = b.mesh(M.mensch); this.ladung.visible = false; this.g.add(this.ladung); this.fund(6.5, 1.4, waffenModell('gatling'), 1.2); this.schacht(8.6, 1.5);
    },
    fluten(y) { this.nass = y; this.wasser.position.y = y > 0.02 ? y : -1; },
    /* Geröll in Reichweite einer Explosion fliegt weg, auch durch eigenes Dynamit */
    knall(pos) { for (const k of this.GEROELL) { const t = this.tore[k]; if (t.zu && !t.fest && this.p(t.c, t.q, 1).distanceTo(pos) < 4) this.sperr(k, false); } }
  })
};

/* ---------- Ablauf ---------- */
/* Schritte wie im Raumschiff (6c-portale.js): start läuft nach einem Tod noch einmal und stellt alles selbst her, cp = [Spalte, Reihe, Blickrichtung] */
const _mineZahl = () => lebt('mine');
const _trupp = (S, L, o) => L.map(([t, c, q]) => S.gegner(t, c, q, o));
/* Anführer besiegen, Truhe öffnen, Schacht nach oben: in allen Minen gleich */
function mineEnde(k, tor, cp, chef, mit, rede, fund) {
  const S = MINEN[k]; return [
    { cp, text: () => `Besiege ${GTYP[chef[0]].name.replace('Der ', 'den ')}` + (_mineZahl() > 1 ? ` und seine Leute: noch ${_mineZahl()}` : ''), ziel: a => (!a.boss || a.boss.tot || a.boss.pos.distanceTo(P1.pos) < 14 ? null : a.boss.pos), start(a) { S.sperr(tor, false); entferne(g => g.gruppe === 'mine' && !g.tot); a.boss = S.gegner(...chef); _trupp(S, mit); a.da = false; }, immer(a) { if (!a.da && a.boss.zust === 'kampf') { a.da = true; UI.gross(a.boss.T.name, ''); UI.dialog([[a.boss.T.name, rede]]); } }, fertig: a => a.boss.tot && !_mineZahl() },
    { cp, text: 'Öffne die Truhe am Ende der Kammer', ziel: () => S.fundP, start(a) { a.nahm = false; S.fundM.visible = true; }, aktion(a, add) { add(S.fundP, 2.6, 'Truhe öffnen', () => { a.nahm = true; S.fundM.visible = false; fund.gib(); }, 0.6); }, fertig: a => a.nahm },
    { cp, text: 'Klettere durch den Schacht zurück ans Tageslicht', ziel: () => S.schachtP, start() {}, aktion(a, add) { add(S.schachtP, 2.3, 'Nach draußen klettern', () => { if (Auftrag.warte) return; Auftrag.warte = true; UI.blende(() => { Auftrag.warte = false; if (Auftrag.akt === a) Auftrag.ende(true, a.neu ? fund.text : fund.still || 'Die Mine ist wieder still', a.neu ? 80 : 40); }); }); }, fertig: () => false }
  ];
}
const MINESCHRITTE = {
  silber: [
    { cp: [7, 28.2, 0], text: () => `Folge dem Stollen und schalte die Wachen aus: noch ${_mineZahl()}`, ziel: () => MINEN.silber.p(7.5, 23, 1), start() { _trupp(MINEN.silber, [['revolver', 6, 22], ['revolver', 9, 24], ['gewehr', 8, 21]]); }, fertig: () => !_mineZahl() },
    { cp: [9, 20.5, 0], text: a => (a.lv > 0 ? 'Die Lore rollt …' : 'Das Geröll im Norden versperrt den Weg. Stell die drei Weichen und schieb die Lore an'), ziel: a => (a.w.every(Boolean) && !a.lv ? MINEN.silber.p(11, 17.9, 1) : null),
      start(a) { const S = MINEN.silber; S.sperr('mitte', true, true); a.w = [0, 0, 0]; a.ls = a.lv = 0; a.durch = false; S.lore.visible = true; a.lp = S.strecke(a); S.stelle(a); S.fahr(a, 0); _trupp(S, [['gewehr', 3.5, 14.5], ['revolver', 8, 14]]); UI.dialog([['Du', 'Gleise, Weichen und eine volle Lore. Die käme durch das Geröll, wenn sie richtig fährt.']]); },
      aktion(a, add) { const S = MINEN.silber; if (a.lv) return; S.WEICHE.forEach((w, i) => add(S.p(...w.h), 1.9, 'Weiche umstellen', () => { a.w[i] ^= 1; Ton.play('hebel'); S.stelle(a); }, 0.3)); add(S.p(11, 17.9), 2.2, 'Lore anschieben', () => { a.lp = S.strecke(a); a.ls = 0; a.lv = 1.5; Ton.play('tor', S.p(11, 17.9)); }, 0.7); }, immer: (a, dt) => MINEN.silber.fahr(a, dt), fertig: a => a.durch },
    { cp: [5, 14.6, 0], text: () => `Der Weg ist frei. Räum das Lager dahinter: noch ${_mineZahl()}`, ziel: () => MINEN.silber.p(5, 10, 1), start() { MINEN.silber.sperr('mitte', false); _trupp(MINEN.silber, [['revolver', 3, 8.6], ['doppel', 6, 8.6], ['flinte', 2.6, 10.6]]); }, fertig: () => !_mineZahl() },
    ...mineEnde('silber', 'chef', [6.4, 9.5, 0], ['steiger', 7, 2.6], [['revolver', 9.3, 4]], 'Mein Silber, mein Berg! Hier kommt keiner lebend raus.', { text: 'Die Armbrust gehört dir', gib() { P1.gibWaffe('armbrust'); P1.gibMun('bolzen', 12); } })
  ],
  adler: [
    { cp: [7, 29, 0], text: () => `Grabräuber! Schalte sie aus: noch ${_mineZahl()}`, ziel: () => MINEN.adler.p(7, 24.5, 1), start(a) { a.folge = a.folge || [0, 1, 2, 3].sort(() => Math.random() - 0.5); a.an = []; MINEN.adler.zeig(a); _trupp(MINEN.adler, [['revolver', 6, 23.5], ['flinte', 8.5, 23.5], ['revolver', 7, 25]]); }, fertig: () => !_mineZahl() },
    { cp: [7, 22.6, 0], text: () => (_mineZahl() ? `Vertreibe die Räuber aus der Bilderhöhle: noch ${_mineZahl()}` : 'Sieh dir die Felsbilder an der Wand genau an'), ziel: () => MINEN.adler.p(10.2, 15.4, 1), start(a) { a.sah = false; MINEN.adler.sperr('hinten', false); _trupp(MINEN.adler, [['gewehr', 13, 16], ['revolver', 11, 18.4]]); }, aktion(a, add) { if (!_mineZahl()) add(MINEN.adler.p(10.2, 15.3), 3, 'Felsbilder ansehen', () => { a.sah = true; UI.dialog([['Du', `Von links nach rechts: ${a.folge.map(n => MINEN.adler.ZEICHEN[n]).join(', ')}. Das will jemand in dieser Reihenfolge haben.`]]); }, 0.6); }, fertig: a => a.sah && !_mineZahl() },
    { cp: [12, 15.6, 0], text: a => (_mineZahl() ? `Räum die Halle der Zeichen: noch ${_mineZahl()}` : `Berühre die vier Steine in der Reihenfolge der Felsbilder: ${a.an.length} von 4`), ziel: () => (dist2d(P1.pos.x, P1.pos.z, MINEN.adler.p(5, 10.5).x, MINEN.adler.p(5, 10.5).z) > 13 ? MINEN.adler.p(5, 10.5, 1) : null), start(a) { a.an = []; MINEN.adler.sperr('grab', true, true); MINEN.adler.zeig(a); _trupp(MINEN.adler, [['doppel', 4, 10.5], ['revolver', 7.6, 8.6]]); },
      aktion(a, add) { const S = MINEN.adler; if (_mineZahl()) return; S.STEIN.forEach((q, n) => { if (a.an.includes(n)) return; add(S.p(...q), 2, `Stein berühren: ${S.ZEICHEN[n]}`, () => { if (a.folge[a.an.length] === n) { a.an.push(n); Ton.play('glocke', S.p(...q)); FX.funken(S.p(...q, 2.3), V3(0, 1, 0), 0xffb040, 14); } else { a.an = []; Ton.play('crash', S.p(...q)); G.wackel = Math.max(G.wackel, 0.25); for (let i = 0; i < 5; i++) FX.staub(P1.pos.clone().add(V3(rand(-2, 2), 4, rand(-2, 2))), V3(0, -1, 0), 6, 0xa07a60, 2); UI.meldung('Der Berg grollt, die Steine erlöschen. Die Felsbilder zeigen die Reihenfolge'); } S.zeig(a); }, 0.4); }); }, fertig: a => a.an.length === 4 },
    ...mineEnde('adler', 'grab', [4, 9, 0], ['raeuber', 4, 2.4], [['revolver', 2.6, 4]], 'Alte Steine, altes Zeug. Alles hier wird zu Gold gemacht, und du störst!', { text: 'Der Tomahawk gehört dir', gib() { P1.up.tomahawk = 1; P1.gib('tomahawk', 3); P1.wurf = 'tomahawk'; UI.gross('Tomahawk', 'Werfen mit T und wieder aufheben · Schläge von Hand treffen härter'); } })
  ],
  donner: [
    { cp: [5, 25, 0], text: () => `Schalte die Wachen in der Vorhalle aus: noch ${_mineZahl()}`, ziel: () => MINEN.donner.p(5, 19, 1), start(a) { const S = MINEN.donner; S.sperr('ein', false, true); for (const k of S.GEROELL) { S.sperr(k, true, true); S.tore[k].fest = true; } S.fluten(0); _trupp(S, [['revolver', 4, 18], ['werfer', 6.5, 17.8], ['gewehr', 3.5, 20]]); }, fertig: () => !_mineZahl() },
    { cp: [5, 20.5, 0], text: a => (a.zuend ? `Weg da! Es knallt in ${Math.ceil(a.zuend.t)}` : MINEN.donner.tore.a.zu ? 'Der Eingang ist eingestürzt und Wasser strömt herein! Spreng das Geröll im Norden' : MINEN.donner.tore.b.zu ? 'Weiter! Spreng das zweite Geröll' : 'Dreh das rote Rad an der Pumpe, bevor alles vollläuft'), ziel: () => { const S = MINEN.donner; return S.tore.a.zu ? S.p(5, 16, 1) : S.tore.b.zu ? S.p(9, 13, 1) : S.radP; },
      start(a) { const S = MINEN.donner; S.sperr('ein', false, true); S.sperr('ein', true); for (const k of S.GEROELL) { S.sperr(k, true, true); S.tore[k].fest = k === 'c'; } S.ladung.visible = false; a.zuend = null; a.pumpe = false; a.wach = false; S.fluten(0.05); G.wackel = Math.max(G.wackel, 0.4); Ton.play('bumm'); UI.dialog([['Du', 'Der Eingang! Und das Wasser steigt. In der roten Kiste liegt Dynamit, damit komme ich durch.']]); },
      aktion(a, add) { const S = MINEN.donner; if (!a.zuend) for (const k of ['a', 'b']) { const t = S.tore[k]; if (t.zu) add(S.p(t.c, t.q + (k === 'a' ? 0.7 : 0.9)), 2.6, 'Sprengladung legen', () => { const p = S.p(t.c, t.q + 0.45, 0.5); a.zuend = { k, t: 5, p }; S.ladung.visible = true; S.ladung.position.copy(p).sub(S.g.position); Ton.play('lunte', p); }, 0.9); } if (!S.tore.b.zu) add(S.radP, 2.3, 'Pumpe anwerfen', () => { a.pumpe = true; Ton.play('dampf', S.radP); UI.meldung('Die Pumpe läuft, das Wasser fällt'); }, 1.6); },
      immer(a, dt) {
        const S = MINEN.donner; S.fluten(Math.min(2.6, S.nass + dt * 0.0155)); mineNass(S, a, dt); const q = a.zuend; if (q) { q.t -= dt; if ((q.z = (q.z || 0) - dt) < 0) { q.z = 0.45; Ton.play('lunte', q.p); } FX.funken(q.p.clone().add(V3(0, 0.2, 0)), V3(0, 1, 0), 0xffc040, 1); if (q.t <= 0) { a.zuend = null; S.ladung.visible = false; explosion(q.p, 6, 130); if (S.tore[q.k].zu) S.sperr(q.k, false); } }
        if (!a.wach && !S.tore.b.zu) { a.wach = true; _trupp(S, [['doppel', 7, 9], ['revolver', 4, 11.5], ['flinte', 5.5, 8.4]]); }
      }, fertig: a => a.pumpe },
    { cp: [6.5, 11, 0], text: a => (_mineZahl() ? `Räum den Pumpenraum: noch ${_mineZahl()}` : a.zuend ? `Weg da! Es knallt in ${Math.ceil(a.zuend.t)}` : 'Ein letztes Geröll trennt dich von der Pulverkammer. Spreng es'), ziel: () => (_mineZahl() ? null : MINEN.donner.p(6, 7, 1)), start(a) { const S = MINEN.donner; a.zuend = null; S.sperr('a', false); S.sperr('b', false); S.sperr('c', true, true); S.tore.c.fest = false; S.ladung.visible = false; if (!_mineZahl() && a.wieder) _trupp(S, [['revolver', 4, 9], ['flinte', 5.5, 8.4]]); a.wieder = true; },
      aktion(a, add) { const S = MINEN.donner; if (!a.zuend && !_mineZahl()) add(S.p(6, 7.8), 2.6, 'Sprengladung legen', () => { const p = S.p(6, 7.5, 0.5); a.zuend = { k: 'c', t: 5, p }; S.ladung.visible = true; S.ladung.position.copy(p).sub(S.g.position); Ton.play('lunte', p); }, 0.9); }, immer(a, dt) { const S = MINEN.donner; S.rad.rotation.x += dt * 2; S.fluten(Math.max(0, S.nass - dt * 0.25)); const q = a.zuend; if (q) { q.t -= dt; FX.funken(q.p.clone().add(V3(0, 0.2, 0)), V3(0, 1, 0), 0xffc040, 1); if (q.t <= 0) { a.zuend = null; S.ladung.visible = false; explosion(q.p, 6, 130); if (S.tore.c.zu) S.sperr('c', false); } } }, fertig: () => !MINEN.donner.tore.c.zu },
    ...mineEnde('donner', 'c', [6, 9.5, 0], ['sprengmeister', 6.5, 2.6], [['schlaeger', 8.6, 4], ['revolver', 4.4, 4]], 'Du hast meinen Eingang überlebt? Dann probier das hier!', { text: 'Die tragbare Gatling gehört dir', gib() { P1.gibWaffe('gatling'); P1.gibMun('kette', 160); } })
  ]
};
/* Waten bremst nicht, aber wer mit dem Kopf unter Wasser ist, bekommt keine Luft */
function mineNass(S, a, dt) { const kopf = S.o[1] + S.nass - P1.pos.y > (P1.duck ? 1.05 : 1.6); if (S.nass > 1.2 && !a.warn) { a.warn = true; UI.meldung('Das Wasser steht dir bis zum Hals. Beeil dich!'); } if (S.nass < 1) a.warn = false; if (!kopf) { a.luft = 6; return; } a.luft = (a.luft === undefined ? 6 : a.luft) - dt; if (a.luft < 0) { a.luft = 1; P1.schaden(14); } }

/* Auftrag zu einem Stollen: id in NEBEN, L = Schritte, neu() = das Fundstück fehlt noch. Auch für die Höhle auf der Pirateninsel (6l-insel.js) */
function stollenAuftrag(id, S, L, neu, raus = 'Die Mine verlassen') {
  NEBEN[id] = {
    portal: id, name: S.name, sieg: 'Zurück am Tageslicht', einsatz: 0, info: () => '',
    start(a) { a.neu = neu(); a.axt = P1.up.tomahawk; a.wurf = P1.wurf; for (const t in S.tore) S.sperr(t, true, true); S.fundM.visible = true; this.setz(a, L[0].cp); UI.gross(S.name, ''); L[0].start(a); },
    setz(a, [c, q, yaw]) { P1.pos.copy(S.p(c, q)); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = P1.duck = P1.schwimmt = P1.getaucht = false; P1.yaw = yaw; P1.pitch = 0; },
    nochmal(a) { const s = L[a.sch]; this.setz(a, s.cp); s.start(a); },
    update(a, dt) { S.tick(dt); const s = L[a.sch]; if (s.immer) s.immer(a, dt); if (P1.pos.y < S.o[1] - 6) this.setz(a, s.cp); if (Auftrag.akt === a && P1.hp > 0 && s.fertig(a)) { Ton.play('erfolg'); a.sch++; L[a.sch].start(a); } },
    text(a) { const t = L[a.sch].text; return typeof t === 'function' ? t(a) : t; }, ziel(a) { return L[a.sch].ziel(a); }, knall(a, pos) { if (S.knall) S.knall(pos); },
    aktion(a, add) { const s = L[a.sch]; if (s.aktion) s.aktion(a, add); if (!(S.tore.ein && S.tore.ein.zu)) add(S.p(L[0].cp[0], S.t - 2 + 0.2), 2.2, raus, () => { if (Auftrag.warte) return; Auftrag.warte = true; UI.blende(() => { Auftrag.warte = false; if (Auftrag.akt === a) Auftrag.abbruch(); }); }, 0.8); },
    weg(a, sieg) { if (!sieg && !a.axt) { delete P1.up.tomahawk; delete P1.inv.tomahawk; P1.wurf = a.wurf; } PORTAL.raus(a, sieg); }
  };
}
for (const { k } of BERGE) stollenAuftrag('mine_' + k, MINEN[k], MINESCHRITTE[k], () => (k === 'adler' ? !P1.up.tomahawk : !P1.waffen[MINEN[k].waffen[0]]));

/* ---------- Schatzkarten ---------- */
/* P1.stat.karten = gefundene Karten, P1.stat.schatz = ausgegrabene, beides Bitmasken. hin = was auf der Karte geschrieben steht */
const SCHATZ = {
  ORT: [
    { x: -187, z: 84, hin: 'Auf halbem Weg zwischen Ranch und Dorf', geld: 140 },
    { x: 36, z: 304, hin: 'Hinter dem stillen See, wo kaum jemand hinkommt', geld: 200 },
    { x: 74, z: -304, hin: 'Ganz im Norden, noch hinter dem Lager der Geier', geld: 260 }
  ],
  hat: i => !!((P1.stat.karten | 0) & (1 << i)), leer: i => !!((P1.stat.schatz | 0) & (1 << i)),
  /* aus Truhen und bei gesuchten Anführern: die erste sicher, die nächsten manchmal */
  finde() { if (G.art !== 'story') return; const i = this.ORT.findIndex((o, n) => !this.hat(n)); if (i < 0 || (i && Math.random() < 0.55)) return; P1.stat.karten = (P1.stat.karten | 0) | (1 << i); setTimeout(() => UI.gross('Schatzkarte gefunden', TOUCH.an ? 'Sieh sie dir im Inventar unter Handwerk an' : 'Ansehen mit I unter Handwerk'), 1500); },
  p(i) { const o = this.ORT[i]; return V3(o.x, W.hoehe(o.x, o.z), o.z); },
  aktion(add) {
    this.raeum(); if (G.art !== 'story') return; this.ORT.forEach((o, i) => { if (!this.hat(i) || this.leer(i)) return; if (!o.m) { const b = new Batch(), h = new Batch(), p = this.p(i); for (let n = 0; n < 9; n++) b.add(steinGeo(n, 1), pick([0xa5664a, 0xb98a60]), Math.cos(n * 0.7) * 1.1, 0.05, Math.sin(n * 0.7) * 1.1, 0, n, 0, 0.22); for (const s of [-1, 1]) h.box(0.13, 0.05, 1.7, 0x8a6a48, 0, 0.06 + s * 0.02, 0, { ry: s * 0.785 }); o.m = new THREE.Group(); o.m.add(b.mesh(M.rock), h.mesh(M.wood)); o.m.position.copy(p); W.scene.add(o.m); } o.m.visible = true;
      add(this.p(i), 2.4, 'Graben', () => { P1.stat.schatz = (P1.stat.schatz | 0) | (1 << i); o.m.visible = false; P1.geld += o.geld; P1.gib('metall', 3); P1.gib('pulver', 3); P1.punkt(); Ton.play('geld'); FX.staub(this.p(i), V3(0, 1, 0), 14, 0xc9a67c, 2); UI.gross('Der Schatz!', `+${o.geld} $, 3 Altmetall, 3 Schwarzpulver und 1 Fähigkeitspunkt`); Mission.speichern(); }, 2.6); });
  },
  /* Skizze aus der echten Landkarte, damit sie immer stimmt: 150 m Kantenlänge, Norden oben, das Kreuz nicht in der Mitte */
  bild(i) { const o = this.ORT[i]; if (o.bild) return o.bild; const c = document.createElement('canvas'), S = (c.width = c.height = 260), g = c.getContext('2d'), k = W.karte.width / (HALF * 2), dx = [22, -26, 18][i], dz = [-20, 16, 24][i], X = 130 + (dx / 150) * S, Y = 130 + (dz / 150) * S; g.filter = 'sepia(.85) contrast(1.15)'; g.drawImage(W.karte, (o.x - dx - 75 + HALF) * k, (o.z - dz - 75 + HALF) * k, 150 * k, 150 * k, 0, 0, S, S); g.filter = 'none'; g.fillStyle = 'rgba(226,190,130,.38)'; g.fillRect(0, 0, S, S); g.strokeStyle = '#8c1a10'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(X - 11, Y - 11); g.lineTo(X + 11, Y + 11); g.moveTo(X + 11, Y - 11); g.lineTo(X - 11, Y + 11); g.stroke(); g.strokeStyle = '#5a3418'; g.strokeRect(3, 3, S - 6, S - 6); g.fillStyle = '#3a2010'; g.font = 'bold 20px Georgia,serif'; g.textAlign = 'center'; g.fillText('N', S - 22, 28); return (o.bild = c.toDataURL()); },
  karten() { if (G.art !== 'story') return ''; return this.ORT.map((o, i) => (this.hat(i) && !this.leer(i) ? `<div class="karte hat"><h3>Schatzkarte</h3><img src="${this.bild(i)}" alt="Skizze mit Kreuz" style="width:100%;max-width:210px;border-radius:4px"><p>„${o.hin}“</p></div>` : '')).join(''); },
  /* nach Laden oder neuem Spiel keine alten Zeichen stehen lassen */
  raeum() { this.ORT.forEach((o, i) => { if (o.m) o.m.visible = G.art === 'story' && this.hat(i) && !this.leer(i); }); }
};
