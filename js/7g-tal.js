'use strict';
/* Mehrspieler, Stufe 5a: freies Tal. Ergänzt NETZ (7f-netz.js), solange NETZ.tal gilt.
   Der Gastgeber rechnet Lager, Tiere und Zug. Sein Stand geht in jeder Weltnachricht mit (bau, lies), die Tiere nur in jeder zweiten.
   Den Zug fährt jedes Gerät selbst und gleicht ihn an den des Gastgebers an, so gleitet er auch bei Stau weiter und nimmt mit, wer hier an Bord ist. */
const TIERTYP = ['hase', 'hirsch', 'wolf'], TALLAGER = ['kojote', 'geier', 'fluss'], TALTRUHEN = [...TALLAGER, 'gold'];
/* Felder je Tier: Nummer, Art und Schalter, Ort (cm), Blick (hundertstel), Tempo (zehntel) */
const TGF = 6, TB = { tot: 4, leer: 8, jagd: 16, ruhe: 32 };

/* Tier beim Gast: denkt nicht, folgt den Lagen; Treffer gehen an den Gastgeber */
class Nachtier extends Tier {
  constructor(id, q) { super(TIERTYP[q[1] & 3], q[2] / 100, q[3] / 100); this.tid = id; this.L = []; this.yaw = q[4] / 100; }
  flieh() {}
  schaden(d) { if (this.tot || !(d > 0)) return; Ton.play('treffer', this.pos); NETZ.melde(1, 'a', this.tid, d); }
  nimm(t, q) {
    const B = q[1]; this.leer = this.leer || !!(B & TB.leer); if (B & TB.tot && !this.tot) { this.tot = true; this.v = 0; this.tZeit = 0; this.pos.set(q[2] / 100, 0, q[3] / 100); this.pos.y = W.hoehe(this.pos.x, this.pos.z); this.yaw = q[4] / 100; if (this.art === 'wolf') Ton.play('knurr', this.pos); } if (this.tot) return;
    const z = B & TB.jagd ? 'jagd' : B & TB.ruhe ? 'ruhe' : 'flucht'; if (z === 'jagd' && this.zust !== 'jagd') Ton.play('knurr', this.pos); this.zust = z; this.L.push([t, q[2] / 100, q[3] / 100, q[4] / 100, q[5] / 10]); if (this.L.length > 20) this.L.shift();
  }
  update(dt) {
    this.modell.root.visible = this.pos.distanceTo(P1.pos) < 190; if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.leer) this.weg = true; return; }
    const L = this.L; if (!L.length) return this.pose(dt); const T = performance.now() - NETZ.weltOff - 330; while (L.length > 2 && L[1][0] <= T) L.shift(); const a = L[0], b = L[1] || a, s = Math.max(1, b[0] - a[0]), f = clamp((T - a[0]) / s, 0, 1 + Math.min(1, 150 / s)), g = Math.min(1, f);
    this.pos.x = lerp(a[1], b[1], f); this.pos.z = lerp(a[2], b[2], f); this.pos.y = W.hoehe(this.pos.x, this.pos.z); this.yaw = a[3] + wrapAngle(b[3] - a[3]) * g; this.v = b === a || T - b[0] > 500 ? 0 : lerp(a[4], b[4], g); this.pose(dt);
  }
}

