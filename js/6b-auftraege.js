'use strict';
/* Nebenaufträge vom Anschlagbrett: Pferderennen, Kopfgeld, Zugüberfall, Duell, Schießwettbewerb.
   Solange einer läuft, ruht die Geschichte (Mission.update, text und ziel fragen zuerst hier nach). */

/* stand/blick: Platz und Blickrichtung für Duell (d) und Schießstand (s) */
const BRETTER = [
  { ort: 'stadt', x: 6.4, z: -7.5, rot: 0, strecke: 'ranch', d: [-30, 0, -17, 0], s: [-64, -6, -74, -7.4] },
  { ort: 'dorf', x: -198, z: 211, rot: 0, strecke: 'furt', d: [-204, 177, -191, 177], s: [-212, 180, -222, 180] }
];
const STRECKEN = {
  ranch: { name: 'Ranchrennen', runden: 2, start: [-72, 2], tore: [[-98, -17], [-126, -26], [-158, -26], [-188, -31], [-150, -25], [-110, -21], [-82, 2], [-78, 32], [-84, 54], [-62, 32], [-64, 6]], wer: [['Lucky Tom', 'bandit1'], ['Rosa Vance', 'buerger'], ['Pete Dunn', 'bandit3']] },
  furt: { name: 'Ritt durch die Furt', start: [-176, 178], tore: [[-150, 151], [-130, 121], [-114, 96], [-92, 82], [-80, 64], [-92, 82], [-114, 96], [-130, 121], [-150, 151], [-176, 178]], wer: [['Heller Stern', 'krieger0'], ['Kleiner Wolf', 'krieger1'], ['Stille Feder', 'krieger2']] }
};
const GESUCHT = [
  { name: 'Joe Finch', tat: 'Viehdiebstahl', typ: 'revolver', bande: ['revolver'], lohn: 45 },
  { name: 'Silas Crane', tat: 'Postraub', typ: 'gewehr', bande: ['revolver', 'revolver'], lohn: 60 },
  { name: 'Maddox', tat: 'Überfall auf Siedler', typ: 'flinte', bande: ['revolver', 'gewehr'], lohn: 70 },
  { name: 'Die Schlange', tat: 'Pferdediebstahl', typ: 'r:revolver', bande: ['r:revolver'], lohn: 75 },
  { name: 'Hank Mercer', tat: 'Bankraub', typ: 'gewehr', bande: ['flinte', 'revolver', 'gewehr'], lohn: 90 },
  { name: 'Der Prediger', tat: 'Mord', typ: 'flinte', bande: ['gewehr', 'gewehr', 'r:revolver'], lohn: 110 }
];
for (const k in STRECKEN) { const S = STRECKEN[k], T = S.tore; for (let i = 1; i < (S.runden || 1); i++) S.tore = S.tore.concat(T); }
/* Freier Platz für ein Lager in der Nähe eines Bretts; ok = weitere Bedingung */
function lagerPlatz(b, ok) { let p = null; for (let i = 0; i < 900 && !p; i++) { const u = rand(6.283), r = rand(95, 190), q = V3(b.x + Math.cos(u) * r, 0, b.z + Math.sin(u) * r); if (Math.hypot(q.x, q.z) > 330 || wegDist(q.x, q.z).d > 24 || W.hoehe(q.x, q.z) < 1.5 || W.normale(q.x, q.z).y < 0.95 || [...Object.values(ORTE), ...RUFLAND].some(o => dist2d(o.x, o.z, q.x, q.z) < o.r + 42) || (ok && !ok(q))) continue; q.y = W.hoehe(q.x, q.z); if (!W.schieben(q.clone(), 1.6)) p = q; } return p || freiePos(b.x + 110, b.z - 20, 20); }
/* Wachen auf dem Zug: Art, Laufstrecke ab Lok von/bis, Spur, Höhe über dem Gleis. Allein höchstens die ersten sechs */
const ZUGWACHEN = [['revolver', 13, 16, 0.1, 1.225], ['flinte', 21.8, 24.4, 0.15, 1.225], ['gewehr', 20, 25, 0, 3.85], ['revolver', 27.6, 30.6, -0.45, 1.225], ['gewehr', 31.2, 32.7, 0.1, 1.225], ['revolver', 14, 16.2, -0.3, 1.225], ['revolver', 19.6, 21.5, 0.5, 3.85], ['gewehr', 23.5, 25.5, -0.5, 3.85], ['revolver', 21.5, 23.5, 0.55, 3.85]];
function zugWache([typ, l, r, z, h]) { const e = (l + r) / 2, x = Zug.x + e, g = new Gegner(typ, Math.min(x, 262), GLEIS.z, { fest: true, gruppe: 'zugraub' }); g.bord = { x: e, a: l, b: r, z, h }; g.pos.set(x, GLEIS.y(x) + h + 0.02, GLEIS.z + z); g.heim.copy(g.pos); g.mensch.root.position.copy(g.pos); g.mensch.root.visible = false; return g; }
function kasseBau() { const b = new Batch(); b.box(0.62, 0.42, 0.42, 0x54504a, 0, 0.21, 0); for (const s of [-0.2, 0.2]) b.box(0.05, 0.44, 0.44, 0xa08850, s, 0.21, 0); b.box(0.1, 0.12, 0.03, 0xd0b060, 0, 0.24, 0.22); return b.mesh(M.metal); }
/* Tore einer Rennstrecke: zwei Stangen mit Fahne, quer zum Weg; a = { S: Strecke, g: Gruppe }, dazu kommt a.fahnen */
function torBau(a) {
  const S = a.S; a.fahnen = []; const B = new Batch(); B.add(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 7), 0x7a5c40, 0, 1.6, 0); const geo = B.geometry(), F = new THREE.PlaneGeometry(1.1, 0.62); F.translate(0.55, 0, 0);
  const da = {}; S.tore.forEach(([tx, tz], i) => { const k = tx + ',' + tz; if (da[k]) return a.fahnen.push(da[k]); const v = i ? S.tore[i - 1] : S.start, w = yawZu(...v, tx, tz), L = []; for (const e of [-1, 1]) { const px = tx + Math.cos(w) * 5.2 * e, pz = tz - Math.sin(w) * 5.2 * e, g = new THREE.Group(), f = new THREE.Mesh(F, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 })); f.position.y = 3.05; g.add(new THREE.Mesh(geo, M.wood), f); g.position.set(px, W.hoehe(px, pz), pz); g.rotation.y = w; a.g.add(g); L.push(f); } a.fahnen.push((da[k] = L)); });
}
const yawZu = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));

