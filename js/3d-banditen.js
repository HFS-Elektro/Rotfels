'use strict';
/* Aussehen der Banditen: BANDLOOK ist die Liste der Outfits, jedes ein Eintrag in PALETTEN und LOOK (Name bande0 …).
   Dazu Hutformen, Patronengurt, Augenklappe, Deckenrolle, Eisenplatte und Dynamitgurt als Zubehör (gebaut in zubehoer, 3b-modelle.js).
   Welches Outfit ein Bandit trägt, folgt aus seiner Nummer (nid). In der gemeinsamen Runde sehen ihn deshalb alle gleich,
   ohne dass etwas zusätzlich übertragen wird. Neues Outfit: hinten eine Zeile anhängen. */
const BANDROH = [
  /* Modell, Ton, Hutform, Hutfarbe, Tuch, Extras, Kleidung, Kopf */
  ['weste', 0xe6d8c6, '', 0x231f1c, 0x7a1d18, { maske: 1 }],
  ['jacke', 0xd8c0a4, '', 0x6b4c30, 0x2c3440, {}],
  ['hemd', 0xd2bfa4, '', 0x3c332a, 0x5a5a3a, { maske: 1 }],
  ['bart', 0xa08a70, '', 0x8a7050, 0x9a7a30, {}],
  ['hemd', 0xffffff, 'sombrero', 0xa8864e, 0xa8341f, { gurt: 1 }, { hemd: 'weiss', hose: 'braun' }],
  ['bart', 0xffffff, 'melone', 0x1c1917, 0x34506e, { rolle: 0x5a5a4a }, { hemd: 'gruen', hose: 'schwarz' }],
  ['weste', 0xffffff, 'flach', 0x4a2e1c, 0xb09468, { mantel: 0x7a6446 }, { hemd: 'rot', hose: 'braun' }],
  ['jacke', 0xffffff, 'kappe', 0x33435a, 0xb8a040, { klappe: 1 }, { hemd: 'blau', hose: 'sand' }, { haar: 'rot', bart: 'schnurr' }],
  ['hemd', 0xffffff, 'melone', 0x4a3a2c, 0x262220, { maske: 1, gurt: 1 }, { hemd: 'rot', hose: 'schwarz', muster: 'karo' }],
  ['sakko', 0x8a8078, 'zylinder', 0x181618, 0x6a1020, {}, {}],
  ['jeans', 0xffffff, 'sombrero', 0x3a2a20, 0xd6cfc0, { klappe: 1 }, { hemd: 'schwarz', hose: 'schwarz' }, { haar: 'schwarz', bart: 'schnurr' }],
  ['bart', 0xffffff, 'flach', 0x9a8a6e, 0x8c261c, { gurt: 1 }, { hemd: 'sand', hose: 'blau', muster: 'streif' }],
  ['weste', 0xffffff, 'melone', 0x2a2420, 0x4a5a34, {}, { hemd: 'lila', hose: 'sand' }],
  ['jacke', 0xffffff, 'flach', 0x1c1816, 0x1c1816, { maske: 1, mantel: 0x2a2624 }, { hemd: 'schwarz', hose: 'schwarz' }],
  ['hemd', 0xffffff, 'kappe', 0x6a645c, 0x8a8276, { rolle: 0x7a6a50 }, { hemd: 'sand', hose: 'gruen' }],
  ['jeans', 0xffffff, 'flach', 0x6e2c1a, 0xb08a4c, { mantel: 0x5a4630 }, { hemd: 'weiss', hose: 'braun', muster: 'streif' }, { haar: 'grau', bart: 'voll' }],
  ['sakko', 0xb09070, 'sombrero', 0x8a6238, 0x34506e, { maske: 1, gurt: 1 }, {}],
  ['bart', 0xffffff, 'kappe', 0x2a3a52, 0xb09468, { gurt: 1 }, { hemd: 'blau', hose: 'blau' }],
  ['jacke', 0xffffff, 'melone', 0x6a645c, 0x8c261c, {}, { hemd: 'gruen', hose: 'braun', muster: 'karo' }, { haar: 'blond', bart: 'voll' }],
  ['weste', 0xffffff, 'sombrero', 0x5a4632, 0xb08a4c, { maske: 1, rolle: 0x8c3a28 }, { hemd: 'gruen', hose: 'braun' }],
  ['hemd', 0xffffff, 'flach', 0xb8986a, 0x54385e, { klappe: 1, gurt: 1 }, { hemd: 'blau', hose: 'sand', muster: 'streif' }],
  ['jeans', 0xffffff, 'melone', 0x1c1816, 0x8c261c, { rolle: 0x4a5a34 }, { hemd: 'rot', hose: 'blau' }, { haar: 'schwarz', bart: 'stoppeln' }],
  ['bart', 0xffffff, 'sombrero', 0x7a5a38, 0x262220, { mantel: 0x4a3a34 }, { hemd: 'weiss', hose: 'sand' }],
  ['jacke', 0xffffff, 'zylinder', 0x3a2c24, 0x4a5a34, { klappe: 1, rolle: 0x6a452a }, { hemd: 'lila', hose: 'schwarz' }, { haar: 'grau', bart: 'lang' }]
];
/* Besondere Gegnerarten mit festem Aussehen (GTYP in 4-kampf.js) */
const BANDEXTRA = {
  ezra: ['sakko', 0x9a90a0, 'zylinder', 0x121014, 0x5a1420, { platte: 1, mantel: 0x1c1a20 }, {}],
  schlaeger: ['bart', 0xffffff, 'melone', 0x16120f, 0x3a1410, { platte: 1 }, { hemd: 'schwarz', hose: 'braun' }],
  doppel: ['weste', 0xffffff, 'flach', 0x121010, 0xa8341f, { gurt: 1, mantel: 0x2a2024 }, { hemd: 'schwarz', hose: 'schwarz' }],
  werfer: ['weste', 0xffffff, 'kappe', 0x7a2a1c, 0xb0862c, { dynamit: 1, rolle: 0x8a7a5a }, { hemd: 'sand', hose: 'gruen' }],
  /* die sechs großen Gesuchten (6g-steckbriefe.js) */
  s_amos: ['jeans', 0xffffff, 'flach', 0x5a564e, 0x3f4a3a, { mantel: 0x55584a, rolle: 0x6a5a44 }, { hemd: 'gruen', hose: 'braun' }, { haar: 'grau', bart: 'lang' }],
  s_ned: ['hemd', 0xffffff, 'kappe', 0x0f0e10, 0x0f0e10, { maske: 1 }, { hemd: 'schwarz', hose: 'schwarz' }],
  s_frieda: ['weste', 0xffffff, 'melone', 0x8a2a1a, 0xd09a30, { dynamit: 1, gurt: 1, maske: 1 }, { hemd: 'rot', hose: 'sand' }, { haar: 'rot' }],
  s_juno: ['weste', 0xffffff, 'sombrero', 0xd8c8a4, 0x7a2a5a, { mantel: 0xc8b48c, maske: 1 }, { hemd: 'lila', hose: 'weiss' }],
  s_barnaby: ['bart', 0xffffff, 'kappe', 0x6a5238, 0x8a7a5a, { mantel: 0x4a3c2e }, { hemd: 'braun', hose: 'gruen' }],
  s_abel: ['sakko', 0x7a8090, 'zylinder', 0x1a1c24, 0x3a5a8a, { gurt: 1 }, {}],
  s_ruben: ['sakko', 0xa07a70, 'zylinder', 0x2c1a16, 0xa8341f, { gurt: 1 }, {}],
  /* Pirateninsel (6l-insel.js): der Steuermann der Krähe und zwei Outfits für die Leute von Kielwasser */
  steuermann: ['jacke', 0xffffff, 'flach', 0x14141a, 0x8c1f1a, { mantel: 0x20242e, gurt: 1 }, { hemd: 'weiss', hose: 'schwarz', muster: 'streif' }, { haar: 'grau', bart: 'voll' }],
  insler0: ['hemd', 0xffffff, 'sombrero', 0xc8a868, 0x3a8a8a, {}, { hemd: 'weiss', hose: 'blau' }],
  insler1: ['weste', 0xffffff, 'kopftuch', 0x2f8a86, 0xd8b04a, {}, { hemd: 'sand', hose: 'braun' }]
};
/* Die Leute der Krähe: an Bord und auf der Insel. Sie heißen bande24, 25, 26, damit Gegner sie über look bekommen. BANDROH bleibt, wie es ist, sonst sähen alle anderen Banditen anders aus */
const BANDKRAEHE = [
  ['hemd', 0xffffff, 'kopftuch', 0x8c1f1a, 0x14141a, { gurt: 1 }, { hemd: 'weiss', hose: 'schwarz', muster: 'streif' }],
  ['bart', 0xffffff, 'kopftuch', 0x1a1a20, 0x8c1f1a, { klappe: 1 }, { hemd: 'rot', hose: 'blau', muster: 'streif' }],
  ['weste', 0xffffff, 'kopftuch', 0x26324a, 0xb9a06a, { rolle: 0x4a4a50 }, { hemd: 'weiss', hose: 'blau', muster: 'streif' }]
];
const kraehenLook = n => ({ look: BANDROH.length + (Math.abs(Math.floor(n)) % BANDKRAEHE.length) });
const BANDKLEID = {};
{
  const dazu = (id, [modell, ton, hutart, hut, tuch, extra, kleid = {}, kopf]) => { PALETTEN[id] = { ...PALETTEN.bandit1, hut, tuch, hutart, ...extra, extra: !!(extra.gurt || extra.klappe || extra.rolle || extra.platte || extra.dynamit), mantel: extra.mantel ? 1 : 0, weste: extra.mantel || 0x3f3a30 }; LOOK[id] = [modell, ton, '']; BANDKLEID[id] = { kleid, kopf }; };
  [...BANDROH, ...BANDKRAEHE].forEach((r, i) => dazu('bande' + i, r)); for (const k in BANDEXTRA) dazu(k, BANDEXTRA[k]);
}
const BANDLOOK = {
  n: BANDROH.length,
  /* 11 und 24 sind teilerfremd: Nachbarn sehen nie gleich aus */
  nr: nid => ((Math.floor(nid) * 11) % BANDROH.length + BANDROH.length) % BANDROH.length,
  /* Größe schwankt etwas, ebenfalls nach der Nummer */
  gr: nid => 0.955 + ((Math.floor(nid) * 7) % 10) * 0.0105,
  /* Nach dem Start ein Outfit nach dem anderen fertig machen, solange das Menü offen ist; rest() erledigt beim Spielstart, was noch fehlt.
     Am Handy sind die Bilder kleiner und nur jedes zweite Outfit wird gefärbt, der Rest trägt die Farben des Modells */
  offen: [], r: null,
  plan(r) { let n = 0; this.r = r; this.offen = Object.keys(BANDKLEID).map(id => [id, Object.keys(BANDKLEID[id].kleid).length > 0 && !(TOUCH.an && n++ % 2 && !BANDEXTRA[id])]); const f = () => { if (this.offen.length) { this.eins(); setTimeout(f, 90); } }; setTimeout(f, 400); },
  rest() { while (this.offen.length) this.eins(); },
  eins() { const [id, farbe] = this.offen.shift(); if (farbe) this.faerbe(id); grob(grob(zubehoer(id, LOOK[id][0]), 0.035), 0.07); if (!this.offen.length) AUSSEHEN.zone = {}; /* die Zonen werden nicht mehr gebraucht und belegen Speicher */ },
  faerbe(id) {
    const leer = { haut: '', haar: '', hemd: '', hose: '', muster: '' }; {
      const { kleid, kopf } = BANDKLEID[id], [modell, ton] = LOOK[id];
      const L = menschMat(modell, ton, '').map(m => m.clone()), klein = t => { const c = document.createElement('canvas'), q = t.image; c.width = c.height = TOUCH.an ? 512 : 768; if (q.width <= c.width) return t; c.getContext('2d').drawImage(q, 0, 0, c.width, c.height); const k = new THREE.CanvasTexture(c); k.flipY = t.flipY; k.colorSpace = t.colorSpace; k.anisotropy = t.anisotropy; t.dispose(); return k; };
      const b = AUSSEHEN.kleidung(modell, { ...leer, ...kleid }, ton); if (b) L[0].map = klein(b); if (kopf) { const h = AUSSEHEN.kopfBild(modell, { ...leer, ...kopf }, 'cowboy'); if (h) L[1].map = klein(h); } for (const m of L) this.r.initTexture(m.map); BANDKLEID[id].mat = L;
    }
  },
  mat: (id, sonst) => (BANDKLEID[id] && BANDKLEID[id].mat) || sonst
};

