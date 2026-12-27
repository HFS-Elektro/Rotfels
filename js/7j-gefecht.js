'use strict';
/* Mehrspieler gegeneinander, allein oder in zwei Teams. Ergänzt NETZ (7f-netz.js), solange NETZ.gegen gilt. Was gespielt wird, steht in GEFECHT.art (GA):
   Gefecht in der Stadt oder im Dorf, Überlebenskampf (Wellen wie sonst, Punkte für Banditen und Mitspieler), Gefecht an Bord des Raumschiffs oder mit Autos
   in der Stadt der Gegenwart (7l-stadt.js). In den drei Gefechten machen 0 bis 4 Computerspieler mit. Wer wem etwas tun darf, beantwortet allein GEFECHT.darf.
   Nur dann können Spieler einander treffen. Ob ein Schuss trifft, sagt das Gerät des Schützen; ob man fällt, sagt das eigene Gerät. Der Gastgeber zählt
   die Punkte (GEFECHT.S), rechnet die Computerspieler und schickt beides in jeder Weltnachricht mit (bau, lies).
   Teilnehmer haben eine Nummer: 1 bis 5 = Platz des Spielers, 6 bis 9 = Computerspieler. 0 = niemand (Sturz, eigenes Dynamit). */
const GA = { ort: 0, wellen: 1, schiff: 2, stadt: 3 }, TEAMNAME = ['', 'Gold', 'Blau'], TEAMFARBE = ['#fff', '#f3c14b', '#6fc0ff'];
/* Computerspieler an Bord; steht am Ende von NETZTYP */
GTYP.blasterer = { hp: 100, w: 'blaster', dmg: 5, pause: [0.45, 1], nah: 9, mag: 14, strahl: 0x8affc0 };
/* Türen des Schiffs: Raum, Raum, Mitte. Ein Computerspieler geht immer zur nächsten auf seinem Weg */
const BORDTUEREN = [['fracht', 'gang1', 0, 0], ['gang1', 'waffen', 0, -9], ['kern', 'waffen', -10, -18], ['waffen', 'tresor', 10, -18], ['waffen', 'gang2', 0, -27], ['gang2', 'bruecke', 0, -37]];
/* Plätze an Bord für Anfang und Wiedereinstieg: x, z in Schiffsmetern */
const BORDPLATZ = [[0, 14.4], [-3, 9.5], [3.5, 7], [-8.3, -20], [8.3, -20], [-4, -25], [4, -11], [-29, -18], [-15, -15], [-23, -25], [-23, -11.5], [25.5, -18], [17.5, -11.5], [17.5, -24.5], [-9, -44], [9, -44], [0, -50], [-12.5, -52], [12.5, -52]];
/* Startplätze an Bord je Platz: jeder für sich, Team Gold im Frachtraum, Team Blau auf der Brücke */
const BORDSTART = [[[0, 14.4], [0, -50], [-29, -18], [25.5, -18], [-4, -25]], [[0, 14.4], [-3, 9.5], [3.5, 7], [2.5, 14.4], [-2.5, 14.4]], [[-9, -44], [9, -44], [0, -50], [-12.5, -52], [12.5, -52]]];
const RIVALEN = ['Dusty', 'Slim', 'Old Tom', 'Lucky'], RIVALFARBEN = ['#d9c7a2', '#c9a27a', '#b7bfae', '#d3b0a0'], RIVALTYP = ['revolver', 'gewehr', 'flinte', 'gewehr'], RIVALHEUTE = ['gang', 'gewehr', 'gang', 'flinte'];