const Auftrag = {
  akt: null, warte: false,
  /* Bretter aufstellen */
  init() {
    for (const b of BRETTER) {
      const o = new Ort(b.x, b.z, 0); for (const s of [-1.05, 1.05]) o.box('wood', 0.16, 2.5, 0.16, 0x6a4e36, s, 1.25, 0); o.box('wood', 2.3, 1.35, 0.1, 0x8a6a48, 0, 1.5, 0, { solid: true }).box('wood', 2.6, 0.12, 0.5, 0x5a4230, 0, 2.52, 0.05, { rx: 0.2 });
      [[-0.75, 1.62, 0.5, 0.66, -0.05], [-0.16, 1.5, 0.42, 0.52, 0.06], [0.36, 1.66, 0.46, 0.6, -0.03], [0.84, 1.42, 0.38, 0.5, 0.08]].forEach(([x, y, w, h, r]) => { o.box('wood', w, h, 0.012, 0xe8dcc0, x, y, 0.065, { rz: r, vary: 0 }); for (let i = 0; i < 4; i++) o.box('wood', w * (i ? 0.62 : 0.75), i ? 0.018 : 0.06, 0.01, 0x3a2618, x, y + h * 0.32 - i * h * 0.17, 0.073, { rz: r, vary: 0 }); });
      o.schild('AUFTRÄGE', 1.7, 0.3, 0, 2.3, 0.075); o.fertig(); b.pos = V3(b.x, W.hoehe(b.x, b.z), b.z);
    }
  },
  nah(r = 6) { return BRETTER.find(b => dist2d(b.x, b.z, P1.pos.x, P1.pos.z) < r) || null; },
  /* Grund, warum gerade nichts angenommen werden kann */
  sperre() {
    if (G.art === 'wellen') return 'Im Überlebenskampf gibt es keine Aufträge'; if (this.akt || this.warte) return 'Du hast schon einen Auftrag';
    return G.gegner.some(g => !g.tot && (g.zust === 'kampf' || (g.gruppe && g.pos.distanceTo(P1.pos) < 120))) ? 'Erst die Banditen in der Nähe ausschalten' : '';
  },
  /* Erfolge am Spielstand: P1.stat.auf[id] = Zahl der Siege */
  siege(id) { return (P1.stat.auf || {})[id] || 0; },
  annehmen(id) {
    if (NETZ.tal) return TALA.annehmen(id);
    const N = NEBEN[id], b = this.nah(); if (!N || !b || this.sperre() || P1.geld < N.einsatz) return; MAIN.modus('spiel'); const los = () => { this.warte = false; if (P1.hp <= 0 || G.modus === 'menu' || this.akt) return; P1.geld -= N.einsatz; const a = { id, brett: b, t: 0 }; this.akt = a; N.start(a); };
    if (N.blende) { this.warte = true; UI.blende(los); } else los();
  },
  ende(sieg, text, lohn = 0) { const a = this.akt; if (!a) return; if (sieg) { const S = P1.stat.auf || (P1.stat.auf = {}); S[a.id] = (S[a.id] || 0) + 1; P1.punkt(); Ton.play('erfolg'); RUF.auftrag(a, sieg); } if (lohn) { P1.geld += lohn; Ton.play('geld'); } this.weg(sieg); UI.gross(sieg ? NEBEN[a.id].sieg : lohn ? 'Knapp dahinter' : 'Verloren', text + (lohn ? ` · +${lohn} $` : '')); Mission.speichern(Mission.pause > 0); },
  /* Alles wieder abbauen, auch bei Abbruch, Tod oder Hauptmenü */
  weg(sieg) { const a = this.akt; this.akt = null; this.warte = false; if (!a) return; if (!sieg) Mission.verloren(a.id); if (NEBEN[a.id].weg) NEBEN[a.id].weg(a, sieg); if (a.g) W.scene.remove(a.g); },
  abbruch() { if (!this.akt) return; this.weg(); UI.meldung('Auftrag abgebrochen'); },
  update(dt) {
    const a = this.akt; if (!a) { if (!this.hinweis && G.art !== 'wellen' && this.nah(12)) { this.hinweis = true; UI.meldung('Am Anschlagbrett gibt es Nebenaufträge'); } return false; } a.t += dt; NEBEN[a.id].update(a, dt); return true;
  },
  text() { return NEBEN[this.akt.id].text(this.akt); }, ziel() { return NEBEN[this.akt.id].ziel(this.akt); },
  /* Karten im Inventarfenster */
  karten() { if (NETZ.tal) return TALA.karten(); const s = this.sperre(), b = this.nah(); return (s ? `<div class="breit whinweis">${s}.</div>` : '') + STECK.amBrett() + Object.entries(NEBEN).filter(([, N]) => !N.portal && !N.fort && !N.ruf).map(([id, N]) => { const ok = !s && P1.geld >= N.einsatz, n = this.siege(id); return `<div class="karte ${ok ? 'geht' : ''}"><h3>${N.name}${Mission.s && Mission.s.neben === id ? ' <small>Teil der Geschichte</small>' : n ? ` <small>${n}× geschafft</small>` : ''}</h3><p>${N.info(b)}</p>${N.einsatz ? `<div class="kosten"><span class="${P1.geld >= N.einsatz ? 'da' : 'fehlt'}">Einsatz ${N.einsatz} $</span></div>` : ''}<button data-auftrag="${id}" ${ok ? '' : 'disabled'}>Annehmen</button></div>`; }).join(''); },
  /* Spieler zu Fuß an einen Platz stellen, Pferd aus der Schusslinie */
  stelle(x, z, yaw) { if (P1.pferd) P1.absitzen(); P1.pos.set(x, W.boden(x, z, W.hoehe(x, z) + 1), z); P1.vel.set(0, 0, 0); P1.yaw = yaw; P1.pitch = 0; P1.duck = false; const h = P1.eigen; if (h && !h.tot) { h.ruf = false; h.v = 0; const p = freiePos(x + Math.sin(yaw) * 14, z + Math.cos(yaw) * 14, 4); h.pos.copy(p); } },
  revolver() { const k = PISTOLEN.includes(P1.waffe) ? P1.waffe : PISTOLEN.find(q => P1.waffen[q]); P1.nimm(k); return k; }
};

