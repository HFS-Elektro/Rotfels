'use strict';
/* Mehrspieler, Stufe 5b: Nebenaufträge gemeinsam im freien Tal (Kopfgeld, Lohnkasse, Zugüberfall, Rennen gegeneinander).
   Alles, was ein Auftrag weiß, steht in TALA.S. Der Gastgeber ändert es (update, macht), die Gäste bekommen es in jeder Weltnachricht (bau, lies).
   Jedes Gerät zeigt nur, was in S steht (schau). Deshalb brauchen Nachzügler, Funkloch und Gastgeberwechsel nichts Eigenes.
   Auch die Belohnung steht dort: ein Konto je Platz (geld, pkt), das nur wächst oder fällt. Jedes Gerät zahlt sich den Unterschied zu dem aus, was es schon hat (mein). */
const TALJOB = ['', 'kopfgeld', 'tauchen', 'zugraub', 'rennen'], TALGRUPPE = ['', 'kopf', 'tauch', 'zugraub'], TAF = 30;
/* was ein Spieler tut (Ereignis q): Zahl, Nummer des Auftrags (S.ende) geht immer mit */
const TT = { an: 1, ab: 2, kasse: 3, tresor: 4, knall: 5, mit: 6, tor: 7 };
/* wie ein Auftrag endet (S.was) */
const TE = { sieg: 1, ab: 2, rennen: 3, keiner: 4, zeit: 5 };
const RENNEINSATZ = 10, RENNLOHN = [0, 60, 20], RENNRUF = 25;

