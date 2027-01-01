'use strict';
/* Leitern an den Türmen: gebaut mit LEITER.bau (Lagertürme und Wasserturm in 2-welt.js, Wachturm in 6e-fort.js), klettern nur der Spieler.
   Eine Leiter hängt an einem Kasten ohne Wirkung (mat 'luft', weit unten) im Kollisionsraster: So findet W.near sie, und das Fort baut sie
   zusammen mit seinen anderen Kästen ab. P1.leiter ist gesetzt, solange der Spieler daran hängt, steig ersetzt dann in P1.update das Laufen. */
const LEITER = {
  TEMPO: 2.3, STUFE: 0.3, erklaert: false,
  /* x, z = Mitte der Sprossen in den Maßen des Orts, nx, nz = Richtung vom Turm weg (eine Achse), y1 = Höhe der Plattform über dem Ort */
  bau(o, x, z, nx, nz, y1, c = k => k) {
    const q = o.welt(x, 0, z), n = V3(nx, 0, nz).transformDirection(o.m), fuss = W.hoehe(q.x + n.x * 0.42, q.z + n.z * 0.42) - o.o.y, quer = Math.abs(nz) > 0.5, hoch = y1 + 0.95;
    for (const s of [-0.27, 0.27]) o.box('wood', 0.08, hoch - fuss + 0.3, 0.08, c(0x6a4e36), x + (quer ? s : 0), (hoch + fuss - 0.3) / 2, z + (quer ? 0 : s));
    for (let y = fuss + this.STUFE; y < y1 + 0.1; y += this.STUFE) o.box('wood', quer ? 0.52 : 0.05, 0.05, quer ? 0.05 : 0.52, c(0xa07c54), x, y, z);
    const L = { mx: q.x, mz: q.z, x: q.x + n.x * 0.42, z: q.z + n.z * 0.42, ox: q.x - n.x * 0.62, oz: q.z - n.z * 0.62, y0: fuss + o.o.y, y1: y1 + o.o.y, nx: n.x, nz: n.z, yaw: Math.atan2(n.x, n.z) };
    W.addCol({ t: 'b', x0: q.x - 0.3, x1: q.x + 0.3, z0: q.z - 0.3, z1: q.z + 0.3, y0: -999, y1: -999, mat: 'luft', leiter: L }); return L;
  },
  /* die Seite des Turms, an der am Boden nichts im Weg steht; r = Abstand der Sprossen von der Mitte */
  seite(o, x, z, r) { for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const p = o.welt(x + nx * (r + 0.5), 0, z + nz * (r + 0.5)); p.y = W.hoehe(p.x, p.z); if (!W.schieben(p, 0.5)) return [nx, nz]; } return [0, 1]; },
  nah(p = P1.pos) { let L = null, b = 1.9; W.near(p.x, p.z, 2, c => { if (!c.leiter) return; const d = dist2d(p.x, p.z, c.leiter.mx, c.leiter.mz); if (d < b) { b = d; L = c.leiter; } }); return L; },
  aktion(add) {
    const L = this.nah(), y = P1.pos.y; if (!L || P1.schwimmt) return;
    if (Math.abs(y - L.y0) < 1.2) add(V3(L.x, y, L.z), 1.4, 'Leiter hochklettern', () => this.an(L, false)); else if (Math.abs(y - L.y1) < 0.7) add(V3(L.ox, y, L.oz), 1.3, 'Leiter hinunterklettern', () => this.an(L, true));
  },
  hinweis() { return { d: 0, text: 'Leiter loslassen', dauer: 0, fn: () => { P1.leiter = null; P1.luft = true; P1.vy = 0; } }; },
  an(L, ab) {
    const p = P1; p.leiter = L; p.steigT = 0.4; p.steigAb = ab; p.steigOben = false; p.duck = false; p.luft = false; p.vy = 0; p.vel.set(0, 0, 0); p.ladenT = 0; Ton.play('schritt');
    if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Laufknüppel nach vorn: hoch, zurück: runter' : 'W klettert hoch, S hinunter, Leertaste springt ab'); }
  },
  /* true = der Spieler hängt an der Leiter */
  steig(p, dt, vor) {
    const L = p.leiter; if (dist2d(p.pos.x, p.pos.z, L.mx, L.mz) > 1.9 || p.pos.y > L.y1 + 1.5 || p.pos.y < L.y0 - 1.5) { p.leiter = null; return false; } /* woanders hin versetzt */
    p.vel.set(0, 0, 0); p.vy = 0; p.luft = false; p.duck = false; p.takt = Math.max(p.takt, 0.15);
    if (p.steigOben) { /* über die Kante auf die Plattform */ const dx = L.ox - p.pos.x, dz = L.oz - p.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, 2.6 * dt); p.pos.y = damp(p.pos.y, L.y1, 14, dt); p.tempo = 1.5; if (d < 0.04) { p.leiter = null; p.pos.y = L.y1; return true; } p.pos.x += (dx / d) * s; p.pos.z += (dz / d) * s; return true; }
    if (E.neu.Space) { E.neu.Space = false; p.leiter = null; p.vel.set(L.nx * 3, 0, L.nz * 3); p.vy = 2.6; p.luft = true; Ton.play('schritt'); return true; }
    if (p.steigT > 0) { p.steigT -= dt; p.yaw = dampAngle(p.yaw, L.yaw, 12, dt); if (p.steigAb) vor = -1; }
    p.pos.x = damp(p.pos.x, L.x, 12, dt); p.pos.z = damp(p.pos.z, L.z, 12, dt); const v = clamp(vor, -1, 1) * this.TEMPO, y = p.pos.y; p.pos.y += v * dt; p.tempo = Math.abs(v);
    if (Math.floor(y / 0.6) !== Math.floor(p.pos.y / 0.6)) Ton.play('schritt');
    if (p.pos.y >= L.y1 - 0.05 && v > 0) p.steigOben = true; else if (p.pos.y <= L.y0) { p.pos.y = L.y0; if (v < 0) { p.leiter = null; p.tempo = 0; } } return true;
  },
  /* Griffhöhe der Hand i über den Füßen: greift abwechselnd nach der nächsten Sprosse */
  hand(i) { const h = P1.pos.y - P1.leiter.y0, c = h / 0.6 + i / 2, n = Math.floor(c); return (n + smooth(0.7, 1, c - n)) * 0.6 - i * 0.3 + 1.5 - h; },
  ort(i) { const L = P1.leiter, s = i ? -0.15 : 0.15; return V3(L.mx + L.nz * s, P1.pos.y + this.hand(i), L.mz - L.nx * s).add(V3(L.nx * 0.03, 0, L.nz * 0.03)); },
  /* Beinhebung 0..1 für Mensch.pose */
  bein(i) { const c = (P1.pos.y - P1.leiter.y0) / 0.6 + (i ? 0 : 0.5); return 0.5 + 0.5 * Math.cos(c * Math.PI * 2); },
  figur(H, leib) { if (!P1.leiter) return; leib.updateWorldMatrix(true, false); for (const i of [0, 1]) armLoesen(H, i, leib.worldToLocal(this.ort(i)), i ? griffDreh.frei : griffDreh.pistole, V3(i ? -0.9 : 0.9, -0.8, 0.3)); },
  /* Ego-Sicht, Umrechnung wie beim Streicheln */
  arme(EA, A, V, V2, cam) {
    V.visible = V2.visible = false; const q = cam.quaternion.clone().invert(), k = Math.tan(MAIN.vmCam.fov * Math.PI / 360) / Math.tan(cam.fov * Math.PI / 360), dreh = r => q.clone().multiply(QT().setFromAxisAngle(YA, P1.leiter.yaw)).multiply(r);
    for (const i of [0, 1]) { const s = i ? -1 : 1, r = this.ort(i).sub(cam.position).applyQuaternion(q); r.x *= k; r.y *= k; r.z = Math.min(r.z, -0.25); EA.setze(i, V3(s * 0.24, -0.4, 0.05), r, dreh(i ? griffDreh.frei : griffDreh.pistole), V3(s * 0.9, -1, 0.2)); }
  }
};