/* Computerspieler, rechnet nur beim Gastgeber. Kämpft wie ein Bandit, aber gegen jeden, auch gegen die anderen Computerspieler */
class Rivale extends Gegner {
  constructor(nr, typ, x, z, o = {}) { super(typ = NETZ.bord ? 'blasterer' : NETZ.heute ? RIVALHEUTE[nr - 1] : typ, x, z, { pal: (nr - 1) % 4, jagd: 1, gruppe: 'rivale', hpF: GEFECHT.leben / GTYP[typ].hp, ...o }); if (NETZ.bord) this.leer = true; this.rivale = nr; this.up = {}; this.koennen = {}; this.von = 0; this.wundT = 0; }
  get code() { return 5 + this.rivale; }
  get tempo() { return Math.hypot(this.v.x, this.v.z); }
  /* Der Nächste, den er sehen kann, zählt am meisten; wer ihn gerade getroffen hat, auch */
  wen(dt) {
    const a = this.wer; if (this.tot) return a || P1; const L = [...NETZ.ziele(), ...G.gegner.filter(g => g instanceof Rivale && g !== this && !g.tot)].filter(q => q.hp > 0 && GEFECHT.darf(this.code, GEFECHT.code(q))); this.werT = (this.werT || 0) - dt; if (a && this.werT > 0 && L.includes(a)) return a; this.werT = rand(0.8, 1.4);
    const A = this.auge(); let b = null, bd = 1e9; for (const q of L) { let e = this.pos.distanceTo(q.pos); if (!W.sicht(A, q.auge())) e = e * 1.7 + 8; if (q === a) e *= 0.75; if (this.wundT < 5 && GEFECHT.code(q) === this.von) e *= 0.6; if (e < bd) { bd = e; b = q; } } /* gerade kein Gegner da: ein Ziel, auf das er nicht schießt */ if (!b) { const p = this.pos.clone().add(V3(-Math.sin(this.yaw) * 6, 0, -Math.cos(this.yaw) * 6)); b = { pos: p, hp: 0, up: {}, koennen: {}, auge: () => p.clone().add(V3(0, 1.6, 0)) }; } return (this.wer = b);
  }
  /* an Bord führt der Weg durch die Türen */
  geh(dt, x, z, v) { if (NETZ.bord) [x, z] = GEFECHT.tuerweg(this.pos, x, z); return super.geh(dt, x, z, v); }
  schaden(d, dir, o = {}) { const von = o.von === undefined ? NETZ.ich : o.von; if (this.tot || !GEFECHT.darf(von, this.code)) return; this.von = von; this.wundT = 0; /* untereinander treffen sie mit den schwachen Werten der Banditen */ super.schaden(this.von > 5 ? d * 3 : d, dir, o); if (this.tot) GEFECHT.fiel(this.code, this.von); }
  update(dt) { this.wundT += dt; super.update(dt); if (!this.tot && this.wundT > 8) this.hp = Math.min(this.maxHp, this.hp + dt * 10); }
}

