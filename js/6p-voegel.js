'use strict';
/* Raben und Geier, verlorene Federn, Kopfschmuck für den Indianer, Fisch am Feuer. Vögel und Federn nur allein in der Geschichte (TIERLEBEN.gilt).
   Vögel stehen wie alle Tiere in G.tiere und HERDEN (kind 'raben' oder 'geier', wer: Flatter). Ihr Körper ist ein Vogel aus 5d-begleiter.js, die Farben stehen dort in FEDERN.
   Ein Schwarm handelt gemeinsam: H.auf = Sekunden, die er noch in der Luft bleibt, H.platz = wo er sitzt. Aas lockt beide an. */

Object.assign(DING, { rabenfeder: ['Rabenfedern', '🐦‍⬛'], geierfeder: ['Geierfedern', '🦅'], adlerfeder: ['Adlerfedern', '🪽'], fisch: ['Roher Fisch', '🐟'], bratfisch: ['Gegrillter Fisch', '🍢'] });
Object.assign(VERKAUF, { rabenfeder: 3, geierfeder: 5, adlerfeder: 12, fisch: 4, bratfisch: 9 });
RUFORT.siedler.will.push(['bratfisch', 3, 30]); RUFORT.dorf.will.push(['fisch', 3, 18]);
Object.assign(TIERE, { rabe: { sx: 0.07, hoch: 0.2 }, geier: { sx: 0.1, hoch: 0.3 } });
Object.assign(WILD, { rabe: { name: 'Rabe', tun: ' rupfen', hp: 9, lauf: 9, sinn: 10, beute: { rabenfeder: 2 } }, geier: { name: 'Geier', tun: ' rupfen', hp: 40, lauf: 9, sinn: 15, beute: { geierfeder: 2 } } });

/* ---------- Kopfschmuck in drei Stufen ---------- */
const SCHMUCK = [
  { id: 'schmuck1', name: 'Federband', kosten: { rabenfeder: 4, leder: 1 }, ruf: 8, text: 'Drei Rabenfedern am Stirnband. Im Dorf am Adlerfels sieht man, dass du dein Land kennst.' },
  { id: 'schmuck2', name: 'Federkranz', kosten: { rabenfeder: 6, geierfeder: 4, leder: 1 }, ruf: 12, vor: 'schmuck1', text: 'Ein Kranz aus Raben- und Geierfedern. Jede Feder steht für einen Weg, den du gegangen bist.' },
  { id: 'schmuck3', name: 'Große Federhaube', kosten: { rabenfeder: 8, geierfeder: 6, adlerfeder: 3, leder: 2 }, ruf: 20, vor: 'schmuck2', text: 'Die Haube der Angesehenen. Was du für das Dorf tust, zählt damit anderthalbmal. Adlerfedern liegen oben auf den Bergen.' }
];
REZEPTE.push(...SCHMUCK.map(s => ({ id: s.id, name: s.name, seite: 'indianer', text: s.text, kosten: s.kosten, up: 1, wenn: () => G.art !== 'netz' && (!s.vor || P1.up[s.vor]), gibt: () => { RUF.plus('dorf', s.ruf); RUF.plus('dorn', Math.round(s.ruf / 2)); UI.gross(s.name, 'Dein Ansehen bei den Stämmen steigt'); Ton.play('erfolg'); } })),
  { id: 'fischessen', name: 'Gegrillter Fisch', text: 'Heilt 60 Gesundheit. Ohne Verband geht das auch mit Q. Rohen Fisch an einem Lagerfeuer grillen.', kosten: { bratfisch: 1 }, gibt: () => FISCH.iss(true), voll: () => P1.hp >= P1.maxHp });

