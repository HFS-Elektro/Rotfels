'use strict';
/* Kutschen: Die Postkutsche pendelt zwischen Sullivan-Ranch, Rotfels und Verladebahnhof, man kann auf dem Bock mitfahren.
   Zwei Fuhrwerke (Rotfels und Dorf) lenkt man selbst. P1.kutsche ist gesetzt, solange der Spieler auf einem Bock sitzt.
   Ein Gespann hat zwei Teile: Vorderachse mit Deichsel und Pferden (Richtung hy, Ort F) und der Wagen, der ihr nachläuft (yaw).
   Nichts davon wird gespeichert. Es gibt sie in der Geschichte und im freien Tal der gemeinsamen Runde (dort ergänzt KUTR, 7k-kutschrunde.js), sonst nicht.
   P1.kSitz: 0 = lenkt (oder allein auf der Postkutsche), 1 = fährt in der Runde mit. Alles blickt nach -Z. */
const KUTSCHE = {
  ART: {
    post: { name: 'Postkutsche', v: 6.2, sitz: [0.36, 1.12, -1.2], kutscher: [-0.36, 1.12, -1.2], hoch: 2.5, r: [0.5, 0.66], pferde: [1, 3] },
    fuhrwerk: { name: 'Fuhrwerk', v: 5.2, vs: 9.5, sitz: [0, 0.72, -0.75], /* zu zweit: Lenker, Mitfahrer */ zwei: 0.34, hoch: 1.45, r: [0.5, 0.62], pferde: [0, 2] }
  },
  ACHSE: 1.15, TIEF: WASSER - 0.3, AUGE: 1.32,
  /* Rundweg der Postkutsche, die Enden sind Wendeschleifen */
  WEG: [[-150, -24.5], [-166, -21], [-178, -16], [-186, -25], [-178, -32.5], [-166, -26.5], [-150, -27.5], [-128, -29.5], [-108, -21.5], [-88, -17.5], [-68, -15.5], [-57, -10], [-48, -1], [-30, 1.2], [-10, 1.4], [10, 0], [30, 0.6], [46, -0.4], [57, 0.6], [67, 11], [78, 17.5], [98, 15.5], [118, 21.5], [138, 23.5], [158, 23.5], [178, 25], [194, 23.5], [206, 23], [214, 31], [207, 39], [196, 37], [186, 30], [170, 21.5], [158, 20.5], [138, 20.5], [118, 18.5], [98, 12.5], [80, 14], [70, 8], [60, -1.4], [46, -2], [30, -1], [10, -1.6], [-10, -1.2], [-30, -1.2], [-48, 0.6], [-59, -7], [-68, -12.5], [-88, -14.5], [-108, -18.5], [-128, -26.5]],
  HALT: [['Sullivan-Ranch', -186, -25], ['Rotfels', -10, 1.4], ['Verladebahnhof', 207, 39], ['Rotfels', -10, -1.2]],
  PLATZ: [[67, -9, -Math.PI / 2], [-160, 196, Math.PI / 2]],
  L: [],

  /* ---------- Modelle ---------- */
  rad(b, x, z, r) { b.add(new THREE.TorusGeometry(r - 0.03, 0.035, 7, 28), 0x4a4038, x, 0, z, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), 0x5a3a22, x, 0, z, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.02, 0.026, r * 2 - 0.08, 6), 0x8a5a30, x, 0, z, (i * Math.PI) / 6); },
  stab(b, a, c, d, farbe) { const p = V3(...a), q = V3(...c), v = q.clone().sub(p); b.addGeo(new THREE.CylinderGeometry(d, d, v.length(), 6), new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), QT().setFromUnitVectors(YA, v.normalize()), V3(1, 1, 1)), farbe); },
  wagenkasten(art) {
    const b = new Batch(), m = new Batch(), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), A = this.ACHSE, rot = 0x8c2f22, gold = 0xd0a848, holz = 0x8a5f38, leder = 0x3a2416;
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 10), 0x3a2c22, 0, this.ART[art].r[1], A, 0, 0, Math.PI / 2);
    if (art === 'post') {
      /* Kasten mit rundem Bauch, zu den Seiten abgeschrägte Kanten */
      const S = new THREE.Shape(); S.moveTo(-0.98, 2.2); S.lineTo(-0.98, 1.35); S.quadraticCurveTo(-0.92, 0.92, -0.5, 0.86); S.lineTo(0.5, 0.86); S.quadraticCurveTo(0.92, 0.92, 0.98, 1.35); S.lineTo(0.98, 2.2); S.lineTo(-0.98, 2.2); const e = new THREE.ExtrudeGeometry(S, { depth: 1.2, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }); e.translate(0, 0, -0.6); e.rotateY(Math.PI / 2); b.add(e, rot, 0, 0, 0.18);
      b.add(box(1.46, 0.08, 2.3), leder, 0, 2.28, 0.18).add(box(1.3, 0.06, 2.1), leder, 0, 2.34, 0.18);
      for (const s of [-1, 1]) { const x = s * 0.665; b.add(box(0.03, 1.12, 0.62), 0xa23a2a, x, 1.58, 0.18).add(box(0.035, 0.05, 1.9), gold, x, 1.46, 0.18).add(box(0.05, 0.03, 0.12), gold, x + s * 0.02, 1.4, 0.4); for (const z of [-0.5, 0.18, 0.86]) b.add(box(0.05, 0.48, 0.44), gold, x, 1.82, z).add(box(0.056, 0.42, 0.38), 0x1a1512, x, 1.82, z).add(box(0.062, 0.14, 0.38), 0xb8a070, x, 1.95, z); /* Gepäckgitter */ this.stab(m, [s * 0.62, 2.55, -0.8], [s * 0.62, 2.55, 1.15], 0.018, 0x3a3530); for (const z of [-0.8, 0.18, 1.15]) this.stab(m, [s * 0.62, 2.3, z], [s * 0.62, 2.55, z], 0.018, 0x3a3530); /* Laterne */ m.add(box(0.14, 0.24, 0.14), 0x3a3530, s * 0.76, 1.75, -0.86).add(box(0.1, 0.16, 0.145), 0xffd890, s * 0.76, 1.75, -0.86); b.add(box(0.1, 0.1, 2.5), 0x5a3a22, s * 0.5, 0.78, 0.05); }
      b.add(box(0.95, 0.4, 0.55), 0x6a4426, 0.05, 2.57, 0.7).add(box(0.6, 0.3, 0.42), 0x8a6a40, -0.2, 2.52, 0.05).add(new THREE.CylinderGeometry(0.15, 0.15, 0.7, 12), 0x9a8a6a, 0.25, 2.52, -0.45, 0, 0, Math.PI / 2);
      /* Koffer hinten, Bock vorn */ b.add(box(1.15, 0.75, 0.5), leder, 0, 1.2, 1.5, -0.12); b.add(box(1.3, 0.1, 0.46), leder, 0, 1.74, -1.12).add(box(1.3, 0.62, 0.4), rot, 0, 1.38, -1.08).add(box(1.3, 0.4, 0.06), leder, 0, 1.98, -0.92).add(box(1.3, 0.05, 0.62), holz, 0, 1.12, -1.55).add(box(1.3, 0.42, 0.05), holz, 0, 1.3, -1.86, 0.35);
    } else {
      b.add(box(1.4, 0.1, 3.1), holz, 0, 0.92, 0.1); for (const s of [-1, 1]) { for (const y of [1.08, 1.32]) b.add(box(0.05, 0.2, 3.1), 0x94683e, s * 0.7, y, 0.1); for (const z of [-1.35, -0.3, 0.75, 1.6]) b.add(box(0.06, 0.52, 0.09), 0x6a4a2c, s * 0.745, 1.18, z); } for (const z of [-1.44, 1.64]) for (const y of [1.08, 1.32]) b.add(box(1.4, 0.2, 0.05), 0x94683e, 0, y, z);
      b.add(box(1.36, 0.08, 0.42), 0x7a5230, 0, 1.36, -0.68).add(box(1.36, 0.3, 0.05), 0x7a5230, 0, 1.58, -0.46, 0.12); for (const s of [-1, 1]) b.add(box(0.06, 0.4, 0.36), 0x6a4a2c, s * 0.6, 1.15, -0.68); b.add(box(1.36, 0.05, 0.4), holz, 0, 0.98, -1.6, 0.35);
      /* Ladung */ b.add(box(0.72, 0.55, 0.62), 0x9a744c, -0.28, 1.25, 1.2, 0, 0.1).add(box(0.5, 0.4, 0.5), 0x86684a, 0.38, 1.17, 1.25, 0, -0.2); for (const [x, y, z, r] of [[0.32, 1.1, 0.45, 0.3], [-0.3, 1.1, 0.4, -0.4], [0.02, 1.32, 0.42, 1.2]]) b.add(new THREE.SphereGeometry(1, 12, 8), 0xb8a27a, x, y, z, 0, r, 0, 0.36, 0.17, 0.24);
    }
    const g = new THREE.Group(); g.add(b.mesh(M.wood)); if (m.p.length) g.add(m.mesh(M.metal)); return g;
  },
  /* Vorderachse mit Deichsel, Zugwaage und Geschirr; Nullpunkt ist die Achse am Boden */
  vorderteil(art) {
    const b = new Batch(), l = new Batch(), h = 0x6a4a2c, le = 0x2c1a10, hoch = art === 'post' ? 1.75 : 1.45; b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 10), 0x3a2c22, 0, this.ART[art].r[0], 0, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), 0x3a2c22, 0, 0.8, 0);
    this.stab(b, [0, 0.62, 0], [0, 0.95, -3.75], 0.045, h); this.stab(b, [-0.95, 0.74, -1.0], [0.95, 0.74, -1.0], 0.035, h); this.stab(b, [-0.55, 1.05, -3.6], [0.55, 1.05, -3.6], 0.028, h);
    for (const s of [-1, 1]) { const x = s * 0.55; l.add(new THREE.TorusGeometry(0.33, 0.055, 8, 22), le, x, 1.26, -3.15, -0.25, 0, 0, 0.82, 1.22, 1); for (const q of [-1, 1]) { this.stab(l, [x + q * 0.3, 1.12, -3.12], [x + q * 0.34, 0.76, -1.02], 0.014, le); } this.stab(l, [s * 0.12, hoch, -0.55], [x, 1.72, -3.35], 0.009, le); this.stab(l, [x, 1.72, -3.35], [x + s * 0.09, 1.72, -3.85], 0.009, le); }
    const g = new THREE.Group(); g.add(b.mesh(M.wood), l.mesh(M.fell)); return g;
  },
  neuerWagen(art, x, z, yaw) {
    const A = this.ART[art], g = new THREE.Group(), leib = new THREE.Group(), vorn = this.vorderteil(art), k = { art, A, m: g, leib, vorn, pos: V3(), F: V3(x, 0, z), hy: yaw, yaw, v: 0, nick: 0, dreh: 0, cols: [], raeder: [], s: 0, halt: 0, heim: [x, z, yaw] };
    leib.add(this.wagenkasten(art)); g.add(leib, vorn); vorn.position.z = -this.ACHSE; const hin = new Batch(), vo = new Batch(); for (const s of [-1, 1]) { this.rad(hin, s * 0.86, 0, A.r[1]); this.rad(vo, s * 0.86, 0, A.r[0]); } const h = hin.mesh(M.wood), v = vo.mesh(M.wood); h.position.set(0, A.r[1], this.ACHSE); v.position.set(0, A.r[0], 0); h.userData.r = A.r[1]; v.userData.r = A.r[0]; leib.add(h); vorn.add(v); k.raeder = [h, v];
    k.pferde = [-1, 1].map((s, i) => { const p = new Vierbeiner('pferd', A.pferde[i], false); p.root.position.set(s * 0.55, 0, -2.5); vorn.add(p.root); return p; }); if (A.kutscher) { k.mann = new Mensch('buerger', null); leib.add(k.mann.root); k.mann.root.position.set(A.kutscher[0], A.kutscher[1] - 0.12, A.kutscher[2]); }
    g.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); for (const [t, d, r, hoch] of [[0, 3.1, 0.8, 1.75], [0, 1.9, 0.85, 1.6], [1, -0.75, 0.85, A.hoch], [1, 0.95, 0.85, A.hoch]]) k.cols.push({ t: 'c', x: 0, z: 0, r, y0: 0, y1: 0, mat: 'holz', vorn: !t, k: d, hoch, zellen: [] });
    W.scene.add(g); this.L.push(k); this.stelle(k); return k;
  },
  baue() {
    /* Rundweg in Punkte von einem Meter teilen */
    const R = new THREE.CatmullRomCurve3(this.WEG.map(([x, z]) => V3(x, 0, z)), true, 'centripetal'); this.lang = Math.round(R.getLength()); R.arcLengthDivisions = this.lang * 4; R.updateArcLengths(); this.P = R.getSpacedPoints(this.lang).slice(0, -1).map(p => [p.x, p.z]);
    this.stopp = this.HALT.map(([name, x, z]) => { let b = 0, d = 1e9; this.P.forEach((p, i) => { const e = dist2d(p[0], p[1], x, z); if (e < d) { d = e; b = i; } }); return { name, s: b }; });
    this.post = this.neuerWagen('post', 0, 0, 0); for (const [x, z, y] of this.PLATZ) this.neuerWagen('fuhrwerk', x, z, y); this.neu();
  },
  /* alles auf Anfang: Postkutsche in Rotfels, Fuhrwerke an ihrem Platz */
  neu() {
    if (P1.kutsche) this.aus(true); const k = this.post; k.n = 1; k.s = this.stopp[1].s; k.halt = 20; k.v = k.bitte = k.steh = 0; const a = this.an(k.s), b = this.an(k.s - 3); k.F.set(a[0], 0, a[1]); k.hy = k.yaw = Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])); this.stelle(k); for (const q of this.L) if (q !== k) this.heim(q);
  },
  heim(k) { k.F.set(k.heim[0], 0, k.heim[1]); k.hy = k.yaw = k.heim[2]; k.v = 0; this.stelle(k); },
  an(s) { const n = this.P.length, i = Math.floor(s), t = s - i, a = this.P[((i % n) + n) % n], b = this.P[(((i + 1) % n) + n) % n]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; },
  vor: w => V3(-Math.sin(w), 0, -Math.cos(w)),

  /* ---------- Bewegung ---------- */
  /* Der Wagen läuft der Vorderachse nach */
  nachlauf(k, weg) { k.yaw += (weg * Math.sin(wrapAngle(k.hy - k.yaw))) / (this.ACHSE * 2); k.hy = k.yaw + clamp(wrapAngle(k.hy - k.yaw), -1.05, 1.05); this.tritt(k, weg); },
  /* Räder drehen, Hufe und Staub */
  tritt(k, weg) { k.dreh += weg; k.hs = (k.hs || 0) + Math.abs(weg); if (k.hs > (Math.abs(k.v) > 7 ? 1.15 : 0.75)) { k.hs = 0; Ton.play('huf', k === P1.kutsche ? null : k.F); if (Math.abs(k.v) > 3.5) FX.staub(k.pos.clone().addScaledVector(this.vor(k.yaw), -1.3), V3(0, 1, 0), 2, 0xc9a67c, 1.2); } },
  /* Modell und Hindernisse an die aktuelle Stelle setzen */
  stelle(k) {
    const f = this.vor(k.yaw), h = this.vor(k.hy), A = this.ACHSE; k.pos.set(k.F.x - f.x * A, 0, k.F.z - f.z * A); const y = W.hoehe(k.F.x, k.F.z), y1 = W.hoehe(k.pos.x - f.x * A, k.pos.z - f.z * A), y2 = W.hoehe(k.F.x + h.x * 3, k.F.z + h.z * 3); k.F.y = y; k.pos.y = (y + y1) / 2; k.nick = Math.atan2(y - y1, A * 2); const knick = wrapAngle(k.hy - k.yaw);
    k.m.position.copy(k.pos); k.m.rotation.y = k.yaw; k.leib.rotation.x = k.nick; k.vorn.position.y = y - k.pos.y; k.vorn.rotation.set(Math.atan2(y2 - y, 3), knick, 0, 'YXZ'); for (const r of k.raeder) r.rotation.x = -k.dreh / r.userData.r;
    for (const c of k.cols) { const d = c.vorn ? h : f, o = c.vorn ? k.F : k.pos; c.x = o.x + d.x * (c.vorn ? c.k : -c.k); c.z = o.z + d.z * (c.vorn ? c.k : -c.k); const g = W.hoehe(c.x, c.z); c.y0 = g - 0.5; c.y1 = g + c.hoch; const L = []; for (let i = Math.floor((c.x - c.r) / 16); i <= Math.floor((c.x + c.r) / 16); i++) for (let j = Math.floor((c.z - c.r) / 16); j <= Math.floor((c.z + c.r) / 16); j++) L.push(i * 1000 + j); if (L.length !== c.zellen.length || L.some((q, i) => q !== c.zellen[i])) AUTO.umtragen(c, L); }
  },
  zeig(k, dt) {
    const d = k.pos.distanceTo(P1.pos); k.m.visible = !k.weg && d < 260; if (!k.m.visible || d > 170) return; k.pferde.forEach((p, i) => p.pose(dt, Math.abs(k.v), { gras: k !== P1.kutsche && !k.v && (G.t + i * 5) % 17 > 11 })); if (k.mann) k.mann.pose(dt, { sitz: true, boot: true, lenk: 0, drehung: 0, ohneWaffe: true });
  },
  /* true, wenn an diesem Punkt weder Tiefes noch Steiles ist */
  frei(x, z, h0) { const h = W.hoehe(x, z); if (h < this.TIEF && h < h0) return 'nass'; return h > h0 && W.normale(x, z).y < 0.8 ? 'steil' : Math.hypot(x, z) > 345 ? 'rand' : ''; },
  lenken(k, dt, vor, seit, lauf) {
    const A = k.A, ziel = vor > 0 ? (lauf ? A.vs : A.v) * Math.min(1, vor) : vor < 0 ? (k.v > 0.6 ? 0 : -1.3) : 0, h0 = k.hy; k.v = damp(k.v, ziel, vor < 0 && k.v > 0 ? 2.6 : ziel ? 1 : 0.8, dt); if (!vor && Math.abs(k.v) < 0.12) k.v = 0;
    if (k.v < 0) k.hy = dampAngle(k.hy, k.yaw + seit * 0.5, 2, dt); else k.hy -= seit * 1.05 * clamp(k.v / 2.5, 0, 1) * lerp(1, 0.62, clamp((k.v - 5) / 5, 0, 1)) * dt;
    const alt = [k.F.x, k.F.z, k.yaw], d = this.vor(k.hy), im = W.hoehe(k.F.x, k.F.z) < WASSER ? 0.6 : 1, weg = k.v * dt * im; k.F.x += d.x * weg; k.F.z += d.z * weg; this.nachlauf(k, weg);
    /* Hindernisse und Gelände an Pferden und Wagen prüfen; k.cols sind beim Fahren abgeschaltet */
    let stoss = 0, zu = ''; const h = this.vor(k.hy), f = this.vor(k.yaw); for (const [o, r, t] of [[h, 0.8, 3], [h, 0.85, 1.7], [f, 0.92, 0], [f, 0.92, -2.2]]) { const x = k.F.x + o.x * t, z = k.F.z + o.z * t, y = W.hoehe(x, z), p = V3(x, y, z); if (W.schieben(p, r, 1.7)) { k.F.x += p.x - x; k.F.z += p.z - z; stoss = Math.max(stoss, dist2d(p.x, p.z, x, z)); } const vh = W.hoehe(alt[0] + o.x * t, alt[1] + o.z * t); zu = zu || this.frei(k.F.x + o.x * t, k.F.z + o.z * t, vh - 0.001); }
    if (zu) { k.F.x = alt[0]; k.F.z = alt[1]; k.yaw = alt[2]; k.hy = h0 - (k.v >= 0 ? seit * 0.5 * dt : 0); k.hy = k.yaw + clamp(wrapAngle(k.hy - k.yaw), -1.05, 1.05); if (zu === 'nass' && !(this.nassT > G.t && this.nassT < G.t + 9)) { this.nassT = G.t + 8; UI.meldung('Zu tief für den Wagen'); } k.v = 0; } else if (stoss > 0.01) { if (Math.abs(k.v) > 4) { Ton.play('bau'); G.wackel = Math.max(G.wackel, 0.12); } k.v *= Math.exp(-7 * dt); }
  },
  /* Postkutsche: folgt dem Rundweg, hält an den Halten und vor allem, was im Weg steht */
  selbst(k, dt) {
    const st = this.stopp[(k.n + 1) % this.stopp.length], n = this.P.length, rest = (((st.s - k.s) % n) + n) % n; k.bitte = Math.max(0, (k.bitte || 0) - dt);
    if (k.halt > 0) { k.v = 0; if ((k.halt -= dt) <= 0) { k.halt = 0; if (k === P1.kutsche) UI.meldung('Nächster Halt: ' + st.name); } return; }
    if ((k.denk = (k.denk || 0) - dt) <= 0) { k.denk = 0.15; k.sperr = this.imWeg(k); }
    const w = this.vor(k.hy), knick = Math.abs(wrapAngle(k.hy - k.yaw)); let soll = k.A.v * lerp(1, 0.5, clamp(knick / 0.5, 0, 1)); soll = Math.min(soll, Math.sqrt(2 * 1.1 * rest) + 0.15); if (k.bitte > 0) soll = 0; if (k.sperr) { soll = Math.min(soll, Math.max(0, (k.sperr.l - 6) * 0.8)); k.steh = k.v < 0.3 ? (k.steh || 0) + dt : 0; const e = k.sperr.e; if (k.steh > 2) { if (e instanceof Mitspieler) { if (!(k.rufT > G.t && k.rufT < G.t + 9)) { k.rufT = G.t + 8; KUTR.schimpf(k, e); } } else if (e === P1 && !(k.rufT > G.t && k.rufT < G.t + 9)) { k.rufT = G.t + 8; Ton.play('wiehern', k.F); UI.meldung('Kutscher: Aus dem Weg da!'); } else if (e instanceof Pferd && !e.reiter) { e.scheu = 2; k.steh = 0; } } } else k.steh = 0;
    k.v += clamp(soll - k.v, -4 * dt, 1.4 * dt); const weg = Math.min(k.v * dt, rest); k.s = (k.s + weg) % n; const a = this.an(k.s), b = this.an(k.s + 2.6); k.F.x = a[0]; k.F.z = a[1]; k.hy = dampAngle(k.hy, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), 9, dt); this.nachlauf(k, weg);
    if (rest - weg < 0.25) { k.n = (k.n + 1) % this.stopp.length; k.halt = 16; k.v = 0; if (k === P1.kutsche) UI.gross(st.name, 'Halt der Postkutsche'); }
  },
  imWeg(k) {
    const f = this.vor(k.hy); let best = null; const seh = (e, r) => { const dx = e.pos.x - k.F.x, dz = e.pos.z - k.F.z, l = dx * f.x + dz * f.z; if (l > 1 && l < 7 + k.v * 1.6 && Math.abs(dx * f.z - dz * f.x) < r && (!best || l < best.l)) best = { l, e }; };
    if (P1.hp > 0 && P1.kutsche !== k) seh(P1, 1.6); if (KUTR.an) for (const q of NETZ.gast.values()) if (q.da && !q.fort && q.hp > 0 && !q.kutsche) seh(q, 1.6); for (const e of [...G.gegner, ...G.freunde]) if (!e.tot) seh(e, 1.5); for (const h of G.pferde) if (!h.tot && h !== P1.pferd) seh(h, 1.9); for (const q of this.L) if (q !== k && !q.weg) for (const c of q.cols) seh({ pos: c }, 2); return best;
  },

  /* ---------- Auf- und Absteigen, Taste E ---------- */
  platz(k, s = P1.kSitz) { k.m.updateMatrixWorld(true); const [x, y, z] = k.A.sitz; return k.leib.localToWorld(V3(k.A.zwei && KUTR.an ? (s ? k.A.zwei : -k.A.zwei) : x, y, z)); },
  ein(k, s = 0) {
    P1.kutsche = k; P1.kSitz = s; this.wo = null; P1.kYaw = k.yaw; P1.duck = P1.luft = false; P1.vy = 0; P1.vel.set(0, 0, 0); P1.pos.copy(this.platz(k)); P1.yaw = k.yaw; P1.pitch = -0.05; P1.trommelRest(); for (const c of k.cols) c.off = true; Ton.play('schritt');
    if (k === this.post) { if (!NETZ.folgt) k.halt = Math.min(k.halt, 4); UI.meldung(k.halt ? 'Gleich geht es los. Schießen geht auch von hier oben' : 'Nächster Halt: ' + this.stopp[(k.n + 1) % this.stopp.length].name); } else if (s) UI.meldung('Du fährst mit. Schießen geht auch von hier oben'); else if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Knüppel fährt und lenkt, weit nach vorn: Galopp. Hufeisen: absteigen' : 'W fährt an, S bremst, A und D lenken, Umschalt schneller, E steigt ab'); }
  },
  aus(egal) {
    const k = P1.kutsche; if (!k) return; if (!egal && Math.abs(k.v) > 2) { if (k === this.post) { KUTR.an ? KUTR.haltAn() : (k.bitte = 6); UI.meldung('Der Kutscher hält an'); } else UI.meldung(P1.kSitz ? 'Der Wagen ist zu schnell zum Absteigen' : 'Erst langsamer werden'); return; }
    P1.kutsche = null; for (const c of k.cols) c.off = !!k.weg; if (egal !== 'versetzt') { const s = Math.sin(k.yaw), c = Math.cos(k.yaw); let q = null; for (const [x, z] of [[1.75, -0.9], [-1.75, -0.9], [1.75, 0.6], [-1.75, 0.6], [0, 2.8]]) { const p = V3(k.pos.x + c * x + s * z, 0, k.pos.z - s * x + c * z); p.y = W.hoehe(p.x, p.z); if (!W.schieben(p.clone(), 0.36)) { q = p; break; } } if (!q) q = V3(k.pos.x + s * 3.4, 0, k.pos.z + c * 3.4); W.schieben(q, 0.36); q.y = W.boden(q.x, q.z, W.hoehe(q.x, q.z)); P1.pos.copy(q); Ton.play('schritt'); }
    P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = false; const s = P1.kSitz; P1.kSitz = 0; if (k !== this.post && !s) k.v = 0; if (KUTR.an) KUTR.ab(k, s);
  },
  hinweis() { const k = P1.kutsche; return Math.abs(k.v) < 2 || k === this.post ? { d: 0, text: Math.abs(k.v) < 2 ? 'Absteigen' : 'Anhalten lassen', dauer: 0, fn: () => this.aus() } : null; },
  aktion(add) { if (KUTR.an) return KUTR.aktion(add); for (const k of this.L) if (!k.weg && Math.abs(k.v) < 2) { const f = this.vor(k.yaw); add(V3(k.pos.x + f.x, P1.pos.y, k.pos.z + f.z), 2.9, k === this.post ? 'Mit der Postkutsche fahren' : 'Fuhrwerk lenken', () => this.ein(k)); } },
  /* ersetzt in P1.update das Laufen */
  fahr(p, dt, vor, seit, lauf) {
    const k = p.kutsche, q = this.platz(k), o = this.wo; if (dist2d(q.x, q.z, p.pos.x, p.pos.z) > 4 && !(o && dist2d(o.x, o.z, p.pos.x, p.pos.z) < 1)) { this.aus('versetzt'); return false; } /* jemand hat den Spieler versetzt */
    /* In der Runde sind Postkutsche und fremde Wagen schon bewegt (KUTR.update) */ if (!KUTR.an || (k !== this.post && !p.kSitz)) { if (k === this.post) this.selbst(k, dt); else this.lenken(k, dt, vor, seit, lauf); this.stelle(k); } p.yaw += wrapAngle(k.yaw - p.kYaw); p.kYaw = k.yaw; p.pos.copy(this.platz(k)); this.wo = p.pos.clone(); p.vel.set(0, 0, 0); p.vy = 0; p.luft = p.duck = p.schwimmt = false; p.tempo = Math.min(4, Math.abs(k.v)); if (Math.abs(k.v) > 4 && Math.random() < dt * 5) G.wackel = Math.max(G.wackel, 0.035);
    if (E.neu.KeyE && !G.aktion) { E.neu.KeyE = false; this.aus(); } return true;
  },

  /* ---------- jedes Bild ---------- */
  /* Steht ein Teil des Wagens dort, wo der Zug fährt? */
  imZug(k) { return k.cols.find(c => Math.abs(c.z - GLEIS.z) < 2.3 && c.x > Zug.x - 6 && c.x < Zug.x + 36); },
  raeume(k, c) { const s = k.pos.z < GLEIS.z ? -1 : 1; k.F.z = GLEIS.z + s * 7; k.hy = k.yaw = Math.PI / 2; k.v = 0; Ton.play('bumm', k.pos); FX.staub(k.pos, V3(0, 1, 0), 18, 0xc9a67c, 2.5); },
  /* der Spieler fliegt vom Bock */
  sturz(k, c) { const s = k.pos.z < GLEIS.z ? -1 : 1, z = GLEIS.z + s * 10; this.aus(true); P1.pos.set(k.F.x, W.boden(k.F.x, z, 99), z); P1.schaden(35, V3(c.x, 0, GLEIS.z)); },
  update(dt) {
    if (KUTR.an) return KUTR.update(dt); const ruht = G.art !== 'story', rennen = !!(Auftrag.akt && Auftrag.akt.S && Auftrag.akt.tor !== undefined); for (const k of this.L) {
      const weg = ruht || (rennen && k === this.post); if (weg !== !!k.weg) { k.weg = weg; for (const c of k.cols) c.off = weg || k === P1.kutsche; } if (weg) { k.m.visible = false; continue; }
      if (k !== P1.kutsche) { if (k === this.post) { this.selbst(k, dt); this.stelle(k); } else if (k.pos.distanceTo(P1.pos) > 220 && dist2d(k.heim[0], k.heim[1], k.F.x, k.F.z) > 3 && dist2d(k.heim[0], k.heim[1], P1.pos.x, P1.pos.z) > 120) this.heim(k); }
      /* Der Zug räumt das Gleis */ if (Math.abs(Zug.v) > 0.5 && k !== this.post) { const c = this.imZug(k); if (c) { this.raeume(k, c); if (k === P1.kutsche) this.sturz(k, c); this.stelle(k); } }
      this.zeig(k, dt);
    }
  },
  karte(P, s) { if (G.art === 'story' || KUTR.an) for (const k of this.L) if (!k.weg) P(k.pos, k === this.post ? '#d98a3a' : '#a8794a', s * 0.9); }
};
