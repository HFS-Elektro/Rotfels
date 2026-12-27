'use strict';
/* Mehrspieler: die Stadt der Gegenwart. Ergänzt AUTO und HEUTE (6d-gegenwart.js), solange NETZ.heute gilt: miteinander (NETZ.stadt, freie Fahrt,
   ab und zu greift eine Bande an) oder als Gefecht gegeneinander (GEFECHT.art === GA.stadt).
   Die Autos sind auf allen Geräten dieselben und haben eine Nummer (a.nr): erst die geparkten, dann der Verkehr, zuletzt zwei Plätze für die Bande.
   Wer ein Auto rechnet: der am Steuer (er schickt es mit seiner Lage, NETZ.meine); ohne Fahrer der Gastgeber, auch den Verkehr.
   Wer wo sitzt (S.sitz: Steuer, Beifahrer), wie viel ein Auto aushält und wann es explodiert, entscheidet immer der Gastgeber.
   Mitfahrer kleben überall am Auto. Passanten, Laternen und Hydranten macht jedes Gerät für sich, sie sind nur Beiwerk. */
/* Kopf in der Weltnachricht (Ampeluhr, Bande unterwegs, Ruhe, Nummer der Bande, Siege, Zahl der Autos), dann je Auto SAF Zahlen:
   Nummer, Schalter, Ort (cm), Richtung (hundertstel), Tempo (zehntel), Zustand (tausendstel), Plätze (Steuer + 6 × Beifahrer), Verursacher */
const SKOPF = 6, SAF = 10, SAS = { tot: 1, brennt: 2, faehrt: 4, frech: 8, da: 16 };
/* Meldungen Gast → Gastgeber */
const SM = { auf: 1, ab: 2, schaden: 3, stoss: 4, hupe: 5 };
/* Nummern: bis STADTP geparkt, bis STADTV Verkehr, danach die Bande */
const STADTP = 12, STADTV = 17, STADTN = 19;
/* Gehwege und Plätze für den Wiedereinstieg: x, z, Höhe in Stadtmetern */
const STADTPLATZ = [...[-90, -65, -40, -18, 18, 40, 65, 90].flatMap(t => [[t, -9], [t, 9], [-9, t], [9, t]]), [72, 14], [66, 47], [92, 47], [-55, 20], [-30, 47], [-80, 47], [-55, -30], [30, -45, 3.5], [45, -30, 10.3]];
/* Anfang gegeneinander je Platz: jeder für sich, Team Gold im Westen, Team Blau im Osten */
const STADTSTART = [[[-65, -9], [65, 9], [-9, 65], [9, -65], [-40, 20]], [[-65, -9], [-61, -9], [-57, -9], [-69, -9], [-73, -9]], [[65, 9], [61, 9], [57, 9], [69, 9], [73, 9]]];

