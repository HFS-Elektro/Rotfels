'use strict';
/* Mehrspieler: das Raumschiff als eigenes Level. Ergänzt NETZ (7f-netz.js), solange NETZ.schiff gilt; Räume, Türen und Plätze kommen aus 6c-portale.js.
   Der ganze Stand ist BORD.S: Schritt, Zähler der Neuanfänge, Energiekerne (3 Bit), Verstärkung des Wächters, Uhr vor der Brücke. Nur der Gastgeber
   ändert ihn (rechne, macht) und schickt ihn in jeder Weltnachricht mit (bau, lies). Alles andere, also Türen, Fundstücke, Waffen, Gespräche und
   der Platz nach einem Neuanfang, leitet jedes Gerät in schau selbst daraus ab. So stimmt es auch für Nachzügler und nach einem Gastgeberwechsel.
   Auftrag.akt bleibt dabei null, PORTAL.innen ist gesetzt. */
const BORDFELDER = 5, BORDWARTE = 30, BT = { tat: 1, kern: 2 };
/* Zum Nummernkreis von SCHIFFSCHRITTE, von dort kommt cp. rob = Roboter für einen Spieler, mehr = Plätze für weitere, je = so viele davon je Mitspieler */
const BORDSCHRITTE = [
  { text: 'Seht euch das leuchtende Pult an', ziel: () => SCHIFF.p(3.6, 1, 3.9), taste: ['Leuchtendes Pult berühren', 3.6, 4.1, 2.4, 0], sagt: [] },
  { text: 'Geht in die Waffenkammer und holt die Blaster', ziel: () => SCHIFF.p(0, 1, -18), taste: ['Blaster nehmen', 0, -18, 2.6, 0.4],
    sagt: [[ORA, 'Besucher erkannt. Mehrere. Ihr seid auf einem Raumschiff, weit über eurem Tal.'], [ORA, 'Der Wächter hat die Besatzung vertrieben. Helft mir, dann bringe ich euch heim. In der Waffenkammer liegt für jeden ein Blaster.']] },
  { text: n => `Alarm! Schaltet die Wachroboter aus: noch ${n}`, alarm: 14, kampf: true, jagd: true, je: 2, rob: [['robo', -7.5, -20], ['robo', 7.5, -20], ['robo', -7, -11.5], ['robo', 7, -11.5]], mehr: [[-8.5, -16], [8.5, -16], [-3, -25], [3, -25], [-8, -25], [8, -25], [-3, -11], [3, -11]],
    sagt: [[ORA, 'Der Wächter hat euch bemerkt. Haltet die Schusstaste gedrückt, die Energiezelle lädt sich von selbst wieder auf.']] },
  { text: () => `Startet im Maschinenraum die drei Energiekerne: ${BORD.kerne()} von 3`, je: 1, rob: [['robo', -15, -14.5], ['robo', -26.5, -17], ['robostark', -23, -24], ['robo', -17, -25]], mehr: [[-29, -18], [-16, -21], [-24, -11.5], [-30, -21]],
    ziel() { const k = SCHIFF.kerne.filter((q, i) => !(BORD.S.kern >> i & 1)).map(q => SCHIFF.p(q.position.x, 1, q.position.z)); return k.sort((a, b) => a.distanceTo(P1.pos) - b.distanceTo(P1.pos))[0] || null; },
    sagt: [[ORA, 'Gut geschossen. Das Archiv liegt hinter einem Kraftfeld. Startet die drei Energiekerne, dann kann ich es abschalten.'], [ORA, 'Die Wachen im Maschinenraum wissen noch nichts von euch.']] },
  { text: 'Das Kraftfeld ist aus. Holt im Archiv die Laserschwerter', ziel: () => SCHIFF.p(22, 1, -18), taste: ['Laserschwert nehmen', 22, -18, 2.5, 0.4], sagt: [[ORA, 'Das Kraftfeld ist aus. Im Archiv liegt die Klinge der alten Kapitänin. Ich kann sie für jeden von euch nachbauen.']] },
  { text: n => `Probiert die Laserschwerter aus: noch ${n} Roboter. ${_zielen()}, um Schüsse zurückzulenken`, alarm: 8, kampf: true, jagd: true, je: 2, rob: [['robo', 12.5, -15], ['robo', 12.5, -21], ['robo', 13.5, -18]], mehr: [[17.5, -11.5], [17.5, -24.5], [12, -12.5], [12, -23.5], [17, -15.5], [17, -20.5], [23.5, -11], [23.5, -25]],
    get sagt() { return [[ORA, `${_zielen()} und sieh den Schützen an: Die Klinge wirft seine Schüsse zurück.`]]; } },
  { text() { const [n, s] = BORD.zaehl(); return s < 2 ? 'Geh auf die Brücke und stell den Wächter' : `Geht alle auf die Brücke: ${n} von ${s} sind da` + (BORD.S.uhr > 0 ? `, die anderen werden in ${Math.ceil(BORD.S.uhr)} s geholt` : ''); }, ziel: () => SCHIFF.p(0, 1, -40),
    sagt: [[ORA, 'Jetzt zur Brücke. Der Wächter trägt einen Schild: Schüsse prallen fast alle ab. Die Klinge nicht, und zurückgelenkte Schüsse auch nicht.']] },
  { text: n => 'Besiegt den Wächter mit dem Laserschwert' + (n > 1 ? `, dazu ${n - 1} Roboter` : ''), alarm: 9, kampf: true, jagd: true, je: 0, rob: [['waechter', 0, -52.5]], mehr: [], ziel() { const b = BORD.boss(); return b && b.pos.distanceTo(P1.pos) > 14 ? b.pos : null; }, sagt: [['Der Wächter', 'Eindringlinge. Dieses Schiff braucht keine Menschen mehr.']] },
  { text: 'Übernehmt am Kommandopult das Schiff', ziel: () => SCHIFF.p(0, 1, -56.8), taste: ['Kommandopult übernehmen', 0, -56.6, 2.4, 1], sagt: [] },
  { text: 'Geht durch das Tor am Eingang der Brücke nach Hause', ziel: () => SCHIFF.p(0, 1, -39.6), taste: ['Nach Hause gehen', 0, -39.8, 2.4, 0.4], sagt: [[ORA, 'Der Wächter ist abgeschaltet. Das Schiff gehört wieder sich selbst. Danke, Fremde.'], [ORA, 'Das Tor hinter euch ist offen. Kommt gut heim.']] }
];

