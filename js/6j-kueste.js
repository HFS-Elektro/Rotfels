'use strict';
/* Die Küste (Kapitel 2): Hafenstadt Salzhafen im Westen, offenes Meer im Osten. Gebaut wird sie erst beim ersten Besuch,
   WELT.tausche hat dann schon alle Felder der neuen Welt eingesetzt. Platz für die Insel (Etappe 3) ist östlich von x = 60.
   Der Kai liegt genau in Nord-Süd-Richtung bei x = KAI, weil Kollisionskästen nur achsparallel gehen. */
const KAI = -115.5, KUEH = 2.2, TURM = { x: -92, z: -165, h: 8 };
/* Stege: z = Mitte, b = Breite, x1 = Ende im Wasser; kopf = Querstück am Ende */
const STEGE = [{ z: -32, b: 5, x1: -72, kopf: 16 }, { z: 30, b: 4, x1: -84, kopf: 0 }];
/* Linie aus Stützpunkten [s, Höhe], dazwischen gerade */
function _linie(P, s) { if (s <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (s < P[i][0]) return lerp(P[i - 1][1], P[i][1], (s - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; }

const KUESTE = (WELTEN.kueste = {
  k: 'kueste', name: 'Salzhafen', unter: 'Endstation am Meer', stopp: 'Die Strömung ist zu stark, kehr um', tafel: V3(-237, KUEH + 0.7, -59), boote: [], moewen: [], licht: null, brandT: 3, moeweT: 6,

  /* ---------- Gelände ---------- */
  ufer(z) { return -120 + 48 * Math.exp(-(((z - TURM.z) / 38) ** 2)) * smooth(-92, -125, z) - smooth(95, 150, z) * 14 + smooth(95, 130, z) * Math.sin(z * 0.045) * 6; },
  form(x, z) {
    const n1 = fbm(x * 0.01 + 80, z * 0.01 + 20, 4, 61) - 0.5, rau = fbm(x * 0.06 + 9, z * 0.06 + 3, 3, 62) - 0.5, s = x - this.ufer(z), sued = smooth(97, 118, z), nord = smooth(-96, -122, z), land = smooth(-18, -75, s);
    const hs = KUEH + land * (2.2 + n1 * 9 + rau * 1.6), hn = KUEH + smooth(-96, -140, z) * (5.6 + n1 * 7 * land + rau * 1.4);
    const kai = _linie([[-1.5, KUEH], [3, -6], [60, -8.5], [220, -13.5]], s), strand = _linie([[-36, hs], [-14, 0.5], [0, WASSER], [14, -2.6], [60, -6.5], [220, -13.5]], s), klippe = _linie([[-6, hn], [5, -5], [50, -8], [220, -13.5]], s);
    let h = lerp(lerp(kai, strand, sued), klippe, nord); if (s > 6) h += n1 * 2.4 * smooth(6, 40, s);
    /* Berge im Hinterland, dazu der Hügel mit dem Tunnel */
    const b = Math.hypot(x, z) + n1 * 46; h += land * (smooth(300, 352, b) * (22 + rau * 16) + smooth(-296, -350, x) * (9 + rau * 8));
    const t = smooth(-300, -314, x) * (1 - smooth(18, 46, Math.abs(z + 62))); if (t > 0) h = Math.max(h, KUEH + (17 + rau * 9) * t);
    /* Trasse vor dem Tunnel, Stadt und Leuchtturm sind eben */
    if (x > -304 && x < -240) h = lerp(KUEH, h, smooth(4, 20, Math.abs(z + 62)));
    const d = Math.hypot(Math.max(0, -252 - x), Math.max(0, Math.abs(z - 2) - 88)); if (s < -1) h = lerp(KUEH, h, smooth(2, 26, d));
    return x > 50 ? Math.max(h, INSEL.form(x, z)) : lerp(TURM.h, h, smooth(8, 17, dist2d(x, z, TURM.x, TURM.z)));
  },
  /* Wege: Abstand zur nächsten Strecke */
  WEG: [[-245, 0, -123, 0], [-133, -88, -133, 92], [-216, -54, -212, -30], [-212, -30, -212, 0], [-133, 92, -150, 150], [-133, -88, -112, -128], [-112, -128, TURM.x, TURM.z + 6]],
  weg(x, z) { let b = 1e9; for (const [a, c, d, e] of this.WEG) { const X = d - a, Z = e - c, t = clamp(((x - a) * X + (z - c) * Z) / (X * X + Z * Z), 0, 1); b = Math.min(b, dist2d(x, z, a + X * t, c + Z * t)); } return b; },
  stadt(x, z) { return Math.hypot(Math.max(0, -238 - x, x + 118), Math.max(0, Math.abs(z - 4) - 76)); },
  /* wo nichts wachsen darf */
  frei(x, z, r = 0) { return x < this.ufer(z) - 4 - r && this.stadt(x, z) > 5 + r && this.weg(x, z) > 4 + r && dist2d(x, z, TURM.x, TURM.z) > 9 + r && !(x > -330 && x < -200 && Math.abs(z + 62) < 5 + r) && Math.hypot(x, z) < 380; },

  gelaende(scene) {
    const R = SEG + 1, H = W.H; for (let iz = 0; iz < R; iz++) for (let ix = 0; ix < R; ix++) H[iz * R + ix] = this.form(ix * CELL - HALF, iz * CELL - HALF); W.H0 = H;
    const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, SEG, SEG); g.rotateX(-Math.PI / 2); const P = g.attributes.position, N0 = P.count; for (let i = 0; i < N0; i++) P.setY(i, H[i]); g.computeVertexNormals();
    const C = h => new THREE.Color(h), sand = C(0xe6d3a4), duene = C(0xbfae78), gruen = C(0x8a9454), staub = C(0xcdb692), fels = C(0x9a8a78), fels2 = C(0x6f655c), nass = C(0x9c8a64), grund = C(0x8fa08a), tief = C(0x3f5a5c), IF = { sand, nass, fels, fels2, blatt: C(0x5d7a3c), moos: C(0x43622f), erde: C(0xa98e62) }, c = C(0), col = new Float32Array(N0 * 3), N = g.attributes.normal;
    for (let i = 0; i < N0; i++) {
      const x = P.getX(i), z = P.getZ(i), h = H[i], s = x - this.ufer(z), n1 = fbm(x * 0.022 + 5, z * 0.022 + 5, 4, 63), st = this.stadt(x, z), w = this.weg(x, z), strand = smooth(97, 118, z) * smooth(-44, -26, s), f = smooth(0.88, 0.72, N.getY(i)) * smooth(-2, 1, h);
      c.copy(duene).lerp(gruen, smooth(0.36, 0.6, n1) * 0.85).lerp(sand, strand); const pfad = Math.max(1 - smooth(2, 5, w), (1 - smooth(-1, 7, st)) * (0.45 + smooth(0.62, 0.4, n1) * 0.45)); c.lerp(staub, pfad * 0.85 * (1 - strand)); c.lerp(Math.sin(h * 1.3 + n1 * 6) > 0 ? fels : fels2, f); c.lerp(nass, smooth(-0.3, -1.2, h)); c.lerp(grund, smooth(-1.6, -4, h)).lerp(tief, smooth(-6, -13, h)); c.toArray(col, i * 3);
      W.gras[i] = clamp((0.3 + smooth(0.34, 0.56, n1) * 0.8) * (1 - pfad * 1.4) * (1 - strand) * (1 - f * 1.6) * smooth(0.2, 1.4, h), 0, 1); if (x > 100 && h > -7) { const g_ = INSEL.farbe(c, IF, x, z, h, N.getY(i)); c.toArray(col, i * 3); W.gras[i] = g_; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const U = g.attributes.uv; for (let i = 0; i < N0; i++) U.setXY(i, P.getX(i) / 5, -P.getZ(i) / 5); bodenKacheln(scene, g, W.bodenMat);
    /* Meer: reicht bis in den Dunst; darunter dunkler Grund jenseits der Karte */
    const m = (M.meer = M.wasser.clone()); m.color.set(0x28545c); m.opacity = 0.86; m.side = THREE.DoubleSide; m.forceSinglePass = true; m.normalScale = new THREE.Vector2(0.42, 0.42); const q = new THREE.PlaneGeometry(2600, 2600), V = q.attributes.uv; for (let i = 0; i < V.count; i++) V.setXY(i, V.getX(i) * 3, V.getY(i) * 3);
    const meer = new THREE.Mesh(q, m); meer.rotation.x = -Math.PI / 2; meer.position.set(900, WASSER, 0); meer.receiveShadow = true; meer.frustumCulled = false; const unten = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: 0x1c3a40 })); unten.rotation.x = -Math.PI / 2; unten.position.set(900, -16, 0); scene.add(meer, unten);
  },

  /* ---------- Pflanzen und Felsen ---------- */
  pflanzen(scene) {
    const r = seeded(2207), streu = (n, x0, x1, z0, z1, ok, fn) => { const L = []; for (let i = 0; i < n * 30 && L.length < n; i++) { const x = lerp(x0, x1, r()), z = lerp(z0, z1, r()), y = W.hoehe(x, z); if (ok(x, y, z)) L.push(fn(x, y, z)); } return L; }, flach = (x, z, n = 0.86) => W.normale(x, z).y > n;
    /* Palmen: gebogener Stamm, Wedel als geknickte Streifen */
    const S = new Batch(); S.add(loft([[0, -0.3, 0, 0.2, 0.2], [0.12, 1.6, 0, 0.15, 0.15], [0.45, 3.6, 0, 0.125, 0.125], [1, 5.5, 0, 0.11, 0.11]], 8, { up: V3(0, 0, 1) }), 0x8f7a5c); for (let i = 0; i < 4; i++) S.add(new THREE.SphereGeometry(0.13, 7, 6), 0x5a4428, 1 + Math.cos(i * 1.6) * 0.2, 5.35, Math.sin(i * 1.6) * 0.2);
    const pos = [], farb = [], nor = [], v = (a, k, q) => { const d = 2.7 * k, y = 5.55 + 0.75 * Math.sin(k * 2.4) - (1.3 + 0) * k * k, br = 0.46 * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) + 0.02; return [1 + Math.cos(a) * d - Math.sin(a) * br * q, y - Math.abs(q) * br * 0.55, Math.sin(a) * d + Math.cos(a) * br * q]; };
    for (let w = 0; w < 15; w++) { const a = w * 0.419 + (w % 2) * 0.2; for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const A = v(a, i / 6, 0), B = v(a, (i + 1) / 6, 0), D = v(a, i / 6, q), E = v(a, (i + 1) / 6, q); for (const t of [A, B, D, B, E, D]) { pos.push(...t); nor.push(0.2 * Math.cos(a), 0.95, 0.2 * Math.sin(a)); const hell = 0.7 + 0.5 * (i / 6); farb.push(0.085 * hell, 0.17 * hell, 0.035 * hell); } } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(farb, 3)); const wm = windMat(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), 0.013);
    const PA = [...streu(46, -230, -126, 104, 250, (x, y, z) => y > 0.7 && y < 9 && this.frei(x, z, 1) && flach(x, z), (x, y, z) => ({ x, y, z, s: 0.8 + r() * 0.5, r: r() * 6.28 })), ...[[-139, -14], [-139, 15], [-139, -88], [-139, 86], [-226, 12], [-246, -12], [-212, -50]].map(([x, z]) => ({ x, y: W.hoehe(x, z), z, s: 1 + r() * 0.3, r: r() * 6.28 }))];
    const SG = S.geometry(); this.palme = (L) => { inst(scene, SG, M.wood, L); inst(scene, wg, wm, L); for (const p of L) W.cyl(p.x, p.z, 0.2 * p.s, 5 * p.s, p.y); }; /* auch für die Insel */ inst(scene, SG, M.wood, PA); inst(scene, wg, wm, PA); for (const p of PA) W.cyl(p.x, p.z, 0.2 * p.s, 5 * p.s, p.y);
    inst(scene, karten(11, 0.5, 0.95, 3).geometry(), M.busch, streu(420, -380, -90, -330, 330, (x, y, z) => y > 1 && this.frei(x, z) && flach(x, z, 0.8), (x, y, z) => ({ x, y: y + 0.28, z, s: 0.6 + r() * 1.1, r: r() * 6.28, c: pick([0xffffff, 0xd8e0a8, 0xb8c890]) })));
    /* Felsen: an der Klippe, im Hinterland und unter Wasser */
    for (let k = 0; k < 2; k++) { const F = [...streu(70, -380, -60, -340, 330, (x, y, z) => y > 0.5 && this.frei(x, z, 1), (x, y, z) => ({ x, y: y - 0.1, z, s: r() < 0.25 ? 1.5 + r() * 2.2 : 0.3 + r() * 0.8, r: r() * 6.28, c: pick([0xa89a88, 0x8a7e70, 0xb8a890]) })), ...streu(34, -125, -45, -260, -100, (x, y, z) => y < 1 && y > -5 && dist2d(x, z, TURM.x, TURM.z) > 14, (x, y, z) => ({ x, y: y - 0.2, z, s: 1.2 + r() * 2.4, r: r() * 6.28, c: pick([0x7a7268, 0x686058]) })), ...streu(60, -112, 20, -90, 250, (x, y, z) => y < -3.5 && !(x < -66 && Math.abs(z) < 50), (x, y, z) => ({ x, y: y - 0.1, z, s: 0.3 + r() * 1.1, r: r() * 6.28, c: pick([0x8a8a70, 0x74806c]) }))]; inst(scene, weiss(steinGeo(k + 6)), M.rock, F, true, null, 200); for (const p of F) if (p.s > 0.6) { W.cyl(p.x, p.z, p.s * 0.82, p.s * 0.68, p.y, 'stein'); if (p.s > 0.9 && p.s < 2.6 && p.y > 0) W.cover.push({ x: p.x, z: p.z, r: p.s * 0.85 }); } }
    /* Heilkraut wächst auch hier */
    W.kraeuter = [];
  },

  /* ---------- Bauten ---------- */
  bahnhof() {
    const Z = -62, o = new Ort(-232, Z), gl = (a, b) => { for (let x = a; x < b; x++) o.box('wood', 0.24, 0.14, 2.4, 0x55402e, x, 0.07, 0); o.box('rock', b - a, 0.2, 3, 0x9a8a74, (a + b) / 2, -0.04, 0, { vary: 0.05 }); for (const s of [-0.72, 0.72]) o.box('metal', b - a, 0.12, 0.08, 0x8a8078, (a + b) / 2, 0.2, s); };
    gl(-76, 17); o.box('wood', 0.5, 1.3, 2.6, 0x6a4a30, 17.3, 0.75, 0, { solid: true });
    /* Bahnsteig mit Stufe davor, Tafel und Laternen wie im Tal */
    o.box('wood', 25, 0.7, 2.8, 0x94744e, 0, 0.35, 2.9, { solid: true, vert: true }).box('wood', 25.2, 0.08, 0.2, 0xc9ae80, 0, 0.68, 1.6).box('wood', 24, 0.35, 0.6, 0x7a5c40, 0, 0.175, 4.6, { solid: true }); for (const s of [-1, 1]) o.box('wood', 0.7, 0.35, 2.8, 0x7a5c40, s * 12.85, 0.175, 2.9, { solid: true });
    for (const x of [-10, 10]) { o.box('wood', 0.14, 2.6, 0.14, 0x5a4230, x, 2, 4); o.laterne(x, 3.1, 3.8); } o.at(-5, 4.05, Math.PI); for (const s of [-0.9, 0.9]) o.box('wood', 0.1, 1.7, 0.1, 0x5a4230, s, 1.5, 0); o.box('wood', 2.1, 0.75, 0.08, 0x3a2618, 0, 2.1, 0.04); o.schild('INS TAL', 1.9, 0.6, 0, 2.1, 0.1);
    o.at(0, 10.2, Math.PI).haus('SALZHAFEN', 11, 6, 4.2, 0x5f7f88); o.at(0, 0, 0); o.kiste(7.5, 3.7, 0.8, 0.7);
    lokBau(o, -22.6, 0); tenderBau(o, -15.2, 0); wagenBau(o, -8, 0, 0, 1); wagenBau(o, 0, 0, 0x8a3a26); wagenBau(o, 8, 0, 0, 1);
    /* Tunnelmund im Westen */
    for (const s of [-1, 1]) { o.box('rock', 12, 8, 6, 0x8a7a6a, -79, 2.6, s * 5, { solid: true, cm: 'stein' }); for (let i = 0; i < 4; i++) o.geo('rock', steinGeo(i + 2, 2), pick([0x9a8a78, 0x857868]), -74.5 - i * 2.6, 1.6 + (i % 2) * 2, s * (4.7 + (i % 2)), i, i, 0, 3); } o.box('rock', 12, 3.4, 6.6, 0x7a6c5e, -79, 6.9, 0, { solid: true, cm: 'stein' }); for (let i = 0; i < 4; i++) o.geo('rock', steinGeo(i, 2), pick([0x9a8a78, 0x857868]), -75 - i * 2.6, 8.2, i % 2 ? 1.5 : -1.3, i, i, 0, 2.8);
    for (const s of [-1.75, 1.75]) o.box('wood', 0.4, 5, 0.4, 0x6a4a30, -72.8, 2.5, s); o.box('wood', 0.45, 0.45, 4.4, 0x6a4a30, -72.8, 5.1, 0); o.col(1, 6, 4, -75, 3, 0, 'stein'); o.fertig();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), M.schwarz); m.position.set(-306.2, KUEH + 2.6, Z); m.rotation.y = Math.PI / 2; W.scene.add(m);
  },
  strasse() {
    const o = new Ort(-180, 0), X = 180, nord = (x, d) => o.at(x + X, -(10.6 + d / 2), 0), sued = (x, d) => o.at(x + X, 10.6 + d / 2, Math.PI), ost = (x, z) => o.at(x + X, z, Math.PI / 2);
    nord(-222, 11).haus('GASTHOF', 13, 11, 7.2, 0xb9a98a, { etage: 1 }); nord(-202, 10).haus('KAUFLADEN', 13, 10, 5, 0x5f8a8a, { krone: 1 }); nord(-182, 10).haus('SEEMANNSHEIM', 12, 10, 5.2, 0x8c6a58); nord(-161, 11).haus('ZOLLHAUS', 14, 11, 5.8, 0xd8d0bc, { krone: 1, tuer: 0x2c4a5a });
    sued(-203, 9).haus('SEILEREI', 11, 9, 4.4, 0x9a8a64); sued(-181, 13).haus('ZUM TRÜBEN ANKER', 17, 13, 7.4, 0x46606a, { etage: 1, krone: 1, tuerB: 1.9 }); sued(-159, 10).haus('FISCHHANDEL', 12, 10, 4.6, 0xa8b0a4);
    ost(-150, -42).haus('LAGERHAUS 1', 16, 11, 6, 0x7a5240, { tuerB: 3.2 }); ost(-150, 44).haus('LAGERHAUS 2', 16, 11, 6, 0x6f6a58, { tuerB: 3.2 }); ost(-150, 68).haus('WERFT', 17, 11, 6.2, 0x8c5a3c, { krone: 1, tuerB: 3.4 }); ost(-150, -68).haus('HAFENMEISTER', 10, 8, 4.6, 0xcfc6ae);
    for (const [x, z, w, c, r] of [[-202, -40, 8, 0x9ab0ac, 0], [-182, -42, 9, 0xc8b48c, 0], [-222, 44, 8, 0xb89a80, Math.PI], [-201, 47, 9, 0x8fa098, Math.PI], [-178, 50, 8, 0xd0c4a4, Math.PI], [-205, 72, 9, 0xa88c74, Math.PI]]) o.at(x + X, z, r).haus('', w, 7, 3.5, c, { ohneFront: 1 });
    W.laeden.push({ x: -202, y: 0, z: -9.2 });
    /* Schmied: offener Schuppen mit Werkbank */
    sued(-223, 9); for (const x of [-4, 0, 4]) for (const z of [-3.6, 3.6]) { o.box('wood', 0.24, 3.4, 0.24, 0x7a5c40, x, 1.7, z); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.15, 3.4, p.y); } o.box('wood', 9.2, 0.14, 8.6, 0x6a6258, 0, 3.6, 0, { rx: 0.12, vert: true }).box('wood', 8.4, 3.2, 0.14, 0x86745a, 0, 1.6, -3.7, { solid: true }).box('rock', 1.7, 1.1, 1.3, 0x8a7a70, -2.4, 0.55, -2.4, { solid: true, cm: 'stein' }).box('rock', 0.8, 3.4, 0.7, 0x8a7a70, -2.4, 2.6, -2.9);
    o.box('metal', 0.7, 0.24, 0.26, 0x4a4644, 0.6, 0.86, -0.4).box('metal', 0.34, 0.3, 0.2, 0x4a4644, 0.6, 0.62, -0.4).box('wood', 0.5, 0.5, 0.5, 0x5a4230, 0.6, 0.25, -0.4, { solid: true }).box('wood', 2.4, 0.1, 0.9, 0x9a744c, 2.6, 0.95, -2.8, { solid: true }); W.feuer.push(o.welt(-2.4, 1.15, -2.2)); o.schild('WERKBANK UND SCHMIED', 4.4, 0.7, 0, 3.05, 3.85);
    /* Straße beleben */
    o.at(0, 0, 0); for (const [x, z] of [[-214, -6.9], [-190, 6.9], [-170, 6.9]]) o.balken(x + X, z); for (const [x, z] of [[-196, -7.2], [-195.2, -7.6], [-175, 7.2], [-188, 7.3], [-152.5, 7.3], [-167, -7.2], [-210, 7.2]]) o.fass(x + X, z); for (const [x, z, s] of [[-209, -7.4, 1], [-164, 7.4, 1], [-163, 8, 0.8], [-174, -7.3, 0.9], [-153, -7.2, 0.9]]) o.kiste(x + X, z, s); o.wagen(-192 + X, -4.4); o.wagen(-168 + X, 4.6);
    for (const x of [-230, -211, -192, -171, -149]) for (const z of x === -149 ? [5.4] : [x % 2 ? 5.4 : -5.4]) { o.box('wood', 0.14, 3, 0.14, 0x4a4a48, x + X, 1.5, z); o.laterne(x + X, 3.2, z); }
    /* Wegweiser */ o.at(-216 + X, -25, Math.PI + 0.35); for (const s of [-1.4, 1.4]) o.box('wood', 0.16, 3, 0.16, 0x7a5c40, s, 1.5, 0); o.box('wood', 3.1, 0.9, 0.08, 0x3a2618, 0, 2.5, 0.04); o.schild('ZUM HAFEN', 3, 0.8, 0, 2.5, 0.1); o.fertig();
  },
  hafen() {
    const o = new Ort(-130, 0), D = 130, oben = KUEH + 0.05;
    /* Kaimauer: liegt über dem Abhang im Gelände */
    for (let z = -96; z < 96; z += 12) o.box('rock', 7.6, 9.4, 12.02, 0x8f887c, KAI - 3.8 + D, 0.05 - 4.7, z + 6, { solid: true, cm: 'stein', vary: 0.05 }); o.box('wood', 0.34, 0.24, 192, 0x6a5238, KAI - 0.17 + D, 0.16, 0);
    for (let z = -90; z <= 90; z += 15) if (!STEGE.some(s => Math.abs(z - s.z) < s.b)) { o.geo('metal', lathe([[0, 0], [0.24, 0], [0.18, 0.1], [0.17, 0.42], [0.28, 0.5], [0.24, 0.64], [0, 0.68]], 14), 0x2c2c2e, KAI - 1.1 + D, 0.05, z); const p = o.welt(KAI - 1.1 + D, 0, z); W.cyl(p.x, p.z, 0.25, 0.7, p.y); }
    /* Treppe ins Wasser, damit man wieder herauskommt */
    for (let i = 0; i < 12; i++) o.box('rock', 2.2, 9, 0.85, 0x9a9284, KAI + 1.1 + D, -0.35 - i * 0.4 - 4.5, 64 + i * 0.85, { solid: true, cm: 'stein' });
    for (const S of STEGE) this.steg(o, S, D);
    /* Kran */
    o.at(KAI - 3.5 + D, -56, 0).box('wood', 1.6, 0.5, 1.6, 0x5a4634, 0, 0.3, 0, { solid: true }).box('wood', 0.42, 6.4, 0.42, 0x6a5238, 0, 3.4, 0, { solid: true }).box('wood', 6.4, 0.3, 0.3, 0x6a5238, 2, 6.3, 0, { rz: 0.14 }).box('wood', 3.4, 0.2, 0.2, 0x6a5238, 1.2, 5.3, 0, { rz: 0.9 }).box('wood', 0.04, 3.6, 0.04, 0xb09a70, 4.9, 4.9, 0); o.box('wood', 1.1, 0.9, 1.1, 0xa37848, 4.9, 2.7, 0); o.at(0, 0, 0);
    /* Güter, Netze, Laternen */
    for (const [x, z, s] of [[-139, -50, 1.1], [-138.6, -48.7, 0.9], [-139.4, -35, 1], [-126, -20, 1], [-125, -19, 0.8], [-139, 38, 1.1], [-138.4, 51, 1], [-137.4, 51.6, 0.8], [-127, 12, 0.9], [-126, 72, 1], [-139, 76, 1]]) o.kiste(x + D, z, s); for (const q of [[-139, -50, 0.9, 1.1], [-138.4, 51, 0.8, 1]]) o.kiste(q[0] + D, q[1], q[2], q[3]);
    for (const [x, z] of [[-127, -21], [-138.4, -36.4], [-137.4, 39], [-126.5, 13.4], [-125, 73], [-138, -60], [-127, -74]]) o.fass(x + D, z); o.wagen(-134 + D, -12);
    for (const z of [-78, -46, -14, 18, 54, 82]) { o.box('wood', 0.14, 3.1, 0.14, 0x4a4a48, -124.5 + D, 1.55, z); o.laterne(-124.5 + D, 3.3, z); }
    for (const z of [56, 60]) { for (const s of [-1.6, 1.6]) o.box('wood', 0.1, 2.2, 0.1, 0x7a6046, -129 + D, 1.1, z + s); o.box('wood', 0.08, 0.08, 3.4, 0x7a6046, -129 + D, 2.1, z).box('cloth', 0.03, 1.5, 3.1, 0x8a8468, -128.95 + D, 1.3, z, { rz: 0.06 }); }
    o.fertig();
    /* Schild zum Strand, Feuerstelle, umgedrehtes Boot */
    const s = new Ort(-141, 112); for (const q of [-1.4, 1.4]) s.box('wood', 0.16, 2.6, 0.16, 0x7a5c40, q, 1.3, 0); s.box('wood', 3.1, 0.9, 0.08, 0x3a2618, 0, 2.2, -0.04); s.at(0, 0, Math.PI).schild('MUSCHELSTRAND', 3, 0.8, 0, 2.2, 0.1); s.fertig();
    const f = new Ort(-168, 148); f.feuer(0, 0); for (const [x, z, r] of [[-2.2, 0.4, 0.2], [0.6, 2.3, 1.7], [1.8, -1.6, 0.9]]) f.geo('wood', new THREE.CylinderGeometry(0.2, 0.22, 1.9, 9), 0x7a6650, x, 0.2, z, Math.PI / 2, 0, r); f.fertig();
  },
  /* Steg auf Pfählen in Höhe des Kais; darunter kann man hindurchschwimmen */
  steg(o, S, D) {
    const A = S.x0 ?? KAI, w = Math.sign(S.x1 - A), l = S.x1 - A, mx = A + l / 2, laengs = (a, b, z0, z1) => bohlen(Math.min(a, b), Math.max(a, b), z0, z1), bohlen = (x0, x1, z0, z1) => { for (let x = x0 + 0.2; x < x1; x += 0.4) o.box('wood', 0.36, 0.09, z1 - z0, 0x94795a, x + D, 0.02, (z0 + z1) / 2, { vary: 0.16 }); o.col(x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2 + D, -0.09, (z0 + z1) / 2); for (const q of [z0 + 0.2, z1 - 0.2]) o.box('wood', x1 - x0, 0.22, 0.2, 0x6a5238, (x0 + x1) / 2 + D, -0.13, q); };
    laengs(A, S.x1, S.z - S.b / 2, S.z + S.b / 2); const pf = (x, z, hoch) => { const y = W.hoehe(x, z) - KUEH - 0.5; o.geo('wood', new THREE.CylinderGeometry(0.16, 0.18, hoch - y, 9), 0x5a4a38, x + D, (hoch + y) / 2, z); W.cyl(x, z, 0.18, hoch - y, KUEH + y + 1); };
    for (let t = 4; t <= Math.abs(l) - 0.3; t += 6) for (const s of [-1, 1]) pf(A + w * t, S.z + s * (S.b / 2 + 0.12), 0.75); if (S.kopf) { const a = S.z - S.kopf / 2, b = S.z + S.kopf / 2; laengs(S.x1 - 5 * w, S.x1, a, S.z - S.b / 2); laengs(S.x1 - 5 * w, S.x1, S.z + S.b / 2, b); for (const x of [S.x1 - 4.8 * w, S.x1 - 0.1 * w]) for (const z of [a + 0.3, b - 0.3]) pf(x, z, 0.9); }
    for (const x of [mx - 8 * w, S.x1 - 2 * w]) { o.box('wood', 0.12, 2.5, 0.12, 0x5a4a38, x + D, 1.25, S.z + S.b / 2 - 0.3); o.laterne(x + D, 2.65, S.z + S.b / 2 - 0.3); } o.kiste(S.x1 - 3 * w + D, S.z - S.b / 2 + 0.7, 0.8, 0.065); o.fass(S.x1 - 4.2 * w + D, S.z - S.b / 2 + 0.6, 0.065);
  },
  turm(scene) {
    const o = new Ort(TURM.x, TURM.z), T = 11; o.geo('rock', new THREE.CylinderGeometry(2.0, 2.6, 12, 26), 0xe8e2d4, 0, 6, 0); for (const y of [3, 7.4]) o.geo('rock', new THREE.CylinderGeometry(lerp(2.64, 2.04, (y + 0.8) / 12), lerp(2.64, 2.04, (y - 0.8) / 12), 1.6, 26), 0x9a2e22, 0, y, 0); W.cyl(TURM.x, TURM.z, 2.35, 15, TURM.h);
    o.box('wood', 6.6, 0.2, 6.6, 0x6a5a48, 0, T - 0.1, 0, { solid: true }); for (const s of [-3.2, 3.2]) for (const y of [T + 0.55, T + 1]) { if (s < 0) o.box('wood', 6.5, 0.08, 0.08, 0xe0d8c4, 0, y, s); else for (const k of [-1, 1]) o.box('wood', 2.85, 0.08, 0.08, 0xe0d8c4, k * 1.82, y, s); o.box('wood', 0.08, 0.08, 6.5, 0xe0d8c4, s, y, 0); } for (const x of [-3.2, 3.2]) for (const z of [-3.2, 3.2]) { o.box('wood', 0.14, 1.1, 0.14, 0xe0d8c4, x, T + 0.5, z); o.box('wood', 0.2, 2.4, 0.2, 0x6a5a48, x * 0.72, T - 1.1, z * 0.72, { rx: z * 0.13, rz: -x * 0.13 }); } LEITER.bau(o, 0, 3.34, 0, 1, T);
    o.geo('glass', new THREE.CylinderGeometry(1.5, 1.5, 2, 16), 0xffffff, 0, 13, 0).geo('metal', new THREE.ConeGeometry(2.1, 1.5, 16), 0x7a2418, 0, 14.8, 0).geo('metal', new THREE.SphereGeometry(0.16, 10, 8), 0xb8924a, 0, 15.6, 0).geo('metal', new THREE.CylinderGeometry(1.7, 1.7, 0.14, 16), 0x3a3632, 0, 12.05, 0); o.at(-9.5, 1, Math.PI / 2).haus('', 7, 6, 3.3, 0xded6c2, { ohneFront: 1 }); o.at(0, 0, 0); o.fass(-4.6, 3.6); o.kiste(-4.8, 5, 0.9); o.fertig();
    /* zwei Lichtkegel, die nachts kreisen */
    const g = new THREE.CylinderGeometry(0.5, 7, 90, 18, 1, true); { const Y = g.attributes.position, C = new Float32Array(Y.count * 3); for (let i = 0; i < Y.count; i++) { const k = Y.getY(i) > 0 ? 1 : 0; C.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); } /* läuft in die Ferne aus */ g.translate(0, -45, 0); g.rotateX(Math.PI / 2); const m = (this.kegelMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.licht = new THREE.Group(); for (const r of [0, Math.PI]) { const q = new THREE.Mesh(g, m); q.rotation.y = r; this.licht.add(q); } this.licht.position.set(TURM.x, TURM.h + 13, TURM.z); this.licht.visible = false; scene.add(this.licht);
  },
  /* Schiffsrumpf: Spanten von Heck bis Bug, von beiden Seiten sichtbar (Stoff) */
  rumpf(b, l, br, h, col) {
    const sp = []; for (let i = 0; i <= 10; i++) { const t = i / 10, w = (br / 2) * (t < 0.55 ? lerp(0.72, 1, smooth(0, 0.45, t)) : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.46) ** 2))), hoch = h * (1 + 0.35 * (2 * t - 1) ** 2), x = (t - 0.5) * l; sp.push([[x, hoch, -w], [x, h * 0.4, -w * 0.86], [x, 0, -w * 0.2], [x, 0, w * 0.2], [x, h * 0.4, w * 0.86], [x, hoch, w]]); }
    const pos = [], uv = []; for (let i = 0; i < 10; i++) for (let k = 0; k < 5; k++) { const A = sp[i][k], B = sp[i + 1][k], C = sp[i + 1][k + 1], D = sp[i][k + 1]; for (const p of [A, B, C, A, C, D]) { pos.push(...p); uv.push(p[0] * 0.5, p[1] * 0.5 + p[2] * 0.2); } } for (let k = 1; k < 5; k++) for (const p of [sp[0][0], sp[0][k], sp[0][k + 1]]) { pos.push(...p); uv.push(p[2] * 0.5, p[1] * 0.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); b.add(g, col);
  },
  schiffe(scene) {
    const boot = (x, z, r, col, mast) => { const g = new THREE.Group(), s = new Batch(), h = new Batch(); this.rumpf(s, 6.4, 2.2, 0.95, col); h.box(3.4, 0.08, 1.1, 0x8a6c4a, -0.5, 0.32, 0).box(0.34, 0.07, 1.66, 0x9a7a54, -1.4, 0.72, 0).box(0.34, 0.07, 1.8, 0x9a7a54, 0.4, 0.72, 0); if (mast) { h.add(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 8), 0x7a6046, 0.9, 2.5, 0).add(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 8), 0x7a6046, -0.5, 1.5, 0, 0, 0, Math.PI / 2); s.add(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 9), 0xd8ccb0, -0.5, 1.66, 0, 0, 0, Math.PI / 2); } g.add(s.mesh(M.cloth), h.mesh(M.wood)); g.rotation.y = r; g.position.set(x, WASSER - 0.35, z); scene.add(g); return g; };
    for (const [x, z, r, c, m] of [[-96, -26.6, 0, 0x3f6a78, 1], [-106, 34.4, Math.PI, 0x8a3a2a, 1], [-92, 25.6, 0, 0x5a7a54, 0], [-101, -37.4, Math.PI, 0xb09a6a, 0]]) { const g = boot(x, z, r, c, m); this.boote.push({ g, y: WASSER - 0.35, r, t: this.boote.length * 1.7 }); W.addCol({ t: 'b', x0: x - 3, x1: x + 3, z0: z - 1, z1: z + 1, y0: WASSER - 0.5, y1: WASSER + 0.05, mat: 'holz' }); }
    /* am Strand liegt eins kieloben */
    { const x = -153, z = 138, g = boot(x, z, 0.5, 0x6a8a90, 0); g.rotation.set(Math.PI, 0.5, 0); g.position.y = W.hoehe(x, z) + 0.95; W.cyl(x, z, 1.25, 1, W.hoehe(x, z)); W.cover.push({ x, z, r: 1.6 }); }
    /* die beiden Segler stehen in 6k-schiff.js */
  },
  moeweBau(scene) {
    const b = new Batch(); b.add(new THREE.SphereGeometry(0.1, 9, 7), 0xf4f2ec, 0, 0, 0, 0, 0, 0, 0.9, 0.85, 2.3).add(new THREE.SphereGeometry(0.065, 8, 6), 0xf8f6f0, 0, 0.04, -0.23).add(new THREE.ConeGeometry(0.02, 0.08, 6), 0xe0a030, 0, 0.035, -0.32, -Math.PI / 2); const leib = b.geometry(), f = new Batch(); f.add(new THREE.BoxGeometry(0.55, 0.014, 0.16), 0xd8dade, 0.27, 0, 0).add(new THREE.BoxGeometry(0.28, 0.012, 0.11), 0x3a3c40, 0.66, 0, 0.03); const fl = f.geometry();
    for (let i = 0; i < 8; i++) { const g = new THREE.Group(), W2 = [1, -1].map(s => { const m = new THREE.Mesh(fl, M.cloth); m.scale.x = s; g.add(m); return m; }); g.add(new THREE.Mesh(leib, M.cloth)); scene.add(g); this.moewen.push({ g, f: W2, a: i * 1.9, R: 9 + (i % 4) * 7, h: 9 + (i * 5) % 9, x: [-95, -128, -80, TURM.x][i % 4], z: [-20, 40, 30, TURM.z][i % 4], v: 0.22 + (i % 3) * 0.05 }); }
  },
  leute() {
    const da = (pal, name, x, z, yaw, L) => { const m = new Mensch(pal, null), p = V3(x, W.boden(x, z, 4.5), z); m.root.position.copy(p); m.root.rotation.y = yaw; W.scene.add(m.root); let i = 0; const n = { name, pos: p, m, yaw, reden: () => { UI.dialog(L[i++ % L.length].map(t => (Array.isArray(t) ? t : [name, t]))); } }; G.npcs.push(n); return n; }, E_ = Math.PI;
    da('buerger', 'Schaffner', -226, -58.6, E_, [['Endstation! Weiter geht es nur noch mit dem Schiff.', 'Zurück ins Tal fährst du mit derselben Karte, so oft du willst.'], ['Dein Pferd reist im Güterwagen mit. Auf ein Schiff nimmt es hier niemand.']]);
    da('buerger', 'Krämer', -200, -8.9, E_, [['Seile, Schnaps, Patronen. Was ein Seemann braucht und was er lieber nicht brauchen sollte.'], ['Ich kaufe auch Felle. Im Winter ist es hier draußen kalt.']]);
    W.schmiede.push(da('buerger', 'Schmied', -221.5, 12.6, 2.4, [['Anker, Haken, Läufe. Eisen ist Eisen, nur das Salz frisst schneller.'], ['Die Werkbank gehört dir, solange du sie sauber hinterlässt.']]).pos);
    da('buerger', 'Wirt', -178.4, 9, 0, [['Der Anker ist trüb, das Bier ist es auch. Aber es ist billig.'], ['Heute ist es ruhig. Komm wieder, wenn eine Mannschaft an Land ist.']]);
    da('buerger', 'Hafenmeister', -142.6, -66, -E_ / 2, [['Zwei Stege, ein Kran und kein Schiff, das mir Ärger macht. So mag ich es.'], ['Die Kisten für diesen Harlan kamen alle hier an. Papiere in Ordnung, Männer nicht.'], ['Der Segler da draußen? Liegt seit einer Woche vor Anker und hat noch keine Flagge gezeigt.'], ['Die Sturmschwalbe am Nordsteg kannst du nehmen, ihr Kapitän schläft seinen Rausch aus. Mannschaft ist an Bord.', 'Das Ruder steht hinten oben. Und halt dich von der Krähe fern, wenn du keinen Ärger willst.']]);
    da('buerger', 'Fischer', -84, -30.6, -E_ / 2, [['Geh ruhig ins Wasser, es ist warm. Nur nicht zu weit hinaus, die Strömung holt jeden.'], ['Aus dem Hafenbecken kommst du über die Treppe am Kai. Oder du schwimmst zum Strand.']]);
    da('sheriff', 'Hafenwache', -146.6, -8.4, -E_ / 2, [['Zollhaus. Kein Zutritt für Reisende.'], ['Augen auf, Finger weg. Dann verstehen wir uns.']]);
    da('sheriff', 'Wachmann', -127.5, -28, E_ / 2, [['Der Steg ist frei. Noch.'], ['Wer hier etwas ablädt, zahlt beim Zoll. Auch bei Nacht. Gerade bei Nacht.']]);
    da('buerger', 'Turmwärter', TURM.x - 5, TURM.z + 7, 0.6, [['Hundertmal habe ich die Lampe geputzt, diesen Monat. Steig hinauf, oben siehst du, warum.'], ['Bei klarem Wetter liegt dort draußen Land. Auf meiner Karte ist da nichts.']]);
  },
  karte(g) { const f = v => (v + HALF) / CELL; g.fillStyle = '#4a2c1c'; g.fillRect(f(-306), f(-62) - 0.35, 91 / CELL, 0.7); for (let x = f(-306); x < f(-215); x += 2.4) g.fillRect(x, f(-62) - 1.1, 0.7, 2.2); g.fillStyle = '#7a5c40'; for (const S of STEGE) { g.fillRect(f(KAI), f(S.z - S.b / 2), (S.x1 - KAI) / CELL, S.b / CELL); if (S.kopf) g.fillRect(f(S.x1 - 5), f(S.z - S.kopf / 2), 5 / CELL, S.kopf / CELL); } { const S = INSEL.STEG; g.fillRect(f(S.x1), f(S.z - S.b / 2), (S.x0 - S.x1) / CELL, S.b / CELL); g.fillRect(f(S.x1), f(S.z - S.kopf / 2), 5 / CELL, S.kopf / CELL); } g.fillStyle = '#9a2e22'; g.beginPath(); g.arc(f(TURM.x), f(TURM.z), 1.4, 0, 7); g.fill(); },

  baue(scene) {
    this.gelaende(scene); this.bahnhof(); this.strasse(); this.hafen(); this.turm(scene); this.schiffe(scene); INSEL.baue(scene); SEGLER.baue(); this.pflanzen(scene); INSEL.pflanzen(scene, this.palme); MEER.baue(scene); HAFEN.baue(scene); this.palme = null; this.moeweBau(scene); this.leute(); INSEL.leute();
    for (const f of W.feuer) { const q = new THREE.Mesh(W.flammeGeo, M.flamme); q.position.copy(f); scene.add(q); } for (const c of W.cover) c.y = W.hoehe(c.x, c.z); karteZeichnen(g => this.karte(g));
  },

  /* ---------- Ankommen und Grenzen ---------- */
  /* Höhe, von der aus man an dieser Stelle den Boden sucht: über dem Wasser der Steg */
  hoch(x, z) { const h = W.hoehe(x, z); return h > 0 ? h + 1.2 : KUEH + 0.5; },
  pferd() { const q = V3(-243, 0, -54); W.schieben(q, 0.7); q.y = W.hoehe(q.x, q.z); return q; },
  ankunft(pos) {
    if (pos) { const q = V3(pos[0], 0, pos[1]); q.y = W.boden(q.x, q.z, this.hoch(q.x, q.z)); W.schieben(q, 0.4); q.y = W.boden(q.x, q.z, this.hoch(q.x, q.z)); if (q.y > WASSER) { const l = W.hoehe(q.x, q.z) > 0.2; return { x: q.x, y: q.y, z: q.z, yaw: pos[2], pferd: l && !INSEL.seite(q) ? freiePos(q.x, q.z, 6) : this.pferd(), tier: l ? freiePos(q.x, q.z, 5) : q.clone() }; } }
    const x = -223.5, z = -59; return { x, y: W.boden(x, z, KUEH + 1.2), z, yaw: -2.55, pferd: this.pferd(), tier: V3(-240.5, KUEH, -55.2) };
  },
  gruss() { if (!this.begruesst) { this.begruesst = true; UI.dialog([['Du', 'Salz in der Luft. Und Wasser, so weit man sieht.'], ['Du', 'Hier sind Ezras Gewehre an Land gekommen. Sehen wir uns den Hafen an.']]); } },
  grenze(p) { if (SEGLER.halte(p) || p.x <= -22) return; if (INSEL.seite(p)) INSEL.grenze(p); else p.x = -22; },
  /* auf der Insel bleibt das Pferd im Hafen */ ohnePferd: p => INSEL.seite(p),
  /* nächste Stelle, an der ein Pferd ohne Reiter aus dem Wasser kommt: am Strand südlich vom Kai */
  ufer_(p) { if (p.x > -124 && p.z < 104) { if (p.x > -75) return p.z < -12 && p.x > -72 ? V3(-54, 0, -8) /* um das Schiff am Nordsteg herum */ : p.z < 42 ? V3(-64, 0, 46) : V3(-100, 0, 124); if (p.z < -42 && Math.abs(p.x + 84.5) > 2.5) return V3(-84.5, 0, -46); if (p.z < -20) return V3(-84.5, 0, -18); return p.z < 38 ? V3(-79, 0, 41) : V3(-100, 0, 124); } return V3(-160, 0, Math.max(132, p.z)); },
  ORTE: [['Hafenbahnhof', -232, -56], ['Salzhafen', -188, 0], ['Hafen', -104, 0], ['Leuchtturm', TURM.x, TURM.z], ['Muschelstrand', -150, 150], ['Küstenwald', -262, 96]],
  namen() { return [...this.ORTE, ...INSEL.orte()].map(([name, x, z]) => ({ name, x, z })); },
  punkte(P, s) { P(this.tafel, '#e8dcc0', s); INSEL.punkte(P, s); SEGLER.punkte(P, s); }, ziel: () => HAFEN.ziel() || SEGLER.ziel() || INSEL.ziel(),
  text: () => HAFEN.text() || SEGLER.text() || INSEL.text() || 'Kapitel 2, Salzhafen: Sieh dich im Hafen um oder geh am Nordsteg an Bord. Zurück ins Tal geht es mit dem Zug',

  update(dt) {
    for (const b of this.boote) { b.t += dt; const k = b.k || 1; b.g.position.y = b.y + Math.sin(b.t * 0.9) * 0.07 * k; b.g.rotation.set(Math.sin(b.t * 0.8) * 0.045 * k, b.r, Math.sin(b.t * 0.63 + 1) * 0.03 * k); }
    for (const m of this.moewen) { m.a += dt * m.v; const s = Math.sin(m.a * 2.3) > 0.1 ? 1 : 0.15; m.s = damp(m.s || 0, s, 2, dt); m.g.position.set(m.x + Math.cos(m.a) * m.R, m.h + Math.sin(m.a * 1.7) * 1.4 + (m.z === TURM.z ? 14 : 0), m.z + Math.sin(m.a) * m.R); m.g.rotation.set(0, Math.PI - m.a, 0.2, 'YXZ'); const f = Math.sin(G.t * 8 + m.a * 9) * 0.55 * m.s + 0.12; m.f[0].rotation.z = f; m.f[1].rotation.z = -f; }
    const n = smooth(0.35, 0.8, Himmel.nacht || 0); this.licht.visible = n > 0.01; this.kegelMat.opacity = n * 0.2; this.licht.rotation.y += dt * 0.55;
    INSEL.update(dt); MEER.update(dt);
    /* Brandung und Möwen */
    const p = P1.pos, s = p.x - this.ufer(p.z); if ((this.brandT -= dt) < 0) { this.brandT = rand(3.4, 5.2); const i = INSEL.seite(p) ? INSEL.d(p.x, p.z) : 0; if (i > 0) { const M_ = INSEL.M, l = dist2d(p.x, p.z, M_.x, M_.z) || 1, k = (l + i + 3) / l; if (i < 45) Ton.play('brandung', V3(M_.x + (p.x - M_.x) * k, WASSER, M_.z + (p.z - M_.z) * k)); } else if (s > -90) Ton.play('brandung', V3(Math.max(p.x, this.ufer(p.z)) + 4, WASSER, p.z + rand(-8, 8))); } if ((this.moeweT -= dt) < 0) { this.moeweT = rand(5, 13); const m = pick(this.moewen); if (m.g.position.distanceTo(p) < 80 && !(Himmel.nacht > 0.7)) Ton.play('moewe', m.g.position); }
  }
});