const TAL = {
  WIEDER: 600, /* Sekunden, bis sich ein befreites Lager wieder füllt */
  takt: 0, mis: 0, fehl: 0,
  start(V) { TALA.start(V); KUTR.start(); Object.assign(this, { takt: 0, mis: 0, fehl: 0 }); for (const k of TALLAGER) ORTE[k].rest = 0; this.deckel('gold', false); for (const P of PORTAL.da) P.g.visible = P.s.visible = false; },
  truhe: id => (id === 'gold' ? ORTE.mine.gold : ORTE[id].truhe),
  deckel(id, auf) { const t = this.truhe(id); t.offen = auf; t.deckel.rotation.x = auf ? -1.7 : 0; },
  text() { const a = TALA.text(); if (a) return a; const n = TALLAGER.filter(k => !ORTE[k].befreit).length; return `Freies Tal: ${n ? (n === 1 ? 'noch ein Banditenlager' : `noch ${n} Banditenlager`) : 'alle Lager befreit, bald kommen neue Banditen'} · ${NETZ.zahl()}`; },
  ziel() { if (TALA.S.art && TALA.text()) return TALA.ziel(); return TALLAGER.filter(k => !ORTE[k].befreit).map(ortPos).sort((a, b) => a.distanceTo(P1.pos) - b.distanceTo(P1.pos))[0] || null; },

  /* ---------- Lager (Gastgeber) ---------- */
  update(dt) {
    const Z = NETZ.ziele(); TALLAGER.forEach((k, i) => {
      const L = ORTE[k], d = Math.min(...Z.map(p => dist2d(p.pos.x, p.pos.z, L.x, L.z))); if (L.befreit) { L.rest -= dt; if (L.rest <= 0 && d > 165) L.reset(); return; }
      if (!L.da) { if (d < 165) this.besetze(k, Z.length); } else if (d > 235) { entferne(g => g.camp === k); L.da = false; } else if (!G.gegner.some(g => g.camp === k && !g.tot)) { NETZ.melde(0, 'L', i); this.befreit(i); L.rest = this.WIEDER; }
    });
  },
  /* je Mitspieler zwei Banditen mehr, solange die Grenze der Runde das zulässt */
  besetze(k, s) {
    const L = ORTE[k], T = LAGERTRUPP[k].slice(), frei = NETZ.deckel() - T.length - 1 - G.gegner.filter(g => !g.tot).length; for (let i = Math.min(2 * (s - 1), frei); i > 0; i--) T.push(pick(['revolver', 'gewehr', 'flinte'])); L.da = true;
    T.forEach((t, i) => { const p = L.spawn[i % L.spawn.length].clone(); if (i >= L.spawn.length) { p.x += rand(-2, 2); p.z += rand(-2, 2); } W.schieben(p, 0.5); const g = new Gegner(t, p.x, p.z, { camp: k }); W.schieben(g.pos, 0.4); g.heim.copy(g.pos); }); new Gegner('scharf', L.turm.x, L.turm.z, { camp: k, fest: true, y: L.turm.y });
  },
  /* ---------- Belohnungen: Lager und Truhe für alle ---------- */
  befreit(i) { const L = ORTE[TALLAGER[i]]; if (!L) return; L.befreit = true; L.fahne.material.color.set(0x2c5a9a); P1.geld += 30; P1.punkt(); Ton.play('erfolg'); UI.gross('Lager befreit', L.name + ' · +30 $ für jeden'); },
  truheAuf(t) { const i = TALTRUHEN.indexOf(t.id); if (i < 3 && !ORTE[t.id].befreit) return UI.meldung('Erst alle Banditen im Lager ausschalten'); NETZ.folgt ? NETZ.melde(1, 'T', i) : this.truheFrei(i); },
  truheFrei(i) { const id = TALTRUHEN[i]; if (!id || this.truhe(id).offen || (i < 3 && !ORTE[id].befreit)) return; NETZ.melde(0, 'T', i); this.beute(i); },
  beute(i) { const id = TALTRUHEN[i]; if (!id) return; this.deckel(id, true); truheLohn(id); },

  /* ---------- Tiere: das Fell bekommt, wer zuerst da ist ---------- */
  finde: id => G.tiere.find(t => t.tid === id),
  haeute(t) { if (t.leer) return; if (NETZ.folgt) { t.leer = true; NETZ.melde(1, 'H', t.tid); } else this.fell(t.tid, NETZ.ich); },
  fell(id, p) { const t = this.finde(id); if (!t || !t.tot || t.leer) return; t.leer = true; NETZ.melde(0, 'H', id, p, TIERTYP.indexOf(t.art)); if (p === NETZ.ich) fellBeute(t.art); },

  /* ---------- Stand in der Weltnachricht: 3 Lager, Goldtruhe, Zug (5), Nebenauftrag (TAF, siehe TALA.bau), Kutschen (KUF, siehe KUTR.bau), Zahl der Tiere (-1 = diesmal nicht dabei), Tiere ---------- */
  bau(A) {
    const r = Math.round; for (const k of TALLAGER) { const L = ORTE[k]; A.push((L.da ? 1 : 0) | (L.befreit ? 2 : 0) | (L.truhe.offen ? 4 : 0) | (r(clamp(L.rest || 0, 0, 990) / 10) << 3)); } A.push(ORTE.mine.gold.offen ? 1 : 0, r(Zug.x * 100), r(Zug.v * 100), Zug.plan, r(clamp(Zug.halt, 0, 99) * 10), Zug.faehrt ? 1 : 0); TALA.bau(A); KUTR.bau(A);
    if (++this.takt % 2) return A.push(-1); const L = G.tiere.filter(t => !t.weg).slice(0, 30); A.push(L.length); for (const t of L) A.push(t.tid, TIERTYP.indexOf(t.art) | (t.tot ? TB.tot : 0) | (t.leer ? TB.leer : 0) | (t.zust === 'jagd' ? TB.jagd : t.zust === 'ruhe' ? TB.ruhe : 0), r(t.pos.x * 100), r(t.pos.z * 100), r(wrapAngle(t.yaw) * 100), r(t.v * 10));
  },
  /* So viele Felder belegt der Stand ab Stelle i; 0 = passt nicht */
  laenge(A, i) { const k = 10 + TAF + KUF, n = A[i + k - 1]; return Number.isInteger(n) && n >= -1 && n <= 30 && A.length >= i + k + Math.max(0, n) * TGF ? k + Math.max(0, n) * TGF : 0; },
  lies(A, i) {
    TALLAGER.forEach((k, j) => { const L = ORTE[k], B = A[i + j] | 0, frei = !!(B & 2); if (L.befreit && !frei) L.reset(); else if (frei && !L.befreit) { L.befreit = true; L.fahne.material.color.set(0x2c5a9a); } L.da = !!(B & 1); L.rest = (B >> 3) * 10; if (L.truhe.offen !== !!(B & 4)) this.deckel(k, !!(B & 4)); }); if (ORTE.mine.gold.offen !== !!A[i + 3]) this.deckel('gold', !!A[i + 3]);
    this.zugIst(A[0], clamp(A[i + 4] / 100, -30, 300), clamp(A[i + 5] / 100, -15, 15), A[i + 6], clamp(A[i + 7] / 10, 0, 99), !!A[i + 8]);
    TALA.lies(A, i + 9); KUTR.lies(A, i + 9 + TAF); i += TAF + KUF; const n = A[i + 9]; if (n < 0) return; const da = new Map(G.tiere.map(t => [t.tid, t])), sind = new Set();
    for (let j = 0, o = i + 10; j < n; j++, o += TGF) { const q = A.slice(o, o + TGF), x = q[2] / 100, z = q[3] / 100, d = dist2d(x, z, P1.pos.x, P1.pos.z); if (!TIERTYP[q[1] & 3] || Math.abs(x) > 400 || Math.abs(z) > 400) continue; let t = da.get(q[0]); /* weit weg lohnt sich keine Figur */ if (!t && d < 230 && !(q[1] & TB.leer)) da.set(q[0], (t = new Nachtier(q[0], q))); if (!t || d > 270) continue; t.nimm(A[0], q); sind.add(q[0]); }
    for (const t of G.tiere) if (!sind.has(t.tid)) t.weg = true;
  },

  /* ---------- Zug beim Gast ---------- */
  zugIst(t, x, v, plan, halt, faehrt) {
    if (!FAHRPLAN[plan]) return; const n = performance.now(), e = x + v * clamp((n - NETZ.weltOff - t) / 1000, 0, 1) - Zug.x, un = plan !== Zug.plan || faehrt !== Zug.faehrt; if (!un) this.mis = 0; else this.mis = this.mis || n;
    /* Ankunft und Abfahrt darf er hier kurz selbst zu Ende bringen; ist er weit weg, springt er samt allen an Bord */
    if (Math.abs(e) > 6 || (un && n - this.mis > 800)) { Object.assign(Zug, { plan, halt, faehrt }); this.mis = this.fehl = 0; Zug.v = e > 0 ? 0.01 : -0.01; Zug.fahre(e); Zug.v = faehrt ? v : 0; } else if (!un) { Zug.halt = Math.max(0.05, halt); this.fehl = e; }
  },
  zug(dt) { if (Math.abs(this.fehl) < 0.02) return; const f = this.fehl * Math.min(1, dt * 1.5); this.fehl -= f; Zug.fahre(f); },

  /* ---------- Gastgeberwechsel ---------- */
  uebernimm() {
    const Z = NETZ.ziele(); for (const g of G.gegner.filter(g => g instanceof Nachbild && !g.tot)) {
      const n = new Gegner(g.typ, g.pos.x, g.pos.z, { pal: g.pal, look: g.look, y: g.pos.y, camp: g.camp, fest: g.fest, gruppe: g.gruppe, pferd: !!g.pferd, fi: g.fi, hpF: g.chef ? 1.7 : 1, jagd: g.gruppe === 'zugraub' && !g.bord ? 1 : 0 }), L = ORTE[g.camp], h = g.pferd; n.chef = g.chef; if (h) { n.pferd.pos.copy(h.pos); n.pferd.yaw = h.yaw; n.pferd.v = h.v; h.weg = true; } if (g.bord) { const x = g.zugX, y = g.pos.y - GLEIS.y(g.pos.x), w = ZUGWACHEN.map(w => [Math.abs(w[4] - y) * 9 + Math.max(0, w[1] - x, x - w[2]) + Math.abs(w[3] + GLEIS.z - g.pos.z), w]).sort((a, b) => a[0] - b[0])[0][1]; n.bord = { x, a: w[1], b: w[2], z: w[3], h: w[4] }; } n.nid = g.nid; n.hp = Math.max(1, n.maxHp * g.hp / g.maxHp); n.pos.copy(g.pos); n.yaw = g.yaw; n.markiert = g.markiert;
      if (g.zust === 'kampf') { n.zust = 'kampf'; n.wach = 1; n.letzte = Z.slice().sort((a, b) => a.pos.distanceTo(g.pos) - b.pos.distanceTo(g.pos))[0].pos.clone(); if (L && !g.fest) n.heim.copy(pick(L.spawn)); } else n.heim.copy(g.pos); g.weg = true;
    }
    TALA.uebernimm(); KUTR.uebernimm(); _tierNr = Math.max(_tierNr, ...G.tiere.map(t => t.tid)) + 100; for (const t of G.tiere.filter(t => t instanceof Nachtier)) { t.weg = true; if (t.leer) continue; const n = new Tier(t.art, t.pos.x, t.pos.z); n.tid = t.tid; n.yaw = t.yaw; n.v = t.v; n.zust = t.zust; if (t.tot) Object.assign(n, { tot: true, tZeit: t.tZeit, hp: 0, v: 0 }); } this.fehl = this.mis = 0; aufraeumen();
  },
  zumGast() { for (const t of G.tiere) t.weg = true; aufraeumen(); this.fehl = this.mis = 0; }
};