const BORD = {
  an: false, da: false, S: null, v: null, cover: null, unten: 0,
  leer: () => ({ sch: 0, lauf: 0, kern: 0, ph: 0, uhr: 0 }),
  get s() { return BORDSCHRITTE[this.S.sch]; },
  kerne() { return [1, 2, 4].filter(b => this.S.kern & b).length; },
  boss: () => G.gegner.find(g => g.typ === 'waechter' && !g.tot),

  /* ---------- Betreten und Verlassen (aus NETZ.start und MAIN.raeumen) ---------- */
  start(V) {
    this.rein(); this.da = false; this.unten = 0; this.S = this.leer(); this.v = { sch: null, lauf: 0, kern: 0, ph: 0 };
    /* Seite des Gastgebers neu geladen, sonst niemand da: am selben Schritt weiter */
    if (NETZ.host) { if (V) this.S.sch = clamp(V.sch | 0, 0, BORDSCHRITTE.length - 1); this.beginne(); this.da = true; } this.stand(); this.platz(); UI.gross('Das fremde Schiff', 'Kommt gemeinsam wieder nach Hause');
  },
  /* nur an Bord gehen, ohne die Schritte; so nutzt es auch das Gefecht (7j-gefecht.js) */
  rein() { const P = PORTALE.raumschiff; this.weg(); this.an = true; this.cover = W.cover; PORTAL.innen = P; PORTAL.hin(P.welt(), P); for (const t of SCHIFF.tueren) { t.k = 0; t.c.off = false; SCHIFF.stell(t); } },
  weg() { if (!this.an) return; this.an = this.da = false; SCHIFF.aus(); PORTAL.innen = null; W.cover = this.cover; PORTAL.heim(); },
  /* Jeder steht neben den anderen am Anfang des Schritts */
  platz() { const [x, z, yaw] = SCHIFFSCHRITTE.filter(s => !s.solo)[this.S.sch].cp, q = [0, 1.2, -1.2, 2.4, -2.4][(NETZ.ich || 1) - 1], p = SCHIFF.p(x + Math.cos(yaw) * q, 0, z - Math.sin(yaw) * q); W.schieben(p, 0.4); P1.pos.copy(p); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = P1.duck = false; P1.yaw = yaw; P1.pitch = 0; P1.schwimmt = P1.getaucht = false; },

  /* ---------- Regeln (nur Gastgeber) ---------- */
  /* Roboter des Schritts aufstellen; bei mehreren Spielern kommen welche dazu, und der Wächter hält mehr aus */
  beginne() {
    const S = this.S, s = this.s, n = NETZ.anzahl(); S.kern = S.ph = S.uhr = 0; this.unten = 0; if (S.sch === 4) entferne(g => !g.tot && g.zust !== 'kampf'); if (!s.rob) return;
    for (const [t, x, z] of [...s.rob, ...s.mehr.slice(0, s.je * (n - 1)).map(q => ['robo', ...q])]) SCHIFF.robo(t, x, z, { ...(s.jagd ? { jagd: true } : {}), hpF: this.hpF(t, n) });
  },
  hpF: (typ, n) => (typ === 'waechter' ? 1 + 0.6 * (n - 1) : 1),
  weiter() { this.S.sch++; this.beginne(); },
  /* Alle liegen: der Schritt fängt noch einmal an */
  nochmal() { entferne(() => true); this.S.lauf++; this.beginne(); },
  alleUnten(dt) { const n = performance.now(), L = [P1, ...[...NETZ.gast.values()].filter(q => q.da && n - q.zuletzt < 1e4)]; this.unten = L.every(q => q.hp <= 0) ? this.unten + dt : 0; return this.unten > 2.5; },
  aufBruecke: p => p.z < SCHIFF.o[2] - 40.5,
  /* wie viele der Lebenden schon auf der Brücke sind, für Anzeige und Regel */
  zaehl() { const L = [P1, ...[...NETZ.gast.values()].filter(q => q.da && !q.fort)].filter(q => q.hp > 0); return [L.filter(q => this.aufBruecke(q.pos)).length, L.length]; },
  rechne(dt) {
    const S = this.S; if (this.alleUnten(dt)) return this.nochmal(); const n = lebt('schiff');
    if (this.s.kampf && !n) return this.weiter(); if (S.sch === 3 && S.kern === 7) return this.weiter();
    if (S.sch === 6) { const [a, s] = this.zaehl(); if (!a) S.uhr = 0; else if (a === s) this.weiter(); else if (!S.uhr) S.uhr = BORDWARTE; else if ((S.uhr -= dt) <= 0) this.weiter(); }
    else if (S.sch === 7) { const b = this.boss(), f = b ? b.hp / b.maxHp : 1; if ((S.ph === 0 && f < 0.66) || (S.ph === 1 && f < 0.33)) { S.ph++; [[-12.5, -45], [12.5, -45], [9.5, -43.5], [-9.5, -43.5], [12.5, -48]].slice(0, 1 + NETZ.anzahl()).forEach(([x, z], i) => SCHIFF.robo(S.ph === 2 && i === 1 ? 'robostark' : 'robo', x, z, { jagd: true })); } }
  },
  /* Was ein Spieler getan hat, gilt nur für den Schritt, den er dabei vor sich hatte */
  tat(was, x = 0) { NETZ.folgt ? NETZ.melde(1, 'S', was, x, this.S.sch) : this.macht(was, x, this.S.sch); },
  macht(was, x, sch) {
    const S = this.S; if (!NETZ.host || NETZ.vorbei || sch !== S.sch) return;
    if (was === BT.tat && this.s.taste) return sch === BORDSCHRITTE.length - 1 ? NETZ.ende() : this.weiter();
    if (was === BT.kern && sch === 3 && [0, 1, 2].includes(x) && !(S.kern >> x & 1)) { S.kern |= 1 << x; if (this.kerne() === 2) for (const [a, b] of [[-12.5, -12], [-12.5, -20], [-12.5, -15], [-12.5, -23], [-12.5, -17.9]].slice(0, 1 + NETZ.anzahl())) SCHIFF.robo('robo', a, b, { jagd: true }); }
  },

  /* ---------- Abgleich: BORDFELDER Zahlen in der Weltnachricht ---------- */
  bau(A) { const S = this.S; A.push(S.sch, S.lauf, S.kern, S.ph, Math.ceil(S.uhr * 10)); },
  lies(A, i) { const z = (k, max) => clamp(Math.round(A[i + k]), 0, max); Object.assign(this.S, { sch: z(0, BORDSCHRITTE.length - 1), lauf: z(1, 1e6), kern: z(2, 7), ph: z(3, 2), uhr: z(4, 9999) / 10 }); this.da = true; },

  /* ---------- Auf jedem Gerät ---------- */
  update(dt) { SCHIFF.tick(dt); if (NETZ.host && !NETZ.vorbei) this.rechne(dt); if (this.da) this.schau(); if (P1.pos.y < SCHIFF.o[1] - 6) this.platz(); },
  /* Türen, Kraftfeld, Fundstücke und Tore ergeben sich aus dem Schritt */
  stand() {
    const S = SCHIFF, n = this.S.sch, auf = { gang1: n >= 1, waffen: n >= 1, kern: n >= 3, tresor: n >= 4, gang2: n >= 6, bruecke: n >= 6 && n !== 7 }; for (const id in auf) S.sperr(id, !auf[id]);
    S.feld.visible = n < 4; S.feldCol.off = n >= 4; S.fundB.visible = n < 2; S.fundS.visible = n < 5; S.tor[0].visible = false; S.tor[1].visible = n === 9; this.lichter();
  },
  lichter() { SCHIFF.kerne.forEach((k, i) => { k.material = this.S.sch > 3 || this.S.kern >> i & 1 ? M.ampelAn : M.ampelZu; }); },
  stationen() { for (const q of SCHIFF.station) { q.voll = true; q.q.visible = true; } },
  /* Blaster und Schwert bekommt jeder, sobald einer sie geholt hat, auch wer später kommt */
  waffen() { const n = this.S.sch; if (n >= 2 && !P1.waffen.blaster) { P1.gibWaffe('blaster'); P1.gibMun('zelle', 72); } if (n >= 5 && !P1.waffen.schwert) P1.gibWaffe('schwert'); },
  schau() {
    const S = this.S, v = this.v, erst = v.sch === null, neu = v.sch !== S.sch;
    if (neu || v.lauf !== S.lauf) {
      const alt = v.sch; Object.assign(v, { sch: S.sch, lauf: S.lauf, kern: S.kern, ph: S.ph }); this.stand(); SCHIFF.alarm = this.s.alarm || 0; if (this.s.alarm) Ton.play('alarm');
      if (erst) this.platz(); else if (neu) { Ton.play('erfolg'); for (let i = alt; i < S.sch; i++) if (BORDSCHRITTE[i].kampf) { P1.verband++; P1.punkt(); } }
      else { UI.dq = []; if (P1.hp <= 0) NETZ.auf(100); this.stationen(); this.platz(); UI.gross('Noch einmal von vorn', 'Das Schiff hat euch wieder zusammengeflickt'); }
      /* der Wächter sperrt die Brücke: wer noch draußen ist, wird hineingeholt */ if (S.sch === 7 && P1.pos.z > SCHIFF.o[2] - 38.5) this.platz(); if (neu) UI.dialog(this.s.sagt); this.waffen(); return;
    }
    if (v.kern !== S.kern) { SCHIFF.kerne.forEach((k, i) => { if (S.kern >> i & 1 && !(v.kern >> i & 1)) { const p = SCHIFF.p(k.position.x, 1.6, k.position.z); Ton.play('portal', p); FX.funken(p, V3(0, 1, 0), 0x60e080, 20); } }); v.kern = S.kern; this.lichter(); if (this.kerne() === 2) SCHIFF.alarm = 6; }
    if (v.ph !== S.ph) { v.ph = S.ph; SCHIFF.alarm = 6; UI.meldung('Der Wächter ruft Verstärkung'); }
  },
  text() { if (!this.da) return 'Gleich geht es los'; const t = this.s.text; return (typeof t === 'function' ? this.s.text(lebt('schiff')) : t) + ' · ' + NETZ.zahl(); },
  ziel() { return this.da && this.s.ziel ? this.s.ziel() : null; },
  aktion(add) {
    if (!this.da) return; const t = this.s.taste; if (t) add(SCHIFF.p(t[1], 0, t[2]), t[3], t[0], () => this.tat(BT.tat), t[4]);
    if (this.S.sch === 3) SCHIFF.kerne.forEach((k, i) => { if (!(this.S.kern >> i & 1)) add(SCHIFF.p(k.position.x, 0, k.position.z), 2.1, 'Energiekern starten', () => this.tat(BT.kern, i), 1.4); }); SCHIFF.stationen(add);
  },
  /* Der Schuss eines Roboters kommt beim Gast als Schaden an. Hält er das Schwert richtig, fliegt der Schuss von hier zurück; true = abgewehrt */
  abwehr(von) {
    const d = P1.auge().sub(von).normalize(); if (!P1.wehrtAb(d)) return false; const g = G.gegner.filter(g => !g.tot).sort((a, b) => a.pos.distanceTo(von) - b.pos.distanceTo(von))[0], T = g ? g.T : GTYP.robo; P1.lenkZurueck(P1.auge(), d, { ...WAFFEN[T.w], dmg: T.dmg, strahl: T.strahl }, g); return true;
  },

  /* ---------- Gastgeberwechsel ---------- */
  uebernimm() {
    const n = NETZ.anzahl(); this.unten = 0; for (const g of G.gegner.filter(g => g instanceof Nachbild && !g.tot)) { const q = new Gegner(g.typ, g.pos.x, g.pos.z, { y: g.pos.y + 0.5, gruppe: 'schiff', hpF: this.hpF(g.typ, n), ...(g.zust === 'kampf' ? { jagd: true } : {}) }); q.leer = true; q.nid = g.nid; q.hp = Math.max(1, q.maxHp * g.hp / g.maxHp); q.pos.copy(g.pos); q.yaw = g.yaw; q.markiert = g.markiert; g.weg = true; } aufraeumen();
    /* noch nie etwas vom alten Gastgeber gehört: von vorn */ if (!this.da) { this.da = true; this.beginne(); }
  }
};
