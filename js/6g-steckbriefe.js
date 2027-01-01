'use strict';
/* Sechs große Gesuchte, jeder einmal. Der Steckbrief hängt ab Level 2 bis 7 am Anschlagbrett, die Suche läuft neben der Geschichte
   und sperrt nichts. Kein Zeichen auf der Karte, nur der Hinweis auf dem Zettel (zu lesen im Inventar unter Handwerk).
   Merker: P1.stat.steck (Zettel mitgenommen) und P1.stat.gefasst, beides Bitmasken, immer mit | 0 lesen.
   Wer aufgibt (ergibt) oder am Lasso liegt, lässt sich fesseln, aufs Pferd laden (aufPferd) und am Brett abliefern: anderthalbfacher Lohn. */
Object.assign(GTYP, {
  s_amos: { hp: 360, w: 'sharps', dmg: 24, pause: [1.4, 2.2], nah: 70, mag: 1, weit: 125, pal: 's_amos', name: 'Der stille Amos' },
  s_ned: { hp: 420, w: 'revolver', dmg: 22, pause: [1, 2], nah: 2, mag: 6, pal: 's_ned', name: 'Sichel-Ned' },
  s_frieda: { hp: 460, w: 'flinte', dmg: 6, pause: [1.1, 1.9], nah: 14, mag: 4, kugeln: 6, wirft: true, pal: 's_frieda', name: 'Pulver-Frieda' },
  s_juno: { hp: 430, w: 'lightning', dmg: 8, pause: [0.5, 1], nah: 15, mag: 9, pal: 's_juno', name: 'Die Staubkönigin' },
  s_barnaby: { hp: 560, w: 'gewehr', dmg: 12, pause: [0.9, 1.7], nah: 18, mag: 10, pal: 's_barnaby', name: 'Wolfs-Barnaby' },
  s_abel: { hp: 480, w: 'revolver', dmg: 7, pause: [0.28, 0.58], nah: 10, mag: 12, zwei: true, pal: 's_abel', name: 'Abel Tarn' },
  s_ruben: { hp: 480, w: 'revolver', dmg: 7, pause: [0.28, 0.58], nah: 9, mag: 12, zwei: true, pal: 's_ruben', name: 'Ruben Tarn' }
});
for (const k in GTYP) if (k.startsWith('s_')) GTYP[k].zaehLasso = true;

