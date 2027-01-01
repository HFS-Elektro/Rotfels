'use strict';
/* Mehrspieler: gemeinsamer Überlebenskampf zu viert, dazu das freie Tal (7g-tal.js), das Raumschiff (7i-bord.js), die Stadt der Gegenwart (7l-stadt.js) und das Gefecht gegeneinander (7j-gefecht.js). Gegner und Wellen rechnet der Gastgeber (NETZ.wirt, zuerst Platz 1; fällt er aus, übernimmt ein anderer). Der Vermittler (server/vermittler.js) reicht nur
   Nachrichten weiter. P1 bleibt „ich an diesem Gerät“, die anderen sind Mitspieler: reine Anzeige aus empfangenen Lagen.
   Adresse und Code stehen nur im Einladungslink (#mit=…), nie im Spiel. Alles Empfangene wird hier geprüft. */
const NETZFARBEN = ['#f3c14b', '#6fc0ff', '#8fe07a', '#e79be0', '#ffb27a'], NETZPLATZ = [[-6, 1], [-6, 3.2], [-8.5, 1], [-8.5, 3.2], [-11, 2]];
/* Lage als Zahlenreihe: Uhr, Ort, Blick, Tempo vor/seit, Schalter, Leben, Waffe, Schüsse, Pferd (Ort, Richtung, Tempo), Tageszeit */
const NETZGRENZEN = [[0, 1e13], [-400, 400], [-60, 600], [-400, 400], [-1e6, 1e6], [-1.6, 1.6], [-40, 40], [-40, 40], [0, 32767], [0, 100], [0, 50], [0, 1e9], [-400, 400], [-60, 600], [-400, 400], [-1e6, 1e6], [-20, 40], [0, 24], /* nur wer ein Boot hat: Art, Ort, Richtung, Tempo, Paddelzug */ [0, 2], [-400, 400], [-400, 400], [-1e6, 1e6], [-20, 20], [0, 1e9], /* nur wer auf einem Wagen oder im Auto sitzt: Platz (KUTR.zahl, STADT.zahl), Ort der Vorderachse, Richtung vorn und hinten, Tempo; beim Auto Ort, Richtung, Lenkeinschlag, Tempo */ [0, 40], [-400, 400], [-400, 400], [-1e6, 1e6], [-1e6, 1e6], [-60, 60]], NETZLAGE = 18;
const NB = { duck: 1, ziel: 2, lade: 4, sitz: 8, nass: 16, tauch: 32, leise: 64, liegt: 128, handy: 256, /* freies Tal; zug = Ort gilt ab der Lok */ zug: 512, stiefel: 1024, leisetritt: 2048, tief: 4096, boot: 8192, /* Laserschwert */ hieb: 16384 };
/* So lange kann man Gefallenen aufhelfen, so lange dauert es (Sekunden), so viel Gesundheit haben sie danach */
const LIEGZEIT = 30, HELFZEIT = 3, HELFHP = 50;
/* Startplätze im Dorf, wenn der Gastgeber als Indianer spielt; Maße ab Dorfmitte */
const NETZDORF = [[4, 5], [4, 7.2], [6.5, 5], [6.5, 7.2], [2, 6]];

class Mitspieler {
  constructor(platz, name, seite, look) {
    this.platz = platz; this.name = name; this.seite = seite; this.farbe = NETZFARBEN[platz - 1]; this.pos = V3(0, -50, 0); this.yaw = this.pitch = 0; this.hp = 100; this.L = []; this.off = null; this.da = false; this.schuss = null; this.waffe = ''; this.sitz = this.duck = this.getaucht = this.liegt = this.handy = this.getrennt = false; this.liegAb = 0; this.zuletzt = -1e9; this.tempo = 0; this.up = {}; this.koennen = {};
    /* gegeneinander: so sehen ihn Schüsse, Pfeile und Messer, benannt wie ein Gegner */ const q = this; this.ziel = { q, get tot() { return q.hp <= 0; }, get pos() { return q.pos; }, get pferd() { return q.pferd; }, auge: () => q.auge(), schaden: (d, r, o) => GEFECHT.treffe(q, d, o) };
    const F = NETZ.figur(platz, seite); this.m = F.m; this.ross = F.pferd; this.steh(); AUSSEHEN.anwenden(F.pal, F, seite, AUSSEHEN.werte(seite, look)); this.m.root.visible = this.ross.root.visible = false;
  }
  /* Was Gegner beim Gastgeber von einem Ziel wissen wollen, benannt wie bei P1 */
  get pferd() { return this.sitz ? this.ross : null; }
  fuss() { return this.pos.clone(); }
  auge() { return V3(this.pos.x, this.pos.y + (this.sitz ? 2.5 : this.auto ? this.auto.A.auge : this.kutsche ? KUTSCHE.AUGE : this.duck || this.boot === 'kajak' ? 1.02 : 1.64), this.pos.z); }
  schaden(d, von) { if (NETZ.host) NETZ.melde(this.platz, 's', d, von ? von.x : this.pos.x, von ? von.y : this.pos.y, von ? von.z : this.pos.z); }
  steh() { const m = this.m; m.fall = 0; m.tr = null; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.kopf.rotation.set(0, 0, 0); }
  weg() { this.m.root.visible = this.ross.root.visible = false; this.kahn(''); }
  /* Boot, das er zu Wasser gelassen hat */
  kahn(art) { if (art === (this.kArt || '')) return; this.kArt = art; if (this.km) { W.scene.remove(this.km); this.km.traverse(m => m.geometry && m.geometry.dispose()); } this.km = art ? BOOT.modell(art) : null; if (this.km) W.scene.add(this.km); }
  /* Die Uhren der Geräte gehen verschieden: der kleinste beobachtete Abstand ist der Weg ohne Stau */
  nimm(z) { const n = performance.now(), o = n - z[0], L = this.L; if (L.length && z[0] <= L.at(-1)[0]) return; this.off = this.off === null || o < this.off ? o : this.off + (o - this.off) * 0.01; this.zuletzt = n; L.push(z); if (L.length > 40) L.shift(); }
  get fort() { return this.getrennt || performance.now() - this.zuletzt > 3000; }
  /* so lange kann man ihm noch aufhelfen */
  get rest() { return !NETZ.gegen && this.hp <= 0 && this.liegt ? Math.max(0, LIEGZEIT - (performance.now() - this.liegAb) / 1000) : 0; }
  /* Lage kurz in der Vergangenheit, dafür fließend; fehlt etwas, geht es höchstens 0,2 s geradeaus weiter */
  lage() {
    const L = this.L, T = performance.now() - this.off - 130; while (L.length > 2 && L[1][0] <= T) L.shift(); const a = L[0], b = L[1]; if (!b) return a.slice(); const f = clamp((T - a[0]) / Math.max(1, b[0] - a[0]), 0, 1 + Math.min(1, 200 / Math.max(1, b[0] - a[0])));
    const um = !!((a[8] ^ b[8]) & NB.zug), z = ((um ? f < 1 : f < 0.5) ? a : b).slice(), sprung = um || Math.hypot(b[1] - a[1], b[3] - a[3]) > 12, hs = Math.hypot(b[12] - a[12], b[14] - a[14]) > 12, g = Math.min(1, f); for (const i of [1, 2, 3]) z[i] = sprung ? (f < 1 ? a : b)[i] : lerp(a[i], b[i], i === 2 ? g : f); for (const i of [12, 13, 14]) z[i] = hs ? (f < 1 ? a : b)[i] : lerp(a[i], b[i], i === 13 ? g : f); for (const i of [5, 6, 7, 16]) z[i] = lerp(a[i], b[i], g); for (const i of [4, 15]) z[i] = a[i] + wrapAngle(b[i] - a[i]) * g; if (a[18] && a[18] === b[18] && Math.hypot(b[19] - a[19], b[20] - a[20]) < 12) { z[19] = lerp(a[19], b[19], f); z[20] = lerp(a[20], b[20], f); z[21] = a[21] + wrapAngle(b[21] - a[21]) * g; z[22] = lerp(a[22], b[22], g); z[23] = lerp(a[23], b[23], g); this.paddelt = b[23] - a[23] > 0.004; } else this.paddelt = false; if (a[24] && a[24] === b[24] && Math.hypot(b[25] - a[25], b[26] - a[26]) < 12) { for (const i of [25, 26]) z[i] = lerp(a[i], b[i], f); for (const i of [27, 28]) z[i] = a[i] + wrapAngle(b[i] - a[i]) * g; z[29] = lerp(a[29], b[29], g); } return z;
  }
  update(dt) {
    if (!this.L.length) return; const z = this.lage(), m = this.m, h = this.ross, B = z[8], sitz = !!(B & NB.sitz), W_ = Object.keys(WAFFEN)[z[10]] || 'revolver', still = this.fort; if (B & NB.zug) z[1] += Zug.x; const kahn = ['', 'floss', 'kajak'][z[18]] || '', im = B & NB.boot && kahn; this.kahn(kahn); this.boot = im; if (im) { z[1] = z[19]; z[3] = z[20]; } if (kahn) { this.km.visible = V3(z[19], 0, z[20]).distanceTo(P1.pos) < 260; BOOT.wiege(this.km, z[19], z[20], z[21], still ? 0 : z[22]); } /* auf dem Bock klebt er am Wagen, wie er hier steht */ const kp = z[24] | 0, ku = NETZ.tal && kp && !still && z[9] > 0 ? KUTSCHE.L[(kp - 1) >> 1] : null, ks = (kp - 1) & 1; this.kutsche = ku && !ku.weg ? ku : null; if (this.kutsche) { const o = KUTSCHE.platz(ku, ks); z[1] = o.x; z[2] = o.y; z[3] = o.z; z[6] = z[7] = 0; } const au = (this.auto = NETZ.heute && !still && z[9] > 0 ? STADT.wagen(kp) : null); if (au) { const o = AUTO.sitz(au, ks); z[1] = o.x; z[2] = o.y; z[3] = o.z; z[6] = z[7] = 0; } this.up.stiefel = B & NB.stiefel; this.koennen.leise = B & NB.leisetritt; this.koennen.tiefe = B & NB.tief; this.pos.set(z[1], z[2], z[3]); this.yaw = z[4]; this.pitch = z[5]; this.duck = !!(B & NB.duck); this.sitz = sitz; this.getaucht = !!(B & NB.tauch); this.tempo = au ? AUTO.tempo(au) : sitz ? Math.abs(z[16]) : Math.hypot(z[6], z[7]); this.liegt = !!(B & NB.liegt); this.handy = !!(B & NB.handy); if (this.hp <= 0 && z[9] > 0) this.steh(); if (this.hp > 0 && z[9] <= 0) this.liegAb = performance.now(); this.hp = z[9];
    const nah = this.pos.distanceTo(P1.pos) < 300; m.root.visible = nah; if (W_ !== this.waffe) { this.waffe = W_; m.setWaffe(W_); }
    /* Pferd: steht auch ohne Reiter da */
    const hv = still ? 0 : z[16], hy = z[15], dx = -Math.sin(hy) * 0.8, dz = -Math.cos(hy) * 0.8, ho = sitz ? [z[1], z[2], z[3]] : [z[12], z[13], z[14]]; h.root.visible = !NETZ.drueben && V3(...ho).distanceTo(P1.pos) < 260; h.root.position.set(...ho); h.root.rotation.y = hy; this.neig = damp(this.neig || 0, clamp(Math.atan2(W.hoehe(ho[0] + dx, ho[2] + dz) - W.hoehe(ho[0] - dx, ho[2] - dz), 1.6), -0.5, 0.5), 7, dt); h.pose(dt, Math.abs(hv), { neig: this.neig });
    m.root.position.copy(this.pos); if (sitz) m.root.position.y += 0.63 + h.leib.position.y; if (this.kutsche) m.root.position.y -= 0.12; if (au) m.root.position.y += au.A.sitz; m.root.scale.setScalar(au ? au.A.klein || 1 : 1); const kw = au || this.kutsche, kj = im === 'kajak' || !!kw, pd = im && this.paddelt && !still, auf = sitz ? hy : kw ? kw.yaw : z[21]; if (kj && !kw) m.root.position.y -= 0.76; /* Hieb mit dem Laserschwert */ if (B & NB.hieb && !(this.hiebT > 0)) { this.hiebT = 0.36; m.schwR = m.schwR === 1 ? -1 : 1; if (nah) Ton.play('schwung', this.pos); } this.hiebT = Math.max(0, (this.hiebT || 0) - dt); m.schwung = this.hiebT > 0 ? 1 - this.hiebT / 0.36 : 0; const ziel = !!(B & NB.ziel), dreh = sitz || kj ? clamp(wrapAngle(this.yaw - auf), -2.3, 2.3) : 0; m.root.rotation.y = sitz || kj ? auf : this.da ? dampAngle(m.root.rotation.y, this.yaw, 16, dt) : this.yaw; this.da = true;
    m.pose(dt, { vor: still ? 0 : z[6], seit: still ? 0 : z[7], duck: this.duck, aim: ziel ? 1 : 0, pitch: this.pitch, sitz: sitz || kj, boot: kj, paddel: pd ? z[23] : undefined, lenk: kw && kw !== KUTSCHE.post && !ks && !ziel && !(B & NB.lade) ? (au ? z[28] : 0) : undefined, drehung: ziel ? dreh : dreh * 0.3, galopp: sitz ? hv / 13 : 0, lade: B & NB.lade ? 1 : 0, tot: this.hp <= 0, schwimm: B & NB.nass ? (B & NB.tauch || Math.abs(z[6]) > 0.8 ? 1 : 0.4) : 0, zug: G.t * 0.8 % 1, ohneWaffe: !!(B & NB.nass) || !!pd || (!!au && !ziel && !(B & NB.lade)) });
    /* Rennen hören die Banditen im Lager auch bei Gästen */ if ((NETZ.tal || NETZ.schiff) && NETZ.host && !sitz && !im && this.tempo > 5 && (this.lautT = (this.lautT || 0) + dt) > 0.35) { this.lautT = 0; laerm(this.pos, 9); }
    /* Schüsse der anderen: Blitz, Knall und Leuchtspur; die Treffer meldet ihr eigenes Gerät */
    if (this.schuss !== null && z[11] > this.schuss) { const w = WAFFEN[W_], leise = !!(B & NB.leise) || w.still; if (NETZ.host) laerm(this.pos, leise ? 14 : 90); if (nah) { m.kick = 1; if (w.sound) Ton.play(leise ? 'sehne' : w.sound, this.pos); if (!w.nah && W_ !== 'bogen' && !w.pfeil) { const c = Math.cos(this.pitch), d = V3(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c), mu = m.mund(), o = this.auge(), r = W.strahl(o, d, w.reichw), p = o.addScaledVector(d, r.t); FX.muendung(mu, d, leise ? 0.35 : 1, w.strahl); if (r.t > 4) FX.leucht(mu, p, w.strahl); if (r.n) FX.staub(p, r.n, 3); } } } this.schuss = z[11];
  }
}

