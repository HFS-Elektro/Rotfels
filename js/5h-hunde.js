'use strict';
/* Hundeführer: Banditen mit abgerichtetem Kojoten oder Wolf, nur in der Geschichte und erst, wenn der Spieler selbst ein Tier gezähmt hat.
   Das Tier (Hetzer) steht in G.tiere, hat dort art 'wolf' und das Feld herr = sein Führer. Es wittert rundum, greift mit dem Führer an,
   lässt sich mit einem Köder ablenken und läuft weg, wenn der Führer fällt. Gelbes Halstuch, das eigene Tier trägt ein rotes. */
const HUND = {
  ART: { kojote: { name: 'Kojote', modell: 'wolf', hp: 75, dmg: 11, lauf: 8.6, nase: 15 }, wolf: { name: 'Wolf', modell: 'grauwolf', hp: 130, dmg: 17, lauf: 9.4, nase: 19 } },
  LAGER: 0.7, TRUPP: 0.35, sagt: {}, geo: null,
  /* welche Tiere die Banditen haben: das erste gezähmte bringt Kojoten, das zweite dazu Wölfe */
  arten() { if (!STUFE.gilt()) return []; const z = P1.zahm || {}, L = []; if (z.kojote || z.falke || z.wolf || z.adler) L.push('kojote'); if (z.wolf || z.adler) L.push('wolf'); return L; },
  /* höchstens einer je Trupp oder Lager bekommt ein Tier */
  dazu(L, chance) {
    const A = this.arten(); if (!A.length || Math.random() > chance) return null; const K = L.filter(g => !g.tot && !g.pferd && !g.fest && !g.boss && ['revolver', 'gewehr', 'flinte'].includes(g.typ) && !['kopf', 'fort', 'welle', 'test'].includes(g.gruppe)); if (L.length < 2 || !K.length) return null;
    return new Hetzer(A.length > 1 && Math.random() < 0.6 ? 'wolf' : 'kojote', pick(K));
  },
  tuch() { const m = tuch(); if (!this.geo) { this.geo = m.geometry.clone(); const c = this.geo.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 0.8, 0.5, 0.03); } m.geometry = this.geo; return m; }
};
class Hetzer extends Tier {
  constructor(art, herr) {
    const q = freiePos(herr.pos.x, herr.pos.z, 2.5); super('wolf', q.x, q.z); const A = HUND.ART[art]; this.hetz = art; this.herr = herr; this.d = { ...WILD.wolf, name: A.name, lauf: A.lauf }; this.hp = A.hp * STUFE.zaeh(); this.witter = 0; this.seite = Math.random() < 0.5 ? 1 : -1;
    if (A.modell !== 'wolf') { W.scene.remove(this.modell.root); this.modell = new Vierbeiner(A.modell); W.scene.add(this.modell.root); } this.modell.tuch = HUND.tuch(); this.modell.leib.add(this.modell.tuch); this.yaw = herr.yaw; this.pose(0.016);
  }
  pose(dt) { super.pose(dt); BEGL.tuchSitz(this.modell); }
  schaden(d, dir, o = {}) {
    if (this.tot) return; const h = this.herr; if (o.leise && this.zust === 'ruhe') d *= 3; super.schaden(d, dir, o); if (h.tot || h.zust === 'kampf') { if (!this.tot && h.tot) this.zust = 'flucht'; return; }
    if (!this.tot) return h.alarm(P1.pos); if (h.pos.distanceTo(this.pos) < 14) { h.zust = 'suche'; h.letzte = this.pos.clone(); h.wach = Math.max(h.wach, 0.6); h.t = 9; }
  }
  /* zu einem Punkt laufen, um Hindernisse herum; false = Wasser dazwischen */
  lauf(dt, x, z, v) { const q = FORT.lenk(this, x, z); if (q) [x, z] = q; const w = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)); if (v > 0 && this.nass(w, 1.6)) { this.v = 0; this.yaw = dampAngle(this.yaw, w, 7, dt); return false; } this.um = (this.um || 0) - dt; if (!this.geh(dt, this.um > 0 ? this.fw : w, v) && v > 0 && !(this.um > 0)) this.um = 0.6; return true; }
  update(dt) {
    const h = this.herr, p = P1, A = HUND.ART[this.hetz], d = this.pos.distanceTo(p.pos); this.modell.root.visible = d < 190; if (d > 240 || (h.weg && !h.tot)) { this.weg = true; return; }
    if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.leer || this.tZeit > 150) this.weg = true; return; }
    if (d < 45 && !HUND.sagt[this.hetz] && !h.tot && W.sicht(p.auge(), this.pos.clone().add(V3(0, 0.5, 0)))) { HUND.sagt[this.hetz] = true; UI.meldung(`Ein Bandit mit abgerichtetem ${this.hetz === 'wolf' ? 'Wolf' : 'Kojoten'}! Er wittert dich auch von hinten, ein Köder lenkt ihn ab`); }
    this.beiss = (this.beiss || 0) - dt; const k = !h.tot && G.wuerfe.find(w => w.art === 'koeder' && w.liegt && w.pos.distanceTo(this.pos) < 40);
    if (h.tot) { /* ohne Führer läuft er davon */
      if (!this.frei) { this.frei = true; this.zust = 'flucht'; this.fw = Math.atan2(this.pos.x - p.pos.x, this.pos.z - p.pos.z) + Math.PI; Ton.play('knurr', this.pos); if (d < 50) UI.meldung(`Ohne seinen Führer läuft der ${A.name} davon`); }
      this.geh(dt, this.fw, A.lauf); this.t = 1; this.fz = (this.fz || 0) + dt; if (d > 75 || (this.fz > 15 && d > 40) || this.fz > 40) this.weg = true;
    } else if (k && (this.kt = (this.kt || 0) + dt) < 14) { this.zust = 'ruhe'; this.witter = 0; const e = this.pos.distanceTo(k.pos); this.lauf(dt, k.pos.x, k.pos.z, e > 1.2 ? A.lauf * 0.8 : 0);
    } else if (h.zust === 'kampf' && p.hp > 0 && d < 75 && !p.getaucht && !(this.satt > 0)) {
      if (this.zust !== 'jagd') Ton.play('knurr', this.pos); this.zust = 'jagd'; const b = BEGL.da, gegen = b && b.z === this && b.tun === 'greift' && b.pos.distanceTo(this.pos) < 6, Z = gegen ? b.pos : p.pos, e = this.pos.distanceTo(Z);
      if (this.beiss > 0.45 && !gegen) { /* nach dem Biss kurz zur Seite */ const w = Math.atan2(this.pos.x - Z.x, this.pos.z - Z.z) + this.seite * 0.8; this.lauf(dt, Z.x + Math.sin(w) * 5, Z.z + Math.cos(w) * 5, A.lauf * 0.6); }
      else if (!this.lauf(dt, Z.x, Z.z, e > 1.5 ? A.lauf : 0)) { if ((this.amUfer = (this.amUfer || 0) + dt) > 7) { this.amUfer = 0; this.satt = 15; } }
      if (e < 2.1 && this.beiss <= 0 && !FORT.trennt(this.pos, Z)) { this.beiss = 1.5; this.seite *= -1; Ton.play('knurr', this.pos); gegen ? BEGL.verletzt(b, A.dmg) : p.schaden(A.dmg, this.pos); }
    } else {
      this.satt = (this.satt || 0) - dt; this.zust = 'ruhe'; const c = Math.cos(h.yaw), s = Math.sin(h.yaw), x = h.pos.x + c * 1.3 * this.seite + s * 0.8, z = h.pos.z - s * 1.3 * this.seite + c * 0.8, e = dist2d(x, z, this.pos.x, this.pos.z); this.an = e > (this.an ? 0.5 : 1.6); this.lauf(dt, x, z, this.an ? clamp(e * 1.5, 1.2, A.lauf) : 0);
      /* Witterung: rundum, auch ohne Sicht; Ducken, weiche Stiefel und Wasser helfen */
      const R = A.nase * (p.duck ? 0.5 : 1) * (p.up.stiefel ? 0.8 : 1) * (p.duck && p.koennen.leise ? 0.8 : 1) * (SEE.nass(p) ? 0.6 : 1); if (p.hp > 0 && !p.getaucht && !p.griff && !(h.wirr > 0) && h.zust !== 'kampf' && d < R) { const a = this.witter; this.witter += dt * (0.25 + 0.6 * (1 - d / R)); if (a < 0.4 && this.witter >= 0.4) { Ton.play('knurr', this.pos); if (h.zust === 'wache') { h.zust = 'suche'; h.letzte = p.pos.clone(); h.wach = Math.max(h.wach, 0.5); h.t = 7; } } if (this.witter >= 1) { this.witter = 0; h.alarm(p.pos); } } else this.witter = Math.max(0, this.witter - dt * 0.15);
    }
    this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); this.pose(dt);
  }
}