const STECK = {
  /* x, z = wo er zu finden ist; tat und hin stehen auf dem Zettel, kampf erst, wenn man ihn sieht */
  L: [
    { name: 'Der stille Amos', wer: ['s_amos'], x: -163, z: -138, tat: 'Schüsse aus dem Hinterhalt', hin: 'Er sitzt hoch oben auf dem Silberkamm und sieht jeden kommen. Nach jedem Schuss ist er woanders.', kampf: 'Nach jedem Schuss wechselt er den Platz', lohn: 100, er: 'ihn' },
    { name: 'Sichel-Ned', wer: ['s_ned'], x: -100, z: 270, tat: 'nächtliche Überfälle', hin: 'Nur nachts unterwegs, zwischen dem Dorf am Adlerfels und dem Stillen See. Man hört ihn erst, wenn er hinter einem steht.', kampf: 'Dreh dich um, er kommt von hinten!', lohn: 115, er: 'ihn' },
    { name: 'Pulver-Frieda', wer: ['s_frieda', 'revolver', 'gewehr'], x: 20, z: -300, tat: 'gesprengte Brücken', hin: 'Ihr Lager liegt ganz im Norden unter den Felsen. Rundherum hat sie Sprengfallen gelegt: langsam gehen und auf Funken achten.', kampf: 'Vorsicht, Sprengfallen! Geduckt kommst du nah genug heran, um sie zu entschärfen', lohn: 130, er: 'sie' },
    { name: 'Die Staubkönigin', wer: ['s_juno'], x: 138, z: 23, tat: 'Raub auf offener Straße', hin: 'Sie reitet auf dem Kutschweg zwischen Rotfels und dem Bahnhof. Ohne gutes Pferd holst du sie nie ein.', kampf: 'Sie flieht zu Pferd. Hinterher!', lohn: 150, er: 'sie' },
    { name: 'Wolfs-Barnaby', wer: ['s_barnaby'], x: -300, z: -50, tat: 'gerissenes Vieh', hin: 'Er haust am Westrand, noch hinter der Ranch. Seine zwei Wölfe wittern dich, lange bevor er dich sieht.', kampf: 'Seine Wölfe wittern dich auch von hinten. Ein Köder lenkt sie ab', lohn: 170, er: 'ihn' },
    { name: 'Die Brüder Tarn', wer: ['s_abel', 's_ruben'], x: 240, z: 220, tat: 'Bankraub in drei Städten', hin: 'Zu zweit im Südosten, jenseits des Lagers am Fluss. Fällt der eine, hilft ihm der andere wieder auf die Beine.', kampf: 'Wenn einer fällt, hilft ihm der andere auf', lohn: 200, er: 'sie' }
  ],
  AB: 2, da: {}, t: 0, sagt: {},
  hat: i => !!((P1.stat.steck | 0) & (1 << i)), gefasst: i => !!((P1.stat.gefasst | 0) & (1 << i)),
  gilt: () => G.art === 'story' && !NETZ.drin && !PORTAL.innen && !WELT.fern,
  /* der Zettel, der gerade am Brett hängt: immer nur der nächste */
  haengt() { if (!this.gilt()) return -1; const i = this.L.findIndex((_, n) => !this.hat(n)); return i >= 0 && STUFE.wert() >= this.AB + i ? i : -1; },
  nimm(i) { if (i !== this.haengt()) return; P1.stat.steck = (P1.stat.steck | 0) | (1 << i); Ton.play('haut'); UI.meldung(`Steckbrief eingesteckt: ${this.L[i].name}. Nachlesen im Inventar unter Handwerk`); Mission.speichern(Mission.pause > 0); UI.inventar('brett'); },

  /* ---------- Erscheinen und verschwinden ---------- */
  update(dt) {
    if (!this.gilt()) return; for (const i in this.da) this.lauf(+i, this.da[i], dt); if ((this.t -= dt) > 0) return; this.t = 0.5; const fest = Auftrag.akt && (Auftrag.akt.fest || NEBEN[Auftrag.akt.id].portal);
    this.L.forEach((S, i) => {
      const D = this.da[i]; if (D) { const nah = D.g.some(g => g.auf || g.gefesselt && !g.weg || g.pos.distanceTo(P1.pos) < 240); if (!nah || !this.hat(i)) this.weg(i); return; }
      if (!fest && this.hat(i) && !this.gefasst(i) && dist2d(P1.pos.x, P1.pos.z, S.x, S.z) < (i === 3 ? 120 : 150) && dist2d(P1.pos.x, P1.pos.z, S.x, S.z) > (i === 1 ? 20 : 0) && (i !== 1 || Himmel.nacht > 0.6)) this.komm(i);
    });
  },
  komm(i) {
    const S = this.L[i], D = (this.da[i] = { g: [], tot: 0, lebend: 0, fallen: [], wolf: [] }), p = i === 0 ? V3(S.x, 0, S.z) : freiePos(S.x, S.z, 5);
    S.wer.forEach((typ, n) => { if (typ.startsWith('s_')) { const g = new Gesuchter(typ, i, p.x + n * 2.2, p.z, { pferd: i === 3 }); D.g.push(g); } else { const q = freiePos(p.x, p.z, 7); new Gegner(typ, q.x, q.z, { gruppe: 'steck' + i }); } });
    D.g.forEach(g => { g.bruder = D.g.length > 1 ? D.g.find(q => q !== g) : null; }); if (i === 4) for (let n = 0; n < 2; n++) D.wolf.push(new Hetzer('wolf', D.g[0])); if (i === 2) this.legFallen(D, p); if (i !== 0 && i !== 3) this.lager(D, p);
  },
  /* kleines Lager mit Feuer, ohne Kollision */
  lager(D, p) { const g = (D.m = new THREE.Group()), h = new Batch(), s = new Batch(), y = (x, z) => W.hoehe(p.x + x, p.z + z) - W.hoehe(p.x, p.z); for (let k = 0; k < 8; k++) s.add(steinGeo(k + 2, 1), 0x8a7a6a, 2.4 + Math.cos(k * 0.785) * 0.5, y(2.4, 0) + 0.04, Math.sin(k * 0.785) * 0.5, 0, k, 0, 0.16); h.box(1.9, 0.09, 0.75, 0x6a4a3a, 3.2, y(3.2, 2.2) + 0.06, 2.2, { ry: 0.3 }); h.box(0.34, 0.16, 0.7, 0xb09468, 4, y(4, 2) + 0.14, 2, { ry: 0.3 }); h.box(0.8, 0.5, 0.55, 0x7a4c2a, 1.4, y(1.4, 2.6) + 0.25, 2.6, { ry: -0.5 }); const f = new THREE.Mesh(W.flammeGeo, M.flamme); f.position.set(2.4, y(2.4, 0) + 0.1, 0); g.add(h.mesh(M.wood), s.mesh(M.rock), f); g.position.set(p.x, W.hoehe(p.x, p.z), p.z); W.scene.add(g); D.feuer = V3(p.x + 2.4, W.hoehe(p.x + 2.4, p.z) + 0.2, p.z); W.feuer.push(D.feuer); },
  legFallen(D, p) { for (let n = 0; n < 9; n++) { const a = n * 0.698 + rand(-0.15, 0.15), r = 9 + (n % 3) * 4.5, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = V3(x, W.hoehe(x, z), z); if (W.schieben(q.clone(), 0.4)) continue; const b = new Batch(); for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), 0xa02a1c, Math.cos(i * 2.1) * 0.04, 0.06 + Math.sin(i * 2.1) * 0.04, 0, 0, 0, Math.PI / 2); b.box(0.05, 0.11, 0.11, 0x2a2420, 0, 0.06, 0); b.box(1.5, 0.008, 0.008, 0xd8c8a0, 0, 0.14, 0); for (const s of [-1, 1]) b.box(0.03, 0.2, 0.03, 0x6a4a2c, s * 0.75, 0.08, 0); const m = b.mesh(M.mensch); m.position.copy(q); m.rotation.y = a + Math.PI / 2; W.scene.add(m); D.fallen.push({ pos: q, m, t: -1 }); } },
  falleWeg(D, f) { W.scene.remove(f.m); f.weg = true; D.fallen = D.fallen.filter(q => q !== f); },
  lauf(i, D, dt) {
    for (const f of [...D.fallen]) { const d = dist2d(f.pos.x, f.pos.z, P1.pos.x, P1.pos.z); if (f.t < 0) { if (d < (P1.duck ? 0.65 : 1.3) && P1.pos.y - f.pos.y < 0.9 && P1.hp > 0 && !(G.aktion && G.aktion.falle === f)) { f.t = 0.6; Ton.play('lunte', f.pos); } else if (d < 30 && Math.random() < dt * 1.6) FX.p(f.pos.clone().add(V3(0, 0.16, 0)), V3(rand(-0.3, 0.3), 0.8, rand(-0.3, 0.3)), 0xffd070, 0.05, 0.3, { a: 1, g: 2 }); } else if ((f.t -= dt) <= 0) { this.falleWeg(D, f); explosion(f.pos.clone().add(V3(0, 0.2, 0)), 4.6, 110, null, { feind: true }); } }
    for (const g of D.g) { if (g.tot || g.weg) continue; const d = g.pos.distanceTo(P1.pos); if (d < 60 && !g.heimlich && !g.markiert && W.sicht(P1.auge(), g.auge())) { g.markiert = true; if (!this.sagt[i]) { this.sagt[i] = true; UI.gross(this.L[i].name, this.L[i].kampf); } } }
  },
  weg(i) { const D = this.da[i]; if (!D) return; for (const g of D.g) { if (!g.tot || g.gefesselt) { g.weg = true; if (g.pferd) g.pferd.weg = true; } } for (const t of D.wolf) t.weg = true; for (const g of G.gegner) if (g.gruppe === 'steck' + i && !g.tot) g.weg = true; this.raeum(D); delete this.da[i]; aufraeumen(); },
  raeum(D) { for (const f of D.fallen) W.scene.remove(f.m); D.fallen = []; if (D.m) { W.scene.remove(D.m); D.m = null; W.feuer = W.feuer.filter(f => f !== D.feuer); } },
  /* Hauptmenü und Laden: alles abbauen */
  neu() { for (const i in this.da) this.weg(+i); this.sagt = {}; this.t = 0; },

  /* ---------- Fassen ---------- */
  gefangen(g) { g.heimlich = false; },
  gefesselt(g) { g.leer = true; g.markiert = false; Ton.play('erfolg'); UI.gross(g.T.name + ' ist gefesselt', 'Lade ' + this.L[g.si].er + ' auf dein Pferd und reite zum Anschlagbrett in Rotfels oder im Dorf'); },
  tot(g) { const D = this.da[g.si]; if (!D || g.zahlt) return; g.zahlt = true; D.tot++; this.pruefe(g.si); },
  pruefe(i) {
    const D = this.da[i], S = this.L[i]; if (!D || D.tot + D.lebend < D.g.length) { if (D && D.g.length > 1) UI.meldung('Jetzt fehlt noch ' + D.g.filter(g => !g.zahlt).map(g => g.T.name).join(' und ')); return; } const lohn = Math.round(S.lohn * (1 + 0.5 * D.lebend / D.g.length)); P1.stat.gefasst = (P1.stat.gefasst | 0) | (1 << i); P1.geld += lohn; RUF.gesucht(D); P1.punkt(); Ton.play('geld'); Ton.play('erfolg');
    UI.gross(D.lebend === D.g.length ? S.name + ': lebendig gefasst' : S.name + ' ist erledigt', `+${lohn} $ und 1 Fähigkeitspunkt`); this.raeum(D); delete this.da[i]; Mission.speichern(Mission.pause > 0);
  },
  /* eigenes Pferd in der Nähe */
  pferd(g) { const h = P1.eigen; return h && !h.tot && !h.weg && h.pos.distanceTo(g.pos) < 14 ? h : null; },
  /* Hinweise, die vor allem anderen kommen (findeAktion): abliefern, aufladen, entschärfen */
  hinweis() {
    if (!this.gilt()) return null; const p = P1.pos; for (const i in this.da) {
      const D = this.da[i]; for (const g of D.g) { if (g.auf && !g.zahlt && BRETTER.some(b => dist2d(b.x, b.z, p.x, p.z) < 9 && dist2d(b.x, b.z, g.pos.x, g.pos.z) < 20)) return { d: 0, text: g.T.name + ' abliefern', dauer: 0, fn: () => this.liefer(g) }; if (P1.pferd || !g.gefesselt || g.auf || g.zahlt || g.weg) continue; if (dist2d(g.pos.x, g.pos.z, p.x, p.z) < 2.5 && Math.abs(g.pos.y - p.y) < 2) { const h = this.pferd(g); return h ? { d: 0, text: 'Auf das Pferd laden', dauer: 0.9, fn: () => this.laden(g) } : { d: 0, text: 'Auf das Pferd laden', dauer: 0, fn: () => UI.meldung(TOUCH.an ? 'Ruf erst dein Pferd herbei (Hufeisen)' : 'Ruf erst dein Pferd herbei (H)') }; } }
      if (!P1.pferd) for (const f of D.fallen) if (f.t < 0 && dist2d(f.pos.x, f.pos.z, p.x, p.z) < 1.9) return { d: 0, text: 'Falle entschärfen', dauer: 0.8, falle: f, fn: () => { if (f.weg || f.t >= 0) return; this.falleWeg(D, f); P1.gib('pulver', 1); Ton.play('klick'); UI.meldung('Entschärft, +1 Schwarzpulver'); } };
    } return null;
  },
  laden(g) { const h = this.pferd(g); if (!h || g.auf) return; g.auf = h; h.ruf = false; g.mensch.root.visible = true; Ton.play('schritt'); UI.meldung(`${g.T.name} liegt auf dem Pferd. Zum Anschlagbrett in Rotfels oder im Dorf!`); },
  liefer(g) { const D = this.da[g.si]; if (!D || g.zahlt) return; g.zahlt = true; g.auf = null; g.weg = true; aufraeumen(); D.lebend++; this.pruefe(g.si); },

  /* ---------- Zettel ---------- */
  /* Kopfbild, einmal gezeichnet; der Bildschirm wird gleich danach neu gemalt */
  bild(i) {
    const S = this.L[i]; if (S.bild) return S.bild; if (!this.s) { this.s = new THREE.Scene(); this.s.background = new THREE.Color(0x8a6a42); const l = new THREE.DirectionalLight(0xfff0dd, 2.6); l.position.set(-2, 3, -4); this.s.add(l, new THREE.HemisphereLight(0xffffff, 0x9a7a55, 1.5)); this.c = new THREE.PerspectiveCamera(24, 1.15, 0.05, 20); }
    const wer = S.wer.filter(t => t.startsWith('s_')), L = wer.map((t, n) => { const m = new Mensch(GTYP[t].pal, 'revolver'); m.root.position.copy(MAIN.cam.position); m.root.updateMatrixWorld(true); /* nah an der Kamera, sonst nimmt es das grobe Modell */ for (let k = 0; k < 12; k++) m.pose(0.05, { ohneWaffe: true }); if (m.waffe) m.waffe.visible = false; m.root.position.set(wer.length > 1 ? (n ? 0.3 : -0.3) : 0, 0, n * 0.12); m.root.rotation.y = wer.length > 1 ? (n ? 0.2 : -0.2) : -0.3; m.root.traverse(q => { q.frustumCulled = false; }); this.s.add(m.root); return m; });
    const r = MAIN.r, v = r.domElement, pr = r.getPixelRatio(), b = Math.min(276, v.width), h = Math.min(240, v.height), c = document.createElement('canvas'); c.width = b; c.height = h; this.s.environment = MAIN.scene.environment; this.c.aspect = b / h; this.c.updateProjectionMatrix(); this.c.position.set(0, 1.62, wer.length > 1 ? -2.9 : -2.05); this.c.lookAt(0, 1.55, 0); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setViewport(0, 0, b / pr, h / pr); r.clear(); r.render(this.s, this.c); r.setViewport(0, 0, innerWidth, innerHeight); r.shadowMap.autoUpdate = sh; const g = c.getContext('2d'); g.filter = 'sepia(.85)'; g.drawImage(v, 0, v.height - h, b, h, 0, 0, b, h); for (const m of L) this.s.remove(m.root); return (S.bild = c.toDataURL('image/jpeg', 0.85));
  },
  zettel(i, unten) { const S = this.L[i]; return `<div class="karte hat"><h3>Gesucht: ${S.name}</h3><img src="${this.bild(i)}" alt="Steckbrief ${S.name}" style="width:100%;max-width:210px;border-radius:4px"><p>Wegen: ${S.tat}. ${S.hin}</p><div class="kosten"><span class="da">${S.lohn} $, lebendig ${Math.round(S.lohn * 1.5)} $</span></div>${unten}</div>`; },
  /* am Brett und im Inventar unter Handwerk */
  amBrett() { const i = this.haengt(); return i < 0 ? '' : this.zettel(i, `<button data-steck="${i}">Zettel mitnehmen</button>`); },
  karten() { if (G.art !== 'story') return ''; return this.L.map((_, i) => (this.hat(i) && !this.gefasst(i) ? this.zettel(i, '<p><small>Gibt er auf oder liegt er am Lasso, kannst du ihn fesseln und lebendig zum Brett bringen.</small></p>'.replace('Gibt er auf oder liegt er am Lasso, kannst du ihn', i === 2 || i === 3 ? 'Gibt sie auf oder liegt sie am Lasso, kannst du sie' : i === 5 ? 'Geben sie auf oder liegen sie am Lasso, kannst du sie' : 'Gibt er auf oder liegt er am Lasso, kannst du ihn')) : '')).join(''); }
};