/* ---------- Ein Vogel ---------- */
class Flatter extends Tier {
  constructor(art, x, z, H) { super(art, x, z); this.H = H; this.vel = V3(); this.i = H.da.length; this.warte = rand(0.6); this.t = rand(1, 5); this.luft = art === 'geier'; if (this.luft) { const Z = this.kreis(0); this.pos.copy(Z); } else this.platz(); this.r = 0.2; }
  /* Sitzplatz in der Runde, auch auf Dächern und Felsen */
  platz() { const H = this.H, P = H.platz, a = this.i * 2.4 + rand(0.8), r = this.art === 'geier' ? 1.3 + this.i * 0.25 : P.aas ? 0.9 + this.i * 0.3 : 0.8 + Math.sqrt(this.i) * 1.7, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; this.sitz = V3(x, Math.max(WASSER, W.boden(x, z, 99)), z); if (!this.luft) this.pos.copy(this.sitz); }
  kreis(dt) { const H = this.H, g = this.art === 'geier', R = g ? 15 + this.i * 5.5 : 8 + this.i * 2, w = (this.w = (this.w ?? this.i * 2.1) + dt * (g ? 0.36 : 0.62)), x = H.mitte[0] + Math.cos(w) * R, z = H.mitte[1] + Math.sin(w) * R; return V3(x, Math.max(W.hoehe(x, z), W.hoehe(H.mitte[0], H.mitte[1])) + (g ? 23 + this.i * 3.5 : 9 + this.i * 1.4) + Math.sin(w * 2.3) * 1.2, z); }
  flieh() { if (!this.tot) VOEGEL.auf(this.H, this); }
  schaden(d) {
    this.hp -= d; Ton.play('treffer', this.pos); if (this.hp > 0 || this.tot) return this.flieh(); this.tot = true; this.tZeit = 0; this.v = 0; const H = this.H; H.tot[this.art] = (H.tot[this.art] || 0) + 1; H.ruhe = G.t; VOEGEL.auf(H, this); if (this.luft) this.vel.multiplyScalar(0.6); else this.vel.set(0, 1.5, 0);
    if (this.art === 'rabe' && this.fern < 90 && RUF.gilt()) { RUF.plus('dorf', -1, true); TIERLEBEN.sag('rabe', 'Im Dorf am Adlerfels achtet man Raben. Ihre Federn liegen auch so am Boden'); }
  }
  pose(dt) {
    const m = this.modell; if (!this.H) return; m.root.position.copy(this.pos); m.root.rotation.y = this.yaw; if (this.fern > 75 && !this.tot && (this.takt = !this.takt)) return; if (this.tot) { m.pose(dt, { sturz: false, schlag: this.amBoden ? 0 : 0.25 }); this.roll = this.amBoden ? damp(this.roll || 0, 2.9, 9, dt) : (this.roll || 0) + dt * 7; m.leib.rotation.z = this.roll; m.leib.position.y = this.amBoden ? 0.05 * m.F.dick : 0; return; }
    const fl = this.luft, steigt = this.vel.y; m.pose(dt, { sitz: !fl, schlag: !fl ? 0 : this.art === 'geier' ? clamp(steigt * 0.45 - 0.1, 0, 1) : clamp(0.35 + steigt * 0.3, 0.15, 1), quer: this.quer || 0, nick: fl ? clamp(steigt * 0.1, -0.5, 0.4) : 0 });
    if (!fl) { /* picken: der Leib kippt vor, die Beine bleiben stehen */ this.pk = damp(this.pk || 0, this.pickt ? 0.62 + 0.38 * Math.sin(G.t * 9 + this.i) : 0, 10, dt); const k = this.pk * 1.35, h = Math.abs(Math.sin(this.v * G.t * 6)) * Math.min(1, this.v) * 0.07; m.leib.rotation.x -= k; m.bein.rotation.x = -m.leib.rotation.x; m.kopf.rotation.x += k * 0.35; m.leib.position.y += h; } }
  update(dt) {
    const H = this.H; if (this.weg || !H.da) { this.weg = true; return; } const d = (this.fern = this.pos.distanceTo(P1.pos)); this.modell.root.visible = d < (this.art === 'geier' ? 260 : TOUCH.an ? 80 : 130);
    if (this.tot) { this.tZeit += dt; const b = Math.max(WASSER - 0.05, W.boden(this.pos.x, this.pos.z, this.pos.y + 0.3)); if (!this.amBoden) { this.vel.y -= 11 * dt; this.pos.addScaledVector(this.vel, dt); if (this.pos.y <= b) { this.pos.y = b; this.amBoden = true; Ton.play('haut', this.pos); } } this.pose(dt); if (this.leer || this.tZeit > 150) this.weg = true; return; }
    const oben = H.auf > 0; if (oben && !this.luft && (this.warte -= dt) < 0) { this.luft = true; this.vel.set(rand(-1.5, 1.5), 3.2, rand(-1.5, 1.5)); }
    if (this.luft) {
      const Z = oben ? this.kreis(dt) : this.sitz.clone(), r = Z.clone().sub(this.pos), e = r.length(), nah = !oben && e < 7; if (!oben && e < 0.3) { this.luft = false; this.pos.copy(this.sitz); this.vel.set(0, 0, 0); this.warte = rand(0.7); this.t = rand(1, 4); this.quer = 0; } else {
        if (!oben && Math.hypot(r.x, r.z) > 5) r.y = Math.max(r.y, -Math.hypot(r.x, r.z) * 0.9); const v = nah ? Math.max(1.4, e * 1.3) : this.d.lauf * (oben ? 0.95 : 1); this.vel.lerp(r.normalize().multiplyScalar(v), 1 - Math.exp(-(nah ? 5 : 1.5) * dt)); this.pos.addScaledVector(this.vel, dt); if (!nah) this.pos.y = Math.max(this.pos.y, W.hoehe(this.pos.x, this.pos.z) + 0.3); const a = this.yaw; if (Math.hypot(this.vel.x, this.vel.z) > 0.4) this.yaw = dampAngle(this.yaw, Math.atan2(-this.vel.x, -this.vel.z), 4, dt); this.quer = damp(this.quer || 0, clamp(wrapAngle(this.yaw - a) / Math.max(dt, 1e-3) * 0.55, -0.7, 0.7), 3, dt); }
    } else {
      const aas = H.platz.aas; this.t -= dt; if (this.t < 0) { this.pickt = Math.random() < (aas ? 0.85 : 0.5); this.t = rand(1.2, 4); if (!aas && Math.random() < 0.4) { const a = rand(6.28), x = this.sitz.x + Math.cos(a) * 1.1, z = this.sitz.z + Math.sin(a) * 1.1, y = W.boden(x, z, this.pos.y + 0.3); if (Math.abs(y - this.pos.y) < 0.2 && y > WASSER) { this.huepf = [x, z]; this.pickt = false; } } }
      if (this.huepf) { const [x, z] = this.huepf, e = dist2d(x, z, this.pos.x, this.pos.z); this.v = 0.9; if (e < 0.08) this.huepf = null; else { this.yaw = dampAngle(this.yaw, Math.atan2(-(x - this.pos.x), -(z - this.pos.z)), 9, dt); const s = Math.min(e, 0.9 * dt); this.pos.x += ((x - this.pos.x) / e) * s; this.pos.z += ((z - this.pos.z) / e) * s; this.pos.y = Math.max(WASSER, W.boden(this.pos.x, this.pos.z, this.pos.y + 0.3)); } } else { this.v = 0; if (aas) this.yaw = dampAngle(this.yaw, Math.atan2(-(aas.pos.x - this.pos.x), -(aas.pos.z - this.pos.z)), 5, dt); }
    }
    this.pose(dt);
  }
}
{ const alt = Vierbeiner; Vierbeiner = function (art, fi, sattel) { if (art !== 'rabe' && art !== 'geier') return new alt(art, fi, sattel); const m = new Vogel(art), k = m.F.dick; m.S = { zv: -0.16 * k, zh: 0.14 * k, leib: [0, 0, 0, [0, 0, 0, 0.1 * k, art === 'geier' ? 0.3 : 0.19]], kopf: [0, 0, [0, 0, 0, 0, 0.05 * k], [0, 0, -0.05 * k]] }; return m; }; }