const STADT = {
  an: false, S: null, A: [], cover: null, will: null, sitzAb: 0, still: false, off: 0, dreh: 0, sendT: 0, v: null, pT: 0, allein: 0, yMit: 0, schon: 0,
  /* So weit weg ist eine Bande abgehängt (Meter, Sekunden); so viel kostet eine Reparatur */
  FERN: 170, FERNT: 20, PREIS: 25, NACHFUELL: 40,
  leer: () => ({ ph: 0, t: 40, nr: 0, siege: 0, sitz: Array.from({ length: STADTN }, () => [0, 0]), seit: Array.from({ length: STADTN }, () => [0, 0]) }),

  /* ---------- Betreten und Verlassen (aus NETZ.start, GEFECHT.start und MAIN.raeumen) ---------- */
  start(V) { this.rein(V); this.setz(HEUTE.p(-49 + 5 * ((NETZ.ich || 1) - 1), 0.15, -9), Math.PI); UI.gross('Rotfels heute', 'Schnappt euch ein Auto. Aber Harlans Leute sind in der Stadt'); },
  rein(V) {
    const P = PORTALE.gegenwart; this.weg(); this.an = true; this.S = this.leer(); this.A = []; this.will = null; this.off = 0; this.dreh = 0; this.v = null; this.allein = 0; this.cover = W.cover; PORTAL.innen = P; PORTAL.hin(P.welt(), P);
    HEUTE.tor.visible = false; if (HEUTE.cole) { W.scene.remove(HEUTE.cole.m.root); HEUTE.cole = null; } for (const q of HEUTE.station) q.leerT = 0; if (NETZ.host) this.v = { siege: 0, ph: 0 }; if (V && V.p && V.stadt) return; /* Seite neu geladen: Ausrüstung ist schon da */
    P1.waffen = NETZ.gegen ? { revolver: 1, uzi: 1, sniper: 1 } : { ...P1.waffen, uzi: 1, sniper: 1 }; P1.doppel = false; P1.waffe = 'uzi'; P1.modell.setWaffe('uzi'); P1.mag.uzi = WAFFEN.uzi.mag; P1.mag.sniper = WAFFEN.sniper.mag; P1.gibMun('neun', 128); P1.gibMun('nato', 15);
  },
  weg() { if (!this.an) return; this.an = false; HEUTE.aus(); PORTAL.innen = null; W.cover = this.cover; PORTAL.heim(); this.A = []; this.will = null; },
  /* aus HEUTE.autos */
  autosNeu() { this.A = []; for (let i = 0; i < STADTV; i++) this.neuesAuto(i); },
  /* Auto Nummer i frisch an seinen Platz stellen */
  neuesAuto(i) {
    const alt = this.A[i]; if (alt) { if (P1.auto === alt) AUTO.aus(true); AUTO.weg(alt); } let a;
    if (i < STADTP) a = HEUTE.parke(...HEUTE.PARK[i < STADTP - 1 ? i : STADTP]); /* der Letzte steht oben im Parkhaus */
    else if (i < STADTV) { const [t, f, ...wo] = HEUTE.VERKEHR[i - STADTP], [T, F, o] = HEUTE.typ(t, f); a = AUTO.verkehr(T, F, ...wo, o); if (NETZ.folgt) { a.pf = null; a.faehrt = true; } }
    else a = AUTO.neu('gelaende', 0x17181b, 0, 0, 0);
    return this.dazu(a, i);
  },
  dazu(a, i) { a.nr = i; a.B = []; a.heim = [a.pos.x, a.pos.z]; a.hier = a.weich = a.leerT = a.funk = 0; this.S.sitz[i] = [0, 0]; this.S.seit[i] = [0, 0]; return (this.A[i] = a); },
  setz(p, yaw) { if (P1.auto) AUTO.aus(true); P1.pos.copy(p); W.schieben(P1.pos, 0.4); P1.pos.y = W.boden(P1.pos.x, P1.pos.z, p.y + 0.3); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = P1.duck = P1.schwimmt = P1.getaucht = false; P1.yaw = yaw === undefined ? Math.atan2(P1.pos.x - HEUTE.o[0], P1.pos.z - HEUTE.o[2]) : yaw; P1.pitch = 0; },
  /* Wiedereinstieg miteinander: bei den Freunden, aber nicht im Blick der Bande */
  wieder() {
    NETZ.auf(100); const F = [...NETZ.gast.values()].filter(q => q.da && !q.fort && q.hp > 0), L = G.gegner.filter(g => !g.tot); let b = null, bw = 1e9; for (const [x, z, y] of STADTPLATZ) { const p = HEUTE.p(x, y || 0.15, z), A = p.clone().add(V3(0, 1.6, 0)); let w = F.length ? Math.min(...F.map(q => q.pos.distanceTo(p))) : p.distanceTo(P1.pos); if (L.some(g => g.pos.distanceTo(p) < 25 || (g.pos.distanceTo(p) < 100 && W.sicht(g.auge(), A)))) w += 300; if (w < bw) { bw = w; b = p; } }
    this.setz(b); this.nachschub(); UI.meldung('Du bist wieder auf den Beinen');
  },
  nachschub() { P1.gibMun('neun', 64); P1.gibMun('nato', 5); P1.gibMun('rev', 12); P1.verband = Math.max(2, P1.verband); },
  /* Ampeluhr: überall dieselbe wie beim Gastgeber */
  uhr() { return G.t + this.off + 2200; },

  /* ---------- Wer sitzt wo ---------- */
  zahl: (i, s) => i * 2 + s + 1,
  meine() { return P1.auto && P1.auto.nr !== undefined ? this.zahl(P1.auto.nr, P1.kSitz) : 0; },
  /* Auto zu einer Kennzahl aus der Lage eines Mitspielers */
  wagen(n) { const a = n ? this.A[(n - 1) >> 1] : null; return a && !a.tot ? a : null; },
  wer(i, s) { const n = this.zahl(i, s); for (const q of NETZ.gast.values()) { const z = q.L.at(-1); if (z && !q.fort && z[24] === n && z[9] > 0) return q; } return null; },
  /* Nummer dessen, der auf dem Platz sitzt, 0 = frei */
  auf(a, s) { if (P1.auto === a && P1.kSitz === s) return NETZ.ich; const q = this.wer(a.nr, s); return q ? q.platz : 0; },
  /* rechnet dieses Auto gerade ein Mitspieler? */
  fern(a) { return this.an && a.nr !== undefined && !!a.fahrer; },
  lenker(a) { return NETZ.gegen && a.fahrer ? a.fahrer.platz : 0; },
  drin(a) { return [0, 1].map(s => this.auf(a, s)).filter(p => p); },

  /* ---------- Ein- und Aussteigen ---------- */
  aktion(add) {
    HEUTE.stationen(add); for (const g of G.gegner) if (g.tot && !g.leer) add(g.pos, 2.1, 'Durchsuchen', () => NETZ.durchsuche(g), 0.35); for (const k of KISTEN) add(k.pos, 2.1, 'Beutekiste öffnen', () => NETZ.kisteAuf(k), 0.35);
    if (this.will) return; for (const a of this.A) { if (!a || a.tot || a.brennt || a.frech || AUTO.tempo(a) > 6) continue; const [f, m] = this.S.sitz[a.nr]; if (!f) { if (!m || !NETZ.gegen || !GEFECHT.darf(NETZ.ich, m)) add(a.pos, 3, AUTO.einText(a), () => this.frage(a.nr, 0)); } else if (!m && f !== NETZ.ich && (!NETZ.gegen || !GEFECHT.darf(NETZ.ich, f))) add(a.pos, 3, 'Bei ' + NETZ.wer(f) + ' mitfahren', () => this.frage(a.nr, 1)); }
  },
  /* im Auto */
  hinweis() {
    const a = P1.auto; if (this.will) return null; if (P1.kSitz) { if (!a.brennt && !this.S.sitz[a.nr][0] && !a.fahrer && AUTO.tempo(a) < 6) return { d: 0, text: 'Ans Steuer rutschen', dauer: 0, fn: () => this.frage(a.nr, 0) }; }
    else if (!a.brennt && a.hp < a.A.hp * 0.95 && AUTO.tempo(a) < 1 && this.werkstatt(a.pos)) return { d: 0, text: `Auto reparieren, ${this.PREIS} $`, dauer: 1.5, fn: () => { if (P1.geld < this.PREIS) return UI.meldung('Du hast nicht genug Geld'); P1.geld -= this.PREIS; Ton.play('laden'); UI.meldung('Dein Auto ist wieder heil'); NETZ.folgt ? NETZ.melde(1, 'R', SM.schaden, a.nr, -9999, 0) : this.heile(a); } };
    return AUTO.hinweis();
  },
  werkstatt: p => { const x = p.x - HEUTE.o[0], z = p.z - HEUTE.o[2]; return x > -112 && x < -74 && z > 71 && z < 97; },
  heile(a) { if (a.tot || a.brennt) return; a.hp = a.A.hp; this.ruf(a); },
  frage(i, s) { if (NETZ.steht()) return UI.meldung('Die Welt steht gerade'); this.will = { i, s, t: 2.5 }; NETZ.folgt ? NETZ.melde(1, 'R', SM.auf, i, s) : this.macht(NETZ.ich, SM.auf, i, s); },
  /* Zusage des Gastgebers abwarten (jedes Gerät) */
  warte(dt) {
    const w = this.will, S = this.S, n = performance.now(); if (w) { const da = S.sitz[w.i][w.s], a = this.A[w.i]; if (da === NETZ.ich) { this.will = null; if (a && P1.auto === a) { P1.kSitz = w.s; this.sitzAb = n; } else if (a && P1.hp > 0 && !P1.auto && !a.tot && !a.brennt && a.pos.distanceTo(P1.pos) < 9) { this.sitzAb = n; this.yMit = a.yaw; a.hier = 0; AUTO.ein(a, w.s); } else this.gibFrei(w.i, w.s); } else if (da || (w.t -= dt) <= 0) { this.will = null; UI.meldung(da ? 'Da sitzt schon jemand' : 'Das hat nicht geklappt'); if (!da) this.gibFrei(w.i, w.s); } }
    /* der Gastgeber weiß nichts mehr von diesem Platz, etwa nach einem Funkloch */ if (P1.auto && P1.auto.nr !== undefined && n - this.sitzAb > 1500 && S.sitz[P1.auto.nr][P1.kSitz] !== NETZ.ich) { AUTO.aus(true); UI.meldung('Du bist ausgestiegen'); }
  },
  gibFrei(i, s) { NETZ.folgt ? NETZ.melde(1, 'R', SM.ab, i, s) : this.macht(NETZ.ich, SM.ab, i, s); },
  /* aus AUTO.aus: dieses Gerät ist gerade ausgestiegen. Rollt das Auto noch, rechnet der Gastgeber ab hier weiter */
  ab(a, s) { if (!this.an || a.nr === undefined || !NETZ.heute) return; a.hier = NETZ.folgt && !s ? G.t + 0.8 : 0; a.weich = 0.8; a.ruht = false; NETZ.folgt ? NETZ.melde(1, 'R', SM.ab, a.nr, s, ...(s ? [] : this.stelle(a))) : this.macht(NETZ.ich, SM.ab, a.nr, s); },
  stelle: a => [a.pos.x, a.pos.y, a.pos.z, wrapAngle(a.yaw), a.vx, a.vz, a.w],
  /* Gastgeber: was ein Spieler getan hat */
  macht(p, was, i, ...v) {
    const a = this.A[i], S = this.S; if (!this.an || !NETZ.host || !a || (p !== NETZ.ich && !NETZ.gast.has(p))) return; if (was === SM.hupe) { NETZ.melde(0, 'R', i, p); if (p !== NETZ.ich) this.hoer(i, p); return; }
    if (was === SM.schaden) { if (v[0] === -9999) { if (S.sitz[i][0] === p && this.werkstatt(a.pos)) this.heile(a); } else if (v[0] > 0) this.hau(a, Math.min(v[0], 1500), clamp(v[1] | 0, 0, 9)); return; }
    if (was === SM.stoss) { if (!S.sitz[i][0] && !a.frech) this.setzeAuto(a, v); return; }
    const s = v[0]; if (s !== 0 && s !== 1) return; const L = S.sitz[i];
    if (was === SM.auf) { const o = L[1 - s]; if (a.tot || a.brennt || a.frech || L[s] || AUTO.tempo(a) > 7 || (s && (!o || o === p)) || (o && o !== p && NETZ.gegen && GEFECHT.darf(p, o))) return; this.raus(p); L[s] = p; S.seit[i][s] = G.t; if (!s) { if (a.pf) AUTO.ausgebremst(a); a.vx = a.vz = a.w = 0; } this.ruf(a); }
    if (was === SM.ab && L[s] === p) { L[s] = 0; if (!s && p !== NETZ.ich && v.length === 8) this.setzeAuto(a, v.slice(1)); this.ruf(a); }
  },
  raus(p) { for (const L of this.S.sitz) for (const s of [0, 1]) if (L[s] === p) L[s] = 0; },
  setzeAuto(a, [x, y, z, yaw, vx, vz, w]) { if (![x, y, z, yaw, vx, vz, w].every(isFinite)) return; const o = HEUTE.o; a.pf = null; a.fahrer = null; a.pos.set(clamp(x, o[0] - 390, o[0] + 390), clamp(y, o[1] - 1, o[1] + 40), clamp(z, o[2] - 390, o[2] + 390)); a.yaw = yaw; a.vx = clamp(vx, -60, 60); a.vz = clamp(vz, -60, 60); a.w = clamp(w, -6, 6); a.ruht = false; AUTO.stelle(a); this.ruf(a); },
  /* Gastgeber: Plätze von Gefallenen und Verschwundenen werden frei. Wer drei Sekunden nach der Zusage nicht sitzt, will wohl nicht mehr */
  pruefe() {
    if (performance.now() < this.schon) return;
    const S = this.S; S.sitz.forEach((L, i) => { for (const s of [0, 1]) { const p = L[s], a = this.A[i]; if (!p) continue; const alt = G.t - S.seit[i][s] > 3; let weg = !a || a.tot; if (p === NETZ.ich) weg = weg || (alt && !(P1.auto === a && P1.kSitz === s)); else { const q = NETZ.gast.get(p); weg = weg || !q || q.fort || q.hp <= 0 || (alt && this.wer(i, s) !== q); } if (weg) { L[s] = 0; if (a) this.ruf(a); } } });
  },
  hupt(a) { if (!this.an || a.nr === undefined) return; NETZ.folgt ? NETZ.melde(1, 'R', SM.hupe, a.nr) : NETZ.melde(0, 'R', a.nr, NETZ.ich); },
  hoer(i, p) { const a = this.A[i]; if (a && p !== NETZ.ich) AUTO.hupe(a, a.pos); },

  /* ---------- Schaden ---------- */
  /* Darf der Schaden zählen? Miteinander tun Spieler einander nichts, auch nicht im Auto; gegeneinander nicht dem eigenen Team */
  trifft(von, a) { if (!von) return true; const D = this.drin(a).filter(p => p !== von); if (!D.length) return true; return NETZ.gegen && D.every(p => GEFECHT.darf(von, p)); },
  /* aus AUTO.schaden; von = -1: ich */
  schaden(a, d, von) { if (von < 0) von = NETZ.ich; if (!this.an || a.nr === undefined || a.tot || !(d > 0) || this.still || (a === P1.auto && G.gott) || !this.trifft(von, a)) return; if (NETZ.folgt) { a.sd = (a.sd || 0) + d; a.sv = von || a.sv || 0; } else this.hau(a, d, von); },
  hau(a, d, von) {
    if (a.tot || a.brennt || !this.trifft(von, a)) return; a.hp -= d; if (von) { a.von = von; a.vonT = G.t; } this.ruf(a); if (a.hp > 0) return; a.hp = 0; a.brennt = 3.4; a.pf = null; if (!(G.t - (a.vonT === undefined ? -99 : a.vonT) < 12)) a.von = 0; this.warne(a);
  },
  warne(a) { if (P1.auto === a) UI.gross('Raus hier!', 'Das Auto brennt und explodiert gleich'); },
  /* aus AUTO.sprengen, beim Gastgeber wie bei den Gästen: jedes Gerät rechnet, was es selbst abbekommt */
  knallt(a, p) { const von = a.von || 0; explosion(p, 6.5, 170, null, NETZ.gegen ? { still: true, bild: NETZ.folgt, feind: !von, von } : { still: true, bild: NETZ.folgt, feind: true, schont: von && von !== NETZ.ich, wer: von }); this.ruf(a); },
  /* jede Explosion: Autos beschädigt nur der Gastgeber */
  knall(pos, r, o) { if (!this.an) return; HEUTE.lautGenug(); if (NETZ.host) AUTO.welle(pos, r, o.wer !== undefined ? o.wer : o.von || (o.feind || o.bild ? 0 : NETZ.ich)); },
  /* Anteil des Schadens zwischen Spielern: Die Uzi feuert schnell, das Gewehr soll nicht mit jedem Körpertreffer gewinnen */
  teil(nah, o) { return nah || o.auto ? 0.6 : P1.waffe === 'uzi' ? 0.42 : P1.waffe === 'sniper' ? 0.3 : 0.6; },

  /* ---------- Autos, jedes Bild (vor den Mitspielern, damit sie richtig sitzen) ---------- */
  /* eine Weile in jeder Weltnachricht mitschicken */
  ruf(a) { a.funk = G.t + 1; },
  /* der Spieler am Steuer schiebt ein leeres Auto: hier rollt es sofort los, der Gastgeber übernimmt die Stelle */
  stoss(a, o) { if (!this.an || !NETZ.folgt || a !== P1.auto || o.nr === undefined || o.fahrer) return; o.faehrt = false; o.hier = G.t + 0.7; o.weich = 0.8; o.ruht = false; o.offen = true; },
  autos(dt) {
    if (!this.an) return; const post = NETZ.folgt && (this.sendT -= dt) <= 0; if (post) this.sendT = 0.12;
    for (const a of AUTO.L) { /* nur mit Zusage: Nach einem Neustart kommen noch Lagen aus der alten Runde an */ const w = this.wer(a.nr, 0), f = w && this.S.sitz[a.nr][0] === w.platz ? w : null, voll = this.drin(a).length > 0, ich = P1.auto === a; if (a.fahrer && !f) a.weich = 0.8; a.fahrer = f; if (voll !== a.voll) { a.voll = voll; AUTO.stelle(a); } for (const c of a.cols) c.off = ich; if (!a.tot) a.glas.material = voll ? M.scheibeIn : M.scheibe; }
    for (const a of [...AUTO.L]) {
      if (post) { if (a.sd > 0) { NETZ.melde(1, 'R', SM.schaden, a.nr, a.sd, a.sv || 0); a.sd = a.sv = 0; } if (a.offen) { a.offen = false; if (!a.fahrer) NETZ.melde(1, 'R', SM.stoss, a.nr, ...this.stelle(a)); } }
      if (AUTO.qualm(a, dt)) continue; if (P1.auto === a && !P1.kSitz) continue; if (a.fahrer) this.nach(a, a.fahrer, dt); else if (NETZ.host) a.pf ? AUTO.vonSelbst(a, dt) : AUTO.rolle(a, dt); else this.folge(a, dt);
    }
    this.klebe();
  },
  /* Neigung auf Rampen, Räder, Einschlag; für Autos, die ein anderes Gerät rechnet */
  zeig(a, x, y, z, yaw, v, dt, lenk) {
    const y0 = a.yaw, w = wrapAngle(yaw - y0); a.pos.set(x, y, z); a.yaw = yaw; a.v = Math.abs(v); const f = AUTO.vor(a); a.vx = f.x * v; a.vz = f.z * v; a.w = 0; a.dreh += (v / a.A.r) * dt; a.lenk = lenk === undefined ? damp(a.lenk, clamp((-w / Math.max(dt, 0.001)) * 0.35, -0.5, 0.5), 8, dt) : lenk;
    if (Math.abs(v) > 0.1) { const l = a.A.rad, [h, k] = AUTO.nurWelt(() => [1, -1].map(q => W.boden(x + f.x * l * q, z + f.z * l * q, y + 0.35))); a.neig = damp(a.neig, Math.atan2(h - k, l * 2), 10, dt); if (Math.abs(v) > 4) AUTO.motorFern(a, dt); if (Math.abs(v) > 6 && a.pos.distanceTo(P1.pos) < 150) HEUTE.umfahren(a, Math.abs(v), V3(f.x * Math.sign(v), 0, f.z * Math.sign(v)), true); } AUTO.stelle(a);
  },
  /* Auto eines Mitspielers: folgt seiner Lage */
  nach(a, q, dt) { const z = q.lage(); if (z[24] !== q.L.at(-1)[24]) return; a.pf = null; a.faehrt = false; a.hier = 0; a.B.length = 0; a.ruht = false; a.vy = 0; if (NETZ.host) this.ruf(a); this.zeig(a, z[25], z[2] - 0.02, z[26], z[27], z[29], dt, z[28]); },
  /* Gast: Auto ohne Fahrer, wie es der Gastgeber rechnet */
  folge(a, dt) {
    if (a.hier > G.t) { this.still = true; try { AUTO.rolle(a, dt); } finally { this.still = false; } return; } const B = a.B; if (!B.length || NETZ.weltOff === null) return;
    const T = performance.now() - NETZ.weltOff - 190; while (B.length > 2 && B[1][0] <= T) B.shift(); const p = B[0], q = B[1] || p, s = Math.max(1, q[0] - p[0]), f = clamp((T - p[0]) / s, 0, 1 + Math.min(1, 150 / s)), sprung = Math.hypot(q[1] - p[1], q[3] - p[3]) > 14, l = i => (sprung ? q[i] : lerp(p[i], q[i], i === 2 ? Math.min(1, f) : f)); let x = l(1), y = l(2), z = l(3), yaw = p[4] + wrapAngle(q[4] - p[4]) * Math.min(1, f), v = lerp(p[5], q[5], Math.min(1, f)); if (T - q[0] > 1500) v = q[5] && 0;
    /* nach eigener Rechnung oder einem Fahrerwechsel sanft auf seine Stelle rücken */ if (a.weich > 0) { a.weich -= dt; if (Math.hypot(x - a.pos.x, z - a.pos.z) < 6) { const k = a.weich <= 0 ? 1 : Math.min(1, dt * 6); x = lerp(a.pos.x, x, k); y = lerp(a.pos.y, y, k); z = lerp(a.pos.z, z, k); yaw = a.yaw + wrapAngle(yaw - a.yaw) * k; } }
    if (!v && Math.abs(x - a.pos.x) + Math.abs(y - a.pos.y) + Math.abs(z - a.pos.z) + Math.abs(wrapAngle(yaw - a.yaw)) < 0.004) { a.vx = a.vz = a.v = 0; return; } this.zeig(a, x, y, z, yaw, v, dt); if (a.faehrt) AUTO.anfahren(a);
  },
  /* Beifahrer sitzt fest, sein Blick dreht mit */
  klebe() { const a = P1.auto; if (!a || !P1.kSitz || P1.hp <= 0) return; const q = AUTO.sitz(a, 1), m = P1.modell.root; m.position.add(q.clone().sub(P1.pos)); P1.pos.copy(q); const w = wrapAngle(a.yaw - this.yMit); this.yMit = a.yaw; P1.yaw += w; m.rotation.y = a.yaw; },
  /* Anhang an die eigene Lage */
  lage(r) { const a = P1.auto, f = AUTO.vor(a); return [this.meine(), r(a.pos.x), r(a.pos.z), r(wrapAngle(a.yaw)), r(a.lenk), r(a.vx * f.x + a.vz * f.z)]; },

  /* ---------- Jedes Gerät, nach den Mitspielern ---------- */
  update(dt) {
    if (!this.an) return; this.warte(dt); HEUTE.tick(dt); if (P1.pos.y < HEUTE.o[1] - 6 && P1.hp > 0) this.setz(HEUTE.p(-40, 0.15, -9)); for (const q of HEUTE.station) if (q.voll) q.leerT = 0; else if ((q.leerT = (q.leerT || 0) + dt) > this.NACHFUELL) { q.voll = true; q.q.visible = true; }
    if (NETZ.host) { this.pruefe(); if ((this.pT -= dt) <= 0) { this.pT = 1; this.ersatz(); if (NETZ.gegen) this.sucht(); } if (NETZ.stadt) this.rechne(dt); } this.schau();
  },
  spieler: () => [P1, ...[...NETZ.gast.values()].filter(q => q.da && !q.fort)],
  /* Gastgeber, einmal je Sekunde: Wracks verschwinden, verlassene Autos kommen heim, der Verkehr läuft weiter. Nie dort, wo jemand zusieht */
  ersatz() {
    const L = this.spieler(), weit = (x, z, d) => L.every(q => dist2d(q.pos.x, q.pos.z, x, z) > d); for (let i = 0; i < STADTN; i++) {
      const a = this.A[i]; if (!a) continue; const S = this.S.sitz[i], fremd = i >= STADTV, ruht = !S[0] && !S[1] && !a.pf && !a.brennt && (a.tot || fremd || i >= STADTP || dist2d(a.pos.x, a.pos.z, ...a.heim) > 8 || a.hp < a.A.hp * 0.5); a.leerT = ruht ? a.leerT + 1 : 0; if (a.leerT < (a.tot ? 25 : 45) || !weit(a.pos.x, a.pos.z, a.tot ? 35 : 70)) continue;
      if (fremd) { AUTO.weg(a); this.A[i] = null; continue; } if (!weit(...a.heim, 45) || AUTO.L.some(o => o !== a && dist2d(o.pos.x, o.pos.z, ...a.heim) < 7)) continue; this.ruf(this.neuesAuto(i));
    }
  },

  /* ---------- Wege zu Fuß: Gegner und Computerspieler laufen an den Häusern vorbei über die Kreuzungen ---------- */
  weg2(g, x, z) {
    if (!(g.gruppe === 'heute' || g.rivale)) return [x, z]; if (g.wegT > G.t) return g.wegP || [x, z]; g.wegT = G.t + rand(0.5, 0.8); g.wegP = null; if (dist2d(x, z, g.pos.x, g.pos.z) < 9) return [x, z];
    const A = g.pos.clone().add(V3(0, 1, 0)), B = V3(x, (g.wer ? g.wer.pos.y : g.pos.y) + 1, z), o = HEUTE.o, N = []; for (const i of [-110, 0, 110]) for (const k of [-110, 0, 110]) N.push(V3(o[0] + i, o[1] + 1, o[2] + k));
    AUTO.nurWelt(() => { if (W.sicht(A, B)) return; const a = N.filter(n => n.distanceTo(A) > 5 && W.sicht(A, n)), b = N.filter(n => W.sicht(n, B)), nah = [...N].sort((p, q) => p.distanceTo(B) - q.distanceTo(B)).slice(0, 1); let best = 1e9; for (const p of a) for (const q of b.length ? b : nah) { const w = p.distanceTo(A) + Math.abs(p.x - q.x) + Math.abs(p.z - q.z) + q.distanceTo(B); if (w < best) { best = w; g.wegP = [p.x, p.z]; } } }); return g.wegP || [x, z];
  },
  /* Computerspieler, die niemanden mehr finden, kommen woanders wieder herein */
  sucht() { for (const g of G.gegner) { if (!g.rivale || g.tot) continue; const c = GEFECHT.code(g), L = [...this.spieler(), ...G.gegner.filter(o => o.rivale && !o.tot)].filter(q => q !== g && q.hp > 0 && GEFECHT.darf(c, GEFECHT.code(q))), d = Math.min(...L.map(q => q.pos.distanceTo(g.pos))); g.allein = L.length && d > 60 && !g.sieht ? (g.allein || 0) + 1 : 0; if (g.allein > 14) { g.allein = 0; const p = GEFECHT.ort(g, GEFECHT.S.team[c]); if (p) { g.pos.copy(p); g.ziel = null; g.takt = 0; g.wegT = 0; } } } },

  /* ---------- Banden (nur Gastgeber, nur miteinander) ---------- */
  unterwegs() { return this.A.filter((a, i) => i >= STADTV && a && a.frech && a.pf); },
  rechne(dt) {
    const S = this.S, L = this.spieler().filter(q => q.hp > 0); if (!S.ph) { if (!L.length || (S.t -= dt) > 0) return; return this.los(pick(L)); }
    const da = this.unterwegs(), n = lebt('heute'); if (!da.length && !n) { S.siege++; S.ph = 0; S.t = rand(50, 80); return; }
    const weit = L.length && !da.length && G.gegner.every(g => g.tot || L.every(q => q.pos.distanceTo(g.pos) > this.FERN)); this.allein = weit ? this.allein + dt : 0; if (this.allein > this.FERNT) { this.allein = 0; entferne(g => g.gruppe === 'heute' && !g.tot); S.ph = 0; S.t = 40; }
  },
  /* so viele und solche; ab der zweiten Bande ist ein Scharfschütze dabei */
  bande(nr, s) { const n = Math.min(10, 3 + (s - 1) * 2 + Math.floor(nr / 2)); return Array.from({ length: n }, (_, i) => (nr > 1 && i % 4 === 3 ? 'hecke' : 'gang')); },
  los(q) {
    const S = this.S, B = this.bande(++S.nr, NETZ.anzahl()); S.ph = 1; this.allein = 0; const W_ = B.length > 5 ? [B.filter((t, i) => i % 2 === 0), B.filter((t, i) => i % 2)] : [B];
    W_.forEach((T, i) => { const P = this.weg3(q.pos, i), nr = STADTV + i, alt = this.A[nr]; if (alt) { const s = S.sitz[nr]; if (s[0] || s[1] || alt.brennt || this.spieler().some(q => q.pos.distanceTo(alt.pos) < 30)) return this.trupp(T, ...P[0]); /* Auto noch in Gebrauch: sie kommen zu Fuß */ AUTO.weg(alt); this.A[nr] = null; } const a = this.dazu(AUTO.strecke('gelaende', 0x17181b, P, { soll: 17, mit: { trupp: T, fertig: w => this.steigtAus(w) } }), nr); this.ruf(a); });
  },
  /* Anfahrt auf der nächsten Straße, rechts gefahren, bis kurz vor den Spieler; die zweite Mannschaft kommt von der anderen Seite */
  weg3(pos, nr) {
    const x = clamp(pos.x - HEUTE.o[0], -112, 112), z = clamp(pos.z - HEUTE.o[2], -112, 112), K = [-110, 0, 110], n = v => K.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)), quer = Math.abs(n(z) - z) < Math.abs(n(x) - x), fest = quer ? n(z) : n(x), l = quer ? x : z; let d = l > 0 ? 1 : -1; if (nr) d = -d; let ziel = clamp(l - d * 16, -100, 100); if ((ziel + d * 104) * d < 30) { d = -d; ziel = clamp(l - d * 16, -100, 100); }
    return quer ? [[-d * 104, fest + d * 2.4], [ziel, fest + d * 2.4]] : [[fest - d * 2.4, -d * 104], [fest - d * 2.4, ziel]];
  },
  steigtAus(a) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), T = a.trupp || []; a.trupp = null; a.frech = false; a.pf = null; this.ruf(a); Ton.play('tor'); T.forEach((t, i) => { const x = i % 2 ? 1.8 : -1.8, z = -0.8 + Math.floor(i / 2) * 1.5; heuteTrupp(t, a.pos.x + c * x + s * z - HEUTE.o[0], a.pos.z - s * x + c * z - HEUTE.o[2], { jagd: true, y: a.pos.y - HEUTE.o[1] + 0.15 }); }); },
  trupp(T, x, z) { T.forEach((t, i) => heuteTrupp(t, x + (i % 3) * 1.4 - 1.4, z + Math.floor(i / 3) * 1.4, { jagd: true })); },

  /* ---------- Anzeige und Lohn, jedes Gerät aus S ---------- */
  schau() {
    const S = this.S, v = this.v; if (!v || !NETZ.stadt) return; if (S.siege > v.siege) this.lohn(); else if (v.ph && !S.ph) UI.meldung('Ihr habt die Bande abgehängt'); if (S.ph && !v.ph) { Ton.play('alarm'); UI.gross('Harlans Leute kommen', 'Haltet zusammen und schaltet sie aus'); } v.siege = S.siege; v.ph = S.ph;
  },
  lohn() { const g = 30 + 10 * Math.min(7, this.S.nr); P1.geld += g; P1.verband++; P1.gib('dynamit', 1); P1.gibMun('neun', 64); P1.gibMun('nato', 6); P1.gibMun('rev', 12); P1.gibMun('gew', 12); Ton.play('erfolg'); UI.gross('Bande besiegt', `+${g} $, Munition, ein Verband und Dynamit`); if (this.S.siege % 2 === 0) P1.punkt(); },
  text() {
    const S = this.S, n = lebt('heute'), b = S.siege ? ` · ${S.siege} ${S.siege === 1 ? 'Bande' : 'Banden'} besiegt` : ''; return (!S.ph ? 'Freie Fahrt durch die Stadt' : !n ? 'Harlans Leute sind auf dem Weg zu euch' : n === 1 ? 'Harlans Leute greifen an: noch einer' : `Harlans Leute greifen an: noch ${n}`) + b + ' · ' + NETZ.zahl();
  },
  ziel() { if (!this.an || !this.S.ph) return null; const L = [...G.gegner.filter(g => !g.tot), ...this.A.filter(a => a && a.frech && !a.tot)].sort((a, b) => a.pos.distanceTo(P1.pos) - b.pos.distanceTo(P1.pos)); return L[0] && L[0].pos.distanceTo(P1.pos) > 18 ? L[0].pos : null; },

  /* ---------- Abgleich ---------- */
  bau_(a, r) { const f = AUTO.vor(a), S = this.S.sitz[a.nr]; return [a.nr, SAS.da | (a.tot ? SAS.tot : 0) | (a.brennt > 0 ? SAS.brennt : 0) | (a.pf ? SAS.faehrt : 0) | (a.frech ? SAS.frech : 0), r(a.pos.x * 100), r(a.pos.y * 100), r(a.pos.z * 100), r(wrapAngle(a.yaw) * 100), r((a.vx * f.x + a.vz * f.z) * 10), r((a.hp / a.A.hp) * 1000), S[0] + 6 * S[1], a.von || 0]; },
  /* was sich bewegt oder gerade geändert hat, immer; vom Rest reihum drei, so kennt jeder nach einer halben Sekunde alles */
  bau(A) {
    const r = Math.round, S = this.S, da = new Set(); for (let i = 0; i < STADTN; i++) { const a = this.A[i]; if (a && (a.funk > G.t || a.pf || AUTO.tempo(a) > 0.05)) da.add(i); } for (let k = 0; k < 3; k++) da.add((this.dreh = (this.dreh + 1) % STADTN));
    A.push(r((this.uhr() % 22) * 100), S.ph, r(Math.max(0, S.t) * 10), S.nr, S.siege, da.size); for (const i of da) { const a = this.A[i]; A.push(...(a ? this.bau_(a, r) : [i, 0, 0, 0, 0, 0, 0, 0, 0, 0])); }
  },
  /* 0 = kaputte Nachricht */
  laenge(A, i) { const n = A[i + SKOPF - 1]; return Number.isInteger(n) && n >= 0 && n <= STADTN && A.length >= i + SKOPF + n * SAF ? SKOPF + n * SAF : 0; },
  lies(A, i) {
    if (!this.an) return; const S = this.S, n = A[i + 5], um = (performance.now() - NETZ.weltOff - A[0]) / 1000, e = ((A[i] / 100 + clamp(um, 0, 1) - G.t - this.off) % 22 + 33) % 22 - 11; this.off += Math.abs(e) > 1 ? e : e * 0.1; S.ph = A[i + 1] ? 1 : 0; S.t = clamp(A[i + 2] / 10, 0, 999); S.nr = clamp(A[i + 3] | 0, 0, 9999); S.siege = clamp(A[i + 4] | 0, 0, 9999); if (!this.v) this.v = { siege: S.siege, ph: S.ph };
    for (let k = 0, o = i + SKOPF; k < n; k++, o += SAF) this.liesAuto(A[0], A.slice(o, o + SAF));
  },
  liesAuto(t, [i, B, x, y, z, yaw, v, hp, sitz, von]) {
    if (!Number.isInteger(i) || i < 0 || i >= STADTN) return; let a = this.A[i]; if (!(B & SAS.da)) { if (a && i >= STADTV) { if (P1.auto === a) AUTO.aus(true); AUTO.weg(a); this.A[i] = null; this.S.sitz[i] = [0, 0]; } return; }
    const tot = !!(B & SAS.tot), O = HEUTE.o, neu = !a || (a.tot && !tot); if (neu) a = this.neuesAuto(i); a.von = clamp(von | 0, 0, 9); a.hp = clamp(hp / 1000, 0, 1) * a.A.hp; a.frech = !!(B & SAS.frech); if (!(a.hier > G.t)) a.faehrt = !!(B & SAS.faehrt); const p = clamp(sitz | 0, 0, 35); this.S.sitz[i] = [p % 6, Math.floor(p / 6)];
    if (!a.fahrer && P1.auto !== a || P1.auto === a && P1.kSitz && !a.fahrer) { a.B.push([t, clamp(x / 100, O[0] - 390, O[0] + 390), clamp(y / 100, O[1] - 5, O[1] + 60), clamp(z / 100, O[2] - 390, O[2] + 390), yaw / 100, clamp(v / 10, -60, 60)]); if (a.B.length > 30) a.B.shift(); if (neu || !a.kennt) { const q = a.B.at(-1); a.pos.set(q[1], q[2], q[3]); a.yaw = q[4]; AUTO.stelle(a); a.B = [q]; } }
    if (B & SAS.brennt && !a.brennt && !a.tot) { a.brennt = 1; a.faehrt = false; this.warne(a); } if (tot && !a.tot) { if (a.kennt) AUTO.sprengen(a); else AUTO.ausbrennen(a); } a.kennt = true;
  },
  /* ---------- Gastgeberwechsel ---------- */
  /* auch nach einem Funkloch: Dann dauert es einen Moment, bis die Lage aller wieder da ist, so lange behält jeder seinen Platz im Auto */
  uhrNeu() { for (const a of this.A) if (a) a.B.length = 0; this.schon = this.sitzAb = performance.now() + 5000; },
  uebernimm() {
    const S = this.S; for (const L of S.seit) L[0] = L[1] = G.t; this.v = this.v || { siege: S.siege, ph: S.ph }; this.allein = 0;
    if (NETZ.stadt) { for (const g of G.gegner.filter(g => g instanceof Nachbild && !g.tot)) { const n = new Gegner(g.typ, g.pos.x, g.pos.z, { pal: g.pal, y: g.pos.y + 0.5, jagd: 1, gruppe: 'heute' }); n.nid = g.nid; n.hp = Math.max(1, n.maxHp * g.hp / g.maxHp); n.pos.copy(g.pos); n.yaw = g.yaw; n.markiert = g.markiert; g.weg = true; } aufraeumen(); }
    this.A.forEach((a, i) => { if (!a) return; a.hier = 0; a.ruht = false; if (a.brennt) a.brennt = 2; if (a.frech && !a.tot && !a.brennt) { a.trupp = this.bande(S.nr, NETZ.anzahl()).filter((t, k, L) => L.length < 6 || k % 2 === i - STADTV); this.steigtAus(a); } else if (a.faehrt && !a.tot && !a.fahrer) this.weiterFahren(a); a.faehrt = false; this.ruf(a); });
  },
  /* Verkehr, den bisher ein anderer gerechnet hat: von hier zur nächsten Kreuzung in seiner Richtung */
  weiterFahren(a) {
    const x = a.pos.x - HEUTE.o[0], z = a.pos.z - HEUTE.o[2], sx = -Math.sin(a.yaw), sz = -Math.cos(a.yaw), quer = Math.abs(sx) > Math.abs(sz), n = v => clamp(Math.round(v / 110) + 1, 0, 2); let d = quer ? [Math.sign(sx), 0] : [0, Math.sign(sz)], i, k; const vorn = (v, s) => (s > 0 ? Math.ceil((v + 13) / 110) : Math.floor((v - 13) / 110)) + 1;
    if (quer) { i = vorn(x, d[0]); k = n(z); if (i < 0 || i > 2) { i = clamp(i, 0, 2); } } else { k = vorn(z, d[1]); i = n(x); if (k < 0 || k > 2) { k = clamp(k, 0, 2); } }
    const X = q => (q - 1) * 110, ende = [X(i) - d[0] * 13 - d[1] * 2.4, X(k) - d[1] * 13 + d[0] * 2.4]; a.pf = [[x, z]]; a.ampeln = []; a.netz = { i, k, d }; AUTO.punkte(a.pf, [x, z], ende); a.s = 0; a.soll = rand(9, 12); a.v = Math.min(12, a.v || 0); AUTO.weiter(a);
  },
  zumGast() { this.S.t = 0; for (const a of this.A) if (a) { a.faehrt = !!a.pf; a.pf = null; a.B.length = 0; a.weich = 0.8; a.kennt = true; } }
};