const TALA = {
  S: null, mein: null, v: null, r: null, g: null, da: false,
  /* art (Stelle in TALJOB), ph (Phase), wer (hat angenommen), brett, x/z (Kopfgeld: Lager; Kasse und Zug: x = wer sie hat; Rennen: x = Zeit des Ersten, z = Schluss),
     uhr, ende (Zahl der beendeten Aufträge), was/von (wie und durch wen der letzte endete, von = Platz + 10 * Auftrag), flag (Tresor gesprengt),
     siege je Auftrag, je Platz: lauf (Rennen: 0 = nicht dabei, 1 + Tore, 100 + Rang), geld, pkt */
  leer: () => ({ art: 0, ph: 0, wer: 0, brett: 0, x: 0, z: 0, uhr: 0, ende: 0, was: 0, von: 0, flag: 0, siege: [0, 0, 0, 0, 0], lauf: [0, 0, 0, 0, 0, 0], geld: [0, 0, 0, 0, 0, 0], pkt: [0, 0, 0, 0, 0, 0] }),
  start(V) { this.weg(); this.S = this.leer(); this.da = false; const m = V && V.ta; this.mein = !NETZ.host && Array.isArray(m) && m.length === 2 && m.every(v => Number.isFinite(v)) ? m.slice() : null; this.v = { ende: null, key: '', n: 0, lauf: 0 }; },
  /* Alles Sichtbare abbauen */
  weg() { this.abbau(); this.r = null; this.v = { ende: null, key: '', n: 0, lauf: 0 }; this.S = this.S || this.leer(); },
  get brett() { return BRETTER[this.S.brett]; },
  plaetze: () => [NETZ.ich, ...NETZ.gast.keys()],
  name: p => (p === NETZ.ich ? 'Du' : NETZ.wer(p)),
  leben(art = this.S.art) { return G.gegner.filter(g => !g.tot && g.gruppe && g.gruppe === TALGRUPPE[art]); },
  gesucht() { return GESUCHT[this.S.siege[1] % GESUCHT.length]; },
  lohn(art) { const n = this.S.siege[art]; return art === 1 ? this.gesucht().lohn : art === 2 ? 80 + Math.min(4, n) * 10 : 100 + Math.min(5, n) * 10; },
  zahl(art) { const n = this.S.siege[art]; return art === 2 ? 3 + Math.min(3, n) : 4 + Math.min(2, n); },

  /* ---------- Brett ---------- */
  sperre(id) {
    if (this.S.art) return 'Es läuft schon ein Auftrag'; if (this.kampf()) return 'Erst die Banditen in der Nähe ausschalten'; if (NETZ.steht()) return 'Die Welt steht gerade';
    return id === 'rennen' && NETZ.gast.size < 1 ? 'Für ein Rennen müsst ihr mindestens zu zweit sein' : id === 'rennen' && P1.geld < RENNEINSATZ ? 'Der Einsatz fehlt dir' : '';
  },
  kampf() { return G.gegner.some(g => !g.tot && g.zust === 'kampf' && g.pos.distanceTo(P1.pos) < 90); },
  info(id) {
    const s = STRECKEN[(Auftrag.nah() || BRETTER[0]).strecke], w = this.gesucht();
    return { kopfgeld: `Gesucht: ${w.name} wegen ${w.tat}. Schaltet die Bande aus und holt das Kopfgeld hier am Brett ab.`, tauchen: 'Eine Fähre ist mit der Lohnkasse im Stillen See gesunken, südlich vom Fluss. Banditen bewachen das Ufer. Einer taucht zum Wrack und bringt sie hierher ans Brett. Fällt er, kann sie jeder abliefern.',
      zugraub: 'Harlans Leute bringen gestohlenes Geld mit dem Zug aus dem Tal. Steigt am Bahnhof zu oder springt vom Pferd auf. Schaltet die Wachen aus, knackt den Tresor im Güterwagen oder nehmt Dynamit. Danach kommen Verfolger.', rennen: `${s.name}${s.runden ? ', zwei Runden' : ''}: Ihr reitet gegeneinander durch alle Tore. Die anderen werden gefragt, ob sie mitreiten. Der Erste bekommt ${RENNLOHN[1]} $, der Zweite ${RENNLOHN[2]} $. Einsatz ${RENNEINSATZ} $ für jeden.` }[id];
  },
  karten() {
    const allg = this.sperre(''); return `<div class="breit whinweis">${allg ? allg + '.' : 'Ein Auftrag gilt für alle in der Runde. Jeder bekommt die volle Belohnung.'}</div>` + TALJOB.map((id, i) => { if (!i) return ''; const s = this.sperre(id), n = this.S.siege[i]; return `<div class="karte ${s ? '' : 'geht'}"><h3>${id === 'rennen' ? 'Rennen gegeneinander' : NEBEN[id].name}${n ? ` <small>${n}× geschafft</small>` : ''}</h3><p>${this.info(id)}</p>${i < 4 ? `<div class="kosten"><span class="da">${this.lohn(i)} $ für jeden</span></div>` : s && !allg ? `<div class="kosten"><span class="fehlt">${s}</span></div>` : ''}<button data-auftrag="${id}" ${s ? 'disabled' : ''}>Annehmen</button></div>`; }).join('');
  },
  annehmen(id) { const i = TALJOB.indexOf(id), b = Auftrag.nah(); if (i < 1 || !b || P1.hp <= 0) return; const s = this.sperre(id); if (s) return UI.meldung(s); MAIN.modus('spiel'); this.tat(TT.an, i * 10 + BRETTER.indexOf(b)); },
  darfAb() { return NETZ.tal && !!this.S.art && (this.S.wer === NETZ.ich || NETZ.host); },
  abbruch() { if (this.darfAb()) this.tat(TT.ab); },
  /* Aktionen für Taste E */
  aktion(add) {
    const S = this.S; for (const b of BRETTER) add(b.pos, 2.8, 'Anschlagbrett lesen', () => UI.inventar('brett')); if (S.art === 2 && S.ph === 1) add(SEE.kasse, 2.6, 'Lohnkasse losmachen', () => this.tat(TT.kasse), 2);
    if (S.art === 3 && S.ph === 2 && !S.flag) { const n = this.wachen().length; add(Zug.tresorPos(), 1.7, 'Tresor knacken', () => { if (this.wachen().length) return UI.meldung('Erst alle Wachen auf dem Zug ausschalten'); this.tat(TT.tresor); }, n ? 0 : 4); }
  },
  /* Das Gerät des Werfers entscheidet, ob sein Dynamit den Tresor trifft: nur dort passt der Ort zum fahrenden Zug */
  knall(pos, r) { if (this.S.art === 3 && this.S.ph === 2 && !this.S.flag && pos.distanceTo(Zug.tresorPos()) < Math.min(r, 6) * 0.65) this.tat(TT.knall); },
  tat(was, x = 0) { NETZ.folgt ? NETZ.melde(1, 'q', was, x, this.S.ende) : this.macht(NETZ.ich, was, x, this.S.ende); },

  /* ---------- Gastgeber ---------- */
  macht(p, was, x, id) {
    const S = this.S; if (!NETZ.host || id !== S.ende || !NETZ.platzOk(p)) return;
    if (was === TT.an) { const art = Math.floor(x / 10); if (!S.art && TALJOB[art] && BRETTER[x % 10]) this.los(art, x % 10, p); return; }
    if (was === TT.ab) { if (S.art && (p === S.wer || p === NETZ.ich)) this.ende(TE.ab, p); return; }
    if (was === TT.kasse && S.art === 2 && S.ph === 1) { S.ph = 2; S.x = p; }
    if (was === TT.tresor && S.art === 3 && S.ph === 2 && !this.wachen().length) { S.ph = 3; S.x = p; }
    if (was === TT.knall && S.art === 3 && S.ph === 2) S.flag = 1;
    if (was === TT.mit && S.art === 4 && S.ph === 1) S.lauf[p] = 1;
    if (was === TT.tor && S.art === 4 && S.ph === 3 && S.lauf[p] > 0 && S.lauf[p] < 100) { const n = this.strecke().tore.length; if (!(x >= S.lauf[p]) || x > n) return; if (x < n) { S.lauf[p] = 1 + x; return; } const rang = 1 + S.lauf.filter(v => v > 100).length; S.lauf[p] = 100 + rang; S.x = S.x || S.uhr; S.geld[p] += RENNLOHN[rang] || 0; if (rang === 1) S.pkt[p]++; }
  },
  los(art, brett, p) {
    const S = this.S, b = BRETTER[brett], Z = NETZ.ziele(), mehr = Z.length - 1; Object.assign(S, { art, brett, wer: p, ph: 1, x: 0, z: 0, uhr: 0, flag: 0 }); S.lauf.fill(0);
    if (art === 1) {
      const w = this.gesucht(), q = lagerPlatz(b, q => Z.every(z => dist2d(z.pos.x, z.pos.z, q.x, q.z) > 70)); S.x = Math.round(q.x * 10) / 10; S.z = Math.round(q.z * 10) / 10; const [z] = trupp([w.typ], S.x, S.z, { gruppe: 'kopf', hpF: 1.7 }, 5); z.chef = true; z.name = w.name;
      trupp([...w.bande, ...['revolver', 'gewehr', 'revolver', 'flinte'].slice(0, mehr)], S.x, S.z, { gruppe: 'kopf' }, 8);
    } else if (art === 2) { const n = this.zahl(2) + mehr, w0 = rand(6.28); for (let i = 0; i < n; i++) { const q = SEE.ufer(w0 + (i / n) * 6.283 + rand(-0.2, 0.2), 1.2); new Gegner(['gewehr', 'revolver', 'revolver', 'gewehr', 'flinte', 'revolver'][i % 6], q.x, q.z, { gruppe: 'tauch', fest: i % 2 === 0 }); } }
    else if (art === 4) { S.uhr = RENNRUF; S.lauf[p] = 1; }
  },
  ende(was, von = 0, lohn = 0) {
    const S = this.S, art = S.art; if (was === TE.sieg) { S.siege[art] = Math.min(99, S.siege[art] + 1); for (const p of this.plaetze()) { S.geld[p] += lohn; S.pkt[p]++; } } if (was === TE.rennen) S.siege[4] = Math.min(99, S.siege[4] + 1);
    /* abgebrochenes Rennen: Einsatz zurück, wer schon im Ziel war, behält seinen Preis */ if (art === 4 && was === TE.ab && S.ph > 1) S.lauf.forEach((v, p) => { if (v > 0 && v < 100) S.geld[p] += RENNEINSATZ; });
    entferne(g => !g.tot && TALGRUPPE[art] && g.gruppe === TALGRUPPE[art]); Object.assign(S, { art: 0, ph: 0, wer: 0, x: 0, z: 0, uhr: 0, flag: 0, was, von: von + art * 10 }); S.lauf.fill(0); S.ende++;
  },
  wachen: () => G.gegner.filter(g => g.gruppe === 'zugraub' && g.bord && !g.tot),
  jaeger: p => G.gegner.filter(g => g.gruppe === 'zugraub' && !g.bord && !g.tot && g.pos.distanceTo(p) < 70).length,
  /* wer lebend am Brett steht */
  amBrett(ok) { const b = this.brett; return NETZ.ziele().find(q => q.hp > 0 && dist2d(q.pos.x, q.pos.z, b.x, b.z) < 6 && (!ok || ok(q))); },
  /* Kasse und Zuggeld liefert ab, wer sie trägt. Fällt er oder ist er weg, darf es jeder (S.x = 0) */
  traeger(q) { const S = this.S, p = q === P1 ? NETZ.ich : q.platz; return !S.x || S.x === p; },
  verlor() { const S = this.S; if (S.x && !NETZ.ziele().some(q => q.hp > 0 && (q === P1 ? NETZ.ich : q.platz) === S.x)) S.x = 0; },
  rechne(dt) {
    const S = this.S; if (!S.art) return; if (S.wer !== NETZ.ich && !NETZ.gast.has(S.wer)) S.wer = NETZ.ich;
    if (S.art === 1) { if (S.ph === 1 && !this.leben().length) S.ph = 2; else if (S.ph === 2 && this.amBrett()) this.ende(TE.sieg, 0, this.lohn(1)); }
    else if (S.art === 2) { if (S.ph !== 2) return; this.verlor(); if (this.amBrett(q => this.traeger(q))) this.ende(TE.sieg, 0, this.lohn(2)); }
    else if (S.art === 3) this.zug(); else this.rennen(dt);
  },
  zug() {
    const S = this.S, Z = NETZ.ziele(), da = Z.filter(q => q.hp > 0);
    /* Wachen erst, wenn der Zug im Tunnel oder von allen weit weg ist, damit niemand aus dem Nichts erscheint */
    if (S.ph === 1) { if (Zug.x < 285 && Z.some(q => dist2d(q.pos.x, q.pos.z, clamp(q.pos.x, Zug.x, Zug.x + 34), GLEIS.z) < 110)) return; S.ph = 2; for (const w of ZUGWACHEN.slice(0, this.zahl(3) + Z.length - 1)) zugWache(w); }
    else if (S.ph === 2) { if (S.flag) { const t = Zug.tresorPos(), q = da.find(q => dist2d(q.pos.x, q.pos.z, t.x, GLEIS.z) < 3 && Zug.drauf(q.pos)); if (q) { S.ph = 3; S.x = q === P1 ? NETZ.ich : q.platz; } } }
    else if (S.ph === 3) {
      /* die Verfolger kommen, sobald der mit dem Geld den Zug verlässt; ist er weg oder gefallen, sobald keiner mehr mitfährt */
      const er = da.find(q => (q === P1 ? NETZ.ich : q.platz) === S.x), wo = er || da[0]; if (!wo || (er ? Zug.drauf(er.pos) : da.some(q => Zug.drauf(q.pos)))) return; S.ph = 4; const b = this.brett, w = Math.atan2(wo.pos.z - b.z, wo.pos.x - b.x), k = 1 + Math.min(2, Math.floor(S.siege[3] / 2)) + Z.length;
      trupp(['r:revolver', 'r:gewehr', 'r:revolver', 'r:revolver', 'r:gewehr', 'r:revolver', 'r:revolver'].slice(0, k), wo.pos.x + Math.cos(w) * 80, wo.pos.z + Math.sin(w) * 80, { jagd: 1, gruppe: 'zugraub' });
    } else { this.verlor(); if (this.amBrett(q => this.traeger(q) && !this.jaeger(q.pos))) this.ende(TE.sieg, 0, this.lohn(3)); }
  },
  rennen(dt) {
    const S = this.S, da = NETZ.ziele().filter(q => q.hp > 0).map(q => (q === P1 ? NETZ.ich : q.platz)), P = this.plaetze(); for (let p = 1; p <= 5; p++) if (S.lauf[p] && !P.includes(p)) S.lauf[p] = 0;
    if (S.ph < 3) { S.uhr -= dt; if (S.ph === 1 && da.length > 1 && da.every(p => S.lauf[p])) S.uhr = Math.min(S.uhr, 2); if (S.uhr > 0) return; if (S.ph === 2) { S.ph = 3; S.uhr = 0; return; } S.lauf.forEach((v, p) => { if (v && !da.includes(p)) S.lauf[p] = 0; }); if (S.lauf.filter(v => v).length < 2) return this.ende(TE.keiner); S.lauf.forEach((v, p) => { if (v) S.geld[p] -= RENNEINSATZ; }); S.ph = 2; S.uhr = 6; return; }
    S.uhr += dt; const L = S.lauf.filter(v => v); if (!S.z && L.every(v => v > 100)) S.z = S.uhr + 3; if ((S.z && S.uhr > S.z) || (S.x && S.uhr > S.x + 45) || S.uhr > 300) { const e = S.lauf.indexOf(101); this.ende(S.x ? TE.rennen : TE.zeit, Math.max(0, e)); }
  },

  /* ---------- Abgleich: TAF Zahlen in der Weltnachricht ---------- */
  bau(A) { const S = this.S, r = Math.round; A.push(S.art, S.ph, S.wer, S.brett, r(S.x * 10), r(S.z * 10), r(S.uhr * 10), S.ende, S.was, S.von, S.flag, ...S.siege.slice(1), ...S.lauf.slice(1), ...S.geld.slice(1), ...S.pkt.slice(1)); },
  lies(A, i) {
    const S = this.S, z = (k, a, b) => clamp(Math.round(A[i + k]), a, b), L = (k, n, a, b) => [0, ...Array.from({ length: n }, (_, j) => z(k + j, a, b))]; this.da = true;
    Object.assign(S, { art: z(0, 0, 4), ph: z(1, 0, 4), wer: z(2, 0, 5), brett: z(3, 0, 1), x: clamp(A[i + 4] / 10, -400, 400), z: clamp(A[i + 5] / 10, -400, 400), uhr: clamp(A[i + 6] / 10, 0, 999), ende: z(7, 0, 1e6), was: z(8, 0, 5), von: z(9, 0, 49), flag: z(10, 0, 1), siege: L(11, 4, 0, 99), lauf: L(15, 5, 0, 105), geld: L(20, 5, -1e5, 1e5), pkt: L(25, 5, 0, 999) });
  },
  /* Neuer Gastgeber: S gilt weiter. Hat er noch nie einen Stand gesehen, fängt auch sein Konto neu an */
  uebernimm() { if (!this.da) this.mein = null; this.da = true; },

  /* ---------- Jedes Gerät ---------- */
  update(dt) { if (NETZ.host) this.rechne(dt); else if (!this.da) return; this.schau(); this.reite(dt); if (this.tuer !== undefined && this.tuer < 1) { this.tuer = Math.min(1, this.tuer + dt * 1.6); Zug.tresorTuer.rotation.y = -1.9 * smooth(0, 1, this.tuer); } },
  /* Was hat sich geändert? Auszahlen, melden, auf- und abbauen */
  schau() {
    const S = this.S, v = this.v, i = NETZ.ich; if (!this.mein) this.mein = [S.geld[i], S.pkt[i]]; const $ = S.geld[i] - this.mein[0], k = S.pkt[i] - this.mein[1]; this.mein = [S.geld[i], S.pkt[i]];
    if ($) { P1.geld = Math.max(0, P1.geld + $); if ($ > 0) Ton.play('geld'); } for (let n = 0; n < Math.min(k, 9); n++) P1.punkt();
    if (v.ende === null) v.ende = S.ende; if (v.ende !== S.ende) { v.ende = S.ende; this.schluss($); }
    const key = [S.ende, S.art, S.brett, S.art === 1 ? S.x + ',' + S.z : ''].join(); if (key !== v.key) { v.key = key; v.ph = 0; this.abbau(); if (S.art) this.aufbau(); }
    if (S.art && (v.ph !== S.ph || v.flag !== S.flag)) { const erst = v.ph !== S.ph; v.ph = S.ph; v.flag = S.flag; this.phase(erst); }
  },
  schluss($) {
    const S = this.S, art = Math.floor(S.von / 10), p = S.von % 10, geld = $ > 0 ? ` · +${$} $` : ''; if (S.was === TE.sieg) { Ton.play('erfolg'); return UI.gross(NEBEN[TALJOB[art]].sieg, 'Belohnung für jeden' + geld); }
    if (S.was === TE.ab) return UI.meldung(p === NETZ.ich ? 'Auftrag abgebrochen' : this.name(p) + ' hat den Auftrag abgebrochen'); if (S.was === TE.keiner) return UI.meldung('Das Rennen fällt aus, es reitet sonst niemand mit'); if (S.was === TE.zeit) return UI.meldung('Das Rennen ist vorbei, die Zeit ist abgelaufen');
    UI.gross('Rennen beendet', (p === NETZ.ich ? 'Du hast gewonnen' : this.name(p) + ' hat gewonnen') + geld);
  },
  aufbau() {
    const S = this.S, b = this.brett; this.g = new THREE.Group(); W.scene.add(this.g);
    if (S.art === 1) { const y = W.hoehe(S.x, S.z), f = new THREE.Mesh(W.flammeGeo, M.flamme); f.position.set(S.x, y + 0.1, S.z); this.g.add(f); this.feuer = V3(S.x, y + 0.2, S.z); W.feuer.push(this.feuer); }
    else if (S.art === 2) { const k = kasseBau(); k.position.copy(SEE.kasse); this.g.add(k); } else if (S.art === 4) { this.t = { S: STRECKEN[b.strecke], tor: 0, g: this.g }; torBau(this.t); this.farb(); }
  },
  abbau() {
    if (this.g) { W.scene.remove(this.g); this.g = null; } if (this.feuer) { W.feuer = W.feuer.filter(f => f !== this.feuer); this.feuer = null; } if (this.tresor) { Zug.tresorAn(false); this.tresor = false; } this.t = this.tuer = undefined; this.r = null;
  },
  /* Neue Phase: Meldung und was dabei zu sehen ist */
  phase(erst) {
    const S = this.S, wer = this.name(S.wer), nahm = S.wer === NETZ.ich ? 'Du hast den Auftrag angenommen' : wer + ' hat den Auftrag angenommen';
    if (S.art === 1) { if (S.ph === 1) UI.gross('Gesucht: ' + this.gesucht().name, nahm); else { Ton.play('erfolg'); UI.meldung('Die Bande ist erledigt. Holt das Kopfgeld am Anschlagbrett ab'); } }
    else if (S.art === 2) { if (S.ph === 1) UI.gross('Die versunkene Lohnkasse', nahm); else { this.g.visible = false; Ton.play('geld'); UI.meldung((S.x === NETZ.ich ? 'Du hast' : this.name(S.x) + ' hat') + ' die Lohnkasse' + (S.x === NETZ.ich ? '. Bring sie zum Anschlagbrett' : ' und bringt sie zum Anschlagbrett')); } }
    else if (S.art === 3) {
      if (S.ph === 1) return UI.gross('Zugüberfall', nahm); if (S.ph === 2 || S.ph === 3) { this.tresor = true; Zug.tresorAn(true); Zug.tresorGeld.visible = S.ph === 2; if (S.flag || S.ph === 3) this.tuer = this.tuer || 0; } else if (this.tresor) Zug.tresorGeld.visible = false;
      if (S.ph === 2 && !erst) UI.meldung('Der Tresor ist aufgesprengt. Holt das Geld'); if (S.ph === 3 && erst) { Ton.play('geld'); Ton.play('erfolg'); UI.meldung((S.x === NETZ.ich ? 'Du hast' : this.name(S.x) + ' hat') + ' das Geld aus dem Tresor'); } if (S.ph === 4) UI.gross('Harlans Reiter kommen', this.bring('das Geld'));
    } else if (S.ph === 1) { UI.gross(STRECKEN[this.brett.strecke].name, S.wer === NETZ.ich ? 'Die anderen werden gefragt' : wer + ' sucht Gegner für ein Rennen'); Ton.play('alarm'); }
  },

  /* ---------- Rennen auf diesem Gerät ---------- */
  strecke() { return STRECKEN[this.brett.strecke]; },
  /* Kann ich hier gerade noch zusagen? */
  fragt() { const S = this.S; return !!(NETZ.tal && S && S.art === 4 && S.ph === 1 && !S.lauf[NETZ.ich] && P1.hp > 0); },
  farb() { if (this.t) NEBEN.rennen.farben(this.t); },
  stell() {
    const S = this.S, s = this.strecke(), [x, z] = s.start, y = yawZu(x, z, ...s.tore[0]), i = S.lauf.map((v, p) => (v ? p : 0)).filter(p => p).indexOf(NETZ.ich), q = (i - 1.5) * 2.6, p = V3(x + Math.cos(y) * q, 0, z - Math.sin(y) * q); W.schieben(p, 0.8, 1.9); p.y = W.boden(p.x, p.z, W.hoehe(p.x, p.z) + 1);
    if (P1.pferd) P1.absitzen(); P1.boot = null; P1.duck = false; P1.luft = false; P1.vy = 0; if (!P1.eigen || P1.eigen.tot || P1.eigen.weg || P1.eigen.reiter || !G.pferde.includes(P1.eigen)) pferdHer(); const h = P1.eigen; h.pos.copy(p); h.yaw = y; h.v = h.vy = 0; h.kraft = 100; P1.pos.copy(p); P1.aufsitzen(h); P1.pitch = 0; Object.assign(this.r, { x: p.x, z: p.z, yaw: y, bereit: true });
  },
  reite(dt) {
    const S = this.S, i = NETZ.ich, v = this.v; if (S.art !== 4) { v.lauf = 0; return; }
    if (this.fragt() && E.neu.KeyN) { E.neu.KeyN = false; if (P1.geld < RENNEINSATZ) UI.meldung('Der Einsatz fehlt dir'); else if (this.kampf()) UI.meldung('Erst die Banditen in der Nähe abschütteln'); else this.tat(TT.mit); }
    if (!S.lauf[i]) return; if (S.ph > 1 && !this.r) { const r = (this.r = { tor: Math.min(99, S.lauf[i] - 1), t: 0 }); if (this.t) this.t.tor = r.tor; this.farb(); if (S.ph === 2) UI.blende(() => { if (this.r === r && P1.hp > 0 && NETZ.drin) this.stell(); }); } const r = this.r; if (!r) return;
    if (S.ph === 2) { const n = Math.ceil(S.uhr); if (n !== v.n) { v.n = n; if (n > 0 && n < 4) { UI.gross(String(n), ''); Ton.play('klick'); } } const h = P1.pferd; if (r.bereit && h) { h.v = 0; h.pos.x = r.x; h.pos.z = r.z; h.yaw = r.yaw; h.kraft = 100; P1.pos.copy(h.pos); } return; }
    if (S.ph !== 3) return; if (v.n) { v.n = 0; UI.gross('Los!', ''); UI.gT = 1.2; Ton.play('alarm'); } const T = this.strecke().tore; if (S.lauf[i] > 100) { if (v.lauf !== S.lauf[i]) { v.lauf = S.lauf[i]; const p = S.lauf[i] - 100; Ton.play(p < 3 ? 'erfolg' : 'klick'); UI.gross(p === 1 ? 'Rennen gewonnen' : `Platz ${p}`, `Zeit ${zeitText(S.uhr)}` + (RENNLOHN[p] ? ` · +${RENNLOHN[p]} $` : '')); } return; }
    if (r.tor < T.length && P1.pferd && P1.hp > 0 && dist2d(P1.pos.x, P1.pos.z, ...T[r.tor]) < 9) { r.tor++; r.t = 1; this.t.tor = r.tor; Ton.play('klick'); this.farb(); this.tat(TT.tor, r.tor); }
    /* ging die Meldung in einem Funkloch oder beim Gastgeberwechsel verloren, noch einmal */ else if (r.tor > S.lauf[i] - 1 && (r.t -= dt) <= 0) { r.t = 1; this.tat(TT.tor, r.tor); }
  },
  rang() { const S = this.S, i = NETZ.ich, wo = p => (S.lauf[p] > 100 ? S.lauf[p] - 1000 : NEBEN.rennen.weit(this.t, p === i ? this.r.tor : S.lauf[p] - 1, p === i ? P1.pos : NETZ.gast.get(p).pos)), L = this.plaetze().filter(p => S.lauf[p]), m = wo(i); return [1 + L.filter(p => p !== i && wo(p) < m).length, L.length]; },

  /* ---------- Anzeige; leer = kein Auftrag, dann gilt die des freien Tals ---------- */
  bring(was) { const S = this.S; return !S.x ? `Bringt ${was} zum Anschlagbrett` : S.x === NETZ.ich ? `Bring ${was} zum Anschlagbrett` : `${this.name(S.x)} bringt ${was} zum Anschlagbrett. Gebt Deckung`; },
  text() {
    const S = this.S, n = this.leben().length, L = n === 1 ? 'ein Bandit' : n + ' Banditen'; if (!S.art || (!this.da && !NETZ.host)) return '';
    if (S.art === 1) return S.ph === 2 ? 'Holt euch das Kopfgeld am Anschlagbrett ab' : (G.gegner.some(g => g.chef && !g.tot) ? `Findet und stellt ${this.gesucht().name}` : 'Schaltet die übrige Bande aus') + `, noch ${L}`;
    if (S.art === 2) return S.ph === 2 ? this.bring('die Lohnkasse') : P1.schwimmt ? 'Tauch zum Wrack und hol die Lohnkasse' : dist2d(P1.pos.x, P1.pos.z, SEE.x, SEE.z) > 75 ? 'Reitet zum Stillen See' : `Holt die Lohnkasse aus dem Wrack, am Ufer ${n === 1 ? 'wacht' : 'wachen'} ${L}`;
    if (S.art === 3) { if (S.ph === 4) { const r = this.jaeger(P1.pos); return this.bring('das Geld') + (r ? `, Verfolger: ${r}` : ''); } if (S.ph === 3) return S.x === NETZ.ich ? 'Du hast das Geld. Spring ab oder fahr noch ein Stück mit' : this.name(S.x) + ' hat das Geld. Gleich kommen Verfolger'; const w = this.wachen().length; if (S.ph === 2 && Zug.x < 285) return w ? `Schaltet die Wachen auf dem Zug aus, noch ${w}` : S.flag ? 'Holt das Geld aus dem Tresor' : 'Öffnet den Tresor im Güterwagen'; return Zug.abfahrtFrei() ? 'Der Geldzug kommt bald. Reitet zum Verladebahnhof' : 'Am Verladebahnhof sind Banditen. Solange bleibt der Zug im Tunnel'; }
    const m = S.lauf[NETZ.ich]; if (S.ph === 1) { const s = `noch ${Math.ceil(S.uhr)} s`; return m ? `Gleich geht das Rennen los, ${(n => (n === 1 ? 'bisher nur du' : n + ' reiten mit'))(S.lauf.filter(v => v).length)}, ${s}` : `${this.name(S.wer)} startet ein Rennen, ${s}. ${TOUCH.an ? 'Tipp unten auf Mitreiten' : 'Drück N zum Mitreiten'} (${RENNEINSATZ} $)`; }
    if (!m || !this.r || !this.t) return ''; if (S.ph === 2) return 'Gleich geht es los. Durch die gelben Fahnen reiten'; if (m > 100) return `Im Ziel auf Platz ${m - 100}. Die anderen reiten noch`; if (!P1.pferd) return 'Steig wieder auf dein Pferd (E)'; const [a, b] = this.rang(); return `Rennen: Platz ${a} von ${b}, Tor ${Math.min(this.r.tor + 1, this.t.S.tore.length)} von ${this.t.S.tore.length}, ${zeitText(S.uhr)}`;
  },
  ziel() {
    const S = this.S, b = this.brett.pos, H = HALTE.bahnhof.mitte, nah = L => L.sort((p, q) => p.pos.distanceTo(P1.pos) - q.pos.distanceTo(P1.pos))[0]; if (S.art === 1) { const l = V3(S.x, W.hoehe(S.x, S.z), S.z), g = G.gegner.find(g => g.chef && !g.tot) || nah(this.leben()); return S.ph === 2 ? b : P1.pos.distanceTo(l) > 45 || !g ? l : g.pos; }
    if (S.art === 2) return S.ph === 2 ? b : SEE.kasse; if (S.art === 3) { if (S.ph === 4) return b; if (S.ph === 3) return null; if (S.ph === 1 || Zug.x > 270) return V3(H, GLEIS.y(H), GLEIS.z + 3); const T = Zug.tresorPos(), w = Zug.drauf(P1.pos) && nah(this.wachen()); return w ? w.pos : T; }
    const T = this.r && S.ph > 1 && this.strecke().tore[this.r.tor]; return !T ? null : P1.pferd || !P1.eigen ? V3(T[0], W.hoehe(...T), T[1]) : P1.eigen.pos;
  }
};