class Gesuchter extends Gegner {
  constructor(typ, si, x, z, o = {}) { super(typ, x, z, { ...o, gruppe: 'steck' }); this.steckbrief = true; this.si = si; this.start = this.pos.clone(); this.ph = 'schleicht'; this.kalt = 0; this.heimlich = typ === 's_ned'; if (typ === 's_amos') { this.fest = true; const B = BERGE.find(b => b.k === 'silber'); this.plaetze = [...B.weg.slice(7), [-155.5, -156], B.aus].map(q => V3(q[0], 0, q[1])); this.pi = 3; } }
  alarm(p, kette) { if (this.ergibt || this.unten > 0) return; super.alarm(p, kette); }
  hoert(p, r) { if (this.ergibt || this.unten > 0 || this.heimlich) return; super.hoert(p, r); }
  /* kein einzelner Treffer reicht, auch nicht aus dem Hinterhalt */
  schaden(d, dir, o = {}) {
    if (this.tot) return; const B = this.bruder, B_da = B && !B.tot && !B.ergibt && !(B.unten > 0); if (this.ergibt || this.unten > 0) return super.schaden(d, dir, o); if (this.zust !== 'kampf' && o.leise) o = { ...o, leise: false, still: true }; d = Math.min(d, this.maxHp * 0.34); if (this.hp > this.maxHp * 0.25) d = Math.min(d, this.hp - this.maxHp * 0.12); /* damit er aufgeben kann */ if (this.heimlich) { this.heimlich = false; this.ph = 'sprung'; this.pt = 0; }
    if (B_da && d >= this.hp && (this.male = this.male || 0) < 2) { this.male++; this.hp = 1; this.unten = 16; this.ue = 0; this.zust = 'wache'; this.ruf = 0; Ton.play('schrei', this.pos); UI.meldung(`${this.T.name} geht zu Boden. ${B.T.name} will ihm aufhelfen!`); return; }
    super.schaden(d, dir, o); if (!this.tot && this.hp < this.maxHp * 0.25 && !this.gefragt && !B_da && !this.pferd) { this.gefragt = true; if (Math.random() < 0.6) this.gibAuf(); }
  }
  gibAuf(liegt) { this.ergibt = true; this.liegend = liegt; this.zust = 'wache'; this.heimlich = false; this.ruf = 0; this.v.set(0, 0, 0); if (this.liegt) KNIFF.auf(this); Ton.play('erfolg'); UI.meldung(`${this.T.name} gibt auf! Geh hin und ${TOUCH.an ? 'halte den Hinweis' : 'halte E'}, um ${STECK.L[this.si].er === 'sie' && !this.bruder ? 'sie' : 'ihn'} zu fesseln`); }
  stirb(dir) { const lag = this.unten > 0 || this.liegend; super.stirb(dir); if (lag) { const m = this.mensch; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.fall = 0.93; this.vorn = false; } this.ergibt = false; this.unten = 0; STECK.tot(this); }
  update(dt) {
    if (this.gefesselt) return this.traeg(dt); if (this.tot) return super.update(dt); if (this.liegt) { this.zuSehen(); if (KNIFF.liegen(this, dt)) return; }
    if (this.ergibt) { this.zuSehen(); this.v.set(0, 0, 0); this.sieht = false; this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); if (this.liegend) return KNIFF.haltung(this, dt, 1); this.yaw = dampAngle(this.yaw, Math.atan2(-(P1.pos.x - this.pos.x), -(P1.pos.z - this.pos.z)), 5, dt); return this.haendeHoch(dt); }
    if (this.unten > 0) { this.zuSehen(); this.unten -= dt; this.ue = Math.min(1, this.ue + dt * 4); KNIFF.haltung(this, dt, this.ue); const B = this.bruder; if (this.unten <= 0 || B.tot || B.ergibt || B.unten > 0 || B.gefesselt) { this.unten = 0; this.gibAuf(true); } return; }
    if (this.wirr > 0) return super.update(dt); const B = this.bruder; if (B && B.unten > 0 && !(this.zuck > 0.1) && this.helfe(B, dt)) return;
    if (this.typ === 's_amos' && this.lauf_ && this.wechsle(dt)) return; if (this.typ === 's_ned') return this.schleich(dt); if (this.pferd) return this.fliehe(dt); super.update(dt);
  }
  pose(dt, pitch, dreh) {
    if (this.typ !== 's_ned' || this.tot) return super.pose(dt, pitch, dreh); const m = this.mensch, c = Math.cos(this.yaw), s = Math.sin(this.yaw), u = clamp(1 - (this.hiebT || 0) / 0.45, 0, 1), k = this.hiebT > 0 ? smooth(0, 0.35, u) * smooth(1, 0.6, u) : 0; m.root.position.copy(this.pos); m.root.rotation.y = this.yaw;
    m.pose(dt, { vor: -(this.v.x * s + this.v.z * c), seit: this.v.x * c - this.v.z * s, duck: this.duck, ohneWaffe: true, pitch: 0, haende: H => { const R = V3(0.3, 1.12, -0.26).lerp(V3(0.02, 1.34, -0.66), k); armLoesen(H, 1, V3(-0.3, 1.02, -0.22), griffDreh.frei, V3(-0.9, -0.5, 0.3)); armLoesen(H, 0, R, griffDreh.pistole, V3(0.9, -0.5, 0.4)); Griff.klinge(m, R, V3(-0.15, 0.1 - k * 0.2, -1).normalize()); } });
  }
  haendeHoch(dt) { const m = this.mensch; m.root.position.copy(this.pos); m.root.rotation.y = this.yaw; m.pose(dt, { duck: true, ohneWaffe: true, pitch: -0.1, haende: H => { for (const i of [0, 1]) { const s = i ? -1 : 1; armLoesen(H, i, V3(s * 0.34, 1.72 + Math.sin(G.t * 3 + i) * 0.01, -0.12), LAGERLEBEN.hq(i, [0, 1, -0.1], [-0.3, 0, -0.9]), V3(s, -0.5, 0.1)); } } }); if (m.messer) m.messer.visible = false; }
  /* gefesselt am Boden oder quer über dem Pferd */
  traeg(dt) {
    const h = this.auf; this.mensch.root.visible = this.pos.distanceTo(P1.pos) < 200; if (!h) { this.lieg0 = Math.min(1, (this.lieg0 || 0) + dt * 2); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y + 0.3), 12, dt); if (this.pos.distanceTo(P1.pos) < 60) KNIFF.haltung(this, dt, this.lieg0); return; }
    if (h.tot || h.weg) { this.auf = null; this.pos.copy(h.pos); this.pos.x += 1.3; W.schieben(this.pos, 0.4); this.pos.y = W.boden(this.pos.x, this.pos.z, this.pos.y); UI.meldung(this.T.name + ' ist vom Pferd gerutscht'); return; }
    const zwei = this.bruder && this.bruder.auf === h && this.si === 5 && this.typ === 's_ruben', R = h.richtung(), q = h.yaw + Math.PI / 2, hinten = zwei ? -0.98 : -0.56, hoch = h.modell.leib.position.y + 1.47 + (zwei ? 0.02 : 0); this.yaw = q; this.pos.copy(h.pos); KNIFF.haltung(this, dt, 1); const m = this.mensch; m.leib.rotation.z = 0; m.root.position.set(h.pos.x + R.x * hinten - Math.sin(q) * 0.95, h.pos.y + hoch, h.pos.z + R.z * hinten - Math.cos(q) * 0.95);
  }
  /* die Brüder: aufhelfen */
  helfe(B, dt) { const d = dist2d(B.pos.x, B.pos.z, this.pos.x, this.pos.z); this.zuSehen(); this.sieht = false; if (d > 1.5) { this.ht = 0; this.duck = false; this.geh(dt, B.pos.x, B.pos.z, 4.6); this.yaw = dampAngle(this.yaw, Math.atan2(-this.v.x, -this.v.z), 9, dt); } else { this.v.set(0, 0, 0); this.duck = true; this.yaw = dampAngle(this.yaw, Math.atan2(-(B.pos.x - this.pos.x), -(B.pos.z - this.pos.z)), 9, dt); this.ht = (this.ht || 0) + dt; if (this.ht > 2.4) { this.ht = 0; B.unten = 0; B.hp = B.maxHp * 0.45; KNIFF.auf(B); B.alarm(P1.pos, false); UI.meldung(`${B.T.name} steht wieder`); } } this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); super.pose(dt, 0, 0); return true; }
  /* Amos: nach jedem Schuss ein Stück den Weg hinauf oder hinunter */
  schiess(d) { super.schiess(d); if (this.typ === 's_amos') this.lauf_ = 0.35; }
  wechsle(dt) {
    if (this.lauf_ > 0 && this.lauf_ < 1) { this.lauf_ -= dt; if (this.lauf_ > 0) return false; const L = this.plaetze; this.pi = clamp(this.pi + (this.pi <= 0 ? 1 : this.pi >= L.length - 1 ? -1 : Math.random() < 0.5 ? 1 : -1), 0, L.length - 1); this.lauf_ = 9; }
    const Z = this.plaetze[this.pi]; this.zuSehen(); this.sieht = false; this.duck = false; this.lauf_ -= dt; const da = this.geh(dt, Z.x, Z.z, 5.2); if (this.v.lengthSq() > 0.2) this.yaw = dampAngle(this.yaw, Math.atan2(-this.v.x, -this.v.z), 8, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); super.pose(dt, 0, 0); if (da || this.lauf_ < 1.2) { this.lauf_ = 0; this.v.set(0, 0, 0); this.feuer = rand(1, 1.8); this.letzte = P1.pos.clone(); } return true;
  }
  /* Ned: schleicht nachts in den Rücken, springt vor, sticht und verschwindet wieder */
  schleich(dt) {
    const p = P1, dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz), sicht = W.sicht(p.auge(), this.auge()); this.zuSehen(); this.zuck -= dt; this.kalt -= dt; this.hiebT = Math.max(0, (this.hiebT || 0) - dt); this.pt = (this.pt || 0) + dt; this.sieht = false; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), schaut = d < 24 && sicht && (-s * -dx - c * -dz) / (d || 1) > 0.72; let blick = this.yaw;
    if (Himmel.nacht < 0.35 && this.ph !== 'sprung' && (d > 30 || !sicht)) { if (d < 90) UI.meldung('Im Morgengrauen ist Sichel-Ned verschwunden'); return STECK.weg(this.si); } if (this.ph === 'schleicht') { this.heimlich = d > 6 || !schaut; this.zust = this.zust === 'kampf' ? 'suche' : this.zust; this.duck = d < 22; const fern = d > 75 || p.hp <= 0, x = fern ? this.start.x : p.pos.x + s * 1.6, z = fern ? this.start.z : p.pos.z + c * 1.6; this.geh(dt, x, z, d > 22 ? 4.8 : 2.9); if (!fern && ((schaut && d < 13) || d < 3.4)) { this.ph = 'sprung'; this.pt = 0; this.stiche = 0; this.heimlich = false; this.markiert = true; this.zust = 'kampf'; this.letzte = p.pos.clone(); Ton.play('alarm', this.pos); if (!STECK.sagt[1]) { STECK.sagt[1] = true; UI.gross('Sichel-Ned', STECK.L[1].kampf); } } }
    else if (this.ph === 'sprung') { this.duck = false; this.zust = 'kampf'; this.letzte = p.pos.clone(); const q = d > 4 ? Math.sin(G.t * 5) * 2 : 0; if (d > 1.15) this.geh(dt, p.pos.x + (dz / (d || 1)) * q, p.pos.z - (dx / (d || 1)) * q, 6.9); else this.v.multiplyScalar(Math.exp(-9 * dt)); blick = Math.atan2(-dx, -dz); if (d < 1.75 && Math.abs(p.pos.y - this.pos.y) < 1.9 && this.kalt <= 0 && p.hp > 0) { this.kalt = 1.15; this.hiebT = 0.45; this.stiche++; Ton.play('messer', this.pos); p.schaden(this.T.dmg * G.schwer, this.pos); } if ((this.stiche >= 2 && this.hiebT <= 0) || this.pt > 9) { this.ph = 'weicht'; this.pt = 0; } }
    else { this.duck = false; this.geh(dt, this.pos.x - dx / (d || 1) * 9, this.pos.z - dz / (d || 1) * 9, 6.6); if (this.pt > 3.6 || d > 26) { this.ph = 'schleicht'; this.zust = 'suche'; this.markiert = false; this.t = 9; this.letzte = p.pos.clone(); } }
    if (this.ph !== 'sprung' && this.v.lengthSq() > 0.1) blick = Math.atan2(-this.v.x, -this.v.z); this.yaw = dampAngle(this.yaw, blick, 9, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); this.pose(dt, 0, 0);
  }
  /* Die Staubkönigin: auf dem Kutschweg davon, schießt nach hinten */
  fliehe(dt) {
    const h = this.pferd, p = P1, d = h.pos.distanceTo(p.pos), W_ = KUTSCHE.WEG; this.zuck -= dt; this.zuSehen(); if ((this.denk -= dt) <= 0) { this.denk = 0.22; this.sieht = p.hp > 0 && d < WETTER.sichtweite(this.zust === 'kampf' ? 90 : 48) && W.sicht(this.auge(), p.auge()) && !KNIFF.zu(this.auge(), p.auge()); } if (this.zust !== 'kampf' && ((this.sieht && (this.wach += dt * (p.duck ? 0.35 : 0.9)) > 1) || this.zust === 'suche')) this.alarm(p.pos); let pitch = 0, dreh = 0;
    if (this.wi === undefined) { let b = 1e9; W_.forEach((q, i) => { const e = dist2d(q[0], q[1], h.pos.x, h.pos.z); if (e < b) { b = e; this.wi = i; } }); this.wr = 1; } const n = W_.length, um = i => ((i % n) + n) % n; let Z = W_[this.wi]; if (dist2d(Z[0], Z[1], h.pos.x, h.pos.z) < 7) { this.wi = um(this.wi + this.wr); Z = W_[this.wi]; }
    if (this.zust === 'kampf') { /* der Spieler steht im Weg: umdrehen */ if ((this.wt = (this.wt || 0) - dt) < 0 && d < 30) { const a = Math.hypot(Z[0] - h.pos.x, Z[1] - h.pos.z) || 1; if (((Z[0] - h.pos.x) * (p.pos.x - h.pos.x) + (Z[1] - h.pos.z) * (p.pos.z - h.pos.z)) / (a * (d || 1)) > 0.6) { this.wr *= -1; this.wi = um(this.wi + this.wr); this.wt = 5; } } h.kurs(dt, Z[0], Z[1], d > 60 ? 6.5 : d > 35 ? 9.4 : 11); dreh = clamp(wrapAngle(Math.atan2(-(p.pos.x - h.pos.x), -(p.pos.z - h.pos.z)) - h.yaw), -2.2, 2.2); pitch = Math.atan2(p.auge().y - this.auge().y, d); this.letzte = p.pos.clone(); if (this.laden > 0) { if ((this.laden -= dt) <= 0) this.mag = this.T.mag; } else if (this.sieht && d < 55 && p.hp > 0 && (this.feuer -= dt) <= 0) this.schiess(d); }
    else h.kurs(dt, Z[0], Z[1], 2.6); this.pos.copy(h.pos); this.v.set(0, 0, 0); this.yaw = h.yaw + dreh; super.pose(dt, pitch, dreh);
  }
}