/* ---------- Gegner beim Gast ----------
   Der Gastgeber rechnet die Gegner und schickt zehnmal je Sekunde ihre Lagen. Hier stehen sie als Nachbild in G.gegner, damit Schüsse,
   Anzeigen und Karte sie finden. Ein Nachbild denkt nicht, es folgt den Lagen; Treffer gehen als Meldung an den Gastgeber. */
const NETZTYP = ['revolver', 'gewehr', 'flinte', 'scharf', 'jack', 'harlan', 'robo', 'robostark', 'waechter', 'blasterer', 'gang', 'hecke', 'schlaeger', 'werfer', 'ezra', 'dorn', 'doppel', 'gangzwei'], NETZWURF = ['dynamit', 'brand', 'messer', 'koeder', 'pfeil'];
/* Kopf der Weltnachricht (NGK Felder): Uhr, Nummer, Welle, Pause (zehntel s), lebende Gegner, Nachschub, Nummer der Runde, vorbei
   Felder je Gegner: Nummer, Art und Farbe, Ort (cm), Blick (hundertstel), Tempo vor/seit (zehntel), Schalter, Leben (tausendstel), Pferd (Richtung, Tempo, Farbe) */
const NGF = 14, NGK = 8, NG = { duck: 1, kampf: 2, pferd: 4, lade: 8, vorn: 16, /* freies Tal: wie wach (3 Bit ab WACH) und auf wen (3 Bit ab WEN) */ WACH: 5, WEN: 8 };
class Nachbild extends Gegner {
  constructor(q) { super(NETZTYP[Math.floor(q[1] / 10)], q[2] / 100, q[4] / 100, { nr: q[0], pal: q[1] % 10, pferd: !!(q[9] & NG.pferd), fi: q[13] & 7, ...(NETZ.tal ? { camp: TALLAGER[(q[13] >> 3 & 3) - 1], fest: !!(q[13] & 32), gruppe: TALGRUPPE[q[13] >> 6 & 3] || undefined } : NETZ.schiff ? { y: q[3] / 100 + 0.5, gruppe: 'schiff', ...(q[9] & NG.kampf ? { jagd: 1 } : {}) } : NETZ.stadt ? { y: q[3] / 100 + 0.5, gruppe: 'heute', jagd: 1 } : { jagd: 1, gruppe: NETZ.gegen && q[13] >> 3 & 7 ? 'rivale' : 'welle', ...(NETZ.drueben ? { y: q[3] / 100 + 0.5 } : {}) }) }); if (NETZ.gegen) { this.rivale = q[13] >> 3 & 7; if (NETZ.bord) this.leer = true; } this.nid = q[0]; this.L = []; if (this.T.roboter) { this.leer = true; if (q[9] & NG.kampf) { FX.funken(this.pos.clone().add(V3(0, 1, 0)), V3(0, 1, 0), 0x46c8ff, 24); Ton.play('robo', this.pos); } } if (NETZ.tal) { this.chef = !!(q[13] & 512); if (q[13] & 256) { /* Wache auf dem Zug: ihr Ort gilt ab der Lok */ this.bord = {}; this.pos.x += Zug.x; this.zugX = q[2] / 100; } } }
  hoert() {} alarm() {}
  schaden(d, dir, o = {}) { if (this.tot || GEFECHT.meins(this)) return; if (this.T.schild && !o.schwert) { this.mensch.sg = 1; if (!this.sagt) { this.sagt = true; UI.meldung('Der Schild hält Schüsse ab. Nimm das Laserschwert!'); } } this.zuck = 0.25; Ton.play(o.kopf ? 'kopf' : 'treffer', this.pos); NETZ.melde(1, 't', this.nid, d, dir.x, dir.y, dir.z, (o.kopf ? 1 : 0) | (o.leise ? 2 : 0) | (o.schwert ? 4 : 0)); }
  stirb(vorn) { if (this.tot) return; this.tot = true; this.hp = 0; this.tZeit = 0; this.vorn = vorn; this.v.set(0, 0, 0); if (this.pferd) this.absteigen(); Ton.play(this.T.roboter ? 'robotod' : 'schrei', this.pos); if (this.T.roboter) FX.funken(this.pos.clone().add(V3(0, 1.1, 0)), V3(0, 1, 0), 0xffb040, 26); }
  nimm(t, q) {
    const B = q[9], hp = q[10] / 1000 * this.T.hp; this.maxHp = this.T.hp; if (hp < this.hp - 0.5) this.zuck = 0.25; if (q[10] <= 0) this.stirb(!!(B & NG.vorn)); if (this.tot) return; this.hp = hp; this.duck = !!(B & NG.duck); if (NETZ.tal || NETZ.schiff) { if (B & NG.kampf && this.zust !== 'kampf') Ton.play(this.T.roboter ? 'robo' : 'alarm', this.pos); this.wach = B & NG.kampf ? 1 : (B >> NG.WEN & 7) === NETZ.ich ? (B >> NG.WACH & 7) / 7 : 0; } this.zust = B & NG.kampf ? 'kampf' : 'suche'; this.laden = B & NG.lade ? 1 : 0;
    /* verliert ein Lebender sein Pferd, ist es tot */ if (this.pferd && !(B & NG.pferd)) { const h = this.pferd; this.absteigen(); h.tot = true; h.tZeit = 0; Ton.play('wiehern', h.pos); }
    this.L.push([t, q[2] / 100, q[3] / 100, q[4] / 100, q[5] / 100, q[6] / 100, q[7] / 10, q[8] / 10, q[11] / 100, q[12] / 10]); if (this.L.length > 30) this.L.shift();
  }
  update(dt) {
    this.zuck -= dt; this.zuSehen(); const m = this.mensch;
    if (this.tot) { if (this.bord && this.zugX !== null) { const x = Zug.x + this.zugX; if (x > 264) { this.zugX = null; this.pos.set(263, W.hoehe(263, GLEIS.z + 2.8), GLEIS.z + 2.8); m.root.position.copy(this.pos); } else { this.pos.y += GLEIS.y(x) - GLEIS.y(this.pos.x); this.pos.x = m.root.position.x = x; m.root.position.y = this.pos.y; } } this.tZeit += dt; this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 12, dt); if (m.fall < 1) this.pose(dt, 0, 0); if (this.tZeit > TOTZEIT - 2) m.root.position.y = this.pos.y - (this.tZeit - TOTZEIT + 2) * 0.3; if (this.tZeit > TOTZEIT && !this.weg) { this.weg = true; if (!this.leer && NETZ.host) NETZ.kisteNeu(beuteKiste(this.pos, this.T), this.nid); } return; }
    const L = this.L; if (!L.length) return; const T = performance.now() - NETZ.weltOff - 190; while (L.length > 2 && L[1][0] <= T) L.shift(); const a = L[0], b = L[1] || a, s = Math.max(1, b[0] - a[0]), f = clamp((T - a[0]) / s, 0, 1 + Math.min(1, 150 / s)), g = Math.min(1, f), sprung = Math.hypot(b[1] - a[1], b[3] - a[3]) > 12, l = (i, k) => lerp(a[i], b[i], k), w = i => a[i] + wrapAngle(b[i] - a[i]) * g, steht = b === a || T - b[0] > 400 ? 0 : 1;
    if (sprung) this.pos.set(b[1], b[2], b[3]); else this.pos.set(l(1, f), l(2, g), l(3, f)); if (this.bord) { this.zugX = this.pos.x; this.pos.x += Zug.x; this.pos.y += GLEIS.y(this.pos.x); if (this.pos.x > 276) m.root.visible = false; } this.yaw = w(4); const vor = l(6, g) * steht, seit = l(7, g) * steht, S = Math.sin(this.yaw), C = Math.cos(this.yaw); this.v.set(-vor * S + seit * C, 0, -vor * C - seit * S); let dreh = 0;
    if (this.pferd) { const h = this.pferd; h.pos.copy(this.pos); h.yaw = w(8); h.v = l(9, g) * steht; dreh = clamp(wrapAngle(this.yaw - h.yaw), -2.2, 2.2); this.hs = (this.hs || 0) + Math.abs(h.v) * dt; if (this.hs > (h.v > 8 ? 1.5 : 1)) { this.hs = 0; Ton.play('huf', this.pos); if (h.v > 5) FX.staub(this.pos.clone(), V3(0, 1, 0), 2, 0xc9a67c, 1.3); } }
    this.pose(dt, l(5, g), dreh);
  }
}