/* ---------- Hüte ---------- */
function hutBau(F, p, neu, modell) {
  const top = F.top, k = umriss(F, top - 0.095, top - 0.05, ['Head']), b = neu([F.id.Head, 1]), sx = (k.rx + 0.007) / 0.088, sz = (k.rz + 0.007) / 0.106, y = top - (modell === 'jeans' ? 0.292 : 0.262), dreh = (R, n = 22, m) => vloft(R.map(r => [r[0] + y, r[1] * sx, r[2] * sz, k.x, k.z]), n, m), band = 0x1c1410;
  /* w = Breite der Krempe, auf = wie weit sie außen hochsteht, quer = seitlich aufgebogen */
  const krempe = (w, auf, quer, lang = 1.1) => { const r = f => 0.07 + (w - 0.07) * f, g = lathe([[0.07, 0.004], [r(0.42), 0], [r(0.83), 0.002 + auf * 0.4], [w, 0.008 + auf], [r(0.83), 0.012 + auf * 0.4], [r(0.42), 0.012], [0.07, 0.016]], 36), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, q.getY(i) + x * x * quer - z * z * quer * 0.3); q.setX(i, x * 0.92 * sx); q.setZ(i, z * lang * sz); } g.computeVertexNormals(); b.add(g, p.hut, k.x, y + 0.188, k.z, 0.05); };
  if (p.hutart === 'kappe') { /* Feldmütze mit Schirm, nach vorn geneigt */ const X = k.rx + 0.009, Z = k.rz + 0.009; b.add(vloft([[top - 0.105, X, Z, k.x, k.z], [top - 0.06, X, Z, k.x, k.z], [top + 0.012, X * 0.95, Z * 0.9, k.x, k.z - 0.012], [top + 0.03, X * 0.8, Z * 0.76, k.x, k.z - 0.02], [top + 0.032, 0.01, 0.01, k.x, k.z - 0.02]], 22), p.hut).add(new THREE.CylinderGeometry(1, 1, 0.008, 22, 1, false, Math.PI / 2, Math.PI), band, k.x, top - 0.1, k.z - Z * 0.62, 0.2, 0, 0, X * 0.9, 1, Z * 0.95).add(vloft([[top - 0.106, X + 0.002, Z + 0.002, k.x, k.z], [top - 0.084, X + 0.002, Z + 0.002, k.x, k.z]], 22, 1), band); return; }
  if (p.hutart === 'kopftuch') { /* eng am Kopf, hinten geknotet, zwei Zipfel */ const X = k.rx + 0.008, Z = k.rz + 0.008, hi = k.z + Z; b.add(vloft([[top - 0.088, X, Z, k.x, k.z], [top - 0.05, X, Z, k.x, k.z], [top - 0.012, X * 0.95, Z * 0.95, k.x, k.z], [top + 0.012, X * 0.72, Z * 0.74, k.x, k.z], [top + 0.02, X * 0.4, Z * 0.42, k.x, k.z], [top + 0.022, 0.01, 0.01, k.x, k.z]], 24), p.hut).add(vloft([[top - 0.09, X + 0.003, Z + 0.003, k.x, k.z], [top - 0.068, X + 0.003, Z + 0.003, k.x, k.z]], 24, 1), p.tuch).add(new THREE.SphereGeometry(0.02, 10, 8), p.hut, k.x, top - 0.085, hi + 0.008); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.02, 0.13, 6), p.hut, k.x + s * 0.022, top - 0.15, hi + 0.018, Math.PI + 0.12, 0, s * 0.25, 1, 1, 0.4); return; }
  if (p.hutart === 'sombrero') { krempe(0.315, 0.05, 0.25, 1.02); b.add(dreh([[0.18, 0.088, 0.106], [0.24, 0.08, 0.098], [0.32, 0.055, 0.068], [0.375, 0.034, 0.04], [0.39, 0.01, 0.012]]), p.hut).add(dreh([[0.192, 0.09, 0.109], [0.226, 0.086, 0.104]], 22, 1), p.tuch); }
  else if (p.hutart === 'melone') { krempe(0.152, 0.018, 0.9); b.add(dreh([[0.18, 0.089, 0.107], [0.225, 0.09, 0.108], [0.27, 0.08, 0.097], [0.3, 0.056, 0.07], [0.314, 0.028, 0.036], [0.317, 0.006, 0.008]]), p.hut).add(dreh([[0.192, 0.0905, 0.1095], [0.214, 0.092, 0.111]], 22, 1), band); }
  else if (p.hutart === 'zylinder') { krempe(0.16, 0.014, 0.8); b.add(dreh([[0.18, 0.088, 0.106], [0.25, 0.084, 0.101], [0.34, 0.088, 0.105], [0.352, 0.084, 0.101], [0.353, 0.01, 0.012]]), p.hut).add(dreh([[0.192, 0.0895, 0.1085], [0.226, 0.0875, 0.1065]], 22, 1), p.tuch); }
  else { /* flach: gerader Kopf, waagerechte Krempe */ krempe(0.205, 0, 0.15); b.add(dreh([[0.18, 0.088, 0.106], [0.235, 0.086, 0.104], [0.262, 0.082, 0.1], [0.268, 0.074, 0.092], [0.266, 0.01, 0.014]]), p.hut).add(dreh([[0.194, 0.0895, 0.1085], [0.21, 0.089, 0.108]], 22, 1), 0xb0a080); }
}

