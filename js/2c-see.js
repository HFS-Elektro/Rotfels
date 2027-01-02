'use strict';
/* Der Stille See: Becken, Ufer, Unterwasserwelt, Fische, Schätze, Wrack; dazu Schwimmen, Tauchen und Atemluft des Spielers.
   Die Wasserhöhe ist überall WASSER. Das Becken steht nur in W.H, nicht in W.H0, damit alle Pflanzen ihre Plätze behalten. */
const SEE = {
  name: 'Stiller See', x: 82, z: 256, wrack: { x: 88, z: 259 }, unter: false,
  SCHATZ: [[-20, -13], [16, -20], [-13, 19], [22, 11], [1, -3]], LOHN: [35, 45, 55, 70, 90],
  /* Abstand zur Mitte mit unruhigem Rand; das Ufer liegt bei etwa 37 */
  d(x, z) { const d = Math.hypot((x - this.x) / 1.12, z - this.z); return d > 95 ? d : d + (fbm(x * 0.03 + 9, z * 0.03 + 4, 3, 88) - 0.5) * 16; },
  /* Bach vom See zum Fluss, tief genug fürs Boot, flach genug zum Durchwaten */
  bach(x, z) { return Math.hypot(x - 95 - 3 * Math.sin(z * 0.13), Math.max(0, 166 - z, z - 222)); },
  form(x, z, h) { h = this.becken(x, z, h); const b = this.bach(x, z); return b < 14 ? Math.min(h, lerp(-2.35, h, smooth(3.5, 13, b))) : h; },
  becken(x, z, h) {
    const d = this.d(x, z); if (d > 48) return h; let b = lerp(-10.2, -2.7, smooth(5, 34, d)) + (fbm(x * 0.09, z * 0.09, 3, 89) - 0.5) * 3 * smooth(38, 26, d);
    b = lerp(-9.6, b, smooth(6, 13, dist2d(x, z, this.wrack.x, this.wrack.z))); return lerp(b, h, smooth(32, 45, d));
  },
  nah(x, z) { return (dist2d(x, z, this.x, this.z) < 62 || this.bach(x, z) < 14) && W.hoehe(x, z) < 0.4; },
  /* steht oder schwimmt jemand im Wasser? */
  nass(p) { return !p.pferd && !p.boot && W.hoehe(p.pos.x, p.pos.z) < WASSER - 0.35 && p.pos.y < WASSER - 0.3; },
  /* Uferpunkt in Richtung w */
  ufer(w, mehr = 1.5) { for (let r = 24; r < 70; r += 0.5) { const x = this.x + Math.cos(w) * r, z = this.z + Math.sin(w) * r; if (W.hoehe(x, z) > -0.3) return V3(x + Math.cos(w) * mehr, W.hoehe(x + Math.cos(w) * mehr, z + Math.sin(w) * mehr), z + Math.sin(w) * mehr); } return this.ufer(w + 0.35, mehr); /* Mündung des Bachs überspringen */ },

  baue(scene) {
    const r = seeded(808), H = (x, z) => W.hoehe(x, z), ort = (R, ok) => { for (let i = 0; i < 60; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * R, x = this.x + Math.cos(a) * q * 1.12, z = this.z + Math.sin(a) * q, y = H(x, z); if (ok(y, x, z)) return { x, y, z }; } return null; };
    const viele = (n, R, ok, fn) => { const L = []; for (let i = 0; i < n; i++) { const p = ort(R, ok); if (p) L.push(fn(p)); } return L; }, handy = TOUCH.an ? 0.55 : 1, fern = (x, z) => dist2d(x, z, this.wrack.x, this.wrack.z) > 6.5 && !this.SCHATZ.some(([a, b]) => dist2d(x, z, this.x + a, this.z + b) < 2.2);
    /* Wasserfläche, von unten und oben sichtbar */
    const m = (M.see = M.wasser.clone()); m.color.set(0xffffff); m.vertexColors = true; m.opacity = 0.77; m.side = THREE.DoubleSide; m.forceSinglePass = true; const g = new THREE.RingGeometry(0, 60, 40, 12), U = g.attributes.uv, O = g.attributes.position, C = new Float32Array(U.count * 3), c1 = new THREE.Color(0x3f6660), c2 = M.wasser.color, c = new THREE.Color();
    /* endet bei z = 201 an der Flussfläche und nimmt bis dorthin deren Farbe an */
    for (let i = 0; i < U.count; i++) { O.setY(i, Math.min(O.getY(i), this.z - 201)); U.setXY(i, U.getX(i) * 0.2, U.getY(i) * 0.2); c.copy(c1).lerp(c2, smooth(32, 54, O.getY(i))).toArray(C, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); this.flaeche = new THREE.Mesh(g, m); this.flaeche.rotation.x = -Math.PI / 2; this.flaeche.position.set(this.x, WASSER, this.z); scene.add(this.flaeche);
    /* Felsen am Grund */
    const F = viele(46, 36, (y, x, z) => y < -2.6 && fern(x, z), p => ({ ...p, y: p.y - 0.1, s: r() < 0.3 ? 1.3 + r() * 1.6 : 0.3 + r() * 0.7, r: r() * 6.28, c: pick([0x8a8a70, 0x74806c, 0x9a8a70]) })); for (const p of F) { p.s = Math.min(p.s, (WASSER - p.y) * 0.75); if (p.s > 0.8) W.cyl(p.x, p.z, p.s * 0.82, p.s * 0.68, p.y, 'stein'); } inst(scene, weiss(steinGeo(4)), M.rock, F, true, null, 200);
    /* Wasserpflanzen: hohe Halme, die sich in der Strömung wiegen */
    const halm = (b, h) => { const B = new Batch(), q = new THREE.PlaneGeometry(b, h); q.translate(0, h / 2 - 0.05, 0); B.add(q, 0xffffff).add(q, 0xffffff, 0, 0, 0, 0, 1.05).add(q, 0xffffff, 0, 0, 0, 0, 2.1); for (let i = 0; i < B.n.length; i += 3) { B.n[i] = 0; B.n[i + 1] = 1; B.n[i + 2] = 0; } return B.geometry(); };
    const mat = (o, w) => windMat(new THREE.MeshStandardMaterial({ map: TEX.grass, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 1, vertexColors: true, ...o }), w);
    const kraut = []; for (let k = 0; k < 26; k++) { const c = ort(34, (y, x, z) => y < -3.2 && fern(x, z)); if (c) for (let i = 0; i < 17 * handy; i++) { const x = c.x + (r() + r() - 1) * 5.5, z = c.z + (r() + r() - 1) * 5.5, y = H(x, z); if (y > -2.8 || !fern(x, z)) continue; const s = 0.7 + r() * 0.5; kraut.push({ x, y, z, s, sy: Math.min((WASSER - y - 0.5) / 1.5, 0.5 + r() * r() * 2.2), r: r() * 6.28, c: pick([0x6fae5a, 0x8fb45a, 0x4f8a5e, 0xa88a4a]) }); } }
    inst(scene, halm(0.9, 1.5), mat({}, 0.11), kraut, false, null, 60);
    /* Schilf am Ufer, Seerosen auf dem Wasser */
    const schilf = []; for (let i = 0; i < 520 * handy; i++) { const w = Math.floor(r() * 15) * 0.42 + (r() + r() - 1) * 0.2, u = this.ufer(w, 0), k = r() * 3.4 - 2.6, x = u.x + Math.cos(w) * k + r() - 0.5, z = u.z + Math.sin(w) * k + r() - 0.5, y = H(x, z); if (y > -0.2 || y < -2.2) continue; schilf.push({ x, y, z, s: 0.8 + r() * 0.4, sy: 1.1 + r() * 0.6, r: r() * 6.28, c: pick([0xc8c878, 0xb0b868, 0xd8c890]) }); }
    inst(scene, halm(0.8, 1.7), mat({}, 0.03), schilf, true, null, 60);
    const blatt = new THREE.CircleGeometry(0.3, 14, 0.25, 5.8); blatt.rotateX(-Math.PI / 2); inst(scene, weiss(blatt), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), viele(120, 37, y => y < -1.7 && y > -3.3, p => ({ x: p.x, y: WASSER + 0.025 + r() * 0.01, z: p.z, s: 0.6 + r() * 0.8, r: r() * 6.28, c: pick([0x5f8a3e, 0x739a48, 0x4c7a3c]) })), false, null, 60);
    this.wrackBau(scene, r); this.mehr(scene, halm, mat, H, fern, handy); this.fischBau(scene, r);
    /* Schatztruhen: offen oder zu steht als Bitmaske in P1.stat.see */
    this.truhen = this.SCHATZ.map(([x, z], i) => { const o = new Ort(this.x + x, this.z + z), t = truhe(o, 0, 0, 'see' + i); W.truhen.pop(); return t; });
    /* Unter Wasser: Hülle statt Himmel und schwebende Teilchen */
    this.huelle = new THREE.Mesh(new THREE.SphereGeometry(70, 16, 12), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide })); this.huelle.frustumCulled = false; this.huelle.visible = false; scene.add(this.huelle);
    const pg = new THREE.BufferGeometry(), P = new Float32Array(240 * 3); for (let i = 0; i < P.length; i++) P[i] = r() * 14; this.pStart = P.slice(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.teilchen = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xb8d0b8, size: 0.022, transparent: true, opacity: 0.55, depthWrite: false })); this.teilchen.frustumCulled = false; this.teilchen.visible = false; scene.add(this.teilchen);
  },
  /* zweite Lage Pflanzen mit eigener Zufallsfolge, damit alles andere an seinem Platz bleibt: rotes Blattkraut, Muscheln, versunkene Äste */
  mehr(scene, halm, mat, H, fern, handy) {
    const r = seeded(919), L = [], U = [], A = []; for (let k = 0; k < 30; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * 33, cx = this.x + Math.cos(a) * q * 1.12, cz = this.z + Math.sin(a) * q; for (let i = 0; i < 15 * handy; i++) { const x = cx + (r() + r() - 1) * 4, z = cz + (r() + r() - 1) * 4, y = H(x, z); if (y > -3 || !fern(x, z)) continue; L.push({ x, y, z, s: 0.5 + r() * 0.6, sy: 0.35 + r() * 0.7, r: r() * 6.28, c: pick([0x9a4a3a, 0xb86a4a, 0x7a9a4a, 0x8a5a6a]) }); } for (let i = 0; i < 4; i++) { const x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7, y = H(x, z); if (y < -2.4 && fern(x, z)) U.push({ x, y: y + 0.03, z, s: 0.7 + r() * 0.8, r: r() * 6.28, c: pick([0xd8cbb0, 0xb0a090, 0xc8a898]) }); } if (k % 3 === 0 && H(cx, cz) < -3 && fern(cx, cz)) A.push({ x: cx, y: H(cx, cz), z: cz, s: 0.8 + r() * 0.7, r: r() * 6.28 }); }
    inst(scene, halm(1, 1.1), mat({}, 0.07), L, false, null, 55); const m = new Batch(); m.add(new THREE.SphereGeometry(0.09, 9, 6, 0, 6.28, 0, 1.57), 0xffffff, 0, 0, 0, 0, 0, 0, 1, 0.5, 0.75).add(new THREE.SphereGeometry(0.06, 8, 5, 0, 6.28, 0, 1.57), 0xe0d8d0, 0.17, 0, 0.1, 0, 1, 0, 1, 0.5, 0.75); inst(scene, m.geometry(), M.rock, U, false, null, 40);
    const b = new Batch(); b.add(loft([[-1.3, 0.1, 0, 0.14, 0.14], [0, 0.2, 0.1, 0.12, 0.12], [1.4, 0.55, 0, 0.06, 0.06]], 8), 0x4a3c2e).add(loft([[0.2, 0.2, 0.1, 0.06, 0.06], [0.5, 0.7, 0.4, 0.035, 0.035], [0.6, 1.1, 0.5, 0.01, 0.01]], 6, { up: V3(0, 0, 1) }), 0x54452f); inst(scene, b.geometry(), M.wood, A, false, null, 60);
  },
  wrackBau(scene, r) {
    const b = new Batch(), h = 0x5a4634, d = 0x44382c, B = (w, y, t, c, ...o) => b.add(new THREE.BoxGeometry(w, y, t), c, ...o), g = new THREE.Group(), { x, z } = this.wrack, y = W.hoehe(x, z);
    /* gesunkene Fähre: Boden, Bordwände mit Lücken, Spanten, gebrochener Mast */
    for (let i = 0; i < 8; i++) if (i !== 5) B(8.6 - (i === 2 ? 3 : 0), 0.1, 0.4, i % 2 ? h : d, i === 2 ? -1.5 : 0, 0.12, -1.48 + i * 0.42, 0, 0, (r() - 0.5) * 0.02);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = k === 2 ? 4.4 : 8.8; B(l, 0.36, 0.09, k % 2 ? d : h, k === 2 ? s * 1.8 : 0, 0.38 + k * 0.39, s * (1.72 + k * 0.1), s * 0.22, 0, (r() - 0.5) * 0.03); }
    for (const s of [-1, 1]) { B(0.12, 1.15, 3.5, d, s * 4.4, 0.62, 0, 0, 0, -s * 0.25); B(1.7, 0.1, 0.9, h, s * 4.9, 1.2, 0.3 * s, 0, 0.3, s * 0.35); } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B(0.12, 1.5, 0.12, d, -3.6 + i * 1.45, 0.75, s * 1.62, s * 0.24, 0, 0);
    b.add(new THREE.CylinderGeometry(0.11, 0.15, 3, 9), h, -0.8, 1.5, 0, 0, 0, 0.12).add(new THREE.CylinderGeometry(0.07, 0.11, 3.6, 9), h, 1.4, 0.75, 2.4, 0.5, 0.4, 1.25).add(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), 0x6a4a30, -2.6, 0.48, 0.7, 0, 0, 1.57).add(new THREE.BoxGeometry(0.8, 0.8, 0.8), 0x75583a, 2.9, 0.52, -0.7, 0, 0.4, 0.06);
    g.add(b.mesh(M.wood)); g.position.set(x, y - 0.12, z); g.rotation.set(0.07, 0, 0.05); scene.add(g); for (const s of [-1, 1]) W.addCol({ t: 'b', x0: x - 4.4, x1: x + 4.4, z0: z + s * 1.8 - 0.15, z1: z + s * 1.8 + 0.15, y0: y - 1, y1: y + 0.95, mat: 'holz' }); W.cyl(x - 0.8, z, 0.18, 2.9, y);
    this.kasse = V3(x + 1.2, y + 0.1, z);
  },
  /* Fischschwärme: ein Körper für alle, Bewegung in update */
  fischBau(scene, r) {
    const b = new Batch(); b.add(new THREE.SphereGeometry(1, 10, 8), 0xffffff, 0, 0, 0, 0, 0, 0, 0.042, 0.085, 0.19).add(new THREE.ConeGeometry(0.075, 0.13, 4), 0xd8d0b0, 0, 0, 0.21, -Math.PI / 2, 0, 0, 0.22, 1, 1).add(new THREE.ConeGeometry(0.05, 0.1, 3), 0xd0c8a8, 0, 0.09, 0.02, -0.5, 0, 0, 0.2, 1, 1); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.011, 6, 5), 0x080808, s * 0.032, 0.018, -0.125);
    this.fische = []; const F = [0x9ab0a8, 0xc8a050, 0x7f98a8, 0xb87848, 0xa8b888, 0x8aa0b8, 0xd8b060, 0x90a890, 0xb06a58]; this.schwarm = F.map((c, i) => ({ a: i * 1.05, R: 9 + (i * 7) % 20, t: r() * 50, v: 0.05 + r() * 0.04, y: 0.25 + r() * 0.5, p: V3() }));
    F.forEach((c, i) => { for (let k = 0; k < 11; k++) this.fische.push({ s: i, o: V3((r() - 0.5) * 2.6, (r() - 0.5) * 1.3, (r() - 0.5) * 2.6), p: V3(), v: V3(), ph: r() * 6, g: 0.75 + r() * 0.8 + (i === 3 ? 0.5 : 0), weg: 0, neu: true }); });
    this.fm = new THREE.InstancedMesh(b.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 }), this.fische.length); const c = new THREE.Color(); this.fische.forEach((f, i) => this.fm.setColorAt(i, c.set(F[f.s]).multiplyScalar(0.8 + r() * 0.4))); this.fm.frustumCulled = false; scene.add(this.fm); this._o = new THREE.Object3D();
  },
  update(dt) {
    const p = P1.pos, da = dist2d(p.x, p.z, this.x, this.z) < 75; this.fm.visible = da; if (!da) return; const o = this._o, q = V3();
    if (!this.gesehen && !Auftrag.akt && G.art !== 'wellen') { this.gesehen = true; UI.meldung('Stiller See: Am Grund sollen Schätze liegen'); }
    for (const s of this.schwarm) { s.t += dt; const a = s.a + s.t * s.v, R = s.R + Math.sin(s.t * 0.13) * 5; s.p.set(this.x + Math.cos(a) * R, 0, this.z + Math.sin(a) * R); const g = W.hoehe(s.p.x, s.p.z); s.p.y = lerp(g + 0.8, WASSER - 0.9, s.y); }
    this.fische.forEach((f, i) => {
      if (f.weg > 0) { f.weg -= dt; f.neu = true; o.scale.setScalar(0); o.position.set(0, -50, 0); o.updateMatrix(); return this.fm.setMatrixAt(i, o.matrix); }
      const s = this.schwarm[f.s], t = G.t + f.ph; q.copy(s.p).add(f.o); q.x += Math.sin(t * 0.5) * 0.7; q.z += Math.cos(t * 0.43) * 0.7; if (f.neu) { f.p.copy(q); f.neu = false; }
      q.sub(f.p); const l = q.length(); q.multiplyScalar(Math.min(1.4, l) / Math.max(l, 0.01)); const D = f.p.distanceTo(p); if (D < 5 && P1.hp > 0) { const k = (P1.tempo > 1 ? 3.1 : 1.2) * smooth(P1.tempo > 1 ? 5 : 2, 1, D); q.x += ((f.p.x - p.x) / D) * k; q.z += ((f.p.z - p.z) / D) * k; } f.v.lerp(q, 1 - Math.exp(-3 * dt)); f.p.addScaledVector(f.v, dt); f.p.y = clamp(f.p.y, W.hoehe(f.p.x, f.p.z) + 0.25, WASSER - 0.2);
      if (f.p.y > WASSER - 0.35 && W.hoehe(f.p.x, f.p.z) > -1.8) f.neu = true; o.position.copy(f.p); const h = Math.hypot(f.v.x, f.v.z); o.rotation.set(Math.atan2(f.v.y, h + 0.3) * 0.7, Math.atan2(-f.v.x, -f.v.z) + Math.sin(t * (5 + h * 5)) * 0.16, 0, 'YXZ'); o.scale.setScalar(f.g); o.updateMatrix(); this.fm.setMatrixAt(i, o.matrix);
    }); this.fm.instanceMatrix.needsUpdate = true;
    this.truhen.forEach((t, i) => { const auf = this.offen(i); t.deckel.rotation.x = damp(t.deckel.rotation.x, auf ? -1.7 : 0, 6, dt); if (!auf && Math.random() < dt * 2.5) FX.p(t.pos.clone().add(V3(rand(-0.6, 0.6), rand(0.4, 1), rand(-0.4, 0.4))), V3(0, 0.25, 0), 0xffe08a, 0.05, 1.3, { a: 0.9, z: 0.4 }); });
  },
  offen(i) { return !!(((P1.stat.see | 0) >> i) & 1); },
  /* Taste E am Grund: Truhen und Fische */
  aktion(add) {
    this.truhen.forEach((t, i) => { if (!this.offen(i)) add(t.pos, 2.4, 'Versunkene Truhe öffnen', () => { P1.stat.see = (P1.stat.see | 0) | (1 << i); const n = this.SCHATZ.filter((_, k) => !this.offen(k)).length; P1.geld += this.LOHN[i]; P1.gib('metall', 2); Ton.play('geld'); UI.meldung(`+${this.LOHN[i]} $, 2 Altmetall` + (n ? `, noch ${n} ${n === 1 ? 'Truhe' : 'Truhen'} im See` : '')); for (let k = 0; k < 14; k++) this.blase(t.pos.clone().add(V3(rand(-0.4, 0.4), 0.5, rand(-0.3, 0.3)))); if (!n) { UI.gross('Alle Schätze gehoben', 'Der See hat keine Geheimnisse mehr vor dir'); P1.punkt(); } Mission.speichern(Mission.pause > 0); }, 1.2); });
    if (P1.schwimmt) for (const f of this.fische) if (!(f.weg > 0) && f.p.distanceTo(P1.pos.clone().setY(P1.pos.y + 1.1)) < 1.9) { add(f.p, 9, 'Fisch fangen', () => { f.weg = 90; P1.gib('fleisch', 1); UI.meldung('+1 Fleisch'); Ton.play('haut'); }); break; }
  },
  blase(p) { FX.p(p, V3(rand(-0.2, 0.2), rand(0.7, 1.5), rand(-0.2, 0.2)), 0xd8f0f0, rand(0.03, 0.09), Math.min(2.2, Math.max(0.2, (WASSER - p.y) / 1.2)), { a: 0.6, z: 0.1 }); },
  platsch(p, k = 1) { const q = V3(p.x, WASSER + 0.05, p.z); FX.staub(q, V3(0, 1, 0), Math.round(9 * k), 0xdceae8, 1.2 * k); Ton.play('platsch', p === P1.pos ? null : p); },

  /* ---------- Schwimmen und Tauchen ---------- */
  luftMax: () => (P1.koennen.lunge ? 50 : 30),
  HOCH: WASSER - 1.42, /* Füße, wenn der Kopf aus dem Wasser schaut */
  /* true = der Spieler schwimmt, dann ersetzt das hier Laufen und Springen */
  schwimm(p, dt, vor, seit, lauf) {
    const g = W.boden(p.pos.x, p.pos.z, p.pos.y), T = WASSER - g, t = E.t;
    if (!p.schwimmt) {
      const neu = p.ankunft; p.ankunft = false; if (T < 1.6 || p.pos.y > WASSER - 1.25) return false; p.schwimmt = true; p.duck = false; p.ladenT = 0; p.luft = false; if (neu) { p.pos.y = this.HOCH; p.vy = 0; } else { this.platsch(p.pos, clamp(-p.vy / 5, 0.6, 2)); p.vy = clamp(p.vy * 0.6, -6, 0); laerm(p.pos, p.vy < -2 ? 22 : 8); }
      if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Tauchen: Ducken-Knopf halten. Auftauchen: Springen-Knopf halten' : 'Tauchen: C halten oder nach unten schwimmen. Auftauchen: Leertaste'); }
    } else if (T < 1.45) { p.schwimmt = false; p.vy = 0; p.luft = false; return false; }
    const hoch = (t.Space ? 1 : 0) - (t.KeyC ? 1 : 0), tief = p.pos.y < this.HOCH - 0.2, drei = tief || (vor > 0 && p.pitch < -0.5) || hoch < 0, v = (lauf && vor > 0 ? 4 : 2.8) * (p.koennen.lunge ? 1.2 : 1), s = Math.sin(p.yaw), c = Math.cos(p.yaw), cp = drei ? Math.cos(p.pitch) : 1, l = Math.max(1, Math.hypot(vor, seit));
    p.vel.x = damp(p.vel.x, ((-s * vor * cp + c * seit) / l) * v, 3.5, dt); p.vel.z = damp(p.vel.z, ((-c * vor * cp - s * seit) / l) * v, 3.5, dt); p.vy = damp(p.vy, drei ? clamp(vor * Math.sin(p.pitch) + hoch, -1, 1) * v * 0.95 : 0, 3.5, dt);
    bewege(p.pos, p.vel.x * dt, p.vel.z * dt, 0.4, 1.5); const b = W.boden(p.pos.x, p.pos.z, p.pos.y), unten = b - clamp(WASSER - b - 1.6, 0, 0.8), oben = this.HOCH + Math.sin(G.t * 1.7) * 0.035; p.pos.y += p.vy * dt; if (!drei) p.pos.y = damp(p.pos.y, oben, 5, dt); if (p.pos.y > oben) { p.pos.y = oben; p.vy = Math.min(0, p.vy); } if (p.pos.y < unten) { p.pos.y = damp(p.pos.y, unten, 14, dt); p.vy = Math.max(0, p.vy); }
    p.tempo = Math.hypot(p.vel.x, p.vy, p.vel.z); p.zugT = (p.zugT || 0) + dt * (0.35 + p.tempo * 0.27); if (p.zugT >= 1) { p.zugT -= 1; if (p.tempo > 0.8) { Ton.play('zug'); if (!p.getaucht) { FX.staub(V3(p.pos.x - s * 0.6, WASSER + 0.03, p.pos.z - c * 0.6), V3(0, 1, 0), 4, 0xdceae8, 0.6); if (lauf) laerm(p.pos, 9); } } } return true;
  },
  /* Luftvorrat, läuft immer mit; auch wer sich im Fluss duckt, hält die Luft an */
  atem(p, dt) {
    const nass = !p.pferd && !p.griff && p.auge().y < WASSER - 0.04 && W.hoehe(p.pos.x, p.pos.z) < WASSER - 0.5, max = this.luftMax(); if (nass !== p.getaucht) { p.getaucht = nass; if (nass) this.platsch(p.pos, 0.6); else Ton.play(p.atem < 8 ? 'japs' : 'zug'); }
    if (!nass) { p.atem = Math.min(max, p.atem + dt * max * 0.45); this.warn = false; return; } p.atem = Math.max(0, p.atem - dt); if (Math.random() < dt * (p.atem < 6 ? 7 : 1.6)) { const b = p.blick(); this.blase(p.auge().addScaledVector(b, 0.5).add(V3(rand(-0.12, 0.12), -0.22, rand(-0.12, 0.12)))); }
    if (p.atem < 8 && !this.warn) { this.warn = true; UI.meldung('Deine Luft wird knapp, tauch auf'); } if (p.atem <= 0 && (this.not = (this.not || 0) - dt) <= 0) { this.not = 1; p.schaden(16); }
  },
  /* Im Wasser bleiben Waffen und Würfe weg, nur das Messer geht */
  sperre(p) { if (!p.schwimmt && !p.getaucht) return; if (E.linksNeu && !(this.sagT > G.t)) { this.sagT = G.t + 4; UI.meldung('Im Wasser geht nur das Messer'); } E.linksNeu = false; E.neu.KeyR = E.neu.KeyG = false; },
  /* Schwimmzug der Arme in der Ego-Sicht: vor, zur Seite, zurück */
  arme(EA, A, V, messer) {
    const f = P1.zugT || 0, k = (1 - Math.cos(f * Math.PI * 2)) / 2, w = clamp(P1.tempo / 2, 0.25, 1), qL = QT().setFromEuler(new THREE.Euler(0.15, 0.5 * k, 0.5 + k * 0.5)).multiply(griffDreh.frei), q = [spiegelQ(qL), qL]; for (const i of messer ? [0] : [0, 1]) { const s = i ? -1 : 1; EA.setze(i, A[i].o.position, V3(s * (0.07 + 0.2 * k * w), -0.13 - 0.03 * k - (1 - w) * 0.03, -0.52 + 0.12 * k * w), q[i], V3(s * 0.9, -0.8, 0.3)); }
  },

  /* ---------- Blick unter Wasser ---------- */
  blick(cam) {
    const u = G.modus !== 'menu' && cam.position.y < WASSER - 0.02 && W.hoehe(cam.position.x, cam.position.z) < WASSER, s = W.scene, f = s.fog; if (u !== this.unter) { this.unter = u; Himmel.dom.visible = !u; this.huelle.visible = this.teilchen.visible = u; $('tauch').className = u ? 'an' : ''; f.near = u ? 0.5 : 90; f.far = u ? (WELT.fern ? 40 : 27) : 640; cam.far = u ? 80 : 1400; /* weiter sieht man im Trüben nicht */ cam.updateProjectionMatrix(); Ton.dumpf(u); } if (!u) return;
    const tag = 1 - Himmel.nacht * 0.82, t = clamp((WASSER - cam.position.y) / 11, 0, 1); f.color.set(WELT.fern ? 0x2f8aa4 : 0x3f8a86).lerp(_seeTief, t).multiplyScalar(tag); this.huelle.material.color.copy(f.color); this.huelle.position.copy(cam.position); this.huelle.material.fog = false; Himmel.sonne.intensity *= 0.75; Himmel.hemi.intensity += 0.5 * tag; Himmel.hemi.color.set(0x9ad0c8);
    const P = this.teilchen.geometry.attributes.position, S = this.pStart, c = cam.position, L = 14, um = (v, m) => m + ((((v - m + L / 2) % L) + L) % L) - L / 2; for (let i = 0; i < P.count; i++) P.setXYZ(i, um(S[i * 3] + Math.sin(G.t * 0.3 + i) * 0.3, c.x), Math.min(WASSER - 0.05, um(S[i * 3 + 1] - G.t * 0.05, c.y)), um(S[i * 3 + 2], c.z)); P.needsUpdate = true;
  }
};
const _seeTief = new THREE.Color(0x0f3a44);
