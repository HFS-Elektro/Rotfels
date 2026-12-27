'use strict';
/* Mehrspieler: Kutschen im freien Tal. Ergänzt KUTSCHE (5f-kutschen.js), solange KUTR.an gilt.
   Wer auf welchem Bock sitzt, entscheidet der Gastgeber (S.sitz): Platz 0 lenkt, Platz 1 fährt mit; auf der Postkutsche gibt es nur Platz 1.
   Ein Fuhrwerk rechnet, wer es lenkt, und schickt Ort und Winkel mit seiner Lage (NETZ.meine). Ohne Lenker steht es, dann gilt der Ort beim Gastgeber.
   Die Postkutsche fährt jedes Gerät selbst und gleicht sie an die des Gastgebers an; ob etwas im Weg steht, sieht nur er.
   Wer aufsitzt, klebt überall am Wagen statt seiner eigenen Lage zu folgen. Solange jemand aufsitzt, sind die Hindernisse des Wagens überall aus. */
/* So viele Zahlen in der Weltnachricht: Postkutsche (Mitfahrer, Weg, Tempo, Halt, Pause), je Fuhrwerk Lenker, Mitfahrer, Ort, zwei Richtungen */
const KUF = 5 + 2 * 6;
/* Meldungen Gast → Gastgeber: aufsitzen, abgestiegen (mit letzter Stelle des Wagens), Kutscher soll halten */
const KM = { auf: 1, ab: 2, halt: 3 };
const KUTR = {
  S: null, will: null, letzt: -1e9, sitzAb: 0,
  get an() { return G.art === 'netz' && NETZ.tal; },
  start() { this.S = { sitz: KUTSCHE.L.map(() => [0, 0]), seit: KUTSCHE.L.map(() => [0, 0]) }; this.will = null; this.letzt = -1e9; for (const k of KUTSCHE.L) { k.fehl = 0; k.ziel = null; k.frei = 0; } },
  /* Kennzahl eines Platzes: 0 = sitzt nicht auf einem Wagen */
  zahl: (i, s) => i * 2 + s + 1,
  meine() { return P1.kutsche ? this.zahl(KUTSCHE.L.indexOf(P1.kutsche), P1.kSitz) : 0; },
  /* Mitspieler auf diesem Platz, nach seiner letzten Lage */
  wer(i, s) { const n = this.zahl(i, s); for (const q of NETZ.gast.values()) if (q.L.length && !q.fort && q.L.at(-1)[24] === n) return q; return null; },
  besetzt(i) { return P1.kutsche === KUTSCHE.L[i] || !!this.wer(i, 0) || !!this.wer(i, 1); },
  platzfrei(i, s) { return !(i === 0 && s === 0) && !this.S.sitz[i][s]; },

  /* ---------- Auf- und Absteigen ---------- */
  aktion(add) {
    if (this.will) return; KUTSCHE.L.forEach((k, i) => { if (k.weg || Math.abs(k.v) > 2) return; const s = [0, 1].find(s => this.platzfrei(i, s)); if (s === undefined) return; const f = KUTSCHE.vor(k.yaw); add(V3(k.pos.x + f.x, P1.pos.y, k.pos.z + f.z), 2.9, !i ? 'Mit der Postkutsche fahren' : s ? 'Auf dem Fuhrwerk mitfahren' : 'Fuhrwerk lenken', () => this.frage(i, s)); });
  },
  frage(i, s) { if (NETZ.steht()) return UI.meldung('Die Welt steht gerade'); this.will = { i, s, t: 2.5 }; NETZ.folgt ? NETZ.melde(1, 'C', KM.auf, i, s) : this.macht(NETZ.ich, KM.auf, i, s); },
  /* Gastgeber */
  macht(p, was, i, s, x, z, hy, yaw) {
    const k = KUTSCHE.L[i], S = this.S; if (!this.an || !k || !S || (p !== NETZ.ich && !NETZ.gast.has(p))) return;
    if (was === KM.halt) { if (!i && S.sitz[0][1] === p) k.bitte = 6; return; } if (s !== 0 && s !== 1) return;
    if (was === KM.auf) { if (k.weg || !this.platzfrei(i, s) || Math.abs(k.v) > 2.5) return; this.raus(p); S.sitz[i][s] = p; S.seit[i][s] = G.t; if (!i) k.halt = Math.min(k.halt, 4); }
    if (was === KM.ab && S.sitz[i][s] === p) { S.sitz[i][s] = 0; if (i && !s && p !== NETZ.ich && [x, z, hy, yaw].every(isFinite) && dist2d(x, z, k.F.x, k.F.z) < 40) this.setze(k, x, z, hy, yaw); }
  },
  raus(p) { for (const L of this.S.sitz) for (const s of [0, 1]) if (L[s] === p) L[s] = 0; },
  /* dieses Gerät ist gerade abgestiegen, gefallen oder versetzt worden */
  ab(k, s) { const i = KUTSCHE.L.indexOf(k), r = v => Math.round(v * 100) / 100; if (!this.S) return; k.frei = 0.6; if (!s) k.v = 0; NETZ.folgt ? NETZ.melde(1, 'C', KM.ab, i, s, r(k.F.x), r(k.F.z), r(wrapAngle(k.hy)), r(wrapAngle(k.yaw))) : this.macht(NETZ.ich, KM.ab, i, s); },
  haltAn() { NETZ.folgt ? NETZ.melde(1, 'C', KM.halt, 0, 1) : this.macht(NETZ.ich, KM.halt, 0, 1); },
  setze(k, x, z, hy, yaw) { k.F.set(clamp(x, -345, 345), 0, clamp(z, -345, 345)); k.yaw = yaw; k.hy = yaw + clamp(wrapAngle(hy - yaw), -1.05, 1.05); KUTSCHE.stelle(k); },

  /* ---------- jedes Bild, aus KUTSCHE.update ---------- */
  update(dt) {
    if (!this.S) this.start(); const S = this.S, n = performance.now(), rennen = TALA.S && TALA.S.art === 4 && TALA.S.ph > 1, K = KUTSCHE; if (NETZ.host) this.pruefe();
    /* Zusage des Gastgebers abwarten */ const w = this.will; if (w) { const da = S.sitz[w.i][w.s], k = K.L[w.i]; if (da === NETZ.ich) { this.will = null; if (P1.hp > 0 && !P1.pferd && !P1.boot && !k.weg && dist2d(k.pos.x, k.pos.z, P1.pos.x, P1.pos.z) < 7) { this.sitzAb = n; K.ein(k, w.s); } else this.ab(k, w.s); } else if (da || (w.t -= dt) <= 0) { this.will = null; UI.meldung(da ? 'Da sitzt schon jemand' : 'Das hat nicht geklappt'); if (!da) this.ab(k, w.s); } }
    /* der Gastgeber weiß nichts mehr von diesem Platz, etwa nach einem Funkloch */ if (P1.kutsche && n - this.sitzAb > 1500 && S.sitz[K.L.indexOf(P1.kutsche)][P1.kSitz] !== NETZ.ich) { K.aus(true); UI.meldung('Du bist abgestiegen'); }
    K.L.forEach((k, i) => {
      const weg = !!rennen && !i; if (weg && P1.kutsche === k) { K.aus(true); UI.meldung('Während des Rennens fährt die Postkutsche nicht'); } k.weg = weg; const voll = weg || this.besetzt(i); for (const c of k.cols) c.off = voll; if (weg) { k.m.visible = false; return; }
      const ich = P1.kutsche === k, lenkt = i ? this.wer(i, 0) : null; if (!i) { NETZ.host ? K.selbst(k, dt) : this.folge(k, dt); K.stelle(k); } else if (ich && !P1.kSitz) { /* rechnet K.fahr */ } else if (lenkt) this.nach(k, lenkt, dt); else this.steht(k, i, dt);
      /* Der Zug räumt das Gleis: den Wagen versetzt nur, wer ihn rechnet; wer mitfährt, fällt auf seinem eigenen Gerät herunter */
      if (i && Math.abs(Zug.v) > 0.5 && (ich || (NETZ.host && !lenkt))) { const c = K.imZug(k); if (c) { if (!ich || !P1.kSitz) K.raeume(k, c); if (ich) K.sturz(k, c); K.stelle(k); } }
      K.zeig(k, dt);
    });
  },
  /* Gastgeber: Plätze von Gefallenen und Verschwundenen werden frei. Wer drei Sekunden nach der Zusage nicht sitzt, will wohl nicht mehr */
  pruefe() {
    const S = this.S; S.sitz.forEach((L, i) => { for (const s of [0, 1]) { const p = L[s]; if (!p) continue; const alt = G.t - S.seit[i][s] > 3; if (p === NETZ.ich) { if (alt && !(P1.kutsche === KUTSCHE.L[i] && P1.kSitz === s)) L[s] = 0; continue; } const q = NETZ.gast.get(p); if (!q || q.fort || q.hp <= 0 || (alt && this.wer(i, s) !== q)) L[s] = 0; } });
  },
  /* Fuhrwerk eines Mitspielers: folgt seiner Lage */
  nach(k, q, dt) { const z = q.lage(); if (z[24] !== q.L.at(-1)[24]) return; const x = k.F.x, y = k.F.z; k.v = z[29]; this.setze(k, z[25], z[26], z[27], z[28]); const weg = Math.min(2, dist2d(x, y, k.F.x, k.F.z)); if (weg > 0.001) KUTSCHE.tritt(k, k.v < 0 ? -weg : weg); k.frei = 0.6; },
  /* ohne Lenker: steht. Weicht es von der Stelle beim Gastgeber ab, rückt es dorthin */
  steht(k, i, dt) {
    k.v = 0; if (NETZ.host) { const h = k.heim; if (!this.S.sitz[i][0] && !this.S.sitz[i][1] && dist2d(h[0], h[1], k.F.x, k.F.z) > 3 && [P1, ...NETZ.gast.values()].every(q => k.pos.distanceTo(q.pos) > 220 && dist2d(h[0], h[1], q.pos.x, q.pos.z) > 120)) KUTSCHE.heim(k); return; }
    const z = k.ziel; if (!z || (k.frei = (k.frei || 0) - dt) > 0 || this.S.sitz[i][0]) return; const d = dist2d(z[0], z[1], k.F.x, k.F.z), w = Math.abs(wrapAngle(z[3] - k.yaw)) + Math.abs(wrapAngle(z[2] - k.hy)); if (d < 0.02 && w < 0.03) return; if (d > 3) return this.setze(k, ...z); const f = Math.min(1, dt * 5); this.setze(k, lerp(k.F.x, z[0], f), lerp(k.F.z, z[1], f), k.hy + wrapAngle(z[2] - k.hy) * f, k.yaw + wrapAngle(z[3] - k.yaw) * f);
  },
  /* Postkutsche beim Gast */
  folge(k, dt) {
    const K = KUTSCHE, n = K.P.length; if (performance.now() - this.letzt > 1000) { k.v = k.fehl = 0; return; } const f = Math.abs(k.fehl) < 0.02 ? 0 : k.fehl * Math.min(1, dt * 1.5); k.fehl -= f; const weg = k.v * dt + f; if (!weg) return;
    k.s = (k.s + weg + n) % n; const a = K.an(k.s), b = K.an(k.s + 2.6); k.F.x = a[0]; k.F.z = a[1]; k.hy = dampAngle(k.hy, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), 9, dt); K.nachlauf(k, weg);
    /* eigene Pferde machen selbst Platz */ if ((k.denk = (k.denk || 0) - dt) <= 0) { k.denk = 0.3; const e = K.imWeg(k); if (e && e.e instanceof Pferd && !e.e.reiter) e.e.scheu = 2; }
  },
  /* Gastgeber: ein Mitspieler steht der Postkutsche im Weg */
  schimpf(k, q) { NETZ.melde(q.platz, 'C', 1); },
  ruf() { const k = KUTSCHE.post; if (!this.an) return; Ton.play('wiehern', k.F); UI.meldung('Kutscher: Aus dem Weg da!'); },

  /* ---------- Weltnachricht ---------- */
  bau(A) { if (!this.S) this.start(); const r = Math.round, S = this.S, [p, ...F] = KUTSCHE.L; A.push(S.sitz[0][1], r(p.s * 100), r(p.v * 100), p.n, r(clamp(p.halt, 0, 99) * 10)); F.forEach((k, j) => A.push(...S.sitz[j + 1], r(k.F.x * 100), r(k.F.z * 100), r(wrapAngle(k.hy) * 100), r(wrapAngle(k.yaw) * 100))); },
  lies(A, i) {
    if (!this.S) this.start(); const S = this.S, K = KUTSCHE, [p, ...F] = K.L, n = K.P.length, platz = v => clamp(v | 0, 0, NETZFARBEN.length), jetzt = performance.now(); this.letzt = jetzt; S.sitz[0][1] = platz(A[i]); const v = clamp(A[i + 2] / 100, 0, 12), s = (((A[i + 1] / 100 + v * clamp((jetzt - NETZ.weltOff - A[0]) / 1000, 0, 1)) % n) + n) % n, e = ((s - p.s + n * 1.5) % n) - n / 2, halt = clamp(A[i + 4] / 10, 0, 99), nr = clamp(A[i + 3] | 0, 0, K.stopp.length - 1), mit = P1.kutsche === p;
    if (nr !== p.n) { p.n = nr; if (mit && halt > 0) UI.gross(K.stopp[nr].name, 'Halt der Postkutsche'); } else if (mit && p.halt > 0 && !halt) UI.meldung('Nächster Halt: ' + K.stopp[(nr + 1) % K.stopp.length].name); p.halt = halt; p.v = v;
    if (Math.abs(e) > 8) { p.s = s; p.fehl = 0; const a = K.an(s), b = K.an(s - 3), w = Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])); this.setze(p, a[0], a[1], w, w); } else p.fehl = e;
    F.forEach((k, j) => { const o = i + 5 + j * 6; S.sitz[j + 1] = [platz(A[o]), platz(A[o + 1])]; k.ziel = [clamp(A[o + 2] / 100, -345, 345), clamp(A[o + 3] / 100, -345, 345), A[o + 4] / 100, A[o + 5] / 100]; });
  },
  /* Anhang an die eigene Lage: Platz, dazu Stelle und Tempo des Wagens */
  lage(r) { const k = P1.kutsche; return [this.meine(), r(k.F.x), r(k.F.z), r(wrapAngle(k.hy)), r(wrapAngle(k.yaw)), r(k.v)]; },
  /* Gastgeberwechsel: Plätze und Stellen sind schon bekannt, nur die Uhren beginnen neu */
  uebernimm() { if (!this.S) this.start(); for (const L of this.S.seit) L[0] = L[1] = G.t; for (const k of KUTSCHE.L) { k.fehl = 0; k.sperr = null; k.steh = 0; } this.letzt = -1e9; }
};