HERDEN.push(
  { kind: 'raben', welt: 'tal', ort: [-150, 172], r: 12, L: { rabe: 5 } }, { kind: 'raben', welt: 'tal', ort: [-246, -62], r: 13, L: { rabe: 5 } }, { kind: 'raben', welt: 'tal', ort: [62, 62], r: 14, L: { rabe: 4 } }, { kind: 'raben', welt: 'tal', ort: [-92, -214], r: 14, L: { rabe: 5 } }, { kind: 'raben', welt: 'tal', ort: [212, 178], r: 14, L: { rabe: 4 } },
  { kind: 'geier', welt: 'tal', ort: [104, -168], r: 16, L: { geier: 3 } }, { kind: 'geier', welt: 'tal', ort: [-300, 110], r: 16, L: { geier: 3 } }, { kind: 'geier', welt: 'tal', ort: [250, -10], r: 16, L: { geier: 2 } },
  { kind: 'raben', welt: 'kueste', ort: [-226, -84], r: 12, L: { rabe: 5 } }
);
for (const H of HERDEN) if (H.kind === 'raben' || H.kind === 'geier') H.wer = Flatter;

/* ---------- Schwärme und Federn ---------- */
const _federGeo = {};
function federNetz(art) {
  if (!_federGeo[art]) { const b = new Batch(), [A, B_, l] = { rabenfeder: [0x15161d, 0x0b0b10, 0.3], geierfeder: [0x5a4432, 0x2e2119, 0.4], adlerfeder: [0xefe8da, 0x2a1d15, 0.42] }[art], f = (y0, y1, w0, w1, c) => b.add(loft([[0, 0.012, -y0 * l, w0, 0.002], [0, 0.02, -((y0 + y1) / 2) * l, (w0 + w1) / 2 + 0.005, 0.0025], [0, 0.03 * y1 + 0.006, -y1 * l, w1, 0.0018]], 8), c); f(0.14, 0.72, 0.014, 0.032, A); f(0.72, 1, 0.032, 0.003, B_); b.add(loft([[0, 0.01, 0, 0.003, 0.003], [0, 0.026, -l * 0.5, 0.003, 0.004], [0, 0.036, -l * 0.95, 0.001, 0.002]], 6), 0xd8ccb0); _federGeo[art] = b.geometry(); }
  const m = new THREE.Mesh(_federGeo[art], M.mensch); m.castShadow = true; m.scale.setScalar(1.3); return m;
}
const VOEGEL = {
  F: [], t: 0, zeigt: -1,
  /* alle fliegen auf. wer = der erste, der etwas bemerkt */
  auf(H, wer) { if (!(H.auf > 0)) { if (wer) { if (wer.art === 'rabe' || Math.random() < 0.4) Ton.play('kraechz', wer.pos); if (!wer.luft && Math.random() < 0.35 && this.F.filter(f => f.H === H).length < 4) this.feder(wer.art === 'rabe' ? 'rabenfeder' : 'geierfeder', wer.pos.x + rand(-0.4, 0.4), wer.pos.z + rand(-0.4, 0.4), H); } H.mitte = [H.platz.x, H.platz.z]; } H.auf = Math.max(H.auf || 0, rand(16, 26)); },
  feder(art, x, z, H, horst = -1) { const y = W.boden(x, z, horst < 0 ? W.hoehe(x, z) + 0.4 : 99); if (y < WASSER + 0.05) return; const m = federNetz(art); m.position.set(x, y + 0.01, z); m.rotation.y = rand(6.28); W.scene.add(m); this.F.push({ art, pos: V3(x, y, z), m, H, horst, welt: WELT.ort }); },
  nimmWeg(f) { f.weg = true; f.m.visible = false; if (f.m.parent) f.m.parent.remove(f.m); this.F = this.F.filter(q => q !== f); },
  neu() { FISCH.weg(); for (const f of [...this.F]) this.nimmWeg(f); for (const H of HERDEN) if (H.wer) { H.auf = 0; H.platz = null; H.fz = 0; } this.t = 0; },
  /* Aas in der Nähe: totes Wild oder gefallene Banditen */
  aas: (H, R) => [...G.tiere, ...G.gegner].filter(t => t.tot && !t.leer && !t.weg && !(t instanceof Flatter) && t.art !== 'hai' && W.hoehe(t.pos.x, t.pos.z) > WASSER && dist2d(t.pos.x, t.pos.z, H.ort[0], H.ort[1]) < R).sort((a, b) => dist2d(a.pos.x, a.pos.z, H.ort[0], H.ort[1]) - dist2d(b.pos.x, b.pos.z, H.ort[0], H.ort[1]))[0] || null,
  suchPlatz(H) { const a = this.aas(H, H.kind === 'geier' ? 120 : 60); if (a) { H.platz = { x: a.pos.x, z: a.pos.z, aas: a }; return true; } if (H.kind === 'geier') { H.platz = { x: H.ort[0], z: H.ort[1] }; return false; } const p = freiePos(H.ort[0], H.ort[1], H.r); H.platz = { x: p.x, z: p.z }; return true; },
  vorher(H) { this.suchPlatz(H); H.mitte = [H.platz.x, H.platz.z]; H.auf = H.kind === 'geier' ? rand(8, 14) : 0; /* verlorene Federn unter den Ruheplätzen */ if (!(G.t - (H.fz || -1e9) < 300) || !H.fz) { H.fz = G.t + 0.01; const art = H.kind === 'geier' ? 'geierfeder' : 'rabenfeder', da = this.F.filter(f => f.H === H).length; for (let i = da; i < 3; i++) { const p = freiePos(H.ort[0], H.ort[1], H.r * 0.7); this.feder(art, p.x, p.z, H); } } },
  update(dt) {
    for (const H of HERDEN) { if (!H.wer || !H.da || H.welt !== WELT.ort) continue; const L = H.da.filter(t => !t.tot); if (!L.length) continue; const p = P1.pos, geier = H.kind === 'geier', oben = H.auf > 0, leise = (P1.duck ? 0.45 : 1) * (P1.up.stiefel ? 0.75 : 1) * (P1.tempo > 4.5 || P1.pferd ? 1.5 : 1);
      if (oben) { H.auf -= dt; /* Geier kreisen über ihrer Beute und warten, bis der Mensch fort ist */ if (geier && !(H.sucht > G.t)) { H.sucht = G.t + 2; this.suchPlatz(H); } if (geier || H.auf < 4) { const k = 1 - Math.exp(-0.35 * dt); H.mitte[0] += (H.platz.x - H.mitte[0]) * k; H.mitte[1] += (H.platz.z - H.mitte[1]) * k; } if (H.auf <= 0) { const ok = this.suchPlatz(H), frei = dist2d(p.x, p.z, H.platz.x, H.platz.z) > (geier ? 20 : 15); if (ok && frei) { H.auf = 0; for (const t of L) t.platz(); } else H.auf = geier ? 5 : 4; } }
      else { const nah = P1.hp > 0 && L.find(t => t.pos.distanceTo(p) < t.d.sinn * leise); if (nah) this.auf(H, nah); else if (H.platz.aas && (H.platz.aas.weg || H.platz.aas.leer)) this.auf(H, null); else if (!geier && (H.ruft = (H.ruft ?? 9) - dt) < 0) { H.ruft = rand(9, 30); Ton.play('kraechz', L[0].pos); } } }
    if ((this.t -= dt) > 0) return; this.t = 0.5; /* Adlerfedern oben auf den Bergen, jede nur einmal */
    if (!WELT.fern) BERGE.forEach((B, i) => { const da = this.F.find(f => f.horst === i), hat = (P1.stat.horst | 0) & (1 << i); if (da && hat) this.nimmWeg(da); if (!da && !hat && B.ausP && dist2d(P1.pos.x, P1.pos.z, B.ausP.x, B.ausP.z) < 120) this.feder('adlerfeder', B.ausP.x + 1.5, B.ausP.z + 1.2, null, i); });
    for (const f of this.F) f.m.visible = f.welt === WELT.ort && f.pos.distanceTo(P1.pos) < 60; this.schmuck();
  },
  aktion(add) { for (const f of this.F) if (f.welt === WELT.ort) add(f.pos, 1.9, DING[f.art][0].slice(0, -1) + ' aufheben', () => { this.nimmWeg(f); P1.gib(f.art, 1); if (f.horst >= 0) { P1.stat.horst = (P1.stat.horst | 0) | (1 << f.horst); Mission.speichern(); } UI.meldung('+1 ' + DING[f.art][0].slice(0, -1)); Ton.play('haut'); if (OPT.seite === 'indianer') TIERLEBEN.sag('feder', 'Aus Federn entsteht ein Kopfschmuck: unter Handwerk (Tab)'); }); },
  /* Stufe des Kopfschmucks, 0 = keiner. Die Figur wird neu eingekleidet, sobald sie sich ändert */
  stufe: () => (OPT.seite !== 'indianer' || G.art === 'netz' || AUSSEHEN.werte('indianer').schmuck ? 0 : P1.up.schmuck3 ? 3 : P1.up.schmuck2 ? 2 : P1.up.schmuck1 ? 1 : 0),
  schmuck() { if (OPT.seite !== 'indianer' || !P1.figuren.falke) return; const s = this.stufe(); if (s === (this.zeigt < 0 ? 0 : this.zeigt)) return; AUSSEHEN.anwenden('falke'); }
};
{ const neu = TIERLEBEN.neu, up = TIERLEBEN.update; TIERLEBEN.neu = function () { neu.call(this); VOEGEL.neu(); }; TIERLEBEN.update = function (dt) { up.call(this, dt); if (this.gilt()) VOEGEL.update(dt); else if ((VOEGEL.t -= dt) < 0) { VOEGEL.t = 0.5; VOEGEL.schmuck(); /* in der Runde und im Überlebensmodus ohne */ } }; }

