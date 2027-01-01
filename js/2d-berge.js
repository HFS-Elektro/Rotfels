'use strict';
/* Drei Berge, auf die man hinaufkommt: Pfad ins Gelände geformt (BERG.form, wie GLEIS.form), oben ein Aussichtspunkt und der Eingang einer Mine.
   Das Innere der Minen steht in 6f-minen.js. weg = Stützpunkte [x, z, Höhe], höchstens 0,37 m Steigung je Meter, damit Pferde hinaufkommen.
   Der Berg im Nordosten (x 260, z -130) hat absichtlich keinen Weg: Dort steht ein geheimes Portal. */
const BERGE = [
  { k: 'silber', name: 'Silberkamm', weg: [[-204, -96, 2.6], [-200, -112, 4.5], [-199, -130, 9.5], [-199, -150, 15], [-197, -166, 19.5], [-189, -172, 21.5], [-184, -160, 24], [-182, -146, 27.5], [-179, -133, 31], [-170, -127, 33.5], [-163, -138, 35]], aus: [-148, -174, 37.3], mine: [-168, -164, 34.3, -Math.PI / 2] },
  { k: 'adler', name: 'Adlerhöhe', weg: [[-149, 192, 6.3], [-145, 210, 10.5], [-144, 230, 16.5], [-148, 245, 21.3], [-154, 257, 25.5], [-153, 268, 29], [-144, 272, 32.2], [-134, 267, 35.6], [-125, 259, 38]], aus: [-119, 219, 40.6], mine: [-101, 248, 39, -Math.PI / 2] },
  { k: 'donner', name: 'Donnerkuppe', weg: [[115, -24, 4.2], [128, -23, 7.5], [140, -20, 11.5], [149, -16, 15], [156, -9, 18.5], [162, 2, 21.6], [169, -6, 25], [171, -17, 28.6], [172, -26, 31.8], [177, -32, 34.3], [181, -27, 36]], aus: [178, -21, 37], mine: [146, 0, 20.3, Math.PI] }
];
const BERG = {
  da: [],
  /* nächster Punkt auf einem Weg: Abstand und Höhe dort */
  weg(x, z) {
    let b = 1e9, h = 0; for (const B of BERGE) for (let i = 1; i < B.weg.length; i++) {
      const [ax, az, ah] = B.weg[i - 1], [bx, bz, bh] = B.weg[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < b) { b = d; h = lerp(ah, bh, t); }
    } return { d: b, h };
  },
  /* Gelände: Pfad und die beiden ebenen Plätze */
  form(x, z, h) {
    if (!this.nahe(x, z)) return h; for (const B of BERGE) for (const [p, r] of [[B.aus, 4.5], [B.mine, 7.5]]) h = lerp(p[2], h, smooth(r, r + 5, dist2d(x, z, p[0], p[1])));
    const w = this.weg(x, z); return lerp(w.h, h, smooth(3, 8, w.d));
  },
  nahe: (x, z) => BERGE.some(B => dist2d(x, z, B.aus[0], B.aus[1]) < 110),
  /* frei von Pflanzen */
  nah(x, z, r) { return this.nahe(x, z) && (this.weg(x, z).d < 3.4 + r || BERGE.some(B => dist2d(x, z, B.aus[0], B.aus[1]) < 4.5 + r || dist2d(x, z, B.mine[0], B.mine[1]) < 7.5 + r)); },
  /* wie ausgetreten ist der Boden, 0..1 (Farbe und Gras) */
  pfad(x, z) { return this.nahe(x, z) ? Math.max(1 - smooth(1.6, 4.5, this.weg(x, z).d), ...BERGE.map(B => 0.8 * (1 - smooth(2, 7, Math.min(dist2d(x, z, B.aus[0], B.aus[1]), dist2d(x, z, B.mine[0], B.mine[1])))))) : 0; },
  baue() {
    for (const B of BERGE) {
      /* Pfosten mit Seil an der Talseite, Wegweiser unten */
      const r = seeded(B.k.length * 91), [x0, z0] = B.weg[0], o = new Ort(x0, z0), st = stangeBau(o), [x1, z1] = B.weg[1], l0 = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l0, uz = (z1 - z0) / l0; o.at(0, 0, 0); let alt = null;
      for (let i = 1; i < B.weg.length; i++) { const [ax, az] = B.weg[i - 1], [bx, bz] = B.weg[i], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l; for (let q = 2; q < l; q += 5.5) { const x = ax + (bx - ax) * q / l, z = az + (bz - az) * q / l, s = W.hoehe(x + nx * 7, z + nz * 7) < W.hoehe(x - nx * 7, z - nz * 7) ? 1 : -1, px = x + nx * 2.9 * s, pz = z + nz * 2.9 * s; if (W.hoehe(x + nx * 7 * s, z + nz * 7 * s) > W.hoehe(x, z) - 1.5) { alt = null; continue; } const y = W.hoehe(px, pz) - o.o.y, p = [px - x0, y, pz - z0]; st(p[0], y - 0.4, p[2], p[0], y + 0.95, p[2], 0.055); if (alt && Math.hypot(alt[0] - p[0], alt[2] - p[2]) < 7.5) st(alt[0], alt[1] + 0.82, alt[2], p[0], y + 0.82, p[2], 0.016, 0xb8a078); alt = p; } }
      o.at(uz * 3.6, -ux * 3.6, Math.round(Math.atan2(-ux, -uz) / (Math.PI / 2)) * Math.PI / 2); o.box('wood', 0.14, 2.2, 0.14, 0x6a4e36, 0, 1.1, -0.12); o.schild(B.name.toUpperCase(), 2, 0.42, 0, 1.9, 0); o.fertig();
      /* Aussichtspunkt: Steinkreis mit Fahne und Bank */
      const [vx, vz] = B.aus, a = new Ort(vx, vz); for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283 + 0.35; if (i !== 4) a.geo('rock', steinGeo(i, 1), pick([0xb07a58, 0xa5664a]), Math.cos(w) * 3.2, 0.12, Math.sin(w) * 3.2, 0, i, 0, 0.34 + r() * 0.2); }
      a.box('wood', 0.1, 4.2, 0.1, 0x7a5c40, 0, 2.1, 0).box('cloth', 1.25, 0.7, 0.02, B.k === 'adler' ? 0x2a5f78 : 0xa8341f, 0.67, 3.75, 0).box('wood', 1.7, 0.1, 0.42, 0x8a6a48, 0, 0.48, 1.7).box('wood', 0.12, 0.45, 0.36, 0x6a4e36, -0.65, 0.22, 1.7).box('wood', 0.12, 0.45, 0.36, 0x6a4e36, 0.65, 0.22, 1.7); a.col(0.2, 4, 0.2, 0, 2, 0); a.fertig(); B.ausP = V3(vx, W.hoehe(vx, vz), vz);
      /* Mineneingang: Felsen um eine dunkle Öffnung, Vorderseite örtlich nach +z */
      const [mx, mz, , rot] = B.mine, m = new Ort(mx, mz); m.at(0, 0, rot);
      for (const s of [-1, 1]) { m.box('rock', 3, 3.8, 5, 0x8f5a42, s * 3.2, 1.2, -2.2, { solid: true, cm: 'stein' }); for (let i = 0; i < 5; i++) m.geo('rock', steinGeo(i + 3, 2), pick([0xa5664a, 0xb07a58, 0x94604a]), s * (3.1 + (i % 2) * 1.3), 0.6 + (i % 3) * 1.3, 0.2 - i * 1.1, i, i * 2, 0, 1.9 + (i % 2) * 0.5); m.box('wood', 0.3, 3, 0.3, 0x7a5c40, s * 1.5, 1.5, 0.35); }
      m.box('rock', 3.6, 1.3, 4.6, 0x7a4c3a, 0, 3.75, -2.2, { solid: true, cm: 'stein' }).box('rock', 4, 4, 0.4, 0x0c0806, 0, 1.5, -2.6, { solid: true, cm: 'stein' }).box('wood', 3.7, 0.34, 0.34, 0x7a5c40, 0, 3.1, 0.35); for (let i = 0; i < 5; i++) m.geo('rock', steinGeo(i, 2), pick([0xa5664a, 0xb07a58]), (i % 3 - 1) * 2, 4.3 + (i % 2) * 0.5, -0.4 - i * 0.8, i, i, 0, 1.9);
      for (const s of [-0.45, 0.45]) m.box('metal', 0.06, 0.08, 7, 0x6a5a50, s, 0.05, 1.4); for (let i = 0; i < 9; i++) m.box('wood', 1.4, 0.07, 0.18, 0x6a5038, 0, 0.02, -1.8 + i * 0.8); m.box('wood', 0.9, 0.6, 1.2, 0x6a5a50, 2.9, 0.3, 2.6, { solid: true }); W.feuer.push(m.welt(-2.2, 0.25, 2.2)); m.geo('wood', new THREE.CylinderGeometry(0.3, 0.24, 0.3, 10), 0x3a2a20, -2.2, 0.15, 2.2); m.fertig(); B.tor = m.welt(0, 0, 0.9); B.davor = m.welt(0, 0, 3.4); B.davor.y = W.hoehe(B.davor.x, B.davor.z); B.tor.y = W.hoehe(B.tor.x, B.tor.z);
    }
  },
  /* gemerkt wird als Bitmaske in P1.stat.aus */
  kennt: i => !!((P1.stat.aus | 0) & (1 << i)),
  aktion(add) {
    BERGE.forEach((B, i) => add(B.ausP, 3.4, 'Die Aussicht genießen', () => {
      let n = 0; for (const g of G.gegner) if (!g.tot && dist2d(g.pos.x, g.pos.z, B.ausP.x, B.ausP.z) < 260) { g.markiert = true; n++; } Ton.play('pfiff');
      if (G.art !== 'netz' && !this.kennt(i)) { P1.stat.aus = (P1.stat.aus | 0) | (1 << i); P1.geld += 20; P1.punkt(); UI.gross(B.name, 'Mine und Truhen ringsum stehen jetzt auf der Karte · +20 $'); Mission.speichern(); } else UI.meldung(n ? `Von hier oben siehst du alles: ${n} ${n === 1 ? 'Bandit' : 'Banditen'} markiert` : 'Weit und breit keine Banditen');
    }, 0.8));
  },
  karte(P, s) { if (G.art === 'netz') return; BERGE.forEach((B, i) => { if (!this.kennt(i)) return; P(B.tor, '#8a6ad0', s); for (const t of W.truhen) if (!t.offen && dist2d(t.pos.x, t.pos.z, B.ausP.x, B.ausP.z) < 200) P(t.pos, '#d8b04a', s * 0.7); }); },
  namen() { return BERGE.filter((B, i) => G.art !== 'netz' && this.kennt(i)).map(B => ({ name: B.name, x: B.aus[0], z: B.aus[1] })); }
};