const NETZ = {
  ws: null, ich: 0, an: false, drin: false, laeuft: false, plaetze: 4, gast: new Map(), ein: null, link: '', figuren: {}, letzt: 0, sagt: '', post: [], postT: 0, weltT: 0, weltNr: 0, weltOff: null, kistenNr: 0, nurIch: null,
  wirt: 1, tal: false, /* freies Tal statt Überlebenskampf */ schiff: false, /* Raumschiff, siehe BORD */ stadt: false, /* Stadt der Gegenwart, siehe STADT */ gegen: false, /* Spieler dürfen einander treffen und sammeln Punkte; was dabei gespielt wird, steht in GEFECHT.art */ url: '', code: '', k: '', dorf: false, rnr: 0, vorbei: false, vorrat: null, getrennt: null, wartet: null, hoert: 0, liegT: 0, fallW: 0, fallP: false, schonT: 0, ausT: 0, merkT: 0, truppT: 0,
  get host() { return this.drin && this.ich === this.wirt; }, get folgt() { return this.drin && this.ich !== this.wirt; },
  /* Laufen Wellen? Sind wir an Bord des Raumschiffs? Beides geht miteinander und gegeneinander */
  get wellen() { return !this.tal && !this.schiff && !this.stadt && (!this.gegen || GEFECHT.art === GA.wellen); }, get bord() { return this.schiff || (this.gegen && GEFECHT.art === GA.schiff); },
  /* In der Stadt der Gegenwart, miteinander oder gegeneinander? Irgendwo außerhalb des Tals? */
  get heute() { return this.drin && (this.stadt || (this.gegen && GEFECHT.art === GA.stadt)); }, get drueben() { return this.bord || this.heute; },
  /* Auf wen Gegner schießen können: allein nur P1, beim Gastgeber alle, die gerade da sind */
  ziele() { this.nurIch = this.nurIch || [P1]; return this.host ? [P1, ...[...this.gast.values()].filter(q => q.da && !q.fort)] : this.nurIch; },

  /* Spieler, die gerade mitkämpfen, und wie viele Gegner zugleich da sein dürfen: weniger, wenn ein Handy mitspielt, am wenigsten, wenn eines rechnet */
  anzahl() { return this.ziele().length; },
  deckel() { return TOUCH.an ? 12 : [...this.gast.values()].some(q => q.da && q.handy) ? 16 : 24; },

  /* ---------- Figuren: je Platz und Seite eine, wird wiederverwendet ---------- */
  figur(platz, seite) {
    const pal = 'mit' + platz + seite; if (this.figuren[pal]) return this.figuren[pal]; const von = seite === 'indianer' ? 'falke' : 'spieler'; PALETTEN[pal] = { ...(AUSSEHEN.basis[von] || PALETTEN[von]) }; LOOK[pal] = LOOK[von];
    const m = new Mensch(pal, 'revolver'), pferd = new Vierbeiner('pferd', (platz - 1) % PFERDEFARBEN.length, true); MAIN.scene.add(m.root, pferd.root); return (this.figuren[pal] = { pal, m, pferd });
  },
  pferdFarbe() { return this.drin ? (this.ich - 1) % PFERDEFARBEN.length : 0; },

  /* ---------- Verbindung ---------- */
  /* Fremde Rechner nur verschlüsselt, unverschlüsselt nur auf dem eigenen */
  adresse(t) { t = String(t || '').trim(); if (!t || t.length > 200) return null; t = t.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:'); if (!/^wss?:\/\//i.test(t)) t = (/^(localhost|127\.0\.0\.1)([:/]|$)/i.test(t) ? 'ws://' : 'wss://') + t; try { const u = new URL(t); if (u.username || u.password) return null; if (u.protocol === 'ws:' && !['localhost', '127.0.0.1'].includes(u.hostname)) u.protocol = 'wss:'; return /^wss?:$/.test(u.protocol) ? u.protocol + '//' + u.host + (u.pathname === '/' ? '' : u.pathname) : null; } catch (e) { return null; } },
  name(t) { return typeof t === 'string' ? t.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 16) : ''; },
  verbinde(url, erste) {
    this.trenne(); this.zeig('Verbinde …'); const m = this.merk(); this.url = url; this.code = erste.c || ''; this.vorrat = null; if (m && m.c === erste.c) { erste.k = m.k; this.vorrat = m; } if (!this.leitung(erste)) this.zeig('Diese Adresse geht nicht.');
  },
  leitung(erste) {
    let ws; try { ws = new WebSocket(this.url); } catch (e) { return false; } this.ws = ws; const s = AUSSEHEN.seite(); let offen = false; this.hoert = Date.now();
    ws.onopen = () => { offen = true; ws.send(JSON.stringify({ ...erste, n: this.name(OPT.netzName), s, l: AUSSEHEN.werte(s), h: TOUCH.an ? 1 : 0 })); };
    ws.onmessage = e => { if (this.ws !== ws || typeof e.data !== 'string' || e.data.length > 8192) return; this.hoert = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') this.nimm(m); };
    ws.onclose = () => { if (this.ws !== ws) return; if (this.an) this.abbruch(); else this.schluss(offen ? 'Die Verbindung ist abgebrochen.' : 'Der Server antwortet nicht.'); }; return true;
  },
  /* ---------- Neuverbinden ----------
     Der Server hält den Platz eine Minute frei. Code und Schlüssel liegen dafür in diesem Browser, dazu die Ausrüstung, falls die Seite neu geladen wird. */
  merk() { try { const m = JSON.parse(Ablage.getItem('rotfels_netz')); return m && Date.now() - m.t < 6e5 && typeof m.k === 'string' && /^[\w-]{12}$/.test(m.c) && this.adresse(m.url) === m.url ? m : null; } catch (e) { return null; } },
  merke() { if (!this.k) return; const p = P1; try { Ablage.setItem('rotfels_netz', JSON.stringify({ t: Date.now(), url: this.url, c: this.code, k: this.k, rnr: this.rnr, tal: this.tal ? 1 : 0, schiff: this.schiff ? 1 : 0, stadt: this.stadt ? 1 : 0, gegen: this.gegen ? 1 : 0, bots: this.gegen ? GEFECHT.S.bots : 0, ga: GEFECHT.art, gt: GEFECHT.teams ? 1 : 0, gw: GEFECHT.wahl, sch: this.schiff && BORD.S ? BORD.S.sch : 0, ta: this.tal ? TALA.mein : null, w: Math.max(0, Wellen.t > 0 ? Wellen.w : Wellen.w - 1), p: this.drin ? { geld: p.geld, verband: p.verband, up: p.up, umbau: p.umbau, farbe: p.farbe, doppel: p.doppel, punkte: p.punkte, koennen: p.koennen, inv: p.inv, waffen: p.waffen, mag: p.mag, mun: p.mun, waffe: p.waffe, wurf: p.wurf, stat: p.stat } : null })); } catch (e) { /* voller Speicher: dann ohne */ } },
  vergiss() { const m = this.merk(); if (m && this.ein && this.ein.c === m.c) this.ein = null; Ablage.setItem('rotfels_netz', 'null'); },
  abbruch() {
    const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch (e) {} }
    if (!this.getrennt) { this.getrennt = { bis: Date.now() + (this.laeuft ? 75e3 : 3e5), mal: 0 }; if (!this.drin) this.zeig(); } setTimeout(() => this.nochmal(), this.getrennt.mal ? 2000 : 300);
  },
  nochmal() {
    const g = this.getrennt; if (!g || this.ws || !this.an) return; if (Date.now() > g.bis && g.mal > 2) return this.schluss('Die Verbindung ist abgebrochen.', true); g.mal++;
    if (!this.leitung({ a: 'rein', c: this.code, k: this.k, hat: this.drin ? 1 : 0 })) return this.abbruch(); const w = this.ws; setTimeout(() => { if (this.getrennt === g && this.ws === w) this.abbruch(); }, 8000);
  },
  /* Verdeckte Fenster rechnen nicht: Der Server sagt es den anderen, wenn es den Gastgeber trifft */
  verdeckt() { return window.NETZVERDECKT !== undefined ? !!window.NETZVERDECKT : !TEST && document.hidden; },
  sicht() { if (this.an) this.sende({ a: 'v', v: this.verdeckt() ? 1 : 0 }); },
  /* Eigene Leitung weg oder Gastgeber nicht da: hier steht alles still */
  steht() { return this.drin && !this.vorbei && !!(this.getrennt || (this.wartet && this.folgt)); },
  ruht() { const n = performance.now(); if (n - this.letzt > 250) { this.letzt = n; this.sende({ a: 'z', z: this.meine() }); } this.schicke(); this.hinweis(); this.trupp(); },
  sende(o) { if (this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 65536) this.ws.send(JSON.stringify(o)); },
  trenne(behalte) { const w = this.ws; if (this.an && !behalte) { this.sende({ a: 'geh' }); this.vergiss(); } this.ws = this.getrennt = this.wartet = null; this.k = this.code = ''; this.wirt = 1; this.vorbei = this.tal = this.schiff = this.stadt = this.gegen = false; GEFECHT.bots = null; GEFECHT.wahl = {}; this.rnr = 0; if (w) { w.onclose = w.onmessage = w.onopen = null; try { w.close(); } catch (e) {} } for (const q of this.gast.values()) q.weg(); this.gast.clear(); this.post = []; this.an = this.drin = this.laeuft = false; this.ich = 0; this.link = ''; this.hinweis(); this.trupp(); },
  schluss(grund, behalte) { const d = this.drin; this.trenne(behalte); if (d) { MAIN.raeumen(); P1.neu(); P1.modell.setWaffe(P1.waffe); W.zeit = 17.1; G.art = 'story'; $('b-raus').textContent = 'Speichern und zum Hauptmenü'; MAIN.modus('menu'); MAIN.menuNeu(); } this.zeig(grund); },
  platzOk: p => Number.isInteger(p) && p >= 1 && p <= NETZFARBEN.length,
  dazu(m) { if (!this.platzOk(m.p) || m.p === this.ich) return; const alt = this.gast.get(m.p); if (alt) alt.weg(); this.gast.set(m.p, new Mitspieler(m.p, this.name(m.n) || 'Spieler ' + m.p, m.s === 'indianer' ? 'indianer' : 'cowboy', m.l && typeof m.l === 'object' ? m.l : {})); },
  /* Mein Platz: neu in der Runde oder nach einem Abbruch wieder da */
  platz(m) {
    if (!this.platzOk(m.ich) || !this.platzOk(m.wirt)) return this.schluss('Der Server antwortet falsch.'); const neu = !this.an, war = this.host; this.an = true; this.getrennt = this.wartet = null; this.ich = m.ich; this.wirt = m.wirt; this.k = typeof m.k === 'string' ? m.k.slice(0, 40) : ''; if (typeof m.code === 'string') this.code = m.code; this.dorf = !!m.d;
    this.plaetze = clamp(m.plaetze | 0, 2, NETZFARBEN.length); for (const q of this.gast.values()) q.weg(); this.gast.clear(); for (const g of Array.isArray(m.gast) ? m.gast.slice(0, 5) : []) if (g) this.dazu(g); this.link = this.ich === this.wirt ? this.baueLink(this.url, this.code) : ''; if (!m.zurueck) this.vorrat = null; if (!this.drin && m.laeuft) { this.laeuft = true; this.los(); } else if (!this.drin) this.zeig();
    else if (!neu) { this.uhrNeu(); if (war && !this.host) this.zumGast(); else if (!war && this.host) this.uebernimm(); UI.meldung('Wieder verbunden'); } if (!this.drin) this.merke(); if (this.verdeckt()) this.sicht();
  },
  /* Der Gastgeber wechselt */
  neuerWirt(p) {
    if (!this.platzOk(p)) return; const war = this.host; this.wirt = p; this.wartet = null; this.link = this.ich === p ? this.baueLink(this.url, this.code) : ''; if (!this.drin) return this.zeig();
    this.uhrNeu(); if (this.host && !war) this.uebernimm(); else if (war && !this.host) this.zumGast(); UI.meldung(this.host ? 'Du bist jetzt der Gastgeber' : this.wer(p) + ' ist jetzt der Gastgeber'); if (this.vorbei) this.endeBild();
  },
  wer(p) { const q = this.gast.get(p); return q ? q.name : 'Ein Mitspieler'; },
  /* Anderes Gerät, andere Uhr */
  uhrNeu() { this.weltOff = null; if (this.heute) STADT.uhrNeu(); if (!this.host) this.weltNr = 0; for (const g of G.gegner) if (g instanceof Nachbild) g.L.length = 0; for (const t of G.tiere) if (t instanceof Nachtier) t.L.length = 0; },
  /* Ab jetzt rechne ich: aus Nachbildern werden Gegner mit derselben Nummer, Welle und Pause gelten weiter */
  uebernimm() {
    _gegnerNr = Math.max(_gegnerNr, ...G.gegner.map(g => g.nid)) + 100; this.kistenNr = Math.max(this.kistenNr, ...KISTEN.map(k => k.id || 0)); this.weltNr += 1000; this.weltT = this.ausT = 0; this.post = []; if (this.tal) return TAL.uebernimm(); if (this.schiff) return BORD.uebernimm(); if (this.heute) STADT.uebernimm(); if (this.stadt) return; if (this.gegen) { GEFECHT.uebernimm(); if (!this.wellen) return; } const alt = G.gegner.filter(g => g instanceof Nachbild && !g.tot), s = this.anzahl();
    for (const g of alt) { const h = g.pferd, n = new Gegner(g.typ, g.pos.x, g.pos.z, { pal: g.pal, look: g.look, pferd: !!h, fi: g.fi, y: g.pos.y, jagd: 1, gruppe: 'welle', hpF: Wellen.hpF(Wellen.w, g.typ, s) }); n.nid = g.nid; n.hp = Math.max(1, n.maxHp * g.hp / g.maxHp); n.pos.copy(g.pos); n.yaw = g.yaw; n.markiert = g.markiert; if (h) { n.pferd.pos.copy(h.pos); n.pferd.yaw = h.yaw; n.pferd.v = h.v; h.weg = true; } g.weg = true; } aufraeumen();
  },
  /* Ein anderer rechnet weiter: eigene Gegner und Kisten weg, sein Stand gilt */
  zumGast() { this.post = []; entferne(() => true); TAL.zumGast(); if (this.heute) STADT.zumGast(); kistenWeg(); this.weltNr = 0; Wellen.rest = 0; if (this.gast.get(this.wirt)) this.sende({ a: 'e', an: this.wirt, e: [[this.wirt, 'N']] }); },
  nimm(m) {
    if (m.a === 'nein' || m.a === 'ende') { this.vergiss(); this.an = false; }
    if (m.a === 'nein' || m.a === 'ende') return this.schluss(typeof m.grund === 'string' ? m.grund.slice(0, 120) : 'Die Runde ist zu Ende.');
    if (m.a === 'da' && (!this.an || this.getrennt)) return this.platz(m); if (!this.an) return; const q = this.gast.get(m.p);
    if (m.a === 'z') { if (q) { const z = this.pruefe(m.z); if (z) q.nimm(z); } }
    else if (m.a === 'w') { if (this.folgt) this.welt(m.w); }
    else if (m.a === 'e') { if (this.drin) this.ereignisse(m.p, m.e); }
    else if (m.a === 'neu') { this.dazu(m); const n = this.gast.get(m.p); if (n && this.host) this.nachtrag(m.p); if (n) { if (m.p === this.wirt) this.uhrNeu(); this.drin ? UI.meldung(n.name + (m.zurueck ? ' ist wieder da' : ' ist dabei')) : this.zeig(); } }
    else if (m.a === 'fehlt') { if (q) { q.getrennt = true; this.drin ? UI.meldung(q.name + ' hat die Verbindung verloren') : this.zeig(); } }
    else if (m.a === 'warte') this.wartet = { g: m.g === 'zu' ? 'zu' : 'weg', bis: Date.now() + clamp(+m.s || 0, 0, 600) * 1000 };
    else if (m.a === 'weiter') { this.wartet = null; this.uhrNeu(); }
    else if (m.a === 'wirt') this.neuerWirt(m.p);
    else if (m.a === 'weg') { if (q) { q.weg(); this.gast.delete(m.p); GEFECHT.frei(m.p); this.drin ? UI.meldung(q.name + ' ist gegangen') : this.zeig(); } }
    else if (m.a === 'los' && !this.drin) { this.laeuft = true; this.dorf = !!m.d; this.los(); }
  },
  pruefe(z) { if (!Array.isArray(z) || ![NETZLAGE, NETZLAGE + 6, NETZGRENZEN.length].includes(z.length) || !z.every(v => typeof v === 'number' && isFinite(v))) return null; return NETZGRENZEN.map((g, i) => clamp(z[i] || 0, ...g)); },

  /* ---------- Spielen ---------- */
  /* Verteidigt wird der Ort dessen, der die Runde startet, auch wenn später ein anderer rechnet */
  losreiten(spiel = '') { this.tal = spiel === 'tal'; this.schiff = spiel === 'schiff'; this.stadt = spiel === 'stadt'; const ga = ['gegen', 'gegenwellen', 'gegenschiff', 'gegenstadt'].indexOf(spiel); this.gegen = ga >= 0; GEFECHT.art = Math.max(0, ga); GEFECHT.teams = !!OPT.netzTeams; GEFECHT.bots = null; this.sende({ a: 'los', d: OPT.seite === 'indianer' ? 1 : 0 }); },
  los() { this.drin = true; MAIN.los('netz'); },
  /* Aufruf aus MAIN.los: Ausrüstung und Platz in der Stadt */
  start() {
    const V = this.vorrat; this.vorrat = null; this.vorbei = false; this.liegT = this.ausT = this.schonT = this.merkT = 0; if (this.host) this.rnr = Math.floor(Date.now() / 1000) % 1e6; else this.rnr = V ? V.rnr : 0;
    if (V && V.p) { this.tal = !!V.tal; this.schiff = !!V.schiff; this.stadt = !!V.stadt; this.gegen = !!V.gegen; if (this.gegen) GEFECHT.vorrat(V); } P1.neu(); Wellen.ruest(); Wellen.w = Wellen.rest = 0; Wellen.t = this.wellen ? 20 : 0; if (V && V.p) { P1.uebernimm(V.p); P1.reset(); if (this.host) Wellen.w = clamp(V.w | 0, 0, 9999); /* Seite des Gastgebers neu geladen, sonst niemand da */ } this.post = []; this.weltT = this.kistenNr = 0; if (!this.host) this.weltNr = 0; /* der Gastgeber zählt weiter, sonst überhören ihn die Gäste */ this.weltOff = null; for (const k of ['kojote', 'geier', 'fluss', 'mine']) ORTE[k].reset(); for (const b of G.pulver) { b.weg = false; b.mesh.visible = true; b.col.off = false; } ORTE.mine.torZu(true); W.zeit = 10; $('b-raus').textContent = 'Runde verlassen'; if (this.schiff) return BORD.start(V); if (this.stadt) return STADT.start(V); if (this.gegen) return GEFECHT.start(V); this.stelle(); if (this.tal) { TAL.start(V); return UI.gross('Freies Tal', 'Reitet, wohin ihr wollt'); } UI.gross('Gemeinsamer Überlebenskampf', this.imDorf() ? 'Haltet das Dorf, so lange ihr könnt' : 'Haltet Rotfels, so lange ihr könnt');
  },
  imDorf() { return this.dorf; },
  stelle(d = this.imDorf()) { const i = (this.ich || 1) - 1, x = d ? ORTE.dorf.x + NETZDORF[i][0] : NETZPLATZ[i][0], z = d ? ORTE.dorf.z + NETZDORF[i][1] : NETZPLATZ[i][1]; P1.pos.set(x, W.hoehe(x, z), z); W.schieben(P1.pos, 0.4); P1.pos.y = W.boden(P1.pos.x, P1.pos.z, W.hoehe(P1.pos.x, P1.pos.z)); P1.yaw = Math.PI / 2; P1.pitch = 0; },
  /* ---------- Gefallen ----------
     Wer keine Leben mehr hat, liegt am Boden. Freunde können ihm LIEGZEIT Sekunden lang aufhelfen, sonst kommt er zurück, wenn die Welle geschafft ist
     oder die nächste beginnt. Liegen alle, ist die Runde vorbei; das entscheidet der Gastgeber. */
  faellt() { if (this.gegen) { this.liegT = GEFECHT.warte; G.nah = G.aktion = null; return GEFECHT.gefallen(); } this.liegT = LIEGZEIT; this.fallW = Wellen.w; this.fallP = Wellen.t > 0; G.nah = G.aktion = null; },
  liegen(dt) { if (P1.hp > 0 || this.vorbei) return; this.liegT -= dt; if (this.schiff || this.gegen) { if (this.liegT <= 0) this.wieder(); } else if (this.stadt) { if (this.liegT <= 0 || (this.liegT <= LIEGZEIT - 5 && !this.helferDa())) this.wieder(); } else if (this.tal) { if (this.liegT <= 0 || (E.neu.KeyE && this.darfHeim())) this.wieder(); } else if (Wellen.w > this.fallW || (!this.fallP && Wellen.t > 0)) this.wieder(); },
  helferDa() { return [...this.gast.values()].some(q => q.da && !q.fort && q.hp > 0); },
  /* Freies Tal: Ist kein Freund in der Nähe, der helfen könnte, muss man nicht warten */
  darfHeim() { return this.tal && this.drin && P1.hp <= 0 && this.liegT <= LIEGZEIT - 5 && ![...this.gast.values()].some(q => q.da && !q.fort && q.hp > 0 && q.pos.distanceTo(P1.pos) < 150); },
  heimTipp(x, y) { if (!this.darfHeim()) return false; const r = $('netzhinweis').getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false; this.wieder(); return true; },
  auf(hp) { P1.reset(); P1.hp = hp; const m = P1.modell; m.fall = 0; m.tr = null; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.kopf.rotation.set(0, 0, 0); this.schonT = performance.now() + 2500; if (G.modus === 'tot') G.modus = 'spiel'; },
  /* gleich nach dem Aufstehen trifft noch nichts */
  schont() { return this.drin && (performance.now() < this.schonT || (this.gegen && this.vorbei)); },
  helfen(q) { if (q.hp > 0) return; this.folgt ? this.melde(1, 'h', q.platz) : this.hilf(q.platz, this.ich); UI.meldung('Du hast ' + q.name + ' aufgeholfen'); },
  hilf(wem, von) { wem === this.ich ? this.geholfen(von) : this.melde(wem, 'h', von); },
  geholfen(von) { if (P1.hp > 0 || this.vorbei || this.liegT < -4) return; this.auf(HELFHP); UI.meldung(this.wer(von) + ' hat dir aufgeholfen'); },
  aktion(add) { for (const q of this.gast.values()) if (q.da && !q.fort && q.rest > 0) add(q.pos, 2.4, q.name + ' aufhelfen', () => this.helfen(q), HELFZEIT); },
  alleUnten(dt) { const n = performance.now(), L = [P1, ...[...this.gast.values()].filter(q => q.da && n - q.zuletzt < 1e4)]; this.ausT = L.every(q => q.hp <= 0) ? this.ausT + dt : 0; if (this.ausT > 1.5) this.ende(); },
  ende() { this.vorbei = true; if (this.gegen) GEFECHT.schluss(); else if (!this.schiff) P1.hp = 0; MAIN.modus('ende'); this.endeBild(); },
  endeBild() { const w = Math.max(0, Wellen.t > 0 ? Wellen.w : Wellen.w - 1); $('todtitel').textContent = this.schiff ? 'Das Schiff ist frei' : 'Die Runde ist vorbei'; $('todtext').textContent = this.schiff ? 'Ihr habt den Wächter besiegt und seid wieder zu Hause.' : (w ? `Ihr habt ${w} ${w === 1 ? 'Welle' : 'Wellen'} überstanden.` : 'Die erste Welle war zu stark.') + ` Dein Rekord: Welle ${Wellen.rekord}.`; if (this.gegen) [$('todtitel').textContent, $('todtext').textContent] = GEFECHT.endText(); const b = $('b-nochmal'); b.textContent = this.host ? 'Noch eine Runde' : 'Warte auf den Gastgeber …'; b.disabled = !this.host; $('b-tmenu').textContent = 'Runde verlassen'; },
  neustart() { if (this.host && this.vorbei) MAIN.los('netz'); },
  /* Wer nicht mehr aufstehen kann, sieht einem Freund über die Schulter */
  zuschauen(cam) {
    if (!this.drin || this.liegT > 0 || this.vorbei) return false; const q = [...this.gast.values()].find(q => q.da && !q.fort && q.hp > 0); if (!q) return false; const o = q.auge().add(V3(0, 0.4, 0)), d = V3(Math.sin(q.yaw), 0.3, Math.cos(q.yaw)).normalize(); cam.position.copy(o).addScaledVector(d, Math.max(0.4, W.strahl(o, d, 4.5).t - 0.25)); cam.lookAt(o); cam.fov = 72; cam.updateProjectionMatrix(); return true;
  },
  wieder() { if (this.gegen) return GEFECHT.wieder(); if (this.stadt) return STADT.wieder(); if (this.schiff) { this.auf(100); BORD.platz(); return UI.meldung('Das Schiff hat dich wieder zusammengeflickt'); } const o = P1.pos, D = ORTE.dorf, S = ORTE.stadt, d = this.tal ? dist2d(o.x, o.z, D.x, D.z) < dist2d(o.x, o.z, S.x, S.z) : this.imDorf(); this.auf(100); this.stelle(d); pferdHer(); UI.meldung(d ? 'Du bist wieder im Dorf' : 'Du bist wieder in der Stadt'); },
  /* In einer Runde läuft die Welt weiter, auch wenn man ein Fenster offen hat */
  offen() { return this.drin && ['pause', 'inventar', 'karte', 'rad', 'ende'].includes(G.modus); },
  /* Ein Schritt ohne eigene Eingaben; gehaltene Tasten gelten danach weiter */
  still(fn) { const { t, neu, links, rechts, linksNeu, rad, mx, my } = E; Object.assign(E, { t: {}, neu: {}, links: false, rechts: false, linksNeu: false, rad: 0, mx: 0, my: 0 }); try { fn(); } finally { Object.assign(E, { t, neu, links, rechts, linksNeu, rad, mx, my }); } },
  meine() {
    const p = P1, h = p.pferd || p.eigen || { pos: p.pos, yaw: 0, v: 0 }, s = Math.sin(p.yaw), c = Math.cos(p.yaw), r = v => Math.round(v * 1000) / 1000, ak = p.ziel > 0.3 || p.schussT < 1.6;
    const zug = this.tal && !p.pferd && Zug.drauf(p.pos); return [Math.round(performance.now()), r(p.pos.x - (zug ? Zug.x : 0)), r(p.pos.y), r(p.pos.z), r(p.yaw), r(p.pitch), r(-(p.vel.x * s + p.vel.z * c)), r(p.vel.x * c - p.vel.z * s), (p.duck ? NB.duck : 0) | (ak && p.ladenT <= 0 ? NB.ziel : 0) | (p.ladenT > 0 ? NB.lade : 0) | (p.pferd ? NB.sitz : 0) | (p.schwimmt ? NB.nass : 0) | (p.getaucht ? NB.tauch : 0) | (p.werte(p.waffe).leise ? NB.leise : 0) | (p.hp <= 0 && this.liegT > 0 && !this.vorbei ? NB.liegt : 0) | (TOUCH.an ? NB.handy : 0) | (p.schwT > 0 ? NB.hieb : 0) | (this.tal || this.schiff ? (zug ? NB.zug : 0) | (p.up.stiefel ? NB.stiefel : 0) | (p.koennen.leise ? NB.leisetritt : 0) | (p.koennen.tiefe ? NB.tief : 0) | (p.boot ? NB.boot : 0) : 0), Math.round(clamp(p.hp, 0, 100)) || (p.hp > 0 ? 1 : 0), Object.keys(WAFFEN).indexOf(p.waffe), p.schuesse || 0, r(h.pos.x), r(h.pos.y), r(h.pos.z), r(h.yaw), r(h.v), r(W.zeit), ...(this.tal && BOOT.akt ? [BOOT.akt.art === 'kajak' ? 2 : 1, r(BOOT.akt.pos.x), r(BOOT.akt.pos.z), r(BOOT.akt.yaw), r(BOOT.akt.v), r(BOOT.akt.ph)] : (this.tal && p.kutsche) || (this.heute && p.auto) ? [0, 0, 0, 0, 0, 0] : []), ...(this.tal && p.kutsche ? KUTR.lage(r) : this.heute && p.auto ? STADT.lage(r) : [])];
  },
  update(dt) {
    if (!this.drin) return; if (this.heute) STADT.autos(dt); for (const q of this.gast.values()) q.update(dt); if (this.heute) STADT.update(dt); const n = performance.now(); if (n - this.letzt > 62) { this.letzt = n; this.sende({ a: 'z', z: this.meine() }); }
    this.liegen(dt); this.hinweis(); this.trupp(); if (!this.vorbei && (this.merkT -= dt) <= 0) { this.merkT = 5; this.merke(); }
    if (this.tal) TALA.update(dt); if (this.schiff) BORD.update(dt); if (this.gegen) GEFECHT.update(dt); if (this.host) { if (this.gegen) { if (!this.vorbei) { if (this.wellen) Wellen.update(dt); GEFECHT.rechne(dt); } } else if (this.tal) TAL.update(dt); else if (this.schiff || this.stadt) { /* rechnet in BORD.update und STADT.update */ } else if (!this.vorbei) { Wellen.update(dt); this.alleUnten(dt); } if (n - this.weltT > 95) { this.weltT = n; this.sende({ a: 'w', w: this.weltBau() }); } } else if (this.tal) TAL.zug(dt); else if (E.neu.KeyN && Wellen.t > 0) this.melde(1, 'n'); this.schicke();
    /* Die Uhr des Gastgebers gilt */
    const g = this.gast.get(this.wirt); if (g && g.L.length) W.zeit = g.L.at(-1)[17] % 24; if (G.modus === 'karte' && (this.kT = (this.kT || 0) - dt) <= 0) { this.kT = 0.25; UI.karte(); }
  },
  zahl() { return `${this.gast.size + 1} von ${this.plaetze} Spielern`; },
  text() { return this.tal ? TAL.text() : this.schiff ? BORD.text() : this.stadt ? STADT.text() : this.gegen ? GEFECHT.text() : Wellen.text(); },

  /* ---------- Stand der Welt: Gastgeber an alle, darf bei Stau ausfallen, der nächste enthält wieder alles ---------- */
  weltBau() {
    const r = Math.round, A = [r(performance.now()), ++this.weltNr, Wellen.w, r(Math.max(0, Wellen.t) * 10), this.tal || this.schiff || this.stadt ? G.gegner.filter(g => !g.tot).length : lebt('welle'), Wellen.rest, this.rnr, (this.vorbei ? 1 : 0) | (this.tal ? 2 : 0) | (this.schiff ? 4 : 0) | (this.gegen ? 8 | GEFECHT.art << 4 | (GEFECHT.teams ? 64 : 0) : 0) | (this.stadt ? 128 : 0)]; if (this.tal) TAL.bau(A); else if (this.schiff) BORD.bau(A); else if (this.gegen) GEFECHT.bau(A); if (this.heute) STADT.bau(A); const L = G.gegner.filter(g => !g.tot || g.tZeit < 2).sort((a, b) => !!a.tot - !!b.tot).slice(0, 40);
    for (const g of L) { const s = Math.sin(g.yaw), c = Math.cos(g.yaw), h = g.pferd; A.push(g.nid, NETZTYP.indexOf(g.typ) * 10 + (g.pal || 0), r((g.pos.x - (g.bord ? Zug.x : 0)) * 100), r((g.pos.y - (g.bord ? GLEIS.y(g.pos.x) : 0)) * 100), r(g.pos.z * 100), r(wrapAngle(g.yaw) * 100), r(this.blickAuf(g) * 100), r(-(g.v.x * s + g.v.z * c) * 10), r((g.v.x * c - g.v.z * s) * 10), (g.duck ? NG.duck : 0) | (g.zust === 'kampf' ? NG.kampf : 0) | (h ? NG.pferd : 0) | (g.laden > 0 ? NG.lade : 0) | (g.vorn ? NG.vorn : 0) | ((this.tal || this.schiff) && g.zust !== 'kampf' ? Math.round(clamp(g.wach, 0, 1) * 7) << NG.WACH | (g.wer && g.wer !== P1 ? g.wer.platz : this.ich) << NG.WEN : 0), g.tot ? 0 : Math.max(1, r(g.hp / g.maxHp * 1000)), h ? r(wrapAngle(h.yaw) * 100) : 0, h ? r(h.v * 10) : 0, (g.fi || 0) | (this.tal ? (TALLAGER.indexOf(g.camp) + 1) << 3 | (g.fest ? 32 : 0) | Math.max(0, TALGRUPPE.indexOf(g.gruppe || '')) << 6 | (g.bord ? 256 : 0) | (g.chef ? 512 : 0) : this.gegen ? (g.rivale || 0) << 3 : 0)); } return A;
  },
  blickAuf(g) { const p = g.wer || P1, a = g.auge(), z = p.auge(); return g.zust === 'kampf' ? Math.atan2(z.y - a.y - 0.07, Math.hypot(z.x - a.x, z.z - a.z)) : 0; },
  welt(A) {
    if (!Array.isArray(A) || A.length < NGK || !A.every(v => typeof v === 'number' && isFinite(v))) return; const tal = !!(A[7] & 2), schiff = !tal && !!(A[7] & 4), gegen = !tal && !schiff && !!(A[7] & 8), stadt = !tal && !schiff && !gegen && !!(A[7] & 128), heute = stadt || (gegen && (A[7] >> 4 & 3) === GA.stadt), av = NGK + (gegen ? GEFECHT.FELDER : 0), al = heute ? STADT.laenge(A, av) : 0, ab = heute ? av + al : NGK + (tal ? TAL.laenge(A, NGK) : schiff ? BORDFELDER : gegen ? GEFECHT.FELDER : 0); if ((heute && !al) || (tal && ab === NGK) || A.length < ab || (A.length - ab) % NGF || A[1] <= this.weltNr) return; /* welches Spiel es ist, sagt der Gastgeber */ const ga = gegen ? A[7] >> 4 & 3 : 0, gt = gegen && !!(A[7] & 64); if (tal !== this.tal || schiff !== this.schiff || stadt !== this.stadt || gegen !== this.gegen || (gegen && (ga !== GEFECHT.art || gt !== GEFECHT.teams))) { this.tal = tal; this.schiff = schiff; this.stadt = stadt; this.gegen = gegen; GEFECHT.art = ga; GEFECHT.teams = gt; MAIN.los('netz'); } /* neue Runde nach dem Ende der alten */ if (this.rnr && A[6] !== this.rnr) { this.rnr = 0; MAIN.los('netz'); } this.rnr = A[6]; const n = performance.now(), o = n - A[0]; this.weltOff = this.weltOff === null || o < this.weltOff ? o : this.weltOff + (o - this.weltOff) * 0.02; this.weltNr = A[1]; Wellen.w = clamp(A[2] | 0, 0, 9999); Wellen.t = clamp(A[3], 0, 600) / 10; Wellen.rest = clamp(A[5] | 0, 0, 999); if (gegen) GEFECHT.lies(A, NGK); if (heute) STADT.lies(A, av); if (A[7] & 1 && !this.vorbei) this.ende(); if (tal) TAL.lies(A, NGK); else if (schiff) BORD.lies(A, NGK);
    const da = new Map(G.gegner.map(g => [g.nid, g])), leben = new Set();
    for (let i = ab; i < A.length; i += NGF) { const q = A.slice(i, i + NGF); let g = da.get(q[0]); if (!g) { if (q[10] <= 0 || leben.size >= 40 || !NETZTYP[Math.floor(q[1] / 10)] || q[1] < 0 || q[1] % 10 > 3 || q[1] % 1 || Math.abs(q[2]) > 4e4 || Math.abs(q[4]) > 4e4) continue; q[13] = clamp(q[13] | 0, 0, tal ? 1023 : gegen ? 39 : 4); if ((q[13] & 7) > 4) q[13] &= ~7; g = new Nachbild(q); da.set(q[0], g); } g.nimm(A[0], q); if (!g.tot) leben.add(q[0]); }
    /* wer nicht mehr dabei ist, ist gefallen */ for (const g of G.gegner) if (!g.tot && !leben.has(g.nid)) { /* an Bord räumt nur ein neuer Schritt Lebende weg, im Gefecht nur das Ende */ if (schiff || (gegen && this.vorbei) || (stadt && g.pos.distanceTo(P1.pos) > 90)) g.weg = true; else /* im Tal verschwinden Lager, wenn alle weit weg sind, und Banditen eines beendeten Auftrags */ if (tal && (g.pos.distanceTo(P1.pos) > 60 || (g.gruppe && g.gruppe !== TALGRUPPE[TALA.S.art]))) { g.weg = true; if (g.pferd) g.pferd.weg = true; } else g.stirb(false); }
  },

  /* ---------- Ereignisse: gehen nie verloren, werden kurz gesammelt ----------
     Eintrag = [Empfänger, Art, Zahlen …]; Empfänger 0 = alle, nur der Gastgeber kann wählen */
  melde(an, k, ...v) { if (this.drin && this.post.length < 600) this.post.push([an, k, ...v.map(x => Math.round((+x || 0) * 100) / 100)]); },
  schicke() {
    const P = this.post, n = performance.now(); if (!P.length || n - this.postT < 100 || !this.ws || this.ws.readyState !== 1) return; this.postT = n; let i = 0, l = 0; while (i < P.length && (l += JSON.stringify(P[i]).length + 1) < 3600) i++;
    const L = P.splice(0, Math.max(1, i)), an = L.every(e => e[0] === L[0][0]) ? L[0][0] : 0; this.ws.send(JSON.stringify({ a: 'e', an, e: L }));
  },
  ereignisse(p, L) {
    if (!Array.isArray(L) || L.length > 400 || (this.host ? !this.gast.has(p) : p !== this.wirt)) return; const T = this.host ? this.VOMGAST : this.VOMWIRT;
    for (const e of L) { if (!Array.isArray(e) || e.length > 90 || typeof e[1] !== 'string' || !Object.hasOwn(T, e[1]) || (this.folgt && e[0] !== 0 && e[0] !== this.ich)) continue; const v = e.slice(2); if (v.every(x => typeof x === 'number' && isFinite(x))) T[e[1]].call(this, v, p); }
  },
  finde: id => G.gegner.find(g => g.nid === id),
  ort: (x, y, z) => V3(clamp(x || 0, -400, 400), clamp(y || 0, -60, 600), clamp(z || 0, -400, 400)),
  /* Gast → Gastgeber. Was alle sehen sollen, reicht der Gastgeber mit dem Platz des Absenders weiter */
  VOMGAST: {
    t([id, d, x, y, z, B], p) { const g = this.finde(id); if (!g || g.tot || !(d > 0)) return; g.schaden(Math.min(d, 1500), V3(x, y, z), { kopf: !!(B & 1), leise: !!(B & 2), laut: !(B & 2), schwert: !!(B & 4), wo: this.gast.get(p).pos, von: p }); if (g.tot) this.melde(p, 'k', B & 1); },
    p([id, d]) { const g = this.finde(id); if (g && g.pferd && d > 0) g.pferd.schaden(Math.min(d, 1500)); },
    /* Gefecht: Mitspieler getroffen (fest = nicht abzuwehren), selbst gefallen (durch wen) */ G([ziel, d, fest], p) { if (this.gegen) GEFECHT.weiter(ziel, p, d, fest); }, D([durch], p) { if (this.gegen) GEFECHT.fiel(p, durch); },
    x(v, p) { this.zeigKnall(v, false, p); this.melde(0, 'x', p, ...v.slice(0, 6), 0); },
    w(v, p) { this.zeigWurf(v); this.melde(0, 'w', p, ...v.slice(0, 7)); },
    b(v, p) { this.zeigFeuer(v, p); this.melde(0, 'b', p, ...v.slice(0, 4)); },
    n() { if (Wellen.t > 0) Wellen.t = 0.01; },
    h([wem], p) { if (wem === this.ich || this.gast.has(wem)) this.hilf(wem, p); },
    /* Freies Tal: Tier getroffen, gehäutet, Truhe geöffnet */
    a([id, d], p) { const t = TAL.finde(id); if (!t || t.tot || !(d > 0)) return; t.schaden(Math.min(d, 1500), V3(), { wo: this.gast.get(p).pos }); if (t.tot) this.melde(p, 'A'); },
    H([id], p) { TAL.fell(id, p); }, /* Nebenauftrag: was er getan hat, wozu, bei welchem Auftrag */ q([was, x, id], p) { if (this.tal) TALA.macht(p, was, x, id); }, T([i]) { if (this.tal) TAL.truheFrei(i); }, /* Kutschen: was, welcher Wagen, welcher Platz, letzte Stelle */ C([was, i, s, ...wo], p) { if (this.tal) KUTR.macht(p, was, i, s, ...wo); }, /* Autos der Gegenwart: was, welches Auto, Zahlen */ R([was, i, ...v], p) { if (this.heute) STADT.macht(p, was, i, ...v); }, /* Raumschiff: was, wozu, bei welchem Schritt */ S([was, x, sch]) { if (this.schiff) BORD.macht(was, x, sch); },
    /* war gerade noch selbst Gastgeber und braucht alles neu */ N(v, p) { this.nachtrag(p); },
    d([id], p) { this.leiche(id, p); },
    o([id], p) { this.kiste(id, p); }
  },
  /* Gastgeber → Gast */
  VOMWIRT: {
    s([d, x, y, z]) { if (d > 0 && !(this.schiff && BORD.abwehr(this.ort(x, y, z)))) P1.schaden(P1.auto ? AUTO.schutz(Math.min(d, 300)) : Math.min(d, 300), this.ort(x, y, z)); }, R([i, p]) { if (this.heute) STADT.hoer(i, p); },
    h([von]) { this.geholfen(von); }, /* Gefecht: getroffen worden; jemand ist gefallen */ G([von, d, x, y, z, fest]) { if (this.gegen && d > 0) GEFECHT.einstecken(von, Math.min(d, 400), this.ort(x, y, z), fest); }, F([wer, durch]) { if (this.gegen && wer > 0 && wer < 10 && durch >= 0 && durch < 10) GEFECHT.zeigFall(wer | 0, durch | 0); },
    k([kopf]) { UI.treffer(!!kopf, true); P1.stat.kills++; },
    f([id, ...P]) { const g = this.finde(id); if (g && !g.tot) this.zeigSchuss(g, P); },
    x([von, ...v]) { if (von !== this.ich) this.zeigKnall(v, !!v[6], von); },
    w([von, ...v]) { if (von === this.ich) return; this.zeigWurf(v); if (!von) UI.meldung('Dynamit! Weg da!'); },
    b([von, ...v]) { if (von !== this.ich) this.zeigFeuer(v, von); },
    W([w, n]) { Wellen.w = w | 0; Wellen.t = 0; Wellen.ruf(w | 0, n | 0); },
    l([w]) { Wellen.w = clamp(w | 0, 0, 9999); Wellen.lohn(); },
    d([id, p]) { const g = this.finde(id); if (!g) return; if (g.tot) { g.leer = true; g.tZeit = Math.max(g.tZeit, TOTZEIT - 60); } if (p === this.ich) beute([g.T]); },
    K([id, x, y, z, nid, ...T]) { const L = T.map(i => GTYP[NETZTYP[i]]).filter(Boolean); if (!L.length) return; const g = this.finde(nid); if (g && g.tot) { g.leer = true; g.tZeit = Math.max(g.tZeit, TOTZEIT - 2); } let k = KISTEN.find(k => k.id === id); if (!k) { k = beuteKiste(this.ort(x, y, z), L[0]); k.id = id; } k.T = L; },
    o([id, p]) { const k = KISTEN.find(k => k.id === id); if (!k) return; kisteWeg(k); if (p) FX.staub(k.pos, V3(0, 1, 0), 6); if (p === this.ich) beute(k.T); },
    A() { UI.treffer(false, true); }, L([i]) { TAL.befreit(i); }, T([i]) { TAL.beute(i); }, C() { KUTR.ruf(); },
    H([id, p, art]) { const t = TAL.finde(id); if (t) t.leer = true; if (p === this.ich && TIERTYP[art]) fellBeute(TIERTYP[art]); },
    /* für Nachzügler: was schon gesprengt ist */
    g([tor, ...F]) { kistenWeg(); if (this.tal) { ORTE.mine.torZu(!tor); for (const b of G.pulver) { b.weg = false; b.mesh.visible = true; b.col.off = false; } } if (tor) ORTE.mine.torZu(false); for (const i of F) { const b = G.pulver[i]; if (b) { b.weg = true; b.mesh.visible = false; b.col.off = true; } } }
  },
  nachtrag(p) { this.melde(p, 'g', ORTE.mine.torMesh.visible ? 0 : 1, ...G.pulver.map((b, i) => (b.weg ? i : -1)).filter(i => i >= 0).slice(0, 80)); for (const k of KISTEN) if (k.id) this.kisteMelde(p, k, 0); },

  /* Schüsse der Gegner, wie sie der Gastgeber gerechnet hat: P = Einschlagpunkte */
  zeigSchuss(g, P) {
    const w = WAFFEN[g.T.w], links = g.T.zwei && (g.links = !g.links), m = g.mensch.mund(links), A = P1.auge(); let nah = false; g.mensch[links ? 'kick2' : 'kick'] = 1; Ton.play(w.sound, g.pos);
    for (let i = 0; i + 2 < P.length && i < 36; i += 3) { const p = this.ort(P[i], P[i + 1], P[i + 2]), l = p.distanceTo(m), d = p.clone().sub(m).normalize(); if (!i) FX.muendung(m, d, 1, g.T.strahl); if (l > (g.T.strahl ? 0.5 : 3)) FX.leucht(m, p, g.T.strahl); if (p.distanceTo(A) > 1.4) { FX.staub(p, d.clone().negate(), 3); if (!i && p.distanceTo(A) < 45) Ton.play('einschlag', p); const t = d.dot(A.clone().sub(m)); if (t > 0 && t < l + 2 && m.clone().addScaledVector(d, t).distanceTo(A) < 2.2) nah = true; } } if (nah) Ton.play('zisch');
  },
  /* ---------- Explosionen, Würfe, Feuer: das Gerät des Werfers rechnet, die anderen sehen sie ---------- */
  knall(pos, r, dmg, quelle, feind, von) { if (!this.drin) return; /* von = wer sie ausgelöst hat, auch ein Computerspieler; 0 = Banditen */ const v = [pos.x, pos.y, pos.z, r, dmg, quelle ? G.pulver.indexOf(quelle) : -1]; this.host ? this.melde(0, 'x', von || (feind ? 0 : this.ich), ...v, feind ? 1 : 0) : this.melde(1, 'x', ...v); },
  zeigKnall([x, y, z, r, dmg, i], feind, von) { explosion(this.ort(x, y, z), clamp(r, 0, 12), clamp(dmg, 0, 300), G.pulver[i] || null, { bild: true, feind, von }); },
  wurf(w) { const a = NETZWURF.indexOf(w.art), v = [a, w.pos.x, w.pos.y, w.pos.z, w.v.x, w.v.y, w.v.z]; if (this.drin && a >= 0) this.host ? this.melde(0, 'w', w.feind ? 0 : this.ich, ...v) : this.melde(1, 'w', ...v); },
  zeigWurf([a, x, y, z, vx, vy, vz]) { const art = NETZWURF[a], v = V3(clamp(vx, -90, 90), clamp(vy, -90, 90), clamp(vz, -90, 90)); if (!art || !v.lengthSq() || G.wuerfe.length > 60) return; const o = this.ort(x, y, z), d = v.clone().normalize(); art === 'pfeil' ? pfeil(o, d, v.length(), 0, 'mit') : werfen(art, o, d); const w = G.wuerfe.at(-1); w.v.copy(v); w.bild = true; },
  feuer(pos, gr) { if (this.drin) this.host ? this.melde(0, 'b', this.ich, pos.x, pos.y, pos.z, gr) : this.melde(1, 'b', pos.x, pos.y, pos.z, gr); },
  zeigFeuer([x, y, z, gr], von) { if (G.braende.length < 30) { feuerflaeche(this.ort(x, y, z), clamp(gr, 0.2, 1), true); G.braende.at(-1).von = von; } },
  /* ---------- Beute: der Gastgeber entscheidet, wer zuerst da war ---------- */
  durchsuche(g) { if (g.leer) return; if (this.folgt) { g.leer = true; this.melde(1, 'd', g.nid); } else this.leiche(g.nid, this.ich); },
  leiche(id, p) { const g = this.finde(id); if (!g || !g.tot || g.leer) return; g.leer = true; g.tZeit = Math.max(g.tZeit, TOTZEIT - 60); this.melde(0, 'd', id, p); if (p === this.ich) beute([g.T]); },
  kisteNeu(k, nid) { if (!this.host) return; k.id = k.id || ++this.kistenNr; this.kisteMelde(0, k, nid); },
  kisteMelde(an, k, nid) { this.melde(an, 'K', k.id, k.pos.x, k.pos.y, k.pos.z, nid, ...k.T.slice(0, 40).map(T => NETZTYP.findIndex(t => GTYP[t] === T))); },
  kisteAuf(k) { this.folgt ? this.melde(1, 'o', k.id) : this.kiste(k.id, this.ich); },
  kiste(id, p) { const k = KISTEN.find(k => k.id === id); if (!k) return; kisteWeg(k, p); FX.staub(k.pos, V3(0, 1, 0), 6); if (p === this.ich) beute(k.T); },
  schilder(g, b, h, pr) {
    if (!this.drin) return; if (this.gegen) return GEFECHT.schilder(g, b, h, pr); for (const q of this.gast.values()) { if (!q.da) continue; const s = pr(q.pos, q.sitz ? 3.1 : q.auto ? 1.9 : q.hp <= 0 ? 0.9 : q.duck ? 1.6 : 2.2); if (!s || s[0] < 0 || s[0] > b || s[1] < 0 || s[1] > h) continue; const w = 46; g.fillStyle = q.farbe; g.fillText(q.name + (q.fort ? ' (abwesend)' : q.hp <= 0 ? (q.rest > 0 ? ' · aufhelfen! ' + Math.ceil(q.rest) + ' s' : ' (gefallen)') : '') + (s[2] > 15 ? ' · ' + Math.round(s[2]) + ' m' : ''), s[0], s[1] - 10); g.fillStyle = 'rgba(20,12,8,.7)'; g.fillRect(s[0] - w / 2, s[1] - 5, w, 5); g.fillStyle = q.hp < 30 ? '#d8412c' : '#f3e3bf'; g.fillRect(s[0] - w / 2 + 1, s[1] - 4, (w - 2) * q.hp / 100, 3); }
  },
  punkte(P, s) { if (this.gegen) GEFECHT.punkte(P, s); else if (this.drin) for (const q of this.gast.values()) if (q.da) P(q.pos, q.hp <= 0 ? '#ffffff' : q.farbe, s * (q.hp <= 0 ? 1.4 : 1.1), q.hp <= 0); },
  /* Mitspieler am Rand: Pfeil in ihre Richtung, Name, Leben, Entfernung */
  trupp() {
    const E_ = $('trupp'), n = performance.now(); if (!this.drin) { if (E_.firstChild) E_.textContent = ''; return; } if (n - this.truppT < 100) return; this.truppT = n; const art = this.gegen ? 'tafel' : ''; if ((E_.dataset.art || '') !== art) { E_.textContent = ''; E_.dataset.art = art; } if (this.gegen) return GEFECHT.tafel(E_); const L = [...this.gast.values()].sort((a, b) => a.platz - b.platz);
    while (E_.children.length > L.length) E_.lastChild.remove(); while (E_.children.length < L.length) { const d = document.createElement('div'); d.innerHTML = '<i>➤</i><b></b><span></span><u><s></s></u>'; E_.append(d); }
    L.forEach((q, i) => { const d = E_.children[i], [pf, name, was, balken] = d.children, set = (e, t) => { if (e.textContent !== t) e.textContent = t; }, w = wrapAngle(Math.atan2(-(q.pos.x - P1.pos.x), -(q.pos.z - P1.pos.z)) - P1.yaw), weg = !q.da || q.fort, m = Math.round(q.pos.distanceTo(P1.pos)); set(name, q.name + (q.platz === this.wirt ? ' ★' : '')); name.style.color = pf.style.color = q.farbe; pf.style.transform = `rotate(${-w - Math.PI / 2}rad)`; pf.style.visibility = weg ? 'hidden' : ''; set(was, weg ? 'weg' : q.hp <= 0 ? (q.rest > 0 ? (TOUCH.an ? '✚ ' : 'liegt ') + Math.ceil(q.rest) + ' s' : 'gefallen') : m + ' m'); d.className = weg ? 'fort' : q.hp <= 0 ? 'liegt' : ''; balken.firstChild.style.width = (weg ? 0 : q.hp) + '%'; balken.firstChild.className = q.hp < 30 ? 'tief' : ''; });
  },
  /* Hinweis in der Mitte: warum die Welt steht oder wie lange man noch am Boden liegt */
  hinweis() {
    const e = $('netzhinweis'), s = b => Math.max(0, Math.ceil((b - Date.now()) / 1000)); let t = '', u = '';
    if (this.drin && !this.vorbei) {
      if (this.getrennt) { t = 'Verbindung verloren'; u = 'Ich versuche es wieder. Dein Platz bleibt eine Minute frei.'; }
      else if (this.wartet && this.folgt) { const r = s(this.wartet.bis), n = this.wer(this.wirt); t = this.wartet.g === 'zu' ? n + ' hat das Fenster verdeckt' : 'Verbindung zu ' + n + ' verloren'; u = 'Die Welt steht so lange. ' + (r ? `In ${r} s macht jemand anders als Gastgeber weiter.` : 'Gleich macht jemand anders weiter.'); }
      else if (P1.hp <= 0 && this.gegen) [t, u] = GEFECHT.hinweis();
      else if (P1.hp <= 0 && this.tal) { const o = this.darfHeim(); t = 'Du liegst am Boden'; u = o ? (TOUCH.an ? 'Hier tippen' : 'Drück E') + ', um in Sicherheit aufzustehen.' : `In ${Math.ceil(Math.max(0, this.liegT))} s stehst du in Sicherheit wieder auf, vorher kann dir jemand aufhelfen.`; }
      else if (P1.hp <= 0 && this.schiff) { t = 'Du liegst am Boden'; u = [...this.gast.values()].some(q => q.da && !q.fort && q.hp > 0) ? `In ${Math.ceil(Math.max(0, this.liegT))} s flickt dich das Schiff wieder zusammen, vorher kann dir jemand aufhelfen.` : 'Gleich geht es am Anfang dieses Schritts weiter.'; }
      else if (P1.hp <= 0 && this.stadt) { t = 'Du liegst am Boden'; u = this.helferDa() ? `In ${Math.ceil(Math.max(0, this.liegT))} s stehst du in Sicherheit wieder auf, vorher kann dir jemand aufhelfen.` : 'Gleich stehst du in Sicherheit wieder auf.'; }
      else if (P1.hp <= 0) { t = this.liegT > 0 ? 'Du liegst am Boden' : 'Du bist gefallen'; u = this.liegT > 0 ? `Noch ${Math.ceil(this.liegT)} s kann dir jemand aufhelfen.` : 'Zur nächsten Welle bist du wieder dabei.'; }
    }
    if (e.firstChild.textContent !== t) { e.firstChild.textContent = t; e.style.display = t ? 'block' : 'none'; e.className = t && P1.hp <= 0 && !this.steht() ? 'unten' : ''; } if (e.lastChild.textContent !== u) e.lastChild.textContent = u;
  },

  /* ---------- Einladung ---------- */
  baueLink(url, code) { const web = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : STAND.seite; return web + '#mit=' + btoa(JSON.stringify([url, code])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  liesLink(t) { try { const [u, c] = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/'))), url = this.adresse(u); return url && typeof c === 'string' && /^[\w-]{12}$/.test(c) ? { url, c } : null; } catch (e) { return null; } },
  ausLink() { const m = location.hash.match(/^#mit=([\w-]{1,400})$/); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (G.modus !== 'menu') return UI.meldung('Eine Einladung kannst du nur im Hauptmenü annehmen'); const e = this.liesLink(m[1]); if (this.an) this.trenne(); this.ein = e; this.zeig(e ? '' : 'Dieser Link ist beschädigt. Bitte um einen neuen.'); },
  async teile() {
    if (TOUCH.an && navigator.share) { try { await navigator.share({ title: 'Red Rock', text: 'Reite mit mir durch Red Rock:', url: this.link }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(this.link); this.zeig('Link kopiert. Schick ihn deinen Freunden.'); } catch (e) { const f = $('n-link'); f.style.display = ''; f.value = this.link; f.select(); $('n-info').textContent = 'Kopiere diesen Link und schick ihn deinen Freunden:'; }
  },

  /* ---------- Fenster ---------- */
  init() {
    const an = (id, f) => $(id).addEventListener('click', () => { Ton.init(); f(); }), merk = () => { OPT.netzName = this.name($('n-name').value); Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); }; $('n-name').value = this.name(OPT.netzName); $('n-server').value = OPT.netzServer || (['localhost', '127.0.0.1'].includes(location.hostname) || location.hostname.endsWith('.localhost') ? 'localhost:8124' : '');
    an('b-netz', () => this.zeig()); an('n-rein', () => { merk(); this.verbinde(this.ein.url, { a: 'rein', c: this.ein.c }); });
    an('n-auf', () => { merk(); const u = this.adresse($('n-server').value), pw = $('n-pw').value; if (!u) return this.zeig('Trag die Adresse des Servers ein.'); OPT.netzServer = $('n-server').value.trim(); Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); $('n-pw').value = ''; this.verbinde(u, { a: 'auf', pw }); });
    an('n-selbst', () => { this.ein = null; this.zeig(); }); an('n-los', () => this.losreiten()); an('n-tal', () => this.losreiten('tal')); an('n-schiff', () => this.losreiten('schiff')); an('n-stadt', () => this.losreiten('stadt')); an('n-gstadt', () => this.losreiten('gegenstadt')); an('n-gefecht', () => this.losreiten('gegen')); an('n-gwellen', () => this.losreiten('gegenwellen')); an('n-gschiff', () => this.losreiten('gegenschiff')); for (const b of document.querySelectorAll('[data-nteam]')) b.addEventListener('click', () => { OPT.netzTeams = b.dataset.nteam === '2'; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); this.zeig(); }); for (const b of document.querySelectorAll('[data-nart]')) b.addEventListener('click', () => { OPT.netzGegen = b.dataset.nart === 'gegen'; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); this.zeig(); }); $('n-botzahl').value = String(clamp(OPT.netzBots | 0, 0, 4)); $('n-botzahl').addEventListener('input', e => { OPT.netzBots = clamp(e.target.value | 0, 0, 4); Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); }); an('n-teil', () => this.teile()); an('n-zu', () => { if (this.ws || this.an) { this.trenne(); this.zeig('Du hast die Runde verlassen.'); } else MAIN.menuFenster(); });
    addEventListener('hashchange', () => this.ausLink()); this.ausLink(); document.addEventListener('visibilitychange', () => this.sicht());
    /* Der Server meldet sich alle 10 Sekunden. Bleibt er still, ist die Leitung tot, auch wenn der Browser es noch nicht merkt */
    setInterval(() => { if (this.an && this.ws && !this.getrennt && !this.verdeckt() && Date.now() - this.hoert > 25e3) this.abbruch(); }, 5000);
  },
  zeig(t) {
    if (this.drin) return; UI.zeige('gemeinsam'); const alt = this.merk(); if (!this.ein && !this.an && alt) this.ein = { url: alt.url, c: alt.c }; const an = this.an, warte = !!this.ws && !an, e = this.ein, zurueck = !!(e && alt && alt.c === e.c), host = this.ich === this.wirt; if (an && this.getrennt) t = 'Verbindung verloren. Ich versuche es wieder …'; const z = (id, b) => ($(id).style.display = b ? '' : 'none');
    $('n-info').textContent = t || (an ? (host ? 'Deine Runde ist offen. Schick den Link an deine Freunde. Wenn alle da sind, wählst du, ob ihr miteinander oder gegeneinander spielt.' : 'Du bist dabei. Gleich geht es los, der Gastgeber startet.') : zurueck ? 'Du warst gerade in dieser Runde. Wenn sie noch läuft, bekommst du deinen Platz zurück.' : e ? `Du bist zu einer Runde auf ${new URL(e.url).host} eingeladen. Du reitest als ${STAND.wer(OPT.seite)}, das kannst du im Hauptmenü ändern.` : `Bis zu vier Freunde kämpfen zusammen gegen Banditen, reiten frei durchs Tal, befreien ein Raumschiff, fahren durch die Stadt von heute oder treten gegeneinander an. Du reitest als ${STAND.wer(OPT.seite)}, das kannst du im Hauptmenü ändern.`);
    z('n-wer', !an && !warte); z('n-gast', !an && !warte && !e); z('n-rein', !an && !warte && e); z('n-selbst', !an && !warte && e); z('n-liste', an); z('n-teil', an && host); { const w = an && host, g = !!OPT.netzGegen; z('n-art', w); for (const b of document.querySelectorAll('[data-nart], [data-nteam]')) { const da = b.dataset.nart ? (b.dataset.nart === 'gegen') === g : (b.dataset.nteam === '2') === !!OPT.netzTeams; b.classList.toggle('an', da); b.setAttribute('aria-pressed', da); } for (const k of ['n-los', 'n-tal', 'n-schiff', 'n-stadt']) z(k, w && !g); for (const k of ['n-teams', 'n-bots', 'n-gefecht', 'n-gwellen', 'n-gschiff', 'n-gstadt']) z(k, w && g); } z('n-link', false); $('n-rein').textContent = zurueck ? 'Zurück in die Runde' : 'Mitspielen'; $('n-zu').textContent = this.ws || an ? (an ? 'Runde verlassen' : 'Abbrechen') : 'Zurück';
    const L = $('n-liste'); L.textContent = ''; if (an) for (const [p, n] of [[this.ich, (this.name(OPT.netzName) || 'Spieler ' + this.ich) + ' (du)'], ...[...this.gast].map(([p, q]) => [p, q.name])].sort((a, b) => a[0] - b[0])) { const li = document.createElement('li'); li.textContent = n + (p === this.wirt ? ', Gastgeber' : '') + ((this.gast.get(p) || {}).getrennt ? ' (Verbindung verloren)' : ''); li.style.color = NETZFARBEN[p - 1]; if (host && OPT.netzGegen && OPT.netzTeams) { /* der Gastgeber verteilt die Teams */ const t = GEFECHT.plan(p), b = document.createElement('button'); b.textContent = 'Team ' + TEAMNAME[t]; b.style.borderColor = TEAMFARBE[t]; b.title = 'Tippen: anderes Team'; b.addEventListener('click', () => { GEFECHT.wahl[p] = 3 - t; this.zeig(); }); li.append(' ', b); } L.append(li); }
  }
};