/* ---------- Fisch am Feuer ---------- */
const FISCH = {
  G: null,
  fang() { P1.gib('fisch', 1); UI.meldung('+1 Fisch'); Ton.play('haut'); TIERLEBEN.sag('fisch', 'An einem Lagerfeuer gegrillt heilt Fisch und bringt im Laden mehr'); },
  netz(farbe, gar) { const b = new Batch(); for (let i = 0; i < 4; i++) { const a = i * 0.5 - 0.75, x = Math.sin(a) * 0.62, z = Math.cos(a) * 0.62, ry = a, m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), k = new THREE.Matrix4().makeRotationX(-0.45), f = m.clone().multiply(k); b.addGeo(new THREE.CylinderGeometry(0.007, 0.01, 0.78, 6), f.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.36, 0)), 0x5a4028); b.addGeo(loft([[0, 0.36, 0, 0.008, 0.016], [0, 0.42, 0, 0.019, 0.045], [0, 0.5, 0, 0.024, 0.062], [0, 0.57, 0, 0.021, 0.05], [0, 0.63, 0, 0.007, 0.014]], 12, UPV), f, farbe); for (const s of [-1, 1]) { b.addGeo(new THREE.SphereGeometry(0.006, 8, 6), f.clone().multiply(new THREE.Matrix4().makeTranslation(s * 0.017, 0.597, 0.008)), 0x15120e); if (gar) for (let j = 0; j < 3; j++) b.addGeo(new THREE.BoxGeometry(0.004, 0.006, 0.07), f.clone().multiply(new THREE.Matrix4().makeRotationX(0.5).setPosition(s * 0.0225, 0.45 + j * 0.04, 0)), 0x3a1e0c); } b.addGeo(loft([[0, 0.37, 0, 0.005, 0.02], [0, 0.32, 0, 0.004, 0.055]], 8, UPV), f, farbe); } const q = new THREE.Mesh(b.geometry(), M.mensch); q.castShadow = true; return q; },
  aktion(add) {
    const g = this.G; if (g && g.fertig) add(g.pos, 2.6, `Gegrillten Fisch nehmen (${Math.min(g.n, P1.inv.fisch || 0)})`, () => { const n = Math.min(g.n, P1.inv.fisch || 0); P1.inv.fisch -= n; this.weg(); if (n) { P1.gib('bratfisch', n); UI.meldung(`+${n} gegrillter Fisch`); Ton.play('haut'); } });
    else if (!g && P1.inv.fisch > 0) for (const r of W.rast) add(r, 2.4, `Fisch grillen (${Math.min(4, P1.inv.fisch)})`, () => { const q = new THREE.Group(), roh = this.netz(0x9ab0a8), gar = this.netz(0xa8682c, true); gar.visible = false; q.add(roh, gar); q.position.copy(r); q.rotation.y = Math.atan2(P1.pos.x - r.x, P1.pos.z - r.z); W.scene.add(q); this.G = { pos: r.clone(), m: q, roh, gar, t: 0, n: Math.min(4, P1.inv.fisch), welt: WELT.ort }; Ton.play('zisch', r); });
  },
  weg() { const g = this.G; if (!g) return; g.m.visible = false; if (g.m.parent) g.m.parent.remove(g.m); for (const q of [g.roh, g.gar]) q.geometry.dispose(); this.G = null; },
  /* der Fisch bleibt im Beutel, bis er vom Feuer genommen ist: So geht nichts verloren */
  update(dt) { const g = this.G; if (!g) return; if (g.welt !== WELT.ort || g.pos.distanceTo(P1.pos) > 70 || !(P1.inv.fisch > 0)) return this.weg(); g.t += dt; if (!g.fertig && g.t > 6) { g.fertig = true; g.roh.visible = false; g.gar.visible = true; Ton.play('zisch', g.pos); } },
  iss(bezahlt) { if (!bezahlt) { if (!(P1.inv.bratfisch > 0)) return false; P1.inv.bratfisch--; } P1.hp = Math.min(P1.maxHp, P1.hp + 60); Ton.play('heil'); UI.meldung('Gegrillter Fisch: +60 Gesundheit'); return true; }
};
