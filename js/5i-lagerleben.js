'use strict';
/* Lagerleben: In den Banditenlagern der Geschichte schieben nicht alle Wache. Einer spielt Mundharmonika, zwei würfeln, nachts schlafen einige.
   g.leben = { art, x, z, yaw, … } heißt: Dieser Gegner ist beschäftigt. Arten: 'musik', 'spiel' (Würfel), 'feuer' (hört zu), 'schlaf'.
   Sobald er etwas merkt (zust ist nicht mehr 'wache'), steht er auf und ist danach eine gewöhnliche Wache. Schlafende brauchen dafür AUF Sekunden.
   Plätze, Stämme und Decken entstehen, wenn das Lager zum ersten Mal Leute bekommt, und bleiben stehen. */
const LAGERLEBEN = {
  AUF: 1.5, /* so lange braucht ein Schlafender auf die Beine */ TEIL: 0.6, /* höchstens dieser Anteil ist beschäftigt, der Rest hält Wache */
  TAG: ['musik', 'spiel', 'spiel', 'schlaf', 'feuer'], NACHT: ['schlaf', 'musik', 'schlaf', 'schlaf', 'spiel', 'spiel', 'feuer'],
  FEUER: { mine: [-4, 0] }, /* Lagerfeuer neben der Mitte */ platz: {}, sagt: false, harm: null,
  /* Volkslieder, Halbtöne über dem Grundton und Länge in Schlägen: Red River Valley und Oh! Susanna */
  LIEDER: [
    [[-5, 1], [0, 1], [4, 2], [4, 1], [2, 1], [0, 1], [2, 1], [0, 1], [-3, 1], [0, 4], [-5, 1], [0, 1], [4, 2], [0, 1], [4, 1], [7, 2], [5, 1], [4, 1], [2, 5], [7, 1], [5, 1], [4, 2], [4, 1], [2, 1], [0, 2], [2, 1], [4, 1], [7, 2], [5, 3], [-3, 1], [-3, 1], [-5, 2], [-1, 1], [0, 1], [2, 2], [4, 1], [2, 1], [0, 5]],
    [[0, 0.5], [2, 0.5], [4, 1], [7, 1], [7, 1.5], [9, 0.5], [7, 1], [4, 1], [0, 1.5], [2, 0.5], [4, 1], [4, 1], [2, 1], [0, 1], [2, 3], [0, 0.5], [2, 0.5], [4, 1], [7, 1], [7, 1.5], [9, 0.5], [7, 1], [4, 1], [0, 1.5], [2, 0.5], [4, 1], [4, 1], [2, 1], [2, 1], [0, 3]]
  ],
  nacht: () => W.zeit > 20.5 || W.zeit < 6,

  /* ---------- Plätze suchen und einrichten ---------- */
  baue(k) {
    if (this.platz[k]) return this.platz[k]; const L = ORTE[k], [fx, fz] = this.FEUER[k] || [0, 0], X = L.x + fx, Z = L.z + fz, y0 = W.hoehe(X, Z), S = (this.platz[k] = { sitz: [], spiel: null, bett: [] }), voll = [], r = seeded(L.x * 7 + L.z + 3);
    const frei = (x, z, a) => { const p = V3(x, W.hoehe(x, z), z); return Math.abs(p.y - y0) < 0.25 && !W.schieben(p, a) && voll.every(q => dist2d(q.x, q.z, x, z) > q.a + a); }, zum = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
    const o = new Ort(X, Z), stamm = (x, z, h, w, l, d = 0x6a4e36) => o.geo('wood', new THREE.CylinderGeometry(w, w * 1.06, l, 11), d, x - X, W.hoehe(x, z) - y0 + h, z - Z, 0, 0, 0);
    /* Stämme ums Feuer */
    for (let i = 0, a = r() * 6.28; i < 24 && S.sitz.length < 3; i++, a += 0.27) { const x = X + Math.cos(a) * 1.95, z = Z + Math.sin(a) * 1.95; if (!frei(x, z, 0.5)) continue; S.sitz.push({ x, z, yaw: zum(x, z, X, Z) }); voll.push({ x, z, a: 0.6 }); o.geo('wood', new THREE.CylinderGeometry(0.2, 0.22, 1.25, 11), 0x6a4e36, x - X, W.hoehe(x, z) - y0 + 0.2, z - Z, Math.PI / 2, 0, a); }
    /* Würfelkiste mit zwei Hockern */
    for (let i = 0; i < 60 && !S.spiel; i++) { const a = r() * 6.28, R = 3 + r() * 5, x = X + Math.cos(a) * R, z = Z + Math.sin(a) * R, b = r() * 6.28, q = [1, -1].map(s => ({ x: x + Math.cos(b) * 0.86 * s, z: z + Math.sin(b) * 0.86 * s })); if (!frei(x, z, 0.5) || !q.every(p => frei(p.x, p.z, 0.5))) continue;
      const w = new Batch(), D = new THREE.BoxGeometry(0.035, 0.035, 0.035), g = new THREE.Group(); w.add(D, 0xf0e8d4, 0, 0, 0); for (const [px, pz] of [[0, 0], [0.009, 0.009], [-0.009, -0.009]]) w.add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 6), 0x1a1410, px, 0.018, pz); const geo = w.geometry(); for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, M.mensch); m.position.set(s * 0.06, 0, s * 0.03); g.add(m); } g.position.set(x, W.hoehe(x, z) + 0.52, z); W.scene.add(g);
      S.spiel = { x, z, wuerfel: g, sitz: q.map(p => ({ ...p, yaw: zum(p.x, p.z, x, z) })) }; voll.push({ x, z, a: 1.3 }); o.geo('wood', new THREE.BoxGeometry(0.56, 0.5, 0.56), 0xa37848, x - X, W.hoehe(x, z) - y0 + 0.25, z - Z, 0, -b, 0); for (const p of q) stamm(p.x, p.z, 0.2, 0.19, 0.42); }
    /* Decken; der Schlafende hat die Füße bei x, z und den Kopf 1,75 m weiter */
    for (let i = 0; i < 160 && S.bett.length < 3; i++) { const a = r() * 6.28, R = 3.6 + r() * 7, x = X + Math.cos(a) * R, z = Z + Math.sin(a) * R, yaw = r() * 6.28, sx = Math.sin(yaw), sz = Math.cos(yaw), P = [0, 0.6, 1.2, 1.8].map(l => [x + sx * l, z + sz * l]), h = P.map(p => W.hoehe(...p)); if (Math.max(...h) - Math.min(...h) > 0.1 || !P.every(p => frei(...p, 0.55))) continue;
      S.bett.push({ x, z, yaw }); for (const p of P) voll.push({ x: p[0], z: p[1], a: 0.5 }); const ms = [x + sx * 0.88, z + sz * 0.88], y = Math.max(...h) - y0; o.geo('cloth', new THREE.BoxGeometry(0.95, 0.05, 2.1), [0x7a4a38, 0x4f5a62, 0x6b5a34][S.bett.length - 1], ms[0] - X, y + 0.02, ms[1] - Z, 0, yaw, 0); o.geo('cloth', new THREE.CylinderGeometry(0.1, 0.1, 0.6, 10), 0xa89878, x + sx * 1.78 - X, y + 0.09, z + sz * 1.78 - Z, Math.PI / 2, 0, -yaw - Math.PI / 2); }
    o.fertig(); return S;
  },
  /* Leute eines Lagers verteilen; gerufen von Mission.lager, nachdem alle stehen */
  rein(k) {
    if (!STUFE.gilt()) return; const S = this.baue(k), L = G.gegner.filter(g => g.camp === k && !g.tot && !g.fest && !g.boss && !g.pferd && g.zust === 'wache' && !G.tiere.some(t => t.herr === g)), n = Math.min(L.length - 2, Math.floor(L.length * this.TEIL)); if (n < 1) return;
    const plan = (this.nacht() ? this.NACHT : this.TAG).slice(0, n); if (plan.filter(a => a === 'spiel').length === 1) plan[plan.indexOf('spiel')] = 'feuer'; const sitz = [...S.sitz], bett = [...S.bett], spiel = S.spiel && plan.includes('spiel') ? [...S.spiel.sitz] : [], runde = { t: 2, dran: 0, S };
    for (const art of plan) { const q = (art === 'schlaf' ? bett : art === 'spiel' ? spiel : sitz).shift(); if (!q) continue; const i = Math.floor(Math.random() * L.length), g = L.splice(i, 1)[0]; g.leben = { art, x: q.x, z: q.z, yaw: q.yaw, t: rand(1, 4), i: art === 'spiel' ? 1 - spiel.length : 0, runde: art === 'spiel' ? runde : null, lied: 0, n: 0 }; g.pos.set(q.x, W.hoehe(q.x, q.z), q.z); g.yaw = g.bl = q.yaw; g.duck = true; g.mensch.duck = 1; g.zl = null; g.pose(0.016, 0, 0); }
  },

  /* ---------- Verhalten ---------- */
  /* vor der Wahrnehmung; true = für dieses Bild ist alles getan */
  schritt(g, dt) {
    const l = g.leben, p = P1; if (g.zust !== 'wache') { if (l.art === 'schlaf') { if (l.auf === undefined) { l.auf = this.AUF; l.spielt = false; } if ((l.auf -= dt) > 0) { g.v.set(0, 0, 0); g.sieht = false; g.pose(dt, 0, 0); return true; } } this.ende(g); return false; }
    const d = g.pos.distanceTo(p.pos); if (!this.sagt && d < 42) { this.sagt = true; UI.meldung('Ein Teil der Bande ruht sich aus. Schlafende weckt, wer aufrecht nah herankommt oder Lärm macht'); }
    if (l.art !== 'schlaf') return false;
    /* er sieht nichts, spürt aber Schritte */
    const R = p.pferd ? 10 : 4, laut = p.hp > 0 && d < R && !p.griff && !p.duck && p.tempo > 1; g.wach = laut ? g.wach + dt * clamp(p.tempo / 3.7, 0.5, 2) * (p.up.stiefel ? 0.7 : 1) : Math.max(0, g.wach - dt * 0.2); if (g.wach >= 1) { g.zust = 'suche'; g.wach = 0.6; g.letzte = p.pos.clone(); g.t = 7; return true; }
    if ((l.t -= dt) < 0) { l.t = rand(3.4, 4.4); if (d < 22) Ton.play('schnarch', g.pos); } g.v.set(0, 0, 0); g.sieht = false; g.pose(dt, 0, 0); return true;
  },
  /* wer am Feuer oder beim Würfeln sitzt */
  tu(g, dt) {
    const l = g.leben; if ((l.schau = (l.schau || 0) - dt) < 0) { l.schau = 0.6; /* ein Toter gleich daneben fällt auf */ const o = G.gegner.find(q => q.tot && q.camp === g.camp && q.tZeit > 0.8 && q.tZeit < 30 && q.pos.distanceTo(g.pos) < 5); if (o) { g.zust = 'suche'; g.wach = 0.6; g.letzte = o.pos.clone(); g.t = 9; return; } }
    if (l.art === 'musik') { if ((l.t -= dt) > 0) return; const L = this.LIEDER[l.lied]; if (l.n >= L.length) { l.n = 0; l.lied = (l.lied + 1) % this.LIEDER.length; l.spielt = false; l.t = rand(5, 10); return; } l.spielt = true; const [h, s] = L[l.n++], dauer = s * (l.lied ? 0.3 : 0.42); l.t += dauer; if (l.t < 0) l.t = 0; Ton.harm(g.pos, 392 * 2 ** (h / 12), dauer * 0.94); }
    else if (l.art === 'spiel' && l.i === 0) {
      const R = l.runde, w = R.S.spiel.wuerfel, a = R.t; R.t -= dt; const flug = a < 0.45 && a > 0; if (flug) { w.children.forEach((m, i) => { m.rotation.set(R.t * 31 + i, R.t * 23, R.t * 17); m.position.y = Math.abs(Math.sin(R.t * 14)) * 0.09; }); if (!R.klick) { R.klick = true; Ton.play('wuerfel', g.pos); } }
      if (R.t <= 0) { w.children.forEach((m, i) => { m.rotation.set(Math.floor(rand(4)) * Math.PI / 2, rand(6.28), 0); m.position.set((i ? 0.06 : -0.06) + rand(-0.03, 0.03), 0, rand(-0.09, 0.09)); }); R.klick = false; R.dran = 1 - R.dran; R.t = rand(2.6, 4); R.sieg = Math.random() < 0.35 ? G.t + 1.3 : 0; R.wer = Math.random() < 0.5 ? 0 : 1; }
    }
  },
  ende(g) { const l = g.leben; if (!l) return; g.leben = null; g.duck = false; g.mensch.leib.rotation.x = 0; g.mensch.leib.position.y = 0; g.t = Math.max(g.t, 1); if (l.harm) { l.harm.parent.remove(l.harm); l.harm = null; } },
  /* im Liegen oder Sitzen gestorben: nicht erst wieder aufstehen */
  tod(g) { const s = g.leben.art === 'schlaf'; this.ende(g); g.mensch.fall = s ? 0.93 : 0.3; if (s) g.vorn = false; },
  /* überhört: Schlafende hören leise Geräusche nur aus der Nähe, und eine Mundharmonika übertönt Schritte */
  taub(g, d, r) { if (r > 20) return false; if (g.leben && g.leben.art === 'schlaf') return d > r * 0.35; return d > r * 0.5 && G.gegner.some(q => !q.tot && q.leben && q.leben.spielt && q.pos.distanceTo(g.pos) < 14); },

  /* ---------- Haltung ---------- */
  pose(g, dt) {
    const l = g.leben, m = g.mensch, r = m.root; r.position.copy(g.pos); r.rotation.y = g.yaw;
    if (l.art === 'schlaf') { const e = l.auf === undefined ? 1 : smooth(0, this.AUF * 0.8, l.auf); m.pose(dt, { duck: e < 0.9 && e > 0.05, ohneWaffe: true, haende: e > 0.5 ? H => this.ruhe(H, 0.075, 1.1, -0.15, true) : undefined }); m.leib.rotation.x = 1.53 * e; m.leib.position.y = 0.09 * e; if (e > 0.98) m.duck = 0; return; }
    r.position.y -= 0.42; const R = l.runde, dran = R && R.dran === l.i && R.t < 1.5, jubel = R && R.sieg > G.t && R.wer === l.i;
    m.pose(dt, { sitz: true, hock: true, ohneWaffe: true, pitch: l.art === 'musik' ? -0.35 : l.art === 'spiel' ? -0.7 : -0.5, umsehen: l.art === 'feuer' ? Math.sin(G.t * 0.5 + l.x) * 0.35 : 0, haende: H => (l.art === 'musik' ? this.blas(g, H) : dran ? this.wirf(H, R.t) : jubel ? this.jubel(H) : this.ruhe(H, 0.13, 1.03, -0.36)) }); if (l.harm) l.harm.visible = true;
  },
  hq(i, f, n) { const s = i ? -1 : 1; return paarDreh(HAND[i].f, HAND[i].n, V3(f[0] * s, f[1], f[2]), V3(n[0] * s, n[1], n[2])); },
  ruhe(H, x, y, z, bauch) { for (const i of [0, 1]) { const s = i ? -1 : 1; armLoesen(H, i, V3(s * x, y + (bauch && i ? 0.05 : 0), z), bauch ? this.hq(i, [-0.95, 0.2, -0.1], [0, -0.1, 1]) : this.hq(i, [-0.1, -0.2, -1], [0, -1, 0.15]), V3(s * 0.8, -1, 0.4)); } },
  blas(g, H) {
    const l = g.leben, id = H.F.id.Head, q = H.D[id], mund = V3(Math.sin(G.t * 2.3) * (l.spielt ? 0.018 : 0), 0.035, -0.125).applyQuaternion(q).add(H.P[id]), an = (l.an = damp(l.an || 0, l.spielt ? 1 : 0, 6, 1 / 30)), P = V3(0.02, 1.08, -0.34).lerp(mund, an);
    if (!l.harm) { if (!this.harm) { const b = new Batch(); b.box(0.115, 0.012, 0.028, 0xc8ccd2, 0, 0.011, 0).box(0.108, 0.012, 0.026, 0x6a3a1e, 0, 0, 0).box(0.115, 0.012, 0.028, 0xc8ccd2, 0, -0.011, 0); this.harm = b.geometry(); } l.harm = new THREE.Mesh(this.harm, M.mensch); g.mensch.leib.add(l.harm); } l.harm.position.copy(P); l.harm.quaternion.copy(q);
    for (const i of [0, 1]) { const s = i ? -1 : 1; armLoesen(H, i, V3(s * 0.055, -0.012, -0.02).applyQuaternion(q).add(P), this.hq(i, [-0.45, 0.75, -0.5], [-0.75, 0, 0.6]), V3(s * 0.35, -1, -0.15)); }
  },
  wirf(H, t) { this.ruhe(H, 0.13, 1.03, -0.36); const f = smooth(0.7, 0.42, t), w = (1 - f) * Math.sin(G.t * 26) * 0.03; armLoesen(H, 0, V3(0.1, 1.2 - f * 0.12 + w, -0.36 - f * 0.17), this.hq(0, [-0.2, -0.2 - f * 0.4, -1], [-0.7 + f * 0.7, -0.7, 0.1]), V3(0.8, -1, 0.3)); },
  jubel(H) { this.ruhe(H, 0.13, 1.03, -0.36); armLoesen(H, 0, V3(0.3, 1.72 + Math.sin(G.t * 12) * 0.05, -0.2), this.hq(0, [0, 1, -0.1], [-0.6, 0, -0.8]), V3(1, -0.4, 0.1)); }
};