/* ---------- Zubehör ---------- */
function banditenTeile(F, p, neu, box) {
  const top = F.top, id = F.id, rumpf = ['Spine', 'Spine1', 'Spine2', 'Pelvis'], H = [1.02, 1.12, 1.22, 1.32, 1.42].map(y => [y, umriss(F, y, y, rumpf)]);
  /* Umfang des Rumpfes in jeder Höhe, dazwischen gemittelt */
  const um = y => { let i = 0; while (i < H.length - 2 && y > H[i + 1][0]) i++; const f = clamp((y - H[i][0]) / (H[i + 1][0] - H[i][0]), 0, 1), a = H[i][1], b = H[i + 1][1]; return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), rx: lerp(a.rx, b.rx, f), rz: lerp(a.rz, b.rz, f) }; };
  if (p.gurt || p.dynamit) { /* schräg von der linken Schulter zur rechten Hüfte */
    const b = neu([id.Spine2, 0.55], [id.Spine1, 0.45]), N = 34, P = i => { const a = (i / N) * Math.PI * 2, y = 1.25 - Math.cos(a) * 0.19, u = um(y), eng = y > 1.36 ? 0.82 : 1; return V3(u.x - Math.cos(a) * Math.min(u.rx, 0.185) * eng, y, u.z - Math.sin(a) * (u.rz + 0.014)); };
    for (let i = 0; i < N; i++) { const q = P(i), n = P(i + 1), m = q.clone().add(n).multiplyScalar(0.5), d = n.clone().sub(q), l = d.length(), aus = V3(m.x, 0, m.z).normalize(), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().normalize(), V3().crossVectors(aus, d).normalize(), aus)); b.add(box(l * 1.12, 0.052, 0.008), 0x4a2c18, m.x, m.y, m.z, e.x, e.y, e.z); if (Math.abs(aus.z) < 0.35) continue; const w = m.clone().addScaledVector(aus, 0.009), oben = V3().crossVectors(aus, d).normalize(), r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), oben)); if (p.dynamit) { if (i % 2) { const s = w.addScaledVector(aus, 0.012); b.add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.15, 9), 0xa82a1c, s.x, s.y, s.z, r.x, r.y, r.z).add(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5), 0xd8c8a0, s.x + oben.x * 0.095, s.y + oben.y * 0.095, s.z, r.x, r.y, r.z); } } else b.add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.045, 6), 0xc09848, w.x, w.y, w.z, r.x, r.y, r.z); }
  }
  if (p.klappe) { const b = neu([id.Head, 1]), y = top - 0.128, k = umriss(F, y, y, ['Head']), X = k.rx + 0.003, Z = k.rz + 0.003; b.add(new THREE.SphereGeometry(1, 12, 8), 0x14100e, k.x + 0.032, y, k.z - Z * 0.93, 0, -0.32, 0, 0.024, 0.02, 0.009).add(vloft([[y + 0.008, X, Z, k.x, k.z], [y + 0.014, X, Z, k.x, k.z]], 24, 1), 0x14100e); }
  if (p.rolle) { const u = um(1.36), b = neu([id.Spine2, 1]); b.add(new THREE.CylinderGeometry(0.068, 0.068, 0.42, 14), p.rolle, u.x, 1.37, u.z + u.rz + 0.062, 0, 0, Math.PI / 2 + 0.12); for (const s of [-0.13, 0.13]) b.add(new THREE.CylinderGeometry(0.071, 0.071, 0.022, 14), 0x3a2012, u.x + s, 1.37 + s * 0.12, u.z + u.rz + 0.062, 0, 0, Math.PI / 2 + 0.12); }
  if (p.platte) { /* gebogene Eisenplatte vor Brust und Bauch, mit Nieten und Riemen */
    const b = neu([id.Spine2, 0.5], [id.Spine1, 0.5]), eisen = 0x6c7074, rand_ = 0x3e4144, W2 = 1.18, g = (y0, y1, a, f, dick) => { const o = um(clamp((y0 + y1) / 2, 1.02, 1.42)); b.add(new THREE.CylinderGeometry(1, 1, y1 - y0, 20, 1, true, Math.PI - a, a * 2), f, o.x, (y0 + y1) / 2, o.z, 0, 0, 0, o.rx + dick, 1, o.rz + dick + 0.012); };
    g(1.04, 1.24, W2, eisen, 0.03); g(1.225, 1.43, W2 * 0.92, eisen, 0.036); g(1.035, 1.055, W2, rand_, 0.034); g(1.222, 1.24, W2, rand_, 0.041); g(1.415, 1.435, W2 * 0.92, rand_, 0.04);
    for (const y of [1.075, 1.205, 1.27, 1.39]) { const u = um(y); for (let i = -3; i <= 3; i++) { const a = i * 0.33; b.add(new THREE.SphereGeometry(0.0085, 7, 5), 0x9a9ea2, u.x + Math.sin(a) * (u.rx + 0.04), y, u.z - Math.cos(a) * (u.rz + 0.052)); } }
    for (const s of [-1, 1]) { const u = um(1.42); const v = [[1.42, -u.rz - 0.03], [1.492, -0.055], [1.5, 0.03], [1.4, u.rz + 0.012], [1.12, u.rz + 0.014]]; for (let i = 0; i < 4; i++) { const [y0, z0] = v[i], [y1, z1] = v[i + 1]; b.add(box(0.045, 0.01, Math.hypot(y1 - y0, z1 - z0) + 0.012), 0x3a2012, u.x + s * 0.105, (y0 + y1) / 2, u.z + (z0 + z1) / 2, -Math.atan2(y1 - y0, z1 - z0), 0, 0); } }
  }
}
