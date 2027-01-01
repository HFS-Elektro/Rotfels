'use strict';
/* Mitbringsel aus den Portalen: Jetpack (Raumschiff) und Kameradrohne (Gegenwart). Besitz steht in P1.up.jetpack und P1.up.drohne.
   Jetpack: in der Luft Springen noch einmal drücken und halten, P1.schub ist der Treibstoff (0..1).
   Drohne: solange P1.drohne gesetzt ist, steht der Spieler still, Bewegung und Blick gelten der Drohne. P1.akku ist ihr Akku (0..1). */
const GERAETE = {
  jetpack: { name: 'Jetpack', text: () => `${TOUCH.an ? 'Springen antippen und in der Luft noch einmal halten' : 'Leertaste, in der Luft noch einmal drücken und halten'}: Du fliegst. Am Boden lädt es sich auf, und es fängt jeden Sturz ab.` },
  drohne: { name: 'Kameradrohne', text: () => `${TOUCH.an ? 'Der Knopf mit den vier Rotoren startet und holt sie zurück. Springen steigt, Ducken sinkt, Schießen piepst' : 'J startet und holt sie zurück. Leertaste steigt, C sinkt, linke Maustaste piepst'}: Das lockt ahnungslose Gegner an. Wen sie sieht, der bleibt markiert.` }
};
const GERAET = {
  SCHUB: 3.2, AKKU: 60, WEIT: 150, HOCH: 45,
  /* ---------- Modelle ---------- */
  jetBau() {
    const b = new Batch(), l = new Batch(), zyl = (a, c, h, n = 16) => new THREE.CylinderGeometry(a, c, h, n);
    b.add(new THREE.BoxGeometry(0.2, 0.34, 0.07), 0x3a3f46).add(new THREE.BoxGeometry(0.1, 0.12, 0.05), 0xb06a28, 0, 0.05, 0.05);
    for (const s of [-1, 1]) { b.add(zyl(0.068, 0.068, 0.34), 0xc8ccd2, s * 0.115, 0.02, 0.05).add(new THREE.SphereGeometry(0.068, 16, 10), 0xb06a28, s * 0.115, 0.19, 0.05).add(zyl(0.035, 0.06, 0.09), 0x2c2e32, s * 0.115, -0.2, 0.05).add(new THREE.BoxGeometry(0.035, 0.36, 0.02), 0x2c2a2a, s * 0.1, 0.02, -0.05); l.add(zyl(0.07, 0.07, 0.018), 0x46e6ff, s * 0.115, 0.1, 0.05); }
    const g = new THREE.Group(); g.add(b.mesh(M.metal), l.mesh(M.licht, false)); return g;
  },
  drohneBau() {
    const b = new Batch(), l = new Batch(), g = new THREE.Group(); b.add(new THREE.BoxGeometry(0.2, 0.07, 0.28), 0x2a2d32).add(new THREE.SphereGeometry(0.045, 14, 10), 0x111316, 0, -0.05, -0.13); g.rotor = [];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.add(new THREE.BoxGeometry(0.25, 0.025, 0.03), 0xd8dade, x * 0.14, 0.01, z * 0.14, 0, x * z * Math.PI / 4, 0).add(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 10), 0x2a2d32, x * 0.23, 0.03, z * 0.23); l.add(new THREE.SphereGeometry(0.014, 8, 6), z < 0 ? 0x40e070 : 0xff4a38, x * 0.23, -0.01, z * 0.23); const r = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.022), M.schwarz); r.position.set(x * 0.23, 0.065, z * 0.23); g.add(r); g.rotor.push(r); }
    g.add(b.mesh(M.metal), l.mesh(M.licht, false)); return g;
  },
  gib(k) { P1.up[k] = 1; P1.schub = P1.akku = 1; Ton.play('erfolg'); UI.gross(GERAETE[k].name, 'Gehört jetzt dir, auch im Tal'); UI.dialog([['Tipp', GERAETE[k].text()]]); },
  karten() { return Object.keys(GERAETE).filter(k => P1.up[k]).map(k => `<div class="karte hat"><h3>${GERAETE[k].name}</h3><p>${GERAETE[k].text()}</p></div>`).join(''); },
  fest() { return !!(Auftrag.akt && Auftrag.akt.fest); },

  /* ---------- jedes Bild, auch beim Reiten ---------- */
  update(p, dt) {
    const sitzt = p.pferd || p.steuer || p.auto || p.boot || p.kutsche || p.schwimmt || p.mg; if (!p.luft || sitzt) p.jetAn = false; if (!p.jetAn && (!p.luft || sitzt)) p.schub = Math.min(1, p.schub + dt / 4); if (!p.drohne) p.akku = Math.min(1, p.akku + dt / 40);
    if (E.neu.KeyJ && p.up.drohne) { E.neu.KeyJ = false; p.drohne ? this.holen() : this.starte(p); }
  },

  /* ---------- Jetpack ---------- */
  jet(p, dt) {
    if (!p.up.jetpack) return; if (E.neu.Space && p.schub > 0.06) { if (this.fest()) return; p.jetAn = true; this.lT = 0; } if (!E.t.Space || p.schub <= 0) p.jetAn = false;
    if (p.jetAn) { p.schub = Math.max(0, p.schub - dt / this.SCHUB); p.vy = Math.min(p.vy + 34 * dt, 6.5); if (p.pos.y - (PORTAL.innen ? PORTAL.innen.mitte[1] : W.hoehe(p.pos.x, p.pos.z)) > this.HOCH) p.vy = Math.min(p.vy, 0); if ((this.lT -= dt) <= 0) { this.lT = 0.13; Ton.play('duese'); laerm(p.pos, 22); } this.strahl(p, 3); }
    else if (p.vy < -9) { p.vy = -9; if (Math.random() < dt * 30) this.strahl(p, 1); }
    /* nicht durch die Decke */ if (p.vy > 0) { let frei = W.strahl(p.pos.clone().setY(p.pos.y + 1), YA, 2).t - 0.85; if (PORTAL.innen && PORTAL.innen.welt() === SCHIFF) { const x = p.pos.x - SCHIFF.o[0], z = p.pos.z - SCHIFF.o[2]; for (const k in SCHIFF.R) { const R = SCHIFF.R[k]; if (x >= R[0] && x <= R[1] && z >= R[2] && z <= R[3]) frei = Math.min(frei, SCHIFF.o[1] + R[4] - 2 - p.pos.y); } } if (p.vy * dt > frei) p.vy = Math.max(0, frei / dt); }
  },
  strahl(p, n) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); for (let i = 0; i < n; i++) { const x = i % 2 ? 0.12 : -0.12; FX.p(V3(p.pos.x + c * x + s * 0.2, p.pos.y + 0.95, p.pos.z - s * x + c * 0.2), V3(rand(-0.5, 0.5) + p.vel.x, rand(-7, -4), rand(-0.5, 0.5) + p.vel.z), i === 2 ? 0x8a8a90 : pick([0x8ae6ff, 0xffd080, 0xffa040]), rand(0.08, 0.2), rand(0.12, 0.35), { a: 0.8, z: 1.4 }); } },
  /* Rucksack an die Figur hängen, er folgt dem Rücken */
  trag(m) {
    const an = !!P1.up.jetpack, H = m.haut; if (!m.jet) { if (!an || !H) return; m.jet = this.jetBau(); m.leib.add(m.jet); } m.jet.visible = an; if (!an) return;
    const i = H.F.id.Spine1, r = H.F.K[i].r; m.jet.quaternion.copy(H.D[i]); m.jet.position.copy(V3(0, 1.27 - r.y, 0.2 - r.z).applyQuaternion(H.D[i]).add(H.P[i]));
  },

  /* ---------- Drohne ---------- */
  starte(p) {
    const nein = p.pferd || p.auto || p.boot || p.kutsche ? 'Dafür musst du absteigen' : p.luft || p.steuer || p.deck || p.schwimmt || p.getaucht || p.mg || p.griff || G.aktion || Auftrag.warte || this.fest() ? 'Das geht hier gerade nicht' : PORTAL.innen && (PORTAL.innen.eng || PORTAL.innen.welt() === SCHIFF) ? 'Hier drin ist zu wenig Platz' : p.akku < 0.2 ? `Der Akku lädt noch (${Math.round(p.akku * 100)} %)` : ''; if (nein) return UI.meldung(nein);
    const o = p.auge(), d = V3(-Math.sin(p.yaw), 0.35, -Math.cos(p.yaw)).normalize(), l = Math.min(1.2, W.strahl(o, d, 1.6).t - 0.35); p.drohne = { pos: o.addScaledVector(d, Math.max(0, l)), v: V3(), yaw: p.yaw, pitch: 0, roll: 0, t: 0, st: 0, piep: 0, neu: 0 }; p.duck = false; p.ziel = 0; p.vel.set(0, 0, 0); E.rechts = false; Ton.play('drohne');
    if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Springen steigt, Ducken sinkt, Schießen lockt Gegner an' : 'Leertaste steigt, C sinkt, Klick lockt Gegner an, J holt sie zurück'); }
  },
  holen(grund) { const d = P1.drohne; if (!d) return; P1.drohne = null; E.rechts = false; Ton.play('drohne'); UI.meldung((grund ? grund + '. ' : '') + (d.neu ? `Drohne zurück, ${d.neu} Gegner markiert` : 'Drohne zurück')); },
  flieg(p, dt) {
    const d = p.drohne, t = E.t, k = 0.0021 * OPT.maus; d.t += dt; p.ruhe += dt; p.schussT += dt; p.takt -= dt; p.tempo = 0; p.vel.set(0, 0, 0); d.yaw -= E.mx * k; d.pitch = clamp(d.pitch - E.my * k, -1.5, 1.2);
    const vor = TOUCH.vor + (t.KeyW || t.ArrowUp ? 1 : 0) - (t.KeyS || t.ArrowDown ? 1 : 0), seit = TOUCH.seit + (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0), hoch = (t.Space ? 1 : 0) - (t.KeyC ? 1 : 0), l = Math.max(1, Math.hypot(vor, seit)), v = (TOUCH.lauf || t.ShiftLeft || t.ShiftRight ? 19 : 11) / l, s = Math.sin(d.yaw), c = Math.cos(d.yaw);
    d.v.x = damp(d.v.x, (-s * vor + c * seit) * v, 3, dt); d.v.z = damp(d.v.z, (-c * vor - s * seit) * v, 3, dt); d.v.y = damp(d.v.y, hoch * 7, 4, dt); d.roll = damp(d.roll, -seit * 0.1, 4, dt);
    /* am Ende der Reichweite geht es nur noch zurück */ const w = V3().subVectors(d.pos, p.pos).setY(0), e = w.length(); if (e > this.WEIT) { w.normalize(); const a = d.v.dot(w); if (a > 0) d.v.addScaledVector(w, -a); d.v.addScaledVector(w, -6 * dt); if (!d.fern) { d.fern = true; UI.meldung('Weiter reicht das Signal nicht'); } } else if (e < this.WEIT - 15) d.fern = false;
    for (let i = 0; i < 2; i++) { const q = d.v.length() * dt; if (q < 1e-5) break; const r = V3().copy(d.v).normalize(), h = W.strahl(d.pos, r, q + 0.35); if (!h.n || h.t >= q + 0.35) break; const a = d.v.dot(h.n); if (a >= 0) break; d.v.addScaledVector(h.n, -a * 1.05); if (i) d.v.set(0, 0, 0); }
    d.pos.addScaledVector(d.v, dt); const R = Math.hypot(d.pos.x, d.pos.z); if (R > 366) { d.pos.x *= 366 / R; d.pos.z *= 366 / R; } const b = Math.max(W.hoehe(d.pos.x, d.pos.z), WASSER); d.pos.y = clamp(d.pos.y, b + 0.4, Math.max(b, p.pos.y) + 60); if (d.pos.y === b + 0.4 && d.v.y < 0) d.v.y = 0;
    /* Kamera markiert, wen sie sieht; ganz nah hört man die Rotoren */
    if ((d.st -= dt) <= 0) { d.st = 0.25; Ton.play('surr'); const f = V3(-s * Math.cos(d.pitch), Math.sin(d.pitch), -c * Math.cos(d.pitch)); for (const g of G.gegner) { if (g.tot) continue; const z = g.auge(), n = z.clone().sub(d.pos), a = n.length(); if (a < 9 && !g.fest) this.lock(g, 9); if (!g.markiert && a < 120 && n.multiplyScalar(1 / a).dot(f) > 0.72 && W.sicht(d.pos, z)) { g.markiert = true; d.neu++; Ton.play('klick'); } } }
    d.piep -= dt; if (E.linksNeu && d.piep <= 0) { d.piep = 2.5; Ton.play('piep'); let n = 0; for (const g of G.gegner) if (!g.tot && !g.fest && g.pos.distanceTo(d.pos) < 45 && this.lock(g, 45)) n++; UI.meldung(n ? `${n} Gegner ${n > 1 ? 'sehen' : 'sieht'} nach, was da piepst` : 'Niemand hört das Piepsen'); }
    p.akku -= dt / this.AKKU; if (p.akku <= 0) { p.akku = 0; this.holen('Akku leer'); }
  },
  /* Gegner sieht dort nach, ohne Alarm zu schlagen */
  lock(g) { if (g.zust === 'kampf' || g.duell || g.bord || g.pferd) return false; const q = P1.drohne.pos; g.zust = 'suche'; g.letzte = V3(q.x, W.hoehe(q.x, q.z), q.z); g.wach = Math.max(g.wach, 0.3); g.t = 9; return true; },
  kamera(p) { const d = p.drohne, c = MAIN.cam; c.position.copy(d.pos); c.rotation.set(d.pitch, d.yaw, d.roll, 'YXZ'); c.fov = 78; c.updateProjectionMatrix(); MAIN.vmAn = false; UI.optik('drohne'); }
};