/* Zählt 3, 2, 1 herunter und gibt true zurück, sobald es losgeht */
function anzaehlen(a, dt, los) { const v = Math.ceil(a.zahl); a.zahl -= dt; const n = Math.ceil(a.zahl); if (n !== v) { if (n > 0) { UI.gross(String(n), ''); Ton.play('klick'); } else { UI.gross(los, ''); UI.gT = 1.2; Ton.play('alarm'); } } return a.zahl <= 0; }
const zeitText = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

const NEBEN = {
  rennen: {
    name: 'Pferderennen', sieg: 'Rennen gewonnen', einsatz: 10, blende: true,
    info(b) { const z = (P1.stat.zeiten || {})[b && b.strecke]; return `${b ? STRECKEN[b.strecke].name + (STRECKEN[b.strecke].runden ? ', zwei Runden' : '') : ''}: durch alle Tore und vor den drei anderen ins Ziel. Sieger 60 $, Zweiter 20 $. Teil dir die Kraft deines Pferdes ein.` + (z ? ` Deine Bestzeit: ${zeitText(z)}.` : ''); },
    start(a) {
      const S = (a.S = STRECKEN[a.brett.strecke]), [x, z] = S.start, y = yawZu(x, z, ...S.tore[0]), c = Math.cos(y), s = Math.sin(y); a.tor = 0; a.zahl = 3.99; a.zeit = 0; a.platz = 0; a.im = 0;
      const platz = i => { const q = (i - 1.5) * 2.6, p = V3(x + c * q, 0, z - s * q); W.schieben(p, 0.8, 1.9); p.y = W.boden(p.x, p.z, W.hoehe(p.x, p.z) + 1); return p; };
      if (P1.pferd) P1.absitzen(); if (!P1.eigen || P1.eigen.tot || P1.eigen.weg || !G.pferde.includes(P1.eigen)) pferdHer(); const h = P1.eigen; h.pos.copy(platz(1)); h.yaw = y; h.v = 0; h.vy = 0; h.kraft = 100; P1.pos.copy(h.pos); P1.aufsitzen(h); P1.pitch = 0; a.start = h.pos.clone(); a.yaw = y;
      const T = { leicht: 8.8, normal: 9.9, schwer: 10.8 }[OPT.schwer] + Math.min(4, Auftrag.siege('rennen')) * 0.2 + (P1.up.sattel ? 0.9 : 0);
      a.R = S.wer.map(([name, pal], i) => { const q = new Pferd(x, z, i + 1), m = new Mensch(pal, null), r = { name, h: q, m, tor: 0, v: T + (i - 1) * 0.45, ph: rand(6) }; q.pos.copy(platz([0, 2, 3][i])); q.yaw = y; q.reiter = r; q.schaden = () => { if (Auftrag.akt === a) Auftrag.ende(false, 'Du hast auf die anderen Reiter geschossen'); }; W.scene.add(m.root); this.sitz(r, 0.016); return r; });
      a.g = new THREE.Group(); torBau(a); W.scene.add(a.g); this.farben(a);
      UI.gross(S.name, S.wer.map(q => q[0]).join(', '));
    },
    farben(a) { a.fahnen.forEach((L, i) => { for (const f of L) f.material.color.set(0x8a7a68); }); const n = a.fahnen[a.tor]; if (n) for (const f of n) f.material.color.set(0xf3b02b); },
    sitz(r, dt) { const h = r.h, m = r.m; m.root.visible = h.modell.root.visible; m.root.position.copy(h.pos); m.root.position.y += 0.63 + h.modell.leib.position.y; m.root.rotation.y = h.yaw; m.pose(dt, { sitz: true, galopp: h.v / 13 }); },
    weit(a, tor, p) { const S = a.S; let w = tor < S.tore.length ? dist2d(p.x, p.z, ...S.tore[tor]) : 0; for (let i = tor; i < S.tore.length - 1; i++) w += dist2d(...S.tore[i], ...S.tore[i + 1]); return w; },
    update(a, dt) {
      const S = a.S, los = anzaehlen(a, dt, 'Los!'), h = P1.pferd; if (!los) { if (h) { h.v = 0; h.pos.x = a.start.x; h.pos.z = a.start.z; h.yaw = a.yaw; h.kraft = 100; P1.pos.copy(h.pos); } for (const r of a.R) this.sitz(r, dt); return; }
      a.zeit += dt; const mein = this.weit(a, a.tor, P1.pos); let vorn = 0;
      for (const r of a.R) {
        const q = r.h; if (r.ziel) { q.laufe(dt, 0, 0); this.sitz(r, dt); vorn++; continue; } const w = this.weit(a, r.tor, q.pos), T = S.tore[r.tor], n = S.tore[r.tor + 1] || T; if (w < mein) vorn++;
        /* wer weit führt, lässt nach; wer hinten liegt, treibt an */
        const v = r.v * (1 + clamp((w - mein) / 60, -1, 1) * 0.07) + Math.sin(a.zeit * 0.5 + r.ph) * 0.5, d = dist2d(q.pos.x, q.pos.z, ...T), k = d < 16 ? 0.35 : 0; q.kurs(dt, lerp(T[0], n[0], k * 0.3), lerp(T[1], n[1], k * 0.3), v); this.sitz(r, dt); if (d < 9 && ++r.tor >= S.tore.length) { r.ziel = true; a.im++; UI.meldung(r.name + ' ist im Ziel'); }
      }
      a.platz = vorn + 1; const T = S.tore[a.tor]; if (dist2d(P1.pos.x, P1.pos.z, ...T) < 9 && P1.pferd) { a.tor++; Ton.play('klick'); this.farben(a); if (a.tor >= S.tore.length) { const p = a.im + 1, Z = P1.stat.zeiten || (P1.stat.zeiten = {}), k = a.brett.strecke, best = !Z[k] || a.zeit < Z[k]; if (best) Z[k] = Math.round(a.zeit * 10) / 10; const t = `Zeit ${zeitText(a.zeit)}${best ? ', neue Bestzeit' : ''}`; return p === 1 ? Auftrag.ende(true, t, 60) : Auftrag.ende(false, `Platz ${p}, ${t}`, p === 2 ? 20 : 0); } }
      if (a.im === 3 && (a.nach = (a.nach || 0) + dt) > 12) return Auftrag.ende(false, 'Die anderen sind längst im Ziel'); if (a.zeit > 240) Auftrag.ende(false, 'Die Zeit ist abgelaufen');
    },
    text(a) { return a.zahl > 0 ? 'Gleich geht es los. Durch die gelben Fahnen reiten' : P1.pferd ? `Rennen: Platz ${a.platz} von 4, Tor ${a.tor + 1} von ${a.S.tore.length}, ${zeitText(a.zeit)}` : 'Steig wieder auf dein Pferd (E)'; },
    ziel(a) { const T = a.S.tore[a.tor]; return P1.pferd || !P1.eigen ? T && V3(T[0], W.hoehe(...T), T[1]) : P1.eigen.pos; },
    weg(a) { for (const r of a.R) { W.scene.remove(r.m.root); r.h.weg = true; } }
  },

  /* Phasen: see (Kasse liegt im Wrack, Wachen am Ufer), heim (Kasse geborgen, zum Brett) */
  tauchen: {
    name: 'Die versunkene Lohnkasse', sieg: 'Kasse geborgen', einsatz: 0,
    lohn: () => 80 + Math.min(4, Auftrag.siege('tauchen')) * 10, zahl: () => 3 + Math.min(3, Auftrag.siege('tauchen')),
    info() { return `Eine Fähre ist mit der Lohnkasse im Stillen See gesunken, südlich vom Fluss. ${this.zahl()} Banditen bewachen das Ufer. Tauch zum Wrack und bring die Kasse hierher. Belohnung ${this.lohn()} $.`; },
    start(a) {
      a.ph = 'see'; a.lohn = this.lohn(); a.g = new THREE.Group(); a.g.add(kasseBau()); a.g.position.copy(SEE.kasse); W.scene.add(a.g);
      const w0 = rand(6.28), n = this.zahl(); for (let i = 0; i < n; i++) { const p = SEE.ufer(w0 + (i / n) * 6.283 + rand(-0.3, 0.3), 1.2); new Gegner(['gewehr', 'revolver', 'revolver', 'gewehr', 'flinte', 'revolver'][i], p.x, p.z, { gruppe: 'tauch', fest: i % 2 === 0 }); } UI.gross('Die versunkene Lohnkasse', 'Tauch im Stillen See zum Wrack');
    },
    aktion(a, add) { if (a.ph === 'see') add(SEE.kasse, 2.6, 'Lohnkasse losmachen', () => { a.ph = 'heim'; a.g.visible = false; Ton.play('geld'); UI.meldung('Lohnkasse geborgen. Bring sie zum Anschlagbrett'); }, 2); },
    update(a) { if (a.ph === 'heim' && dist2d(P1.pos.x, P1.pos.z, a.brett.x, a.brett.z) < 6) Auftrag.ende(true, 'Die Arbeiter bekommen ihren Lohn', a.lohn); },
    text(a) { return a.ph === 'heim' ? 'Bring die Lohnkasse zum Anschlagbrett' : P1.schwimmt ? 'Tauch zum Wrack und hol die Lohnkasse' : dist2d(P1.pos.x, P1.pos.z, SEE.x, SEE.z) > 75 ? 'Reite zum Stillen See' : 'Schleich dich an den Wachen vorbei ins Wasser'; },
    ziel(a) { return a.ph === 'heim' ? a.brett.pos : SEE.kasse; },
    weg() { entferne(g => g.gruppe === 'tauch' && !g.tot); }
  },

  kopfgeld: {
    name: 'Kopfgeldjagd', sieg: 'Kopfgeld kassiert', einsatz: 0,
    wer() { return GESUCHT[Auftrag.siege('kopfgeld') % GESUCHT.length]; },
    info() { const w = this.wer(); return `Gesucht: ${w.name} wegen ${w.tat}, ${w.bande.length === 1 ? 'ein Begleiter' : w.bande.length + ' Begleiter'}. Schalte die Bande aus und hol dir ${w.lohn} $ hier am Brett ab.`; },
    start(a) {
      const w = (a.w = this.wer()), p = lagerPlatz(a.brett); a.pos = p; a.ph = 'jagd'; a.g = new THREE.Group(); const f = new THREE.Mesh(W.flammeGeo, M.flamme); f.position.set(p.x, p.y + 0.1, p.z); a.g.add(f); W.scene.add(a.g); a.feuer = p.clone().setY(p.y + 0.2); W.feuer.push(a.feuer);
      const [z] = trupp([w.typ], p.x, p.z, { gruppe: 'kopf', hpF: 1.7 }, 5); a.z = z; z.name = w.name; for (const g of [z, ...trupp(w.bande, p.x, p.z, { gruppe: 'kopf' }, 8)]) g.kopf = true; UI.gross('Gesucht: ' + w.name, 'Folge der Markierung. Der Rauch verrät das Lager.');
    },
    update(a) {
      const rest = G.gegner.filter(g => g.kopf && !g.tot).length; if (a.ph === 'jagd' && a.z.tot && !a.da) { a.da = true; UI.meldung(a.w.name + ' ist erledigt'); } if (a.ph === 'jagd' && !rest) { a.ph = 'lohn'; Ton.play('erfolg'); UI.meldung('Hol dir das Kopfgeld am Anschlagbrett ab'); }
      if (a.ph === 'lohn' && dist2d(P1.pos.x, P1.pos.z, a.brett.x, a.brett.z) < 6) Auftrag.ende(true, a.w.name, a.w.lohn), SCHATZ.finde();
    },
    text(a) { const n = G.gegner.filter(g => g.kopf && !g.tot).length; return a.ph === 'lohn' ? 'Hol dir das Kopfgeld am Anschlagbrett ab' : a.z.tot ? `Schalte die übrige Bande aus, noch ${n}` : `Finde und stelle ${a.w.name}`; },
    ziel(a) { if (a.ph === 'lohn') return a.brett.pos; if (P1.pos.distanceTo(a.pos) > 45) return a.pos; const g = a.z.tot ? G.gegner.find(q => q.kopf && !q.tot) : a.z; return g ? g.pos : a.pos; },
    weg(a) { W.feuer = W.feuer.filter(f => f !== a.feuer); entferne(g => g.kopf && !g.tot); }
  },

  /* Phasen: warte (Wachen noch nicht an Bord), zug (Wachen, Tresor), ab (Geld in der Tasche, noch an Bord), flucht (Verfolger, zum Brett) */
  zugraub: {
    name: 'Zugüberfall', sieg: 'Überfall geglückt', einsatz: 0,
    lohn: () => 100 + Math.min(5, Auftrag.siege('zugraub')) * 10, zahl: () => 4 + Math.min(2, Auftrag.siege('zugraub')),
    info() { return `Harlans Leute bringen gestohlenes Geld mit dem Zug aus dem Tal. Steig am Bahnhof zu oder reite neben den Zug und spring auf. ${this.zahl()} Wachen, ein Tresor im Güterwagen. Knack ihn oder nimm Dynamit. Belohnung ${this.lohn()} $ hier am Brett.`; },
    start(a) { a.ph = 'warte'; a.lohn = this.lohn(); a.n = this.zahl(); UI.gross('Zugüberfall', 'Hol das Geld aus dem Güterwagen'); },
    wachen: () => G.gegner.filter(g => g.gruppe === 'zugraub' && g.bord && !g.tot),
    /* Erst wenn der Zug im Tunnel oder weit weg ist, damit niemand aus dem Nichts erscheint */
    laden(a) {
      if (Zug.x < 285 && Zug.nah(110)) return; a.ph = 'zug'; Zug.tresorAn(true); a.tresor = true;
      for (const w of ZUGWACHEN.slice(0, a.n)) zugWache(w);
    },
    auf(a, text) { if (a.ph !== 'zug') return; a.ph = 'ab'; a.offen = 0; Zug.tresorGeld.visible = false; Ton.play('geld'); Ton.play('erfolg'); UI.meldung(text); },
    aktion(a, add) { if (a.ph === 'zug') add(Zug.tresorPos(), 1.7, 'Tresor knacken', () => { if (this.wachen().length) return UI.meldung('Erst alle Wachen auf dem Zug ausschalten'); this.auf(a, 'Der Tresor ist offen, du hast das Geld'); }, this.wachen().length ? 0 : 4); },
    knall(a, pos, r) { if (a.ph === 'zug' && pos.distanceTo(Zug.tresorPos()) < Math.min(r, 6) * 0.65) a.gesprengt = true; },
    update(a, dt) {
      if (a.ph === 'warte') return this.laden(a);
      if (a.offen !== undefined && a.offen < 1) { a.offen = Math.min(1, a.offen + dt * 1.6); Zug.tresorTuer.rotation.y = -1.9 * smooth(0, 1, a.offen); }
      if (a.ph === 'zug') { const n = this.wachen().length; if (!n && !a.frei) { a.frei = true; UI.meldung('Der Zug gehört dir. Jetzt der Tresor'); } if (a.gesprengt && dist2d(P1.pos.x, P1.pos.z, Zug.tresorPos().x, GLEIS.z) < 3) this.auf(a, 'Aufgesprengt! Du hast das Geld'); else if (a.gesprengt && a.offen === undefined) a.offen = 0; return; }
      if (a.ph === 'ab') { if (Zug.drauf(P1.pos)) return; a.ph = 'flucht'; const b = a.brett, w = Math.atan2(P1.pos.z - b.z, P1.pos.x - b.x), k = 2 + Math.min(2, Math.floor(Auftrag.siege('zugraub') / 2)); trupp(['r:revolver', 'r:gewehr', 'r:revolver', 'r:revolver'].slice(0, k), P1.pos.x + Math.cos(w) * 80, P1.pos.z + Math.sin(w) * 80, { jagd: 1, gruppe: 'zugraub' }); UI.gross('Harlans Reiter kommen', 'Bring das Geld zum Anschlagbrett'); return; }
      if (dist2d(P1.pos.x, P1.pos.z, a.brett.x, a.brett.z) < 6) { if (!this.jaeger()) return Auftrag.ende(true, 'Das Geld ist zurück im Tal', a.lohn); if (!a.warn) { a.warn = true; UI.meldung('Erst die Verfolger ausschalten'); } } else a.warn = false;
    },
    jaeger: () => G.gegner.filter(g => g.gruppe === 'zugraub' && !g.bord && !g.tot && g.pos.distanceTo(P1.pos) < 70).length,
    text(a) {
      const n = this.wachen().length, r = this.jaeger(); if (a.ph === 'flucht') return 'Bring das Geld zum Anschlagbrett' + (r ? `, Verfolger: ${r}` : ''); if (a.ph === 'ab') return 'Du hast das Geld. Spring ab oder fahr noch ein Stück mit';
      if (a.ph === 'zug' && Zug.x < 285) return n ? `Schalte die Wachen auf dem Zug aus, noch ${n}` : a.gesprengt ? 'Hol das Geld aus dem Tresor' : 'Öffne den Tresor im Güterwagen'; return Zug.abfahrtFrei() ? 'Der Geldzug kommt bald. Reite zum Verladebahnhof' : 'Am Verladebahnhof sind Banditen. Solange bleibt der Zug im Tunnel';
    },
    ziel(a) {
      if (a.ph === 'flucht') return a.brett.pos; const T = Zug.tresorPos(); if (a.ph === 'ab') return null; if (a.ph === 'warte' || Zug.x > 270) { const x = HALTE.bahnhof.mitte; return V3(x, GLEIS.y(x), GLEIS.z + 3); }
      if (!Zug.drauf(P1.pos)) return T; const L = this.wachen().sort((p, q) => p.pos.distanceTo(P1.pos) - q.pos.distanceTo(P1.pos)); return L[0] ? L[0].pos : T;
    },
    weg(a) { if (a.tresor) Zug.tresorAn(false); entferne(g => g.gruppe === 'zugraub' && !g.tot); }
  },

  duell: {
    name: 'Duell', sieg: 'Duell gewonnen', einsatz: 15, blende: true,
    info() { return 'Du stehst deinem Gegner gegenüber. Erst beim Ruf „Zieh!“ darfst du zielen und schießen. Wer zuerst trifft, gewinnt. Preis 45 $.'; },
    frist() { return ({ leicht: 3, normal: 2.2, schwer: 1.6 }[OPT.schwer] + (TOUCH.an ? 0.9 : 0)) * Math.pow(0.94, Math.min(5, Auftrag.siege('duell'))); },
    start(a) {
      const [x, z, gx, gz] = a.brett.d; Auftrag.stelle(x, z, yawZu(x, z, gx, gz)); a.fest = true; a.pos = P1.pos.clone(); a.yaw = P1.yaw + rand(0.25, 0.5) * (Math.random() < 0.5 ? -1 : 1); a.wann = 4 + rand(0.5, 4); a.waffe = Auftrag.revolver(); P1.mag[a.waffe] = Math.max(P1.mag[a.waffe], 6); P1.ladenT = 0;
      const g = (a.z = new Gegner('revolver', gx, gz, { fest: true })); g.duell = true; g.yaw = yawZu(gx, gz, x, z); g.hoert = g.alarm = () => {}; g.schaden = (d, dir) => { if (g.tot || a.ph !== 'zieh') return; Ton.play('kopf', g.pos); g.stirb(dir); };
      g.update = dt => { if (g.tot) { delete g.update; return g.update(dt); } g.mensch.root.visible = true; g.pose(dt, 0, 0); }; UI.gross('Duell', 'Warte auf das Zeichen');
    },
    update(a, dt) {
      const g = a.z; P1.pos.x = a.pos.x; P1.pos.z = a.pos.z; P1.vel.set(0, 0, 0); if (P1.waffe !== a.waffe) P1.nimm(a.waffe);
      if (a.ph === 'aus') { if ((a.nach -= dt) <= 0) a.sieg ? Auftrag.ende(true, `Gezogen in ${a.zeit.toFixed(2).replace('.', ',')} Sekunden`, 45) : Auftrag.ende(false, 'Der andere war schneller'); return; }
      if (a.t < a.wann) { P1.yaw = a.yaw; P1.pitch = -0.6; P1.takt = Math.max(P1.takt, 0.12); P1.ziel = 0; return; }
      if (!a.ph) { a.ph = 'zieh'; a.zeit = 0; a.frist = this.frist(); g.zust = 'kampf'; UI.gross('Zieh!', ''); UI.gT = 0.9; Ton.play('alarm'); return; }
      a.zeit += dt; if (g.tot) { a.ph = 'aus'; a.sieg = true; a.nach = 1.6; return; }
      if (a.zeit > a.frist) { const m = g.mensch.mund(), d = V3().subVectors(P1.auge(), m).normalize(); FX.muendung(m, d); Ton.play('schuss', g.pos); g.mensch.kick = 1; FX.leucht(m, P1.auge().add(V3(0, -0.3, 0))); P1.hp = Math.min(P1.hp, 30); P1.ruhe = 0; UI.blut(1); UI.richtung(P1.yaw); Ton.play('aua'); a.ph = 'aus'; a.nach = 1.4; g.zust = 'wache'; }
    },
    text(a) { return !a.ph ? 'Warte auf das Zeichen …' : a.ph === 'zieh' ? 'Zieh! Triff ihn, bevor er schießt' : a.sieg ? 'Getroffen!' : 'Er war schneller'; }, ziel: () => null,
    weg(a, sieg) { if (!sieg) entferne(g => g.duell && !g.tot); }
  },

  schiessen: {
    name: 'Schießwettbewerb', sieg: 'Wettbewerb gewonnen', einsatz: 5, blende: true, soll: () => ({ leicht: 6, normal: 8, schwer: 9 })[OPT.schwer],
    info() { return `Zwölf Flaschen: sechs auf dem Balken, sechs in der Luft. Triff mindestens ${this.soll()} mit dem Revolver. Preis 35 $, Munition wird gestellt.`; },
    start(a) {
      const [x, z, gx, gz] = a.brett.s, y = yawZu(x, z, gx, gz); Auftrag.stelle(x, z, y); a.pos = P1.pos.clone(); a.yaw = y; a.waffe = Auftrag.revolver(); a.mun = P1.mun.rev; a.mag = { ...P1.mag }; P1.mag[a.waffe] = P1.werte(a.waffe).mag; P1.mun.rev = 60; P1.ladenT = 0; a.zahl = 3.99; a.n = 0; a.punkte = 0; a.zeit = 14; a.wurf = 0.6; G.scheiben = [];
      a.quer = V3(Math.cos(y), 0, -Math.sin(y)); a.mitte = V3(gx, 0, gz); a.g = new THREE.Group(); const o = new THREE.Group(), B = new Batch(); a.h = W.hoehe(gx, gz) + 1; B.box(6.4, 0.16, 0.24, 0x8a6a48); o.add(B.mesh(M.wood)); o.position.set(gx, a.h - 0.08, gz); o.rotation.y = y; a.g.add(o);
      for (const e of [-2.8, 0, 2.8]) { const p = a.mitte.clone().addScaledVector(a.quer, e), u = W.hoehe(p.x, p.z) - 0.2, q = new Batch(); q.box(0.18, a.h - 0.1 - u, 0.18, 0x6a4e36); const m = q.mesh(M.wood); m.position.set(p.x, (a.h - 0.1 + u) / 2, p.z); a.g.add(m); } W.scene.add(a.g);
      for (let i = 0; i < 6; i++) this.flasche(a, a.mitte.clone().addScaledVector(a.quer, -2.5 + i).setY(a.h)); UI.gross('Schießwettbewerb', `Triff ${this.soll()} von 12`);
    },
    flasche(a, pos, v = null) {
      if (!this.geo) { this.geo = lathe([[0, 0], [0.075, 0], [0.08, 0.24], [0.028, 0.34], [0.028, 0.45], [0, 0.45]], 12); this.mat = [0x7fe08a, 0xffb84a, 0x8fd8ff].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.1 })); }
      const m = new THREE.Mesh(this.geo, pick(this.mat)); m.castShadow = true; m.position.copy(pos); a.g.add(m); const s = { pos: m.position, m, v, weg: false, schaden: () => { if (s.weg) return; s.weg = true; a.g.remove(m); a.punkte++; Ton.play('einschlag', s.pos); Ton.play('klick'); FX.splitter(s.pos.clone().add(V3(0, 0.22, 0)), V3(0, 1, 0), 0xc8f0d0); UI.treffer(false, true); } }; G.scheiben.push(s); return s;
    },
    update(a, dt) {
      const d = dist2d(P1.pos.x, P1.pos.z, a.pos.x, a.pos.z); if (d > 3) { P1.pos.x = a.pos.x + (P1.pos.x - a.pos.x) * 3 / d; P1.pos.z = a.pos.z + (P1.pos.z - a.pos.z) * 3 / d; } if (P1.waffe !== a.waffe) P1.nimm(a.waffe); P1.mun.rev = 60;
      if (!anzaehlen(a, dt, 'Feuer!')) { P1.takt = Math.max(P1.takt, 0.12); return; }
      if (a.zeit > 0) { a.zeit -= dt; if (G.scheiben.every(s => s.weg)) a.zeit = 0; if (a.zeit <= 0) { for (const s of G.scheiben) if (!s.weg) a.g.remove(s.m); G.scheiben = []; a.wurf = 2.4; UI.gross('Jetzt in der Luft', 'Lade nach, falls nötig'); } return; }
      if ((a.wurf -= dt) <= 0 && a.n < 6) { a.n++; a.wurf = 2.6; const e = rand(-2.2, 2.2); this.flasche(a, a.mitte.clone().addScaledVector(a.quer, e).setY(a.h - 0.4), a.quer.clone().multiplyScalar(-e * 0.4 + rand(-0.6, 0.6)).setY(rand(6.6, 7.4))); Ton.play('messer', a.mitte); }
      for (const s of G.scheiben) if (!s.weg) { s.v.y -= 6.5 * dt; s.pos.addScaledVector(s.v, dt); s.m.rotation.z += dt * 5; if (s.pos.y < a.h - 1) { s.weg = true; a.g.remove(s.m); } }
      if (a.n >= 6 && G.scheiben.every(s => s.weg)) { const p = a.punkte, n = this.soll(); p >= n ? Auftrag.ende(true, `${p} von 12 getroffen`, 35) : Auftrag.ende(false, `${p} von 12 getroffen, nötig waren ${n}`); }
    },
    text(a) { return `Flaschen getroffen: ${a.punkte} von ${this.soll()}` + (a.zahl <= 0 ? a.zeit > 0 ? `, noch ${Math.ceil(a.zeit)} s` : `, Wurf ${a.n} von 6` : ''); }, ziel: () => null,
    weg(a) { G.scheiben = []; P1.mun.rev = a.mun; Object.assign(P1.mag, a.mag); P1.trommelRest(); }
  }
};