const GEFECHT = {
  DAUER: 600, ZIEL: 20, TEAMZIEL: 30, WARTE: 4, LOHN: 20, FELDER: 31,
  /* Überlebenskampf gegeneinander: so viele Wellen, Punkte für Mitspieler und Anführer (ein Bandit zählt 1), höchstens so lange, so lange raus */
  WELLEN: 6, WERT: 3, WDAUER: 1200, WWARTE: 8,
  /* Spieler halten weniger aus als Banditen treffen: ihre Schüsse zählen untereinander nur zu 60 %. Ein Computerspieler hat deshalb so viel wie 100 geteilt durch 0,6 */
  TEIL: 0.6, HP: 165,
  /* An Bord feuert der Blaster viel schneller, dafür zählt jeder Treffer weniger. Das Schwert soll mit zwei Hieben gewinnen */
  BTEIL: 0.3, BHIEB: 0.4, BHP: 330, NACHFUELL: 40,
  S: null, letzt: null, durch: 0, neuT: null, laut: null, siehtT: 0, sieht: null, bots: null,
  /* art = was gespielt wird (GA), teams = zwei Teams, wahl = Team je Platz (Wunsch des Gastgebers, bleibt für die nächste Runde), stellt = Startplatz erst, wenn das Team bekannt ist */
  art: 0, teams: false, wahl: {}, stellt: false,
  leer: () => ({ uhr: GEFECHT.art === GA.wellen ? GEFECHT.WDAUER : GEFECHT.DAUER, bots: 0, punkte: Array(10).fill(0), tode: Array(10).fill(0), team: Array(10).fill(0), tp: [0, 0, 0] }),
  get leben() { return NETZ.bord ? this.BHP : this.HP; },
  get warte() { return this.art === GA.wellen ? this.WWARTE : this.WARTE; },
  get bis() { return this.art === GA.wellen ? Infinity : this.teams ? this.TEAMZIEL : this.ZIEL; },

  /* ---------- Wer ist wer ---------- */
  /* Darf a dem b schaden? Die einzige Stelle, die das entscheidet: nie außerhalb von „Gegeneinander“, nie im eigenen Team. a = 0: Banditen oder niemand */
  darf(a, b) { const S = this.S; return NETZ.gegen && !!S && (!a || a === b || !this.teams || !S.team[a] || S.team[a] !== S.team[b]); },
  /* Explosion oder Feuer von a: trifft es mich? */
  schadet(von) { return !!von && this.darf(von, NETZ.ich); },
  /* Computerspieler aus meinem Team */
  meins(g) { return !!g.rivale && NETZ.gegen && !this.darf(NETZ.ich, this.code(g)); },
  freund(c) { const S = this.S; return this.teams && !!S.team[c] && S.team[c] === S.team[NETZ.ich]; },
  /* Team im Warteraum: gewählt, sonst abwechselnd nach Platz */
  plan(p) { return this.wahl[p] || (this.wahl[p] = this.kleiner([NETZ.ich, ...NETZ.gast.keys()].filter(q => q !== p && this.wahl[q]).map(q => this.wahl[q]))); },
  /* L = Teams der anderen; bei Gleichstand das alte, sonst das erste */
  kleiner(L, alt) { const a = L.filter(t => t === 1).length, b = L.filter(t => t === 2).length; return a === b ? alt || 1 : a < b ? 1 : 2; },
  code: q => (q === P1 ? NETZ.ich : q.platz || (q.rivale ? 5 + q.rivale : 0)),
  name(c) { return c === NETZ.ich ? 'Du' : c > 5 ? RIVALEN[c - 6] : NETZ.wer(c); },
  farbe(c) { return this.teams && this.S.team[c] ? TEAMFARBE[this.S.team[c]] : (c > 5 ? RIVALFARBEN[c - 6] : NETZFARBEN[c - 1]) || '#fff'; },
  /* alle Nummern, die gerade mitspielen, der Beste zuerst */
  tabelle() { const S = this.S, L = [NETZ.ich, ...NETZ.gast.keys()]; for (let i = 1; i <= S.bots; i++) L.push(5 + i); return L.sort((a, b) => S.punkte[b] - S.punkte[a] || S.tode[a] - S.tode[b] || a - b); },
  rang(c = NETZ.ich) { const S = this.S, L = this.tabelle(); return 1 + L.filter(a => S.punkte[a] > S.punkte[c] || (S.punkte[a] === S.punkte[c] && S.tode[a] < S.tode[c])).length; },

  /* ---------- Anfang, Plätze ---------- */
  /* Seite neu geladen: was der Browser sich gemerkt hat */
  vorrat(V) { this.art = clamp(V.ga | 0, 0, 3); this.teams = !!V.gt; this.wahl = {}; if (V.gw && typeof V.gw === 'object') for (let p = 1; p <= 5; p++) if (V.gw[p] === 1 || V.gw[p] === 2) this.wahl[p] = V.gw[p]; },
  start(V) {
    if (this.art === GA.wellen) this.bots = 0; else if (NETZ.host && this.bots === null) this.bots = V && Number.isInteger(V.bots) ? clamp(V.bots, 0, 4) : clamp(OPT.netzBots | 0, 0, 4);
    this.S = this.leer(); this.S.bots = this.bots || 0; this.letzt = null; this.durch = 0; this.neuT = [0, 0.5, 1, 1.5, 2]; this.laut = {}; this.sieht = {}; this.siehtT = 0; if (NETZ.bord) this.anBord(); if (NETZ.heute) STADT.rein(); if (NETZ.host) this.verteile(); this.stellt = this.teams && !NETZ.host; this.platz(true);
    UI.gross(this.teams ? 'Zwei Teams' : 'Jeder gegen jeden', this.art === GA.wellen ? `${this.WELLEN} Wellen: Bandit 1 Punkt, Mitspieler und Anführer ${this.WERT}` : `Wer zuerst ${this.bis} Punkte hat, gewinnt`);
  },
  /* Teams: Wer noch keines hat, kommt nach dem Wunsch des Gastgebers oder ins kleinere. Nur der Gastgeber */
  verteile() { if (!this.teams) return; const S = this.S; for (const p of [NETZ.ich, ...NETZ.gast.keys()].sort()) if (!S.team[p]) S.team[p] = this.wahl[p] || (this.wahl[p] = this.kleiner(this.tabelle().map(c => S.team[c]))); },
  /* Raumschiff: alle Türen offen, jeder hat Blaster und Laserschwert */
  anBord() {
    BORD.rein(); const s = SCHIFF; for (const t of s.tueren) s.sperr(t.id, false); s.feld.visible = s.fundB.visible = s.fundS.visible = s.tor[0].visible = s.tor[1].visible = false; s.feldCol.off = true; for (const k of s.kerne) k.material = M.ampelAn; for (const q of s.station) q.leerT = 0;
    P1.waffen = { blaster: 1, schwert: 1 }; P1.doppel = false; P1.waffe = 'blaster'; P1.modell.setWaffe('blaster'); P1.mag.blaster = WAFFEN.blaster.mag; P1.gibMun('zelle', 96);
  },
  raum(x, z) { return Object.keys(SCHIFF.R).find(k => { const r = SCHIFF.R[k]; return x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]; }) || ''; },
  /* Nächster Punkt auf dem Weg nach x, z: erst vor die Tür, dann hindurch */
  tuerweg(p, x, z) {
    const o = SCHIFF.o, px = p.x - o[0], pz = p.z - o[2], a = this.raum(px, pz), b = this.raum(x - o[0], z - o[2]); if (!a || !b || a === b) return [x, z];
    const Q = [[a, null]], da = new Set([a]); let T = null; while (Q.length && !T) { const [r, erste] = Q.shift(); for (const t of BORDTUEREN) { const n = t[0] === r ? t[1] : t[1] === r ? t[0] : ''; if (!n || da.has(n)) continue; da.add(n); const e = erste || t; if (n === b) { T = e; break; } Q.push([n, e]); } } if (!T) return [x, z];
    const [, , tx, tz] = T, quer = T[0] === 'kern' || T[1] === 'tresor', s = quer ? Math.sign(px - tx) || 1 : Math.sign(pz - tz) || 1, neben = quer ? Math.abs(pz - tz) : Math.abs(px - tx), k = neben > 0.9 ? 1.3 * s : -1.6 * s; return quer ? [o[0] + tx + k, o[2] + tz] : [o[0] + tx, o[2] + tz + k];
  },
  mitte() { return NETZ.imDorf() ? ORTE.dorf : ORTE.stadt; },
  /* auf der Höhe des Ortes, also nicht oben auf dem Fels und nicht im Fluss */
  eben(p) { return Math.abs(p.y - this.mitte().h) < 4; },
  /* Ein Ort rund um die Mitte, möglichst weit weg von allen anderen und nicht in ihrem Blick */
  zusammen(team, q) { return this.teams && !!team && this.S.team[this.code(q)] === team; },
  ort(ausser, team = this.S.team[NETZ.ich]) {
    const alle = [...NETZ.ziele(), ...[...NETZ.gast.values()].filter(q => NETZ.folgt && q.da && !q.fort), ...G.gegner.filter(g => !g.tot)].filter(q => q !== ausser && q.hp > 0), L = alle.filter(q => !this.zusammen(team, q)), W_ = alle.filter(q => this.zusammen(team, q)); let b = null, bw = -1e9;
    /* eher bei den eigenen Leuten */ const nah = p => (W_.length ? Math.min(40, ...W_.map(q => q.pos.distanceTo(p))) * 0.5 : 0);
    if (NETZ.bord) { for (const [x, z] of BORDPLATZ) { const p = SCHIFF.p(x, 0, z), A = p.clone().add(V3(0, 1.6, 0)); let w = Math.min(45, ...L.map(q => q.pos.distanceTo(p))) + rand(8) - nah(p); if (L.some(q => W.sicht(A, q.auge()))) w -= 25; if (w > bw) { bw = w; b = p; } } return b; }
    if (NETZ.heute) { for (const [x, z, y] of STADTPLATZ) { const p = HEUTE.p(x, y || 0.15, z), A = p.clone().add(V3(0, 1.6, 0)), e = Math.min(300, ...L.map(q => q.pos.distanceTo(p))); let w = (L.length ? (e < 65 ? e : 65 - (e - 65) * 0.6) : 0) + rand(12) - nah(p); if (L.some(q => q.pos.distanceTo(p) < 110 && W.sicht(A, q.auge()))) w -= 30; if (w > bw) { bw = w; b = p; } } return b; }
    const M = this.mitte();
    for (let i = 0; i < 14; i++) { const a = (i + Math.random()) / 14 * 6.283, r = rand(26, 52), p = freiePos(M.x + Math.cos(a) * r, M.z + Math.sin(a) * r, 5); if (!this.eben(p)) continue; const A = p.clone().add(V3(0, 1.6, 0)); let w = Math.min(60, ...L.map(q => q.pos.distanceTo(p))) + rand(10) - nah(p); if (L.some(q => q.pos.distanceTo(p) < 90 && W.sicht(A, q.auge()))) w -= 30; if (w > bw) { bw = w; b = p; } }
    return b || freiePos(M.x, M.z, 12);
  },
  /* zum Anfang weiß noch keiner vom anderen: jeder bekommt seine eigene Richtung */
  platz(anfang) {
    const i = NETZ.ich || 1, t = this.teams ? this.S.team[i] : 0; if (NETZ.bord) { const [x, z] = BORDSTART[t][i - 1], q = anfang ? SCHIFF.p(x, 0, z) : this.ort(P1); W.schieben(q, 0.4); P1.pos.copy(q); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = P1.duck = false; P1.yaw = Math.atan2(P1.pos.x - SCHIFF.o[0], P1.pos.z - SCHIFF.o[2] + 18); P1.pitch = 0; return; }
    if (NETZ.heute) { const [x, z] = STADTSTART[t][i - 1]; return STADT.setz(anfang ? HEUTE.p(x, 0.15, z) : this.ort(P1)); }
    /* Teams beginnen auf gegenüberliegenden Seiten */ const M = this.mitte(), a = t ? t * Math.PI + (i - 3) * 0.3 : i * 1.2566, p0 = freiePos(M.x + Math.cos(a) * 36, M.z + Math.sin(a) * 36, 4), p = anfang && this.eben(p0) ? p0 : this.ort(P1); P1.pos.copy(p); W.schieben(P1.pos, 0.4); P1.pos.y = W.boden(P1.pos.x, P1.pos.z, W.hoehe(P1.pos.x, P1.pos.z)); P1.vel.set(0, 0, 0); P1.yaw = Math.atan2(P1.pos.x - M.x, P1.pos.z - M.z); P1.pitch = 0;
  },
  wieder() { this.letzt = null; NETZ.auf(100); this.platz(); if (NETZ.bord) { P1.gibMun('zelle', 48); P1.verband = Math.max(2, P1.verband); return; } if (NETZ.heute) return STADT.nachschub(); pferdHer(); P1.gibMun('rev', 24); P1.gibMun('gew', 16); if (P1.waffen.flinte) P1.gibMun('schrot', 6); if (P1.waffen.sharps) P1.gibMun('sharps', 3); if (P1.waffen.bogen) P1.gibMun('pfeil', 8); P1.verband = Math.max(2, P1.verband); },

  /* ---------- Treffer ---------- */
  leute() { return NETZ.gegen && !NETZ.vorbei ? [...NETZ.gast.values()].filter(q => q.da && !q.fort && q.hp > 0 && this.darf(NETZ.ich, q.platz)).map(q => q.ziel) : []; },
  /* Aus treffer(): z meldet einen genauen Treffer, nah einen knappen. Der Zuschlag ist für alle gleich, egal welche Schwierigkeit jemand eingestellt hat */
  strahl(o, d, max, z, nah) {
    for (const Z of this.leute()) {
      const q = Z.q, m = q.m; if (q.pos.distanceToSquared(o) > (max + 4) ** 2) continue; const k = m.kopfPos(), k2 = k.clone().add(V3(0, 0.05, 0)), hf = m.huefte.getWorldPosition(V3()), fuss = V3(q.pos.x, q.pos.y + 0.1, q.pos.z), rumpf = m.rumpf.localToWorld(V3(0, 0.4, 0)), plus = TREFFER.normal(q.pos.distanceTo(o));
      z(strahlKapsel(o, d, k, k2, 0.155), 'gegner', Z, { kopf: true }); z(strahlKapsel(o, d, hf, rumpf, 0.25), 'gegner', Z); if (!q.sitz) z(strahlKapsel(o, d, fuss, hf, 0.19), 'gegner', Z, { bein: true });
      const teile = [{ ...strahlNah(o, d, k, k2), r: 0.155, x: { kopf: true } }, { ...strahlNah(o, d, hf, rumpf), r: 0.25, x: {} }]; if (!q.sitz) teile.push({ ...strahlNah(o, d, fuss, hf), r: 0.19, x: { bein: true } }); const T = teile.sort((a, b) => a.q - a.r - b.q + b.r)[0]; if (T.t > 0 && T.q - T.r < plus) nah.push({ ...T, g: Z });
    }
  },
  /* Ich habe einen Mitspieler getroffen */
  treffe(q, d, o = {}) {
    /* fest: Hieb, Messer oder schon einmal zurückgelenkt, das hält keine Klinge auf */ const nah = o.leise && !o.wer, fest = nah || o.schwert ? 1 : 0, v = d * (NETZ.bord ? (nah && o.schwert ? this.BHIEB : this.BTEIL) : NETZ.heute ? STADT.teil(nah, o) : this.TEIL), A = P1.pos; if (!(v > 0) || !this.darf(NETZ.ich, q.platz) || NETZ.vorbei) return; NETZ.host ? NETZ.melde(q.platz, 'G', NETZ.ich, v, A.x, A.y, A.z, fest) : NETZ.melde(1, 'G', q.platz, v, fest);
  },
  /* Beim Gastgeber: Treffer eines Gastes weitergeben */
  weiter(ziel, von, d, fest = 0) { const o = NETZ.gast.get(von).pos; d = Math.min(d, 400); if (!(d > 0) || ziel === von || !this.darf(von, ziel)) return; if (ziel === NETZ.ich) this.einstecken(von, d, o, fest); else if (NETZ.gast.has(ziel)) NETZ.melde(ziel, 'G', von, d, o.x, o.y, o.z, fest ? 1 : 0); },
  /* Beim Gastgeber: ein Computerspieler hat einen Spieler getroffen */
  trifft(q, von, d, o) { const c = von.code; if (!this.darf(c, this.code(q))) return; d *= 1.6; q === P1 ? this.einstecken(c, d, o) : NETZ.melde(q.platz, 'G', c, d, o.x, o.y, o.z); },
  einstecken(von, d, ort, fest) { if (NETZ.vorbei || !this.darf(von, NETZ.ich)) return; if (!fest && this.abwehr(von, ort)) return; this.merke(von); P1.schaden(P1.auto ? AUTO.schutz(d, von) : d, ort); },
  /* Laserschwert in der Haltung zum Abwehren: der Schuss fliegt von hier aus zum Schützen zurück */
  abwehr(von, ort) { const d = P1.auge().sub(ort.clone().add(V3(0, 1.5, 0))).normalize(); if (!P1.wehrtAb(d)) return false; const q = this.andere().find(([c]) => c === von), w = WAFFEN.blaster; P1.lenkZurueck(P1.auge(), d, w, q && q[1]); return true; },
  merke(von) { if (this.schadet(von) && von !== NETZ.ich) this.letzt = { von, t: G.t }; },
  /* Ich bin gefallen: wer hat zuletzt getroffen? */
  gefallen() { const l = this.letzt; this.durch = l && G.t - l.t < 8 ? l.von : 0; this.letzt = null; NETZ.host ? this.fiel(NETZ.ich, this.durch) : NETZ.melde(1, 'D', this.durch); },

  /* ---------- Gastgeber ---------- */
  fiel(wer, durch) {
    if (!NETZ.host || !NETZ.gegen || NETZ.vorbei) return; const S = this.S; if (!Number.isInteger(durch) || durch < 0 || durch > 9 || durch === wer || !this.darf(durch, wer)) durch = 0; S.tode[wer]++; this.gibt(durch, this.art === GA.wellen ? this.WERT : 1); NETZ.melde(0, 'F', wer, durch); this.zeigFall(wer, durch);
  },
  gibt(c, n) { const S = this.S; if (!c) return; S.punkte[c] += n; if (S.team[c]) S.tp[S.team[c]] += n; },
  /* Überlebenskampf: ein Bandit ist gefallen, von = wer ihn zuletzt getroffen hat (undefined: ich selbst, 0: niemand) */
  erlegt(g, von) { if (NETZ.host && !NETZ.vorbei && this.art === GA.wellen) this.gibt(von === undefined ? NETZ.ich : von, g.boss ? this.WERT : 1); },
  rechne(dt) {
    const S = this.S; this.verteile(); if (this.art === GA.wellen) { S.uhr = Math.max(0, S.uhr - dt); if (S.uhr <= 0 || (Wellen.w >= this.WELLEN && Wellen.t > 0)) NETZ.ende(); return; } for (let i = 1; i <= S.bots; i++) { if (G.gegner.some(g => g.rivale === i && !g.tot)) continue; if ((this.neuT[i] -= dt) > 0) continue; this.neuT[i] = this.WARTE + 1; /* Computerspieler gleichen die Teams aus */ if (this.teams) { const c = 5 + i, alt = S.team[c]; S.team[c] = 0; S.team[c] = this.kleiner(this.tabelle().map(k => S.team[k]), alt); } const p = this.ort(null, S.team[5 + i]); new Rivale(i, RIVALTYP[i - 1], p.x, p.z, NETZ.drueben ? { y: p.y + 0.5 } : {}); }
    if (NETZ.anzahl() + S.bots > 1) S.uhr = Math.max(0, S.uhr - dt); if (S.uhr <= 0 || (this.teams ? S.tp : S.punkte).some(p => p >= this.bis)) NETZ.ende();
  },
  /* Ein Platz wurde endgültig frei: der Nächste darauf fängt bei null an */
  frei(p) { delete this.wahl[p]; if (NETZ.host && this.S) this.S.punkte[p] = this.S.tode[p] = this.S.team[p] = 0; },
  uebernimm() {
    this.neuT = this.neuT || [0, 0, 0, 0, 0]; for (const g of G.gegner.filter(g => g instanceof Nachbild && !g.tot)) { if (g.rivale) { const n = new Rivale(g.rivale, g.typ, g.pos.x, g.pos.z, { y: g.pos.y + (NETZ.drueben ? 0.5 : 0) }); n.nid = g.nid; n.hp = Math.max(1, n.maxHp * g.hp / g.maxHp); n.pos.copy(g.pos); n.yaw = g.yaw; } g.weg = true; } aufraeumen();
  },

  /* ---------- Abgleich: FELDER Zahlen in der Weltnachricht ---------- */
  bau(A) { const S = this.S; A.push(Math.round(S.uhr * 10), S.bots, ...S.punkte.slice(1), ...S.tode.slice(1), ...S.team.slice(1), S.tp[1], S.tp[2]); },
  lies(A, i) { const S = this.S, z = (k, b) => clamp(Math.round(A[i + k]), 0, b); S.uhr = z(0, 1e5) / 10; S.bots = this.bots = z(1, 4); for (let k = 1; k < 10; k++) { S.punkte[k] = z(1 + k, 999); S.tode[k] = z(10 + k, 9999); S.team[k] = this.teams ? z(19 + k, 2) : 0; if (k < 6 && S.team[k]) this.wahl[k] = S.team[k]; } S.tp = [0, z(29, 9999), z(30, 9999)]; if (this.stellt && S.team[NETZ.ich]) { this.stellt = false; if (P1.hp > 0) this.platz(true); } },

  /* ---------- Jedes Gerät ---------- */
  update(dt) {
    if (NETZ.bord) { SCHIFF.tick(dt); if (P1.pos.y < SCHIFF.o[1] - 6) this.platz(); /* Stationen füllen sich wieder */ for (const q of SCHIFF.station) if (q.voll) q.leerT = 0; else if ((q.leerT = (q.leerT || 0) + dt) > this.NACHFUELL) { q.voll = true; q.q.visible = true; } }
    /* wer selbst schießt, ist nicht länger geschützt */ if (P1.schussT < 0.1) NETZ.schonT = 0;
    /* Wer schießt, verrät sich für kurze Zeit auf der Karte. Der Bogen ist leise */
    for (const q of NETZ.gast.values()) { if (q.schuss !== null && q.schuss !== q.schussAlt) { if (q.schussAlt !== undefined && q.waffe !== 'bogen') this.laut[q.platz] = G.t + 2.5; q.schussAlt = q.schuss; } } for (const g of G.gegner) if (g.rivale && !g.tot && g.mensch.kick > 0.8) this.laut[5 + g.rivale] = G.t + 2.5;
    if ((this.siehtT -= dt) <= 0) { this.siehtT = 0.25; const A = P1.auge(); this.sieht = {}; for (const [c, q] of this.andere()) if (q.pos.distanceTo(P1.pos) < 80 && W.sicht(A, q.auge())) this.sieht[c] = 1; }
  },
  andere() { return [...[...NETZ.gast.values()].filter(q => q.da && !q.fort && q.hp > 0).map(q => [q.platz, q]), ...G.gegner.filter(g => g.rivale && !g.tot).map(g => [5 + g.rivale, g])]; },
  zeigFall(wer, durch) {
    if (NETZ.vorbei) return; const ich = NETZ.ich; if (durch === ich) { UI.treffer(false, true); P1.geld += this.LOHN; Ton.play('erfolg'); UI.meldung(`Du hast ${this.name(wer)} erwischt` + (NETZ.bord ? '' : ` · +${this.LOHN} $`)); if (++P1.stat.kills % 5 === 0) P1.punkt(); return; }
    UI.meldung(!durch ? (wer === ich ? 'Du bist verunglückt' : this.name(wer) + ' ist verunglückt') : `${this.name(durch)} hat ${wer === ich ? 'dich' : this.name(wer)} erwischt`);
  },
  uhr() { const s = Math.ceil(this.S.uhr); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  stand() { const S = this.S, t = S.team[NETZ.ich] || 1; return this.teams ? `${S.tp[t]} zu ${S.tp[3 - t]}` : `Platz ${this.rang()}`; },
  text() {
    const art = this.teams ? 'Zwei Teams' : 'Jeder gegen jeden'; if (this.art === GA.wellen) return (NETZ.vorbei ? 'Die Runde ist vorbei' : Wellen.t > 0 ? `Welle ${Wellen.w + 1} von ${this.WELLEN} in ${Math.ceil(Wellen.t)} s` + (TOUCH.an ? '' : ', N startet sofort') : `Welle ${Wellen.w} von ${this.WELLEN}: ${(n => n === 1 ? 'noch ein Bandit' : `noch ${n} Banditen`)(lebt('welle') + Wellen.rest)}`) + ' · ' + this.stand();
    return NETZ.gast.size + this.S.bots < 1 ? art + ': Warte auf Mitspieler' : `${art} bis ${this.bis} Punkte · noch ${this.uhr()} · ${this.stand()}`;
  },
  hinweis() { return [this.durch ? this.name(this.durch) + ' hat dich erwischt' : 'Du bist verunglückt', `In ${Math.ceil(Math.max(0, NETZ.liegT))} s bist du wieder dabei.`]; },
  /* Namen nur über denen, die man wirklich sieht, und immer über dem eigenen Team */
  schilder(g, b, h, pr) {
    for (const [c, q] of this.andere()) { if (!this.sieht[c] && !this.freund(c)) continue; const s = pr(q.pos, q.sitz || q.pferd ? 3.1 : q.auto ? 1.9 : q.duck ? 1.6 : 2.2); if (!s || s[0] < 0 || s[0] > b || s[1] < 0 || s[1] > h) continue; const f = q.rivale ? q.hp / q.maxHp : q.hp / 100, w = 40; g.fillStyle = this.farbe(c); g.fillText(this.name(c) + (this.freund(c) && s[2] > 15 ? ' · ' + Math.round(s[2]) + ' m' : ''), s[0], s[1] - 10); g.fillStyle = 'rgba(20,12,8,.7)'; g.fillRect(s[0] - w / 2, s[1] - 5, w, 5); g.fillStyle = f < 0.3 ? '#d8412c' : '#f3e3bf'; g.fillRect(s[0] - w / 2 + 1, s[1] - 4, (w - 2) * clamp(f, 0, 1), 3); }
  },
  punkte(P, s) { for (const [c, q] of this.andere()) if (this.freund(c) || this.laut[c] > G.t) P(q.pos, this.farbe(c), s * 1.1); },
  /* Punktestand am Rand: die Besten und immer man selbst. Namen kommen von anderen, deshalb nur textContent */
  tafel(e) {
    /* bei Teams stehen oben die beiden Summen: -1 und -2 */
    const S = this.S, T = this.tabelle(), max = TOUCH.an ? (this.teams ? 2 : 4) : this.teams ? 4 : 6, L = T.slice(0, max); if (!L.includes(NETZ.ich)) L[Math.min(L.length, max) - 1] = NETZ.ich; if (this.teams) L.unshift(...(S.tp[2] > S.tp[1] ? [-2, -1] : [-1, -2])); while (e.children.length > L.length) e.lastChild.remove(); while (e.children.length < L.length) { const d = document.createElement('div'); for (const t of ['i', 'b', 'span']) d.append(document.createElement(t)); e.append(d); }
    L.forEach((c, i) => { const d = e.children[i], set = (x, t) => { if (x.textContent !== t) x.textContent = t; }, q = NETZ.gast.get(c); if (c < 0) { set(d.children[0], '■'); set(d.children[1], this.teamName(-c)); set(d.children[2], S.tp[-c] + ''); d.children[0].style.color = d.children[1].style.color = TEAMFARBE[-c]; d.className = 'team'; return; } set(d.children[0], this.teams ? '' : this.rang(c) + ''); set(d.children[1], this.name(c)); set(d.children[2], this.S.punkte[c] + ''); d.children[0].style.color = d.children[1].style.color = this.farbe(c); d.className = q && (!q.da || q.fort) ? 'fort' : ''; });
  },
  teamName(t) { return this.S.team[NETZ.ich] === t ? 'Dein Team' : 'Team ' + TEAMNAME[t]; },
  /* Ende der Runde */
  schluss() { entferne(g => !g.tot); },
  endText() { const S = this.S; if (this.teams) { const [, a, b] = S.tp, t = a > b ? 1 : 2, m = [1, 2].map(t => `${this.teamName(t)} ${S.tp[t]} (${this.tabelle().filter(c => S.team[c] === t).map(c => `${this.name(c)} ${S.punkte[c]}`).join(', ') || 'niemand'})`); return [a === b ? 'Unentschieden' : this.teamName(t) + ' hat gewonnen', m.join(' gegen ') + '.']; } const T = this.tabelle(), beste = T.filter(c => this.rang(c) === 1), n = c => `${this.name(c)} ${S.punkte[c]}`; return [beste.length > 1 ? 'Unentschieden' : beste[0] === NETZ.ich ? 'Du hast gewonnen' : this.name(beste[0]) + ' hat gewonnen', 'Punkte: ' + T.map(n).join(', ') + '.']; }
};
