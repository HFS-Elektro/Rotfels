'use strict';
/* Figuren: Menschen, Pferde, Wild und Waffenmodelle. Blickrichtung aller Modelle: -Z */

const UPV = { up: V3(0, 0, 1) };
const vloft = (rows, seg = 12, sub = 3) => loft(rows.map(r => [r[3] || 0, r[0], r[4] || 0, r[1], r[2]]), seg, { ...UPV, sub });

/* ---------- Waffen ---------- */
const WAFFEN = {
  revolver: { name: 'Revolver', taste: 1, dmg: 38, takt: 0.36, mag: 6, laden: 1.9, streu: 0.012, ruck: 0.042, reichw: 120, munition: 'rev', sound: 'schuss', max: 60, zoom: 1.65, visier: 0.086 },
  lightning: { name: 'Schnellfeuer-Revolver', taste: 2, dmg: 25, takt: 0.17, mag: 6, laden: 1.5, streu: 0.017, ruck: 0.024, reichw: 85, munition: 'rev', sound: 'leicht', max: 60, zoom: 1.5, visier: 0.086 },
  gewehr: { name: 'Repetiergewehr', taste: 3, dmg: 58, takt: 0.72, mag: 12, laden: 2.7, streu: 0.005, ruck: 0.05, reichw: 260, munition: 'gew', sound: 'gewehr', max: 72, lang: true, hebel: true, zoom: 2.2, visier: 0.108 },
  flinte: { name: 'Doppelflinte', taste: 4, dmg: 19, kugeln: 10, takt: 0.42, mag: 2, laden: 2.1, streu: 0.048, ruck: 0.11, reichw: 60, munition: 'schrot', sound: 'flinte', max: 30, lang: true, zoom: 1.4, visier: 0.094 },
  sharps: { name: 'Sharps-Büffelgewehr', taste: 5, dmg: 190, takt: 0.5, mag: 1, laden: 1.9, streu: 0.0015, ruck: 0.13, reichw: 420, munition: 'sharps', sound: 'sharps', max: 24, lang: true, zoom: 2.6, visier: 0.11 },
  bogen: { name: 'Bogen', taste: 6, dmg: 72, takt: 0.3, mag: 1, laden: 0.55, streu: 0.006, ruck: 0.006, reichw: 90, munition: 'pfeil', sound: 'sehne', max: 24, lang: true, zoom: 1.6, visier: 0.062, still: true },
  /* Vom Raumschiff (6c-portale.js). strahl = Farbe des Schusses, auto = Taste halten, nah = Hiebwaffe ohne Munition */
  blaster: { name: 'Blaster', taste: 7, dmg: 46, takt: 0.17, mag: 24, laden: 1.2, streu: 0.005, ruck: 0.012, reichw: 300, munition: 'zelle', sound: 'blaster', max: 96, zoom: 1.7, visier: 0.105, strahl: 0x46e6ff, auto: true },
  schwert: { name: 'Laserschwert', taste: 8, dmg: 160, takt: 0.42, mag: 1, laden: 1, streu: 0.002, ruck: 0, reichw: 3, munition: 'keine', sound: 'schwung', max: 0, zoom: 1.02, visier: 0.1, nah: true },
  /* Aus der Gegenwart (6d-gegenwart.js). fremd = der Schmied kennt sie nicht, fern = Blickwinkel im Zielfernrohr */
  uzi: { name: 'Uzi', taste: 9, dmg: 24, takt: 0.085, mag: 32, laden: 1.7, streu: 0.016, ruck: 0.011, reichw: 95, munition: 'neun', sound: 'uzi', max: 192, zoom: 1.45, visier: 0.104, auto: true, fremd: true },
  sniper: { name: 'Scharfschützengewehr', taste: 0, dmg: 260, takt: 1.15, mag: 5, laden: 2.5, streu: 0.0008, ruck: 0.1, reichw: 600, munition: 'nato', sound: 'sniper', max: 40, lang: true, hebel: true, zoom: 2.6, visier: 0.112, fern: 7.5, fremd: true },
  /* Aus den Minen in den Bergen (6f-minen.js), ohne Zahlentaste. pfeil = verschießt sichtbare Bolzen mit diesem Tempo, anlauf = Sekunden, bis die Läufe drehen, schwer = bremst beim Gehen. Neue Waffen immer hinten anhängen, die Runde überträgt die Stelle */
  armbrust: { name: 'Armbrust', dmg: 165, takt: 0.5, mag: 1, laden: 1.5, streu: 0.002, ruck: 0.012, reichw: 140, munition: 'bolzen', sound: 'sehne', max: 24, lang: true, zoom: 2.1, visier: 0.105, still: true, pfeil: 88, fremd: true },
  gatling: { name: 'Tragbare Gatling', dmg: 27, takt: 0.075, mag: 80, laden: 4.2, streu: 0.019, ruck: 0.009, reichw: 130, munition: 'kette', sound: 'leicht', max: 240, lang: true, zoom: 1.3, visier: 0.125, auto: true, anlauf: 0.55, schwer: true, fremd: true },
  /* Aus der Höhle auf der Pirateninsel (6l-insel.js). Hiebwaffe wie das Laserschwert, schneller, schwächer und ohne Abwehr */
  entermesser: { name: 'Entermesser', dmg: 74, takt: 0.37, mag: 1, laden: 1, streu: 0.002, ruck: 0, reichw: 2.5, munition: 'keine', sound: 'messer', max: 0, zoom: 1.02, visier: 0.1, nah: true }
};
const _waffenCache = {};
function waffenModell(art) {
  if (!_waffenCache[art]) {
    const s = new Batch(), w = new Batch(), h = new Batch(), l = new Batch(), C = (r, l, n = 14) => new THREE.CylinderGeometry(r, r, l, n), blau = 0x3b3835, dunkel = 0x1f1d1c, messing = 0xb98f4a, holz = 0x6e3d20, q = Math.PI / 2;
    const kolben = () => w.add(loft([[0, 0.035, 0.04, 0.017, 0.028], [0, 0.01, 0.12, 0.017, 0.024], [0, -0.018, 0.2, 0.019, 0.038], [0, -0.035, 0.32, 0.021, 0.058], [0, -0.04, 0.41, 0.021, 0.064]], 14), holz) && s.add(new THREE.BoxGeometry(0.04, 0.126, 0.008), dunkel, 0, -0.04, 0.415);
    if (art === 'revolver' || art === 'lightning') {
      const L = art === 'revolver' ? 0.19 : 0.125, blau = art === 'revolver' ? 0x3b3835 : 0xa9adb3, holz = art === 'revolver' ? 0x6e3d20 : 0x1c1613, vz = -0.085 - L + 0.012;
      s.add(C(0.0105, L), blau, 0, 0.05, -0.085 - L / 2, q).add(C(0.006, L - 0.04, 8), blau, 0.004, 0.031, -0.075 - (L - 0.04) / 2, q).add(loft([[0, 0.066, 0.012, 0.007, 0.004], [0, 0.0665, -0.04, 0.008, 0.005], [0, 0.066, -0.09, 0.008, 0.007]], 12), blau).add(loft([[0, 0.044, -0.074, 0.0115, 0.026], [0, 0.046, -0.088, 0.0125, 0.025], [0, 0.049, -0.1, 0.0115, 0.015]], 16), blau).add(C(0.0225, 0.007, 22), blau, 0, 0.04, -0.0145, q).add(loft([[0, 0.038, -0.012, 0.0125, 0.03], [0, 0.036, 0.008, 0.0145, 0.031], [0, 0.028, 0.026, 0.0125, 0.024], [0, 0.016, 0.034, 0.008, 0.014]], 16), blau).add(loft([[0, 0.011, 0.012, 0.009, 0.006], [0, 0.0105, -0.04, 0.009, 0.006], [0, 0.017, -0.09, 0.009, 0.008]], 12), blau);
      /* Kimme und Korn auf einer Linie (y = 0,086), der Hahn bleibt darunter */
      s.add(loft([[0, 0.056, vz + 0.004, 0.0024, 0.017], [0, 0.07, vz + 0.001, 0.0018, 0.012], [0, 0.0855, vz, 0.0014, 0.005]], 10, UPV), dunkel).add(new THREE.SphereGeometry(0.0021, 10, 8), 0xfff0c0, 0, 0.0838, vz + 0.0055); for (const x of [-0.0068, 0.0068]) s.add(new THREE.BoxGeometry(0.0026, 0.019, 0.005), dunkel, x, 0.0765, 0.002); s.add(new THREE.BoxGeometry(0.0162, 0.007, 0.006), dunkel, 0, 0.0675, 0.002).add(new THREE.TorusGeometry(0.02, 0.0028, 6, 16), messing, 0, -0.008, -0.03, 0, q).add(new THREE.BoxGeometry(0.004, 0.022, 0.005), dunkel, 0, -0.004, -0.03, 0.3).add(loft([[0, 0.048, 0.02, 0.0035, 0.006], [0, 0.056, 0.032, 0.0035, 0.005], [0, 0.058, 0.046, 0.0045, 0.003]], 8, UPV), dunkel);
      w.add(loft([[0, 0.03, 0.018, 0.013, 0.02], [0, -0.01, 0.035, 0.0145, 0.02], [0, -0.05, 0.05, 0.016, 0.022], [0, -0.085, 0.052, 0.018, 0.026], [0, -0.095, 0.05, 0.014, 0.02]], 14, UPV), holz);
      h.add(C(0.0225, 0.052, 18), blau, 0, 0, 0, q); for (let i = 0; i < 6; i++) h.add(C(0.0062, 0.0535, 8), messing, Math.cos(i * 1.047) * 0.0145, Math.sin(i * 1.047) * 0.0145, 0, q);
    } else if (art === 'gewehr') {
      s.add(C(0.0115, 0.56), blau, 0, 0.058, -0.46, q).add(C(0.0095, 0.5), blau, 0, 0.033, -0.43, q).add(loft([[0, 0.036, 0.05, 0.012949999999999998, 0.03075], [0, 0.036, 0.038000000000000006, 0.0185, 0.041], [0, 0.036, -0.16799999999999998, 0.0185, 0.041], [0, 0.036, -0.18, 0.0148, 0.0328]], 16, { sub: 2 }), messing).add(loft([[0, 0.07, 0.03, 0.013, 0.01], [0, 0.0705, -0.07, 0.013, 0.0115], [0, 0.068, -0.17, 0.012, 0.01]], 14, { sub: 1.6 }), blau).add(loft([[0, 0.066, -0.72, 0.003, 0.014], [0, 0.09, -0.722, 0.0021, 0.009], [0, 0.1075, -0.724, 0.0017, 0.004]], 10, UPV), dunkel).add(new THREE.SphereGeometry(0.0027, 10, 8), 0xfff0c0, 0, 0.105, -0.7195).add(new THREE.BoxGeometry(0.017, 0.014, 0.012), dunkel, 0, 0.076, -0.24).add(loft([[-0.0055, 0.082, -0.24, 0.0022, 0.004], [-0.0098, 0.094, -0.24, 0.0017, 0.003], [-0.0082, 0.1085, -0.24, 0.0012, 0.002]], 8, UPV), dunkel).add(loft([[0.0055, 0.082, -0.24, 0.0022, 0.004], [0.0098, 0.094, -0.24, 0.0017, 0.003], [0.0082, 0.1085, -0.24, 0.0012, 0.002]], 8, UPV), dunkel).add(loft([[0, 0.052, 0.044, 0.003, 0.006], [0, 0.06, 0.056, 0.003, 0.004], [0, 0.061, 0.066, 0.004, 0.0025]], 8, UPV), 0x4a4038).add(C(0.018, 0.018), messing, 0, 0.046, -0.6, q);
      w.add(loft([[0, 0.036, -0.17, 0.02, 0.024], [0, 0.036, -0.3, 0.022, 0.027], [0, 0.038, -0.42, 0.019, 0.024]], 14), holz); kolben();
      h.add(new THREE.TorusGeometry(0.03, 0.0045, 6, 18), messing, 0, -0.03, 0.05, 0, q, 0, 1, 0.75, 1.5).add(new THREE.BoxGeometry(0.007, 0.007, 0.07), messing, 0, -0.008, -0.03);
    } else if (art === 'flinte') {
      for (const x of [-0.0135, 0.0135]) s.add(C(0.0135, 0.62), blau, x, 0.055, -0.42, q).add(C(0.0105, 0.004), 0x0a0a0a, x, 0.055, -0.731, q).add(loft([[x * 1.3, 0.05, 0.03, 0.0045, 0.008], [x * 1.4, 0.063, 0.042, 0.0038, 0.005], [x * 1.4, 0.066, 0.054, 0.0045, 0.003]], 10, UPV), dunkel); s.add(loft([[0, 0.036, 0.045, 0.0189, 0.026999999999999996], [0, 0.036, 0.033, 0.027, 0.036], [0, 0.036, -0.108, 0.027, 0.036], [0, 0.036, -0.12, 0.0216, 0.0288]], 16, { sub: 2 }), 0x6a6058).add(new THREE.BoxGeometry(0.006, 0.006, 0.6), dunkel, 0, 0.07, -0.42).add(new THREE.BoxGeometry(0.0024, 0.02, 0.008), dunkel, 0, 0.081, -0.72).add(new THREE.SphereGeometry(0.0034, 12, 8), 0xfff0c0, 0, 0.0912, -0.718).add(new THREE.BoxGeometry(0.0028, 0.022, 0.005), dunkel, -0.009, 0.0835, -0.16).add(new THREE.BoxGeometry(0.0028, 0.022, 0.005), dunkel, 0.009, 0.0835, -0.16).add(new THREE.BoxGeometry(0.021, 0.008, 0.006), dunkel, 0, 0.0725, -0.16).add(new THREE.TorusGeometry(0.024, 0.003, 6, 16), dunkel, 0, -0.012, -0.02, 0, q);
      w.add(loft([[0, 0.03, -0.13, 0.026, 0.018], [0, 0.028, -0.25, 0.028, 0.02], [0, 0.032, -0.36, 0.022, 0.014]], 14), 0x5a2f1a); kolben();
    } else if (art === 'bogen') {
      /* Kurzbogen: Griff vorn, Wurfarme zum Schützen gebogen, Pfeil liegt auf der z-Achse */
      const arm = k => loft([[0, 0, -0.4, 0.015, 0.012], [0, k * 0.1, -0.405, 0.014, 0.009], [0, k * 0.25, -0.39, 0.0145, 0.007], [0, k * 0.4, -0.35, 0.012, 0.006], [0, k * 0.5, -0.3, 0.009, 0.005], [0, k * 0.56, -0.285, 0.006, 0.005], [0, k * 0.575, -0.29, 0.002, 0.002]], 12, UPV);
      w.add(arm(1), 0x8a5a32).add(arm(-1), 0x8a5a32); for (const [y, f, l] of [[0, 0x6a2a1c, 0.11], [0.3, 0xd8c8a0, 0.02], [-0.3, 0xd8c8a0, 0.02], [0.33, 0x2c6a72, 0.016], [-0.33, 0x2c6a72, 0.016]]) w.add(new THREE.CylinderGeometry(0.0165, 0.0165, l, 12), f, 0, y, y ? -0.373 : -0.401, y ? Math.sign(y) * 0.2 : 0);
      h.add(C(0.0042, 0.62, 8), 0xc8ac78, 0.016, 0.012, -0.31, q).add(new THREE.ConeGeometry(0.0085, 0.03, 4), 0x3a3a3c, 0.016, 0.012, -0.633, -q, 0, 0, 1, 1, 1); for (let i = 0; i < 3; i++) h.add(new THREE.BoxGeometry(0.0015, 0.017, 0.075), i ? 0x6a2a1c : 0xe8e0d0, 0.016 + Math.sin(i * 2.094) * 0.011, 0.012 + Math.cos(i * 2.094) * 0.011, -0.05, 0, 0, -i * 2.094);
    } else if (art === 'blaster') {
      const hell = 0xc9ced4, grau = 0x4c5158, L = (l.add.bind(l)), cy = 0x46e6ff;
      s.add(new THREE.SphereGeometry(1, 20, 14), hell, 0, 0.048, 0.034, 0, 0, 0, 0.0222, 0.0343, 0.017).add(loft([[0, 0.048, 0.036, 0.0215, 0.0335], [0, 0.048, 0.03, 0.022, 0.034], [0, 0.048, -0.1, 0.023, 0.035], [0, 0.05, -0.15, 0.017, 0.024]], 16, { sub: 2 }), hell).add(C(0.0135, 0.15, 18), grau, 0, 0.052, -0.21, q).add(C(0.0185, 0.022, 18), hell, 0, 0.052, -0.282, q).add(C(0.018, 0.012, 18), hell, 0, 0.052, -0.19, q).add(C(0.018, 0.012, 18), hell, 0, 0.052, -0.225, q);
      s.add(C(0.011, 0.13, 14), grau, 0, 0.0155, -0.12, q).add(new THREE.BoxGeometry(0.01, 0.014, 0.1), dunkel, 0, 0.0855, -0.05).add(new THREE.TorusGeometry(0.02, 0.0028, 6, 16), grau, 0, -0.004, -0.035, 0, q); for (const x of [-0.009, 0.009]) s.add(new THREE.BoxGeometry(0.003, 0.02, 0.006), dunkel, x, 0.1, 0.005); s.add(new THREE.BoxGeometry(0.003, 0.034, 0.006), dunkel, 0, 0.087, -0.282);
      w.add(loft([[0, 0.03, 0.018, 0.013, 0.02], [0, -0.01, 0.035, 0.0145, 0.02], [0, -0.05, 0.05, 0.016, 0.022], [0, -0.085, 0.056, 0.018, 0.026], [0, -0.095, 0.056, 0.012, 0.02]], 14, UPV), 0x24272c);
      for (const x of [-1, 1]) L(new THREE.BoxGeometry(0.002, 0.007, 0.1), cy, x * 0.0232, 0.052, -0.045); L(C(0.0145, 0.005, 18), cy, 0, 0.052, -0.207, q); L(C(0.0075, 0.004, 14), 0xe8ffff, 0, 0.052, -0.2935, q); L(new THREE.SphereGeometry(0.0024, 10, 8), 0xff5a3a, 0, 0.105, -0.279); L(C(0.0118, 0.03, 14), cy, 0, 0.0155, -0.12, q);
    } else if (art === 'uzi') {
      const sw = 0x26282b, st = 0x34373b, B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
      s.add(B(0.04, 0.062, 0.25), st, 0, 0.048, -0.075).add(B(0.034, 0.012, 0.25), sw, 0, 0.084, -0.075).add(B(0.043, 0.008, 0.2), sw, 0, 0.034, -0.08).add(B(0.043, 0.008, 0.2), sw, 0, 0.058, -0.08).add(C(0.016, 0.03, 16), sw, 0, 0.052, -0.213, q).add(C(0.0095, 0.07, 16), st, 0, 0.052, -0.245, q).add(C(0.0055, 0.004, 12), 0x0a0a0a, 0, 0.052, -0.281, q).add(C(0.009, 0.018, 12), sw, 0, 0.095, -0.1);
      for (const x of [-0.009, 0.009]) s.add(B(0.003, 0.02, 0.006), dunkel, x, 0.099, 0.03); s.add(B(0.02, 0.006, 0.008), dunkel, 0, 0.09, 0.03).add(B(0.0028, 0.022, 0.006), dunkel, 0, 0.0935, -0.185).add(new THREE.SphereGeometry(0.0022, 10, 8), 0xfff0c0, 0, 0.1025, -0.181).add(new THREE.TorusGeometry(0.022, 0.003, 6, 16), sw, 0, -0.006, -0.035, 0, q).add(B(0.004, 0.02, 0.005), dunkel, 0, -0.002, -0.03, 0.3);
      /* eingeklappte Schulterstütze und Magazin im Griff */ for (const x of [-0.024, 0.024]) s.add(B(0.004, 0.014, 0.2), sw, x, 0.022, -0.06); s.add(B(0.05, 0.05, 0.007), sw, 0, 0.03, 0.055).add(B(0.022, 0.12, 0.034), st, 0, -0.14, 0.03).add(B(0.027, 0.008, 0.04), sw, 0, -0.2, 0.03);
      w.add(B(0.032, 0.115, 0.048), 0x1b1c1e, 0, -0.035, 0.03).add(B(0.036, 0.09, 0.03), 0x232527, 0, -0.035, 0.032).add(B(0.046, 0.034, 0.1), 0x1b1c1e, 0, 0.018, -0.14);
    } else if (art === 'sniper') {
      const sw = 0x25272a, st = 0x33363a, gr = 0x4a5142, B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
      s.add(loft([[0, 0.05, 0.06, 0.012, 0.018], [0, 0.05, 0.045, 0.019, 0.025], [0, 0.05, -0.19, 0.019, 0.025], [0, 0.052, -0.215, 0.015, 0.017]], 16, { sub: 2 }), st).add(C(0.0135, 0.3, 18), st, 0, 0.055, -0.36, q).add(C(0.0105, 0.36, 18), st, 0, 0.055, -0.66, q).add(C(0.017, 0.075, 18), sw, 0, 0.055, -0.865, q).add(C(0.007, 0.004, 12), 0x0a0a0a, 0, 0.055, -0.905, q); for (const z of [-0.845, -0.87]) s.add(B(0.037, 0.012, 0.01), 0x0a0a0a, 0, 0.055, z);
      /* Zielfernrohr */ s.add(C(0.0135, 0.24, 20), sw, 0, 0.112, -0.08, q).add(lathe([[0, 0], [0.0135, 0], [0.0225, 0.05], [0.0225, 0.11], [0, 0.11]], 22), sw, 0, 0.112, -0.17, -q).add(lathe([[0, 0], [0.0135, 0], [0.019, 0.02], [0.019, 0.06], [0, 0.06]], 22), sw, 0, 0.112, 0.02, q).add(C(0.0205, 0.002, 20), 0x284a78, 0, 0.112, -0.281, q).add(C(0.0165, 0.002, 20), 0x1a2a40, 0, 0.112, 0.081, q).add(C(0.008, 0.02, 14), sw, 0, 0.132, -0.07).add(C(0.008, 0.02, 14), sw, 0.02, 0.112, -0.07, 0, 0, q); for (const z of [-0.14, -0.01]) s.add(B(0.022, 0.03, 0.016), dunkel, 0, 0.087, z);
      s.add(B(0.026, 0.06, 0.085), sw, 0, -0.012, -0.1).add(new THREE.TorusGeometry(0.022, 0.003, 6, 16), sw, 0, -0.002, -0.02, 0, q).add(C(0.005, 0.045, 10), 0x8a9096, 0.035, 0.045, 0.03, 0, 0, q + 0.4).add(new THREE.SphereGeometry(0.0095, 12, 8), sw, 0.058, 0.036, 0.03); for (const x of [-0.016, 0.016]) s.add(C(0.0055, 0.24, 10), sw, x, 0.012, -0.44, q);
      w.add(loft([[0, 0.028, -0.18, 0.023, 0.026], [0, 0.03, -0.34, 0.022, 0.024], [0, 0.034, -0.52, 0.018, 0.018]], 16), gr).add(loft([[0, 0.03, 0.04, 0.018, 0.03], [0, 0.022, 0.12, 0.018, 0.026], [0, 0.01, 0.22, 0.02, 0.046], [0, 0.0, 0.33, 0.021, 0.062], [0, -0.004, 0.41, 0.021, 0.064]], 14), gr).add(loft([[0, 0.02, 0.02, 0.014, 0.02], [0, -0.03, 0.04, 0.0155, 0.021], [0, -0.08, 0.058, 0.0165, 0.023], [0, -0.09, 0.058, 0.012, 0.016]], 14, UPV), 0x22252a).add(B(0.03, 0.022, 0.14), 0x2c302a, 0, 0.072, 0.26).add(B(0.042, 0.13, 0.014), 0x18191b, 0, -0.004, 0.418);
    } else if (art === 'armbrust') {
      /* Bogen quer vorn, Sehne zur Nuss gespannt, Bolzen (h) in der Rinne */
      const B = (a, b, c) => new THREE.BoxGeometry(a, b, c); kolben(); w.add(loft([[0, 0.03, 0.05, 0.018, 0.03], [0, 0.036, -0.1, 0.021, 0.026], [0, 0.04, -0.28, 0.019, 0.022], [0, 0.044, -0.47, 0.017, 0.02]], 14), 0x5a3520);
      s.add(B(0.03, 0.01, 0.34), dunkel, 0, 0.061, -0.27).add(C(0.014, 0.034, 14), messing, 0, 0.066, -0.07, 0, 0, q).add(new THREE.TorusGeometry(0.022, 0.003, 6, 16), dunkel, 0, -0.008, -0.02, 0, q).add(B(0.05, 0.03, 0.05), 0x54504a, 0, 0.05, -0.45).add(new THREE.TorusGeometry(0.035, 0.005, 6, 18), 0x54504a, 0, 0.03, -0.505);
      for (const k of [-1, 1]) { s.add(loft([[0, 0.052, -0.455, 0.008, 0.014], [k * 0.1, 0.052, -0.45, 0.008, 0.013], [k * 0.2, 0.052, -0.415, 0.007, 0.011], [k * 0.28, 0.052, -0.36, 0.005, 0.008]], 10, UPV), 0x6a7078); const a = V3(k * 0.28, 0.056, -0.36), b = V3(0, 0.07, -0.075), v = b.clone().sub(a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.clone().normalize())); w.add(new THREE.CylinderGeometry(0.0022, 0.0022, v.length(), 5), 0xd8ccb0, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, e.x, e.y, e.z); s.add(B(0.003, 0.03, 0.005), dunkel, k * 0.008, 0.096, -0.04); }
      s.add(B(0.0026, 0.036, 0.006), dunkel, 0, 0.086, -0.455).add(new THREE.SphereGeometry(0.0026, 10, 8), 0xfff0c0, 0, 0.104, -0.452);
      h.add(C(0.005, 0.32, 8), 0xb89868, 0, 0, 0, q).add(new THREE.ConeGeometry(0.0095, 0.035, 4), 0x3a3a3c, 0, 0, -0.175, -q); for (const k of [0, q]) h.add(B(0.0015, 0.024, 0.05), 0xa8341f, 0, 0, 0.13, 0, 0, k);
    } else if (art === 'gatling') {
      const B = (a, b, c) => new THREE.BoxGeometry(a, b, c); s.add(lathe([[0, 0], [0.05, 0], [0.056, 0.03], [0.056, 0.17], [0.044, 0.2], [0, 0.2]], 24), messing, 0, 0.04, 0.03, -q).add(new THREE.TorusGeometry(0.047, 0.006, 8, 26), messing, 0, 0.04, -0.52).add(B(0.012, 0.012, 0.36), dunkel, 0, 0.095, -0.34).add(B(0.012, 0.05, 0.012), dunkel, 0, 0.11, -0.5).add(new THREE.SphereGeometry(0.0035, 10, 8), 0xfff0c0, 0, 0.1235, -0.494).add(new THREE.TorusGeometry(0.023, 0.003, 6, 16), dunkel, 0, -0.03, -0.02, 0, q);
      for (const k of [-1, 1]) s.add(B(0.003, 0.03, 0.006), dunkel, k * 0.01, 0.112, -0.03); s.add(C(0.07, 0.075, 26), 0x54504a, 0, -0.045, -0.13, 0, 0, q).add(C(0.073, 0.008, 26), messing, 0.034, -0.045, -0.13, 0, 0, q).add(C(0.073, 0.008, 26), messing, -0.034, -0.045, -0.13, 0, 0, q).add(C(0.007, 0.06, 10), 0x8a9096, 0.082, 0.05, 0, 0, 0, q).add(B(0.01, 0.07, 0.012), 0x8a9096, 0.108, 0.02, 0);
      w.add(C(0.011, 0.045, 12), 0x4a2a18, 0.128, -0.01, 0, 0, 0, q).add(loft([[0, 0.0, -0.22, 0.02, 0.02], [0, -0.005, -0.3, 0.023, 0.022], [0, 0.0, -0.38, 0.02, 0.018]], 14), holz); kolben();
      for (let i = 0; i < 6; i++) h.add(C(0.0115, 0.48, 12), blau, Math.cos(i * 1.047) * 0.029, Math.sin(i * 1.047) * 0.029, 0, q).add(C(0.0065, 0.004, 8), 0x0a0a0a, Math.cos(i * 1.047) * 0.029, Math.sin(i * 1.047) * 0.029, -0.241, q); h.add(C(0.016, 0.46, 12), dunkel, 0, 0, 0, q); for (const z of [-0.2, 0.05]) h.add(C(0.044, 0.014, 24), messing, 0, 0, z, q);
    } else if (art === 'entermesser') {
      /* steht wie das Laserschwert auf der y-Achse: kurze, breite, gebogene Klinge, die Schneide zeigt nach vorn (-z) */
      const sp = Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [0.07 + t * 0.6, (0.024 + 0.011 * Math.sin(t * 2.6)) * Math.sqrt(Math.max(0.004, 1 - Math.max(0, (t - 0.78) / 0.22) ** 2)), 0.012 * Math.sin(t * 3.1) + 0.085 * t * t]; }), kl = [];
      for (let i = 1; i < sp.length; i++) { const [y0, w0, z0] = sp[i - 1], [y1, w1, z1] = sp[i], d = 0.0035; for (const s of [-1, 1]) { const a = [0, y0, z0 - w0], b = [0, y1, z1 - w1], c = [s * d, y1, z1 + w1 * 0.8], e = [s * d, y0, z0 + w0 * 0.8]; kl.push(...(s > 0 ? [a, b, c, a, c, e] : [a, c, b, a, e, c]).flat()); } kl.push(-0.0035, y0, z0 + w0 * 0.8, 0.0035, y0, z0 + w0 * 0.8, 0.0035, y1, z1 + w1 * 0.8, -0.0035, y0, z0 + w0 * 0.8, 0.0035, y1, z1 + w1 * 0.8, -0.0035, y1, z1 + w1 * 0.8); }
      const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kl, 3)); kg.computeVertexNormals(); s.add(kg, 0xa4a9ae);
      /* Korb: Stichblatt und Bügel aus Messing um die Hand */
      s.add(new THREE.SphereGeometry(0.052, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0xb08a40, 0, 0.045, -0.006, 0, 0, 0, 0.8, 0.45, 1.15).add(new THREE.TorusGeometry(0.062, 0.006, 8, 18, Math.PI), 0xb08a40, 0, -0.02, -0.02, 0, Math.PI / 2, 0, 1, 1.25, 1).add(new THREE.SphereGeometry(0.019, 12, 9), 0xb08a40, 0, -0.104, 0);
      s.add(new THREE.TorusGeometry(0.062, 0.006, 8, 18, Math.PI), 0xb08a40, 0, -0.02, -0.012, 0, Math.PI / 2, Math.PI / 2, 1.2, 0.95, 1); w.add(new THREE.CylinderGeometry(0.0155, 0.0175, 0.13, 14), 0x2c1c12, 0, -0.03, 0); for (let i = 0; i < 6; i++) s.add(new THREE.TorusGeometry(0.0168, 0.0016, 5, 14), 0xb08a40, 0, -0.085 + i * 0.02, 0, Math.PI / 2);
    } else if (art === 'schwert') {
      /* Griff und Klinge stehen auf der y-Achse, die Klinge zeigt nach oben */
      s.add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.2, 20), 0xb9bec4, 0, -0.03, 0).add(new THREE.CylinderGeometry(0.0205, 0.0175, 0.03, 20), 0x8a9098, 0, 0.078, 0).add(new THREE.CylinderGeometry(0.0205, 0.0205, 0.014, 20), 0x8a9098, 0, -0.132, 0).add(new THREE.BoxGeometry(0.012, 0.05, 0.012), 0xb98f4a, 0, 0.03, -0.018); for (let i = 0; i < 5; i++) w.add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.009, 18), 0x1c1d20, 0, -0.115 + i * 0.02, 0);
      l.add(new THREE.CylinderGeometry(0.0085, 0.0105, 0.95, 12), 0xf2fbff, 0, 0.57, 0).add(new THREE.SphereGeometry(0.0085, 12, 8), 0xf2fbff, 0, 1.045, 0).add(new THREE.SphereGeometry(0.0035, 8, 6), 0xff3a2a, 0, 0.03, -0.025);
    } else {
      s.add(C(0.0155, 0.78, 8), blau, 0, 0.056, -0.55, q).add(loft([[0, 0.032, 0.03, 0.0147, 0.033], [0, 0.032, 0.018, 0.021, 0.044], [0, 0.032, -0.143, 0.021, 0.044], [0, 0.032, -0.155, 0.016800000000000002, 0.0352]], 16, { sub: 2 }), 0x5a5048).add(loft([[0.023, 0.03, 0.0, 0.003, 0.008], [0.023, 0.05, 0.01, 0.003, 0.006], [0.022, 0.06, 0.024, 0.0035, 0.0035]], 8, UPV), 0x4a4038).add(new THREE.BoxGeometry(0.0034, 0.04, 0.012), dunkel, 0, 0.0895, -0.92).add(new THREE.SphereGeometry(0.0031, 10, 8), 0xfff0c0, 0, 0.1068, -0.915).add(new THREE.BoxGeometry(0.024, 0.01, 0.02), dunkel, 0, 0.0755, -0.24).add(new THREE.BoxGeometry(0.0024, 0.032, 0.004), dunkel, -0.0095, 0.0945, -0.24).add(new THREE.BoxGeometry(0.0024, 0.032, 0.004), dunkel, 0.0095, 0.0945, -0.24).add(new THREE.TorusGeometry(0.026, 0.0035, 6, 16), dunkel, 0, -0.018, -0.03, 0, q, 0, 1, 1, 1.4);
      w.add(loft([[0, 0.032, -0.15, 0.022, 0.026], [0, 0.034, -0.35, 0.022, 0.025], [0, 0.04, -0.52, 0.017, 0.02]], 14), holz); kolben();
    }
    _waffenCache[art] = { s: s.p.length ? s.geometry() : null, w: w.geometry(), h: h.p.length ? h.geometry() : null, l: l.p.length ? l.geometry() : null };
  }
  const c = _waffenCache[art], g = new THREE.Group(), m = (geo, mat) => { const q = new THREE.Mesh(geo, mat); q.castShadow = true; g.add(q); return q; };
  if (c.s) g.mS = m(c.s, M.stahl); g.mW = m(c.w, M.schaft); if (art === 'bogen') return bogenTeile(g, m, c); if (c.h) { g.teil = m(c.h, M.stahl); if (art === 'revolver' || art === 'lightning') g.teil.position.set(0, 0.04, -0.045); if (art === 'armbrust') g.teil.position.set(0, 0.074, -0.25); if (art === 'gatling') g.teil.position.set(0, 0.04, -0.41); }
  if (art === 'sharps' || art === 'gewehr') { const z = new Batch(); z.add(new THREE.CylinderGeometry(0.0135, 0.0135, 0.42, 14), 0xa8803e, 0, 0.108, -0.15, Math.PI / 2); for (const k of [-0.32, 0.02]) z.add(new THREE.BoxGeometry(0.014, 0.035, 0.012), 0x2a2b30, 0, 0.088, k); g.rohr = m(z.geometry(), M.stahl); g.rohr.visible = false; }
  if (c.l) { g.glut = m(c.l, M.licht); g.glut.castShadow = false; } if (art === 'schwert') { g.schein = [[0.019, 0.5], [0.036, 0.2]].map(([r, a]) => { const k = m(new THREE.CapsuleGeometry(r, 0.95, 6, 14), M['schein' + a] || (M['schein' + a] = new THREE.MeshBasicMaterial({ color: 0x2f8cff, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); k.position.y = 0.57; k.castShadow = false; return k; }); g.art = art; g.muendung = V3(0, 0.6, 0); g.griffR = V3(0.004, -0.025, 0.004); g.griffL = null; return g; }
  if (art === 'entermesser') { g.art = art; g.muendung = V3(0, 0.4, 0); g.griffR = V3(0.004, -0.03, 0.004); g.griffL = null; return g; }
  g.art = art; g.muendung = V3(0, 0.055, { armbrust: -0.5, gatling: -0.66, uzi: -0.285, sniper: -0.91, blaster: -0.3, revolver: -0.29, lightning: -0.225, gewehr: -0.76, flinte: -0.75, sharps: -0.96 }[art]);
  g.griffR = V3(0.005, -0.035, 0.04); g.griffL = art === 'revolver' || art === 'lightning' || art === 'blaster' || art === 'uzi' ? null : V3(-0.01, 0.005, art === 'sharps' ? -0.28 : -0.24);
  return g;
}

/* Farbe und sichtbare Umbauten; Visier und Korn behalten ihre Farbe, sonst sieht man beim Zielen nichts */
const WFARBEN = { stahl: { silber: ['Silber', 0xc4c8ce], gold: ['Gold', 0xd8a23a], kupfer: ['Kupfer', 0xb8653a], blau: ['Gebläut', 0x2c3f63] }, schaft: { ebenholz: ['Ebenholz', 0x211915], elfenbein: ['Elfenbein', 0xe6dcc2], kirsche: ['Kirschholz', 0x7c2418], tuerkis: ['Türkis', 0x2c7f86] } };
const _farbCache = {};
function waffeZier(g, F = {}, U = {}, rohr = false) {
  const c = _waffenCache[g.art]; for (const [n, geo, L] of [['mS', c.s, WFARBEN.stahl], ['mW', c.w, WFARBEN.schaft]]) {
    if (!g[n]) continue; const f = L[F[n === 'mS' ? 'stahl' : 'schaft']]; if (!f) { g[n].geometry = geo; continue; } const id = g.art + n + f[0];
    if (!_farbCache[id]) { const q = geo.clone(), a = q.attributes.color, neu = new THREE.Color(f[1]), fest = n === 'mS' ? [0x1f1d1c, 0xfff0c0, 0x0a0a0a].map(x => new THREE.Color(x)) : []; for (let i = 0; i < a.count; i++) if (!fest.some(x => Math.abs(x.r - a.getX(i)) + Math.abs(x.g - a.getY(i)) + Math.abs(x.b - a.getZ(i)) < 0.003)) a.setXYZ(i, neu.r, neu.g, neu.b); _farbCache[id] = q; } g[n].geometry = _farbCache[id];
  }
  if (g.rohr) g.rohr.visible = rohr; if (g.anbau) { g.remove(g.anbau); g.anbau.geometry.dispose(); g.anbau = null; }
  const b = new Batch(), z = g.muendung.z, ring = (r, l, f, p) => b.add(new THREE.CylinderGeometry(r, r, l, 16), f, 0, g.art === 'revolver' || g.art === 'lightning' ? 0.05 : 0.057, p, Math.PI / 2);
  if (U.daempfer) { ring(0.0195, 0.15, 0x24211f, z - 0.06); ring(0.0205, 0.012, 0xb98f4a, z + 0.01); } if (U.lauf) for (const k of [0.05, 0.066]) ring(g.art === 'sharps' ? 0.018 : 0.0135, 0.007, 0xd0a040, z + k);
  if (b.p.length) { g.anbau = new THREE.Mesh(b.geometry(), M.stahl); g.anbau.frustumCulled = false; g.add(g.anbau); }
}

/* Sehne und Pfeil bewegen sich: zug 0 = entspannt, 1 = voll gespannt */
const _sehneGeo = new THREE.CylinderGeometry(0.0016, 0.0016, 1, 5);
function bogenTeile(g, m, c) {
  g.art = 'bogen'; g.pfeil = m(c.h, M.mensch); const sm = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.8 }); g.sehne = [1, -1].map(() => m(_sehneGeo, sm)); g.muendung = V3(0.016, 0.012, -0.5); g.griffR = V3(0.02, 0.0, 0); g.griffL = V3(0, -0.02, -0.4);
  g.spann = (zug, da = true) => { const z = lerp(-0.285, 0.1, zug); g.zug = zug; g.pfeil.position.z = z; g.pfeil.visible = da; g.griffR.set(0.02, -0.005, z + 0.045); [1, -1].forEach((k, i) => { const a = V3(0, k * 0.56, -0.283), b = V3(0.012, 0.012, z), s = g.sehne[i], d = V3().subVectors(b, a); s.position.copy(a).addScaledVector(d, 0.5); s.scale.y = d.length(); s.quaternion.setFromUnitVectors(YA, d.normalize()); }); }; g.spann(0); return g;
}

/* ---------- Menschen ---------- */
const PALETTEN = {
  spieler: { hemd: 0x6d7f8c, weste: 0x4b3524, hose: 0x4c4a52, hut: 0x53402c, tuch: 0x8e2a22, haut: 0xc18f6c, haar: 0x3a2618, bart: 1, stiefel: 0x3a2517 },
  bandit0: { hemd: 0x8c7a62, weste: 0x2c2724, hose: 0x54483c, hut: 0x231f1c, tuch: 0x7a1d18, haut: 0xb58262, haar: 0x1c1612, maske: 1, stiefel: 0x2a1c12 },
  bandit1: { hemd: 0x6c4438, weste: 0x55402c, hose: 0x3a3a40, hut: 0x6b4c30, tuch: 0x2c3440, haut: 0xa87452, haar: 0x3c2416, bart: 1, stiefel: 0x33221a },
  bandit2: { hemd: 0xa39a84, weste: 0x3f3a30, hose: 0x6a5842, hut: 0x3c332a, tuch: 0x5a5a3a, haut: 0xc49a78, haar: 0x7a5a38, maske: 1, stiefel: 0x2a1c12 },
  bandit3: { hemd: 0x3e4448, weste: 0x6d3f2a, hose: 0x2e2a28, hut: 0x8a7050, tuch: 0x9a7a30, haut: 0x966445, haar: 0x15110f, bart: 1, stiefel: 0x40291a },
  jack: { hemd: 0x8c1d1a, weste: 0x141214, hose: 0x1d1b1e, hut: 0x100e0f, tuch: 0xd8c9a0, haut: 0xc09270, haar: 0x7a2814, bart: 1, stiefel: 0x100c0a, mantel: 1 },
  sheriff: { hemd: 0xc8bda4, weste: 0x3b2c22, hose: 0x3c3630, hut: 0xb39a72, tuch: 0x3b4a60, haut: 0xc0906c, haar: 0xa8a098, bart: 1, stiefel: 0x3a2517, stern: 1 },
  harlan: { hemd: 0xd8d0c0, weste: 0x23262e, hose: 0x23232a, hut: 0x15151a, tuch: 0x3a1a4a, haut: 0xc09a7c, haar: 0x8a8480, stiefel: 0x0e0c0c, mantel: 1 },
  /* heute: Leute aus der Gegenwart, ohne Hut, Halstuch und Revolvergurt (6d-gegenwart.js) */
  passant0: { heute: 1, hemd: 0x8a9ab0, weste: 0x3a4a60, hose: 0x2c3440, hut: 0x2a3a5a, tuch: 0x444444, haut: 0xc9a080, haar: 0x3a2618, stiefel: 0x2a2624 },
  passant1: { heute: 1, hemd: 0xc0b8a8, weste: 0x5a5048, hose: 0x3a3a40, hut: 0x7a2a22, tuch: 0x444444, haut: 0xb98a6a, haar: 0x1c1612, stiefel: 0x4a3a2c },
  passant2: { heute: 1, muetze: 1, hemd: 0x6a8a6a, weste: 0x3a5a40, hose: 0x30343c, hut: 0xb03a28, tuch: 0x444444, haut: 0xc9a080, haar: 0x5a3a24, stiefel: 0xb8b4ac },
  cole: { heute: 1, hemd: 0xb0bccc, weste: 0x2c3a54, hose: 0x23262e, hut: 0x22304a, tuch: 0x444444, haut: 0xc0906c, haar: 0x8a8078, stiefel: 0x1c1a1a },
  gang0: { heute: 1, maske: 1, muetze: 1, hemd: 0x2a2a30, weste: 0x18181c, hose: 0x202228, hut: 0x17171a, tuch: 0x17171a, haut: 0xb58262, haar: 0x1c1612, stiefel: 0x141416 },
  gang1: { heute: 1, maske: 1, hemd: 0x3a3438, weste: 0x201c20, hose: 0x26282e, hut: 0x17171a, tuch: 0x7a1d18, haut: 0xa87452, haar: 0x15110f, stiefel: 0x141416 },
  gang2: { heute: 1, muetze: 1, hemd: 0x44464c, weste: 0x26282c, hose: 0x1e2026, hut: 0x7a1d18, tuch: 0x17171a, haut: 0xc49a78, haar: 0x3a2618, bart: 1, stiefel: 0x1a1a1c },
  viktor: { heute: 1, hemd: 0xe8e4e0, weste: 0x16161c, hose: 0x16161c, hut: 0x101014, tuch: 0x6a1020, haut: 0xc09a7c, haar: 0xa8a29c, stiefel: 0x0e0c0c },
  /* volk: Leder, Zöpfe, Federn statt Hut und Halstuch */
  falke: { volk: 1, hemd: 0xb08a5c, weste: 0x9a7448, hose: 0x8a6640, tuch: 0xa8341f, haut: 0xa8704c, haar: 0x120e0c, stiefel: 0xa07a4c, federn: 2, koecher: 1, schmuck: 1, schurz: 0x8e2a1c },
  krieger0: { volk: 1, hemd: 0xa07c52, weste: 0x8a6640, hose: 0x7a5a3a, tuch: 0x2a5a72, haut: 0xa06a48, haar: 0x100c0a, stiefel: 0x8a6840, federn: 1, koecher: 1, schmuck: 1, schurz: 0x22485e },
  krieger1: { volk: 1, hemd: 0xc0a074, weste: 0xa88658, hose: 0x9a7850, tuch: 0xc89a34, haut: 0xa8744e, haar: 0x15100d, stiefel: 0xa88658, federn: 3, schmuck: 1, schurz: 0x6a2018 },
  krieger2: { volk: 1, hemd: 0x8a6a48, weste: 0x70543a, hose: 0x6a4e34, tuch: 0x8e2a1c, haut: 0x986444, haar: 0x0e0b0a, stiefel: 0x7a5c3c, federn: 1, koecher: 1, schurz: 0x3a4a2c },
  aeltester: { volk: 1, hemd: 0xd0b48c, weste: 0xb89868, hose: 0xa88a5e, tuch: 0xb02a1c, haut: 0xa06c4c, haar: 0x9a948c, stiefel: 0xb09268, federn: 5, schmuck: 1, schurz: 0x2a5a72 },
  buerger: { hemd: 0xd0c8b4, weste: 0x4a5548, hose: 0x51473c, hut: 0x46392e, tuch: 0x6a6a72, haut: 0xc9a080, haar: 0x5a3a24, stiefel: 0x2e2018 }
};
const _menschCache = {};
function menschTeile(id) {
  if (_menschCache[id]) return _menschCache[id];
  const p = PALETTEN[id], T = {}, neu = k => (T[k] = new Batch()), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), kug = (r, n = 10) => new THREE.SphereGeometry(r, n, 8);
  let b = neu('rumpf');
  b.add(vloft([[-0.02, 0.15, 0.105], [0.1, 0.152, 0.108], [0.22, 0.172, 0.12], [0.34, 0.195, 0.125], [0.42, 0.188, 0.11], [0.475, 0.12, 0.08], [0.51, 0.062, 0.062], [0.57, 0.056, 0.058]], 16), p.hemd);
  b.add(vloft([[-0.03, 0.163, 0.118], [0.1, 0.163, 0.119], [0.22, 0.183, 0.131], [0.34, 0.203, 0.135], [0.42, 0.178, 0.116], [0.465, 0.12, 0.085]], 16), p.weste);
  b.add(vloft([[0.0, 0.05, 0.02, 0, -0.106], [0.2, 0.045, 0.02, 0, -0.121], [0.36, 0.055, 0.02, 0, -0.124], [0.44, 0.05, 0.02, 0, -0.1]], 8), p.hemd);
  for (let i = 0; i < 4; i++) b.add(kug(0.008, 6), 0xb09a60, 0.062, 0.05 + i * 0.085, -0.122 - i * 0.004);
  b.add(vloft([[0.45, 0.1, 0.09, 0, -0.005], [0.485, 0.088, 0.088, 0, -0.012], [0.53, 0.07, 0.072, 0, -0.005]], 14), p.tuch).add(new THREE.ConeGeometry(0.075, 0.15, 5), p.tuch, 0, 0.42, -0.115, Math.PI + 0.15, 0, 0, 1, 1, 0.35);
  if (p.stern) b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 5), 0xe0c050, -0.095, 0.34, -0.138, Math.PI / 2);
  b = neu('huefte'); b.add(vloft([[-0.13, 0.12, 0.09], [-0.05, 0.165, 0.118], [0.03, 0.16, 0.115], [0.07, 0.15, 0.108]], 16), p.hose).add(vloft([[0.0, 0.172, 0.126], [0.055, 0.17, 0.124]], 18, 1), 0x4a2c18).add(box(0.06, 0.05, 0.012), 0xc0a050, 0, 0.028, -0.128);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 3.3 - 0.1; b.add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.045, 6), 0xc09848, Math.cos(a) * 0.177, 0.03, Math.sin(a) * 0.13); }
  b.add(box(0.05, 0.2, 0.09), 0x55331c, 0.19, -0.09, -0.01, 0.12);
  if (p.mantel) b.add(vloft([[0.06, 0.18, 0.13], [-0.15, 0.2, 0.15], [-0.42, 0.25, 0.2]], 16), p.weste);
  b = neu('kopf');
  b.add(vloft([[-0.04, 0.05, 0.052, 0, 0.01], [0.01, 0.052, 0.062, 0, -0.012], [0.045, 0.064, 0.082, 0, -0.012], [0.1, 0.072, 0.092], [0.155, 0.076, 0.098], [0.21, 0.07, 0.09, 0, 0.004], [0.245, 0.04, 0.05, 0, 0.005], [0.255, 0.01, 0.01, 0, 0.005]], 18), p.haut);
  b.add(loft([[0, 0.135, -0.09, 0.009, 0.01], [0, 0.105, -0.106, 0.0125, 0.012], [0, 0.084, -0.11, 0.019, 0.014], [0, 0.075, -0.094, 0.014, 0.008]], 8, UPV), p.haut);
  for (const s of [-1, 1]) b.add(kug(0.0125, 12), 0xcfc4b4, s * 0.03, 0.133, -0.0805).add(kug(0.0068, 8), 0x24160d, s * 0.03, 0.132, -0.0885).add(kug(0.0148, 12), p.haut, s * 0.03, 0.1405, -0.081, 0.2, 0, s * -0.12, 1.15, 0.72, 1).add(kug(0.0148, 12), p.haut, s * 0.03, 0.1245, -0.0795, 0, 0, 0, 1.15, 0.5, 1).add(loft([[-0.018, 0, 0, 0.004, 0.004], [0, 0.004, -0.004, 0.0065, 0.006], [0.018, 0, 0.004, 0.003, 0.003]], 8), p.haar, s * 0.031, 0.155, -0.092, 0, 0, s * -0.14).add(kug(0.02, 10), p.haut, s * 0.043, 0.094, -0.066, 0, 0, 0, 1, 0.8, 0.8).add(kug(0.02, 8), p.haut, s * 0.076, 0.115, 0.005, 0, 0, 0, 0.4, 1.2, 0.8);
  b.add(vloft([[0.05, 0.064, 0.05, 0, 0.045], [0.12, 0.078, 0.07, 0, 0.035], [0.18, 0.08, 0.075, 0, 0.03], [0.22, 0.072, 0.07, 0, 0.02]], 14), p.haar);
  if (p.bart) b.add(vloft([[-0.02, 0.03, 0.025, 0, -0.06], [0.02, 0.056, 0.05, 0, -0.045], [0.06, 0.067, 0.056, 0, -0.038], [0.09, 0.069, 0.03, 0, -0.02]], 14), p.haar).add(box(0.064, 0.016, 0.018), p.haar, 0, 0.068, -0.102); else b.add(box(0.04, 0.006, 0.008), 0x8a4a3c, 0, 0.052, -0.09);
  if (p.maske) b.add(vloft([[-0.05, 0.03, 0.03, 0, -0.06], [0.0, 0.066, 0.072, 0, -0.028], [0.06, 0.076, 0.096, 0, -0.018], [0.108, 0.08, 0.106, 0, -0.008]], 16), p.tuch);
  { const br = lathe([[0.07, 0.004], [0.13, 0], [0.19, 0.002], [0.215, 0.008], [0.19, 0.012], [0.13, 0.012], [0.07, 0.016]], 28), P = br.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, P.getY(i) + x * x * 1.7 - z * z * 0.55); P.setX(i, x * 0.92); P.setZ(i, z * 1.12); } br.computeVertexNormals(); b.add(br, p.hut, 0, 0.188, 0, 0.05).add(vloft([[0.18, 0.088, 0.106], [0.25, 0.08, 0.1], [0.3, 0.07, 0.092], [0.315, 0.05, 0.08], [0.295, 0.012, 0.04]], 18), p.hut).add(vloft([[0.196, 0.089, 0.108], [0.222, 0.086, 0.105]], 18, 1), 0x1c1410); }
  b = neu('oberarm'); b.add(vloft([[0.045, 0.03, 0.03], [0.02, 0.062, 0.064], [-0.06, 0.06, 0.062], [-0.18, 0.05, 0.052], [-0.3, 0.046, 0.047]], 12), p.hemd);
  b = neu('unterarm'); b.add(vloft([[0.03, 0.03, 0.03], [0, 0.048, 0.048], [-0.1, 0.046, 0.046], [-0.21, 0.038, 0.038], [-0.235, 0.04, 0.04]], 12), p.hemd).add(vloft([[-0.215, 0.028, 0.026], [-0.25, 0.027, 0.034], [-0.29, 0.024, 0.042], [-0.325, 0.02, 0.036], [-0.335, 0.008, 0.012]], 12), p.haut);
  for (let i = 0; i < 4; i++) b.add(loft([[-0.004, -0.315, -0.03 + i * 0.019, 0.0095, 0.0095], [-0.018, -0.343, -0.03 + i * 0.019, 0.009, 0.009], [-0.042, -0.34, -0.03 + i * 0.019, 0.0075, 0.0075]], 7, UPV), p.haut); b.add(loft([[0, -0.265, -0.035, 0.011, 0.011], [-0.014, -0.29, -0.058, 0.01, 0.01], [-0.03, -0.31, -0.06, 0.008, 0.008]], 7, UPV), p.haut);
  b = neu('schenkel'); b.add(vloft([[0.06, 0.05, 0.06], [0, 0.088, 0.1], [-0.15, 0.08, 0.088], [-0.34, 0.06, 0.066], [-0.45, 0.054, 0.058]], 12), p.hose);
  b = neu('wade'); b.add(vloft([[0.03, 0.03, 0.03], [0, 0.057, 0.06], [-0.1, 0.055, 0.062]], 12), p.hose).add(vloft([[-0.07, 0.07, 0.075], [-0.12, 0.066, 0.074], [-0.27, 0.047, 0.05], [-0.36, 0.045, 0.054], [-0.42, 0.042, 0.055]], 12), p.stiefel).add(loft([[0, -0.4, 0.062, 0.034, 0.04], [0, -0.405, 0, 0.043, 0.046], [0, -0.42, -0.1, 0.045, 0.034], [0, -0.43, -0.17, 0.034, 0.024], [0, -0.435, -0.2, 0.012, 0.012]], 12), p.stiefel).add(box(0.066, 0.05, 0.055), 0x1c120b, 0, -0.445, 0.05).add(new THREE.TorusGeometry(0.02, 0.004, 5, 10), 0xa09078, 0, -0.4, 0.09, 0, Math.PI / 2);
  for (const k in T) T[k] = T[k].geometry(); return (_menschCache[id] = T);
}
/* Laserschwert in der Hand der Figur: a = Abwehrhaltung 0..1, t = Fortschritt des Hiebs 0..1, R = Richtung */
const _sb = V3(), _sp = V3();
function schwertHalt(w, a, t, R) {
  w.position.set(lerp(0.27, 0.12, a), lerp(-0.08, 0.2, a), lerp(-0.16, -0.38, a)); _sb.set(lerp(0.42, -0.45, a), lerp(0.84, 0.9, a), lerp(-0.4, -0.18, a)).normalize();
  if (t > 0) { const e = smooth(0.05, 0.75, t), k = smooth(0, 0.12, t) * smooth(1, 0.78, t), g = lerp(1.35, -1.25, e) * R; w.position.lerp(_sp.set(0.1 + Math.sin(g) * 0.26, 0.24 + (R > 0 ? 0.12 : 0) * (1 - e), -0.4), k); _sb.lerp(_sp.set(Math.sin(g), lerp(0.75, -0.25, e) * (R > 0 ? 1 : 0.5), -Math.cos(g) - 0.15).normalize(), k).normalize(); }
  w.quaternion.setFromUnitVectors(YA, _sb); w.updateMatrix();
}
const NEGY = V3(0, -1, 0);
function armIK(ob, un, schulter, ziel, pol, L1 = 0.29, L2 = 0.3) {
  const d = V3().subVectors(ziel, schulter), len = clamp(d.length(), 0.12, L1 + L2 - 0.005); d.normalize();
  const a = Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1)), ax = V3().crossVectors(d, pol).normalize(), u = d.clone().applyAxisAngle(ax, a), el = u.clone().multiplyScalar(L1), lo = d.clone().multiplyScalar(len).sub(el).normalize();
  ob.quaternion.setFromUnitVectors(NEGY, u); un.quaternion.copy(ob.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(NEGY, lo));
}
class Mensch {
  constructor(pal, waffe) {
    const T = menschTeile(pal); this.root = new THREE.Group(); this.leib = new THREE.Group(); this.root.add(this.leib); this.ph = Math.random() * 6; this.v = 0; this.fall = 0; this.aim = 0; this.duck = 0;
    const m = (k, par, x, y, z) => { const q = new THREE.Mesh(T[k], M.mensch); q.castShadow = true; q.receiveShadow = true; q.position.set(x, y, z); par.add(q); return q; };
    this.huefte = m('huefte', this.leib, 0, 0.93, 0); this.rumpf = m('rumpf', this.huefte, 0, 0.05, 0); this.kopf = m('kopf', this.rumpf, 0, 0.55, 0);
    this.oa = []; this.ua = []; this.sk = []; this.wa = []; for (const s of [1, -1]) { const o = m('oberarm', this.rumpf, s * 0.205, 0.4, 0); this.oa.push(o); const u = m('unterarm', o, 0, -0.29, 0); u.scale.x = s; this.ua.push(u); const l = m('schenkel', this.huefte, s * 0.088, -0.05, 0); this.sk.push(l); this.wa.push(m('wade', l, 0, -0.44, 0)); }
    this.setWaffe(waffe);
  }
  setWaffe(art) { if (this.waffe) this.rumpf.remove(this.waffe); this.waffe = null; if (art) { this.waffe = waffenModell(art); this.rumpf.add(this.waffe); } }
  /* zweiter Revolver in der linken Hand (Akimbo), nur beim Spieler */
  setZweite(art) { if ((this.waffe2 ? this.waffe2.art : null) === art) return; if (this.waffe2) this.rumpf.remove(this.waffe2); this.waffe2 = null; if (art) { this.waffe2 = waffenModell(art); this.rumpf.add(this.waffe2); } }
  mund(links) { const w = links && this.waffe2; if (w) return w.localToWorld(w.muendung.clone()); return this.waffe ? this.waffe.localToWorld(this.waffe.muendung.clone()) : this.kopf.getWorldPosition(V3()); }
  kopfPos(out = V3()) { return this.kopf.localToWorld(out.set(0, 0.12, 0)); }
  /* s: vor, seit (m/s), duck, aim (0..1), pitch, sitz, drehung (Rumpf relativ), tot, lade */
  pose(dt, s) {
    const v = Math.hypot(s.vor || 0, s.seit || 0); this.v = damp(this.v, v, 10, dt); this.aim = damp(this.aim, s.aim || 0, 9, dt); this.duck = damp(this.duck, s.duck ? 1 : 0, 9, dt);
    this.ph += dt * (3 + this.v * 1.55) * ((s.vor || 0) < -0.2 ? -1 : 1) * (this.v > 0.15 ? 1 : 0); const A = Math.min(0.95, this.v * 0.2), D = this.duck, da = Math.acos(1 - 0.36 * D / 0.88);
    if (s.tot) {
      this.fall = Math.min(1, this.fall + dt * 1.9); const f = this.fall, e = f < 0.75 ? Math.pow(f / 0.75, 2) : 1 - Math.sin((f - 0.75) * 4 * Math.PI) * 0.04, k = this.tr || (this.tr = [rand(-0.5, 0.5), rand(0.2, 1), rand(0.2, 1), rand(-0.3, 1), rand(-0.3, 1), Math.random() < 0.5 ? 1 : -1]);
      this.leib.rotation.set(s.vorn ? -e * 1.5 : e * 1.5, 0, k[0] * e * 0.4); this.leib.position.y = e * 0.13; this.huefte.position.y = 0.93 - Math.sin(Math.min(1, f) * Math.PI) * 0.25;
      this.sk.forEach((l, i) => { l.rotation.x = lerp(l.rotation.x, k[1 + i] * 0.6, 0.1); l.rotation.z = lerp(l.rotation.z, (i ? -1 : 1) * 0.18, 0.1); this.wa[i].rotation.x = lerp(this.wa[i].rotation.x, -k[1 + i] * 0.9, 0.1); });
      this.oa.forEach((a, i) => { a.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(k[3 + i] * 0.6, 0, (i ? -1 : 1) * (0.5 + k[1 + i]))), 0.12); this.ua[i].quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)), 0.1); }); this.rumpf.rotation.y *= 0.9; this.kopf.rotation.z = k[0] * e; if (this.waffe) this.waffe.visible = false; if (this.waffe2) this.waffe2.visible = false; return;
    }
    /* Schwimmen: der Körper legt sich nach vorn, Drehpunkt ist die Brust */
    this.nass = damp(this.nass || 0, s.schwimm || 0, 6, dt); if (this.nass > 0.01 || this.lag) { const n = this.lag = this.nass > 0.01 ? this.nass : 0, w = n * (s.schwimm > 0.7 ? 1.3 - clamp(s.pitch || 0, -1.2, 1.2) * 0.8 : 0.75); this.leib.rotation.x = -w; this.leib.position.set(0, 1.35 * (1 - Math.cos(w)), 1.35 * Math.sin(w)); }
    const bob = Math.abs(Math.sin(this.ph)) * A * 0.07; this.huefte.position.y = 0.93 - D * 0.36 - A * 0.05 + bob; const lean = 0.03 + A * 0.13 + D * 0.32; this.rumpf.rotation.set(-lean, (s.drehung || 0) + Math.sin(this.ph) * A * 0.12 * (1 - this.aim), 0);
    if (s.sitz) { this.huefte.position.y = 0.93; this.sk.forEach((l, i) => { s.hock ? l.rotation.set(1.42, 0, (i ? -1 : 1) * 0.24) : s.boot ? l.rotation.set(1.5, 0, (i ? -1 : 1) * 0.1) : l.rotation.set(1.05, 0, (i ? -1 : 1) * 0.42); this.wa[i].rotation.x = s.hock ? -1.38 : s.boot ? -0.12 : -1.15; }); this.rumpf.rotation.x = -0.05 - (s.galopp || 0) * 0.3; }
    else if (s.steig) this.sk.forEach((l, i) => { const k = s.steig(i); l.rotation.set(0.25 + k * 0.95, 0, (i ? -1 : 1) * 0.12); this.wa[i].rotation.x = -0.35 - k * 1.15; });
    else this.sk.forEach((l, i) => { const p = this.ph + i * Math.PI, sw = Math.sin(p) * A, sd = (s.seit || 0) / (v + 0.01); l.rotation.set(sw * (1 - Math.abs(sd) * 0.5) + da + 0.03, 0, (i ? -1 : 1) * 0.04 + sw * sd * 0.5); this.wa[i].rotation.x = -da * 2 - 0.06 - Math.max(0, Math.cos(p)) * A * 1.5; });
    this.kopf.rotation.set(lean + clamp(s.pitch || 0, -0.7, 0.7) * 0.7, -(s.drehung || 0) * 0 + (s.umsehen || 0), 0);
    const w = this.waffe, rx = -this.rumpf.rotation.x, a = this.aim, lang = w && w.griffL, sw = Math.sin(this.ph) * A;
    if (w) {
      const r = s.lade || 0, p = (s.pitch || 0) + rx, kick = (this.kick = damp(this.kick || 0, 0, 12, dt));
      const bg = w.spann; if (bg) w.spann(a, r < 0.1); const ruhe = bg ? [0.1, 0.1, -0.02, -0.3, 0.5] : lang ? [0.12, 0.13, -0.22, -0.55, 0.75] : [0.25, -0.13, -0.08, -1.25, 0], ziel = bg ? [0.0, 0.42 + Math.sin(p) * 0.2, -0.1, p, 0] : lang ? [0.1, 0.4 + Math.sin(p) * 0.2, -0.29, p, 0] : [0.09, 0.42 + Math.sin(p) * 0.42, -0.46 * Math.cos(p) - 0.03, p, 0];
      const q = ruhe.map((x, i) => lerp(x, ziel[i], a)); w.position.set(q[0], q[1] + Math.abs(sw) * 0.02 - r * 0.08, q[2] + kick * 0.09); w.rotation.set(q[3] + kick * 0.35 - r * (bg ? 0.1 : 0.5), q[4], bg ? lerp(-1.15, -0.3, a) : 0); w.updateMatrix(); w.visible = !s.ohneWaffe;
      if (w.art === 'schwert' || w.art === 'entermesser') schwertHalt(w, w.art === 'schwert' ? a : a * 0.35, this.schwung || 0, this.schwR || 1); if (!s.ohneWaffe) { armIK(this.oa[0], this.ua[0], this.oa[0].position, w.griffR.clone().applyMatrix4(w.matrix), V3(0.6, -1, 0.35)); if (lang) armIK(this.oa[1], this.ua[1], this.oa[1].position, r > 0.1 ? V3(0.02, 0.2, -0.24 + Math.sin(this.lz = (this.lz || 0) + dt * 14) * 0.05) : w.griffL.clone().applyMatrix4(w.matrix), V3(-0.5, -1, 0.2)); }
      const w2 = this.waffe2; if (w2) { if (WAFFEN[w.art].nah) { /* die Schusswaffe links zielt unabhängig von der Klinge */ const e = (this.aim2 = damp(this.aim2 || 0, s.aim2 || 0, 11, dt)), R = [0.25, -0.13, -0.08, -1.25, 0], Z = [0.12, 0.42 + Math.sin(p) * 0.42, -0.46 * Math.cos(p) - 0.03, p, 0]; for (let i = 0; i < 5; i++) q[i] = lerp(R[i], Z[i], e); } const k2 = (this.kick2 = damp(this.kick2 || 0, 0, 12, dt)); w2.visible = w.visible; w2.position.set(-q[0], q[1] + Math.abs(sw) * 0.02 - r * 0.08, q[2] + k2 * 0.09); w2.rotation.set(q[3] + k2 * 0.35 - r * 0.5, -q[4], 0); w2.updateMatrix(); }
    }
    const frei = i => { this.oa[i].rotation.set((i ? sw : -sw) * 0.85 + (s.sitz ? 0.6 : 0.05), 0, (i ? -1 : 1) * 0.12); this.ua[i].rotation.set(0.25 + A * 0.6 + (s.sitz ? 0.6 : 0), 0, 0); };
    if (!w || s.ohneWaffe) { frei(0); frei(1); } else if (!lang) { if (s.lade > 0.1) armIK(this.oa[1], this.ua[1], this.oa[1].position, w.position.clone().add(V3(-0.03, 0.02, -0.02)), V3(-0.6, -1, 0.2)); else frei(1); }
  }
}

/* ---------- Vierbeiner ---------- */
const TIERE = {
  pferd: { farbe: 0x6b3f24, dunkel: 0x1c1310, hoch: 1.08, l1: 0.5, l2: 0.58, sx: 0.155, zv: -0.55, zh: 0.6, leib: [[0, 1.3, 0.9, 0.03, 0.04], [0, 1.27, 0.84, 0.17, 0.19], [0, 1.25, 0.58, 0.27, 0.31], [0, 1.18, 0.12, 0.29, 0.32], [0, 1.19, -0.3, 0.275, 0.335], [0, 1.23, -0.62, 0.225, 0.3], [0, 1.24, -0.82, 0.12, 0.19], [0, 1.23, -0.88, 0.03, 0.05]], halsP: [0, 1.36, -0.62], hals: [[0, -0.12, 0.16, 0.13, 0.22], [0, 0.1, -0.09, 0.115, 0.215], [0, 0.4, -0.32, 0.085, 0.155], [0, 0.63, -0.47, 0.074, 0.115], [0, 0.71, -0.52, 0.05, 0.08]], kopfP: [0, 0.66, -0.5], kopf: [[0, 0.05, 0.1, 0.03, 0.04], [0, 0.03, 0.04, 0.075, 0.1], [0, -0.03, -0.08, 0.086, 0.13], [0, -0.13, -0.22, 0.066, 0.096], [0, -0.26, -0.38, 0.05, 0.066], [0, -0.33, -0.47, 0.054, 0.062], [0, -0.37, -0.525, 0.02, 0.026]], bein: [0.095, 0.13, 0.05, 0.034], schweif: 1, maehne: 1, ohr: [0.034, 0.15, 0.05] },
  hirsch: { farbe: 0x9a6e44, dunkel: 0x5a3e28, hoch: 0.84, l1: 0.4, l2: 0.44, sx: 0.09, zv: -0.36, zh: 0.4, leib: [[0, 0.98, 0.62, 0.03, 0.03], [0, 0.97, 0.56, 0.11, 0.13], [0, 0.95, 0.35, 0.16, 0.19], [0, 0.91, 0, 0.165, 0.2], [0, 0.93, -0.3, 0.15, 0.2], [0, 0.98, -0.5, 0.09, 0.14], [0, 1, -0.55, 0.03, 0.05]], halsP: [0, 1.03, -0.4], hals: [[0, -0.08, 0.1, 0.08, 0.13], [0, 0.12, -0.08, 0.07, 0.11], [0, 0.36, -0.2, 0.052, 0.07], [0, 0.46, -0.24, 0.045, 0.055]], kopfP: [0, 0.45, -0.24], kopf: [[0, 0.03, 0.07, 0.03, 0.03], [0, 0.03, 0, 0.056, 0.07], [0, -0.01, -0.1, 0.05, 0.062], [0, -0.05, -0.2, 0.032, 0.038], [0, -0.075, -0.27, 0.02, 0.024]], bein: [0.05, 0.08, 0.024, 0.017], ohr: [0.035, 0.15, 0.6], geweih: 1, stummel: 1 },
  wolf: { farbe: 0x877a68, dunkel: 0x3c342c, hoch: 0.6, l1: 0.29, l2: 0.31, sx: 0.085, zv: -0.33, zh: 0.36, leib: [[0, 0.68, 0.52, 0.03, 0.03], [0, 0.67, 0.46, 0.09, 0.1], [0, 0.66, 0.25, 0.115, 0.13], [0, 0.64, -0.05, 0.12, 0.15], [0, 0.65, -0.32, 0.135, 0.19], [0, 0.69, -0.48, 0.09, 0.13], [0, 0.7, -0.53, 0.03, 0.04]], halsP: [0, 0.74, -0.4], hals: [[0, -0.05, 0.1, 0.1, 0.13], [0, 0.04, -0.08, 0.1, 0.13], [0, 0.12, -0.2, 0.08, 0.095]], kopfP: [0, 0.13, -0.2], kopf: [[0, 0.02, 0.05, 0.05, 0.05], [0, 0.02, -0.02, 0.082, 0.078], [0, 0, -0.1, 0.058, 0.056], [0, -0.03, -0.19, 0.036, 0.036], [0, -0.035, -0.25, 0.022, 0.022]], bein: [0.05, 0.07, 0.026, 0.021], ohr: [0.032, 0.095, 0.15], rute: 1 },
  hase: { farbe: 0xa38a68, dunkel: 0x6d5a44, hoch: 0.15, l1: 0.075, l2: 0.08, sx: 0.045, zv: -0.09, zh: 0.1, leib: [[0, 0.17, 0.2, 0.02, 0.02], [0, 0.17, 0.17, 0.065, 0.08], [0, 0.17, 0.07, 0.08, 0.1], [0, 0.155, -0.06, 0.062, 0.075], [0, 0.17, -0.15, 0.03, 0.04]], halsP: [0, 0.19, -0.13], hals: [[0, -0.02, 0.04, 0.04, 0.045], [0, 0.03, -0.02, 0.034, 0.036]], kopfP: [0, 0.05, -0.03], kopf: [[0, 0.01, 0.045, 0.02, 0.02], [0, 0.01, 0, 0.042, 0.044], [0, -0.005, -0.05, 0.03, 0.03], [0, -0.015, -0.075, 0.014, 0.015]], bein: [0.022, 0.045, 0.014, 0.014], ohr: [0.016, 0.13, 0.02], stummel: 1 }
};
const PFERDEFARBEN = [[0x6b3f24, 0x1c1310], [0x3a2a22, 0x120d0b], [0x9a6a3c, 0xd8c49a], [0xa09890, 0x4a4540], [0x7a3c1e, 0x5a2a14]];
const _tierCache = {};
function tierTeile(art, fi) {
  const key = art + fi; if (_tierCache[key]) return _tierCache[key];
  const S = TIERE[art], [F, D] = art === 'pferd' ? PFERDEFARBEN[fi] : S.farben ? S.farben[(fi || 0) % S.farben.length] : [S.farbe, S.dunkel], T = {}, neu = k => (T[k] = new Batch()), [b1, b2, b3, b4] = S.bein;
  let b = neu('leib'); b.add(loft(S.leib, 18), F); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(1, 14, 10), F, s * S.sx * 0.9, S.hoch + b2 * 0.55, S.zh - b1 * 0.3, -0.2, 0, 0, b2 * 0.95, b2 * 1.75, b2 * 1.55).add(new THREE.SphereGeometry(1, 12, 9), F, s * S.sx * 0.85, S.hoch + b1 * 0.6, S.zv, 0.15, 0, 0, b1 * 0.95, b1 * 2, b1 * 1.4);
  if (S.stummel) b.add(new THREE.SphereGeometry(1, 8, 6), 0xe8e0d0, 0, S.leib[1][1] + S.leib[1][4] * 0.7, S.leib[0][2], -0.4, 0, 0, S.leib[1][3] * 0.4, S.leib[1][3] * 0.6, S.leib[1][3] * 0.4);
  b = neu('hals'); b.add(loft(S.hals, 16), F);
  if (S.maehne) for (let i = 0; i < 22; i++) { const t = i / 21, y = lerp(0.12, 0.8, t), z = lerp(0.13, -0.42, t), q = i % 2 ? 1 : -0.3; b.add(loft([[0, 0, 0, 0.012, 0.03], [0.05 * q, -0.04, 0.02, 0.014, 0.034], [0.095 * q, -0.17, 0.03, 0.01, 0.026], [0.1 * q, -0.27 - (i % 3) * 0.03, 0.03, 0.003, 0.006]], 6, UPV), D, 0, y, z); }
  b = neu('kopf'); b.add(loft(S.kopf, 16), F); const K = S.kopf, kr = K[2][3], ez = K[2][2] * 0.95, ey = K[2][1] + K[2][4] * 0.35;
  for (const s of [-1, 1]) { b.add(new THREE.SphereGeometry(kr * 0.19, 10, 8), 0x0c0806, s * kr * 0.86, ey, ez).add(new THREE.ConeGeometry(S.ohr[0], S.ohr[1], 7), F, s * kr * 0.6, K[1][1] + K[1][4] + S.ohr[1] * 0.36, K[1][2] - 0.01, 0.05, 0, -s * S.ohr[2] * 1.6, 1, 1, 0.5); if (art === 'pferd') b.add(new THREE.SphereGeometry(0.012, 7, 6), 0x0c0806, s * 0.034, -0.32, -0.505); }
  const l = K[K.length - 1]; b.add(new THREE.SphereGeometry(l[3] * 1.05, 8, 7), art === 'pferd' ? D : S.nase ?? 0x15100e, l[0], l[1] + 0.003, l[2] + l[3] * 0.4);
  if (S.geweih) for (const s of [-1, 1]) { const c = 0xc8b48c; b.add(loft([[s * 0.03, 0.08, 0, 0.013, 0.013], [s * 0.12, 0.22, 0.09, 0.011, 0.011], [s * 0.2, 0.38, 0.04, 0.009, 0.009], [s * 0.17, 0.52, -0.06, 0.003, 0.003]], 7, { up: V3(0.3, 0, 1) }), c).add(new THREE.ConeGeometry(0.008, 0.16, 6), c, s * 0.12, 0.29, 0.02, -0.5, 0, 0).add(new THREE.ConeGeometry(0.008, 0.15, 6), c, s * 0.2, 0.44, 0.09, 0.5, 0, -s * 0.2); }
  if (art === 'pferd' && fi % 2 === 0) b.add(loft([[0, 0.085, -0.13, 0.02, 0.012], [0, -0.03, -0.265, 0.016, 0.01], [0, -0.19, -0.4, 0.012, 0.01]], 7), 0xe8e0d4);
  for (const [n, hin] of [['vo', 0], ['ho', 1]]) neu(n).add(vloft([[0.08, b1 * 0.7, b1 * 0.8], [0, b1 * (hin ? 0.95 : 0.8), b2 * (hin ? 1.25 : 0.95)], [-S.l1 * 0.5, b1 * 0.66, b2 * 0.7], [-S.l1, b3 * 1.08, b3 * 1.25]], 12), F);
  b = neu('un'); b.add(vloft([[0.03 * S.l2, b3 * 0.7, b3 * 0.7], [0, b3 * 1.1, b3 * 1.25], [-S.l2 * 0.25, b4 * 1.05, b4 * 1.2], [-S.l2 * 0.68, b4 * 0.9, b4], [-S.l2 * 0.8, b4 * 1.3, b4 * 1.4], [-S.l2 * 0.88, b4 * 1.15, b4 * 1.2]], 10), art === 'pferd' ? D : F).add(new THREE.CylinderGeometry(b4 * 1.35, b4 * 1.85, S.l2 * 0.15, 12), art === 'wolf' || art === 'hase' ? F : 0x2a2018, 0, -S.l2 * 0.93, -b4 * 0.4);
  b = neu('schwanz'); if (S.schweif) for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.035, z = Math.floor(i / 3) * 0.03; b.add(loft([[0, 0, 0, 0.022, 0.022], [x * 0.7, -0.08, 0.1 + z, 0.034, 0.034], [x * 1.3, -0.4, 0.15 + z, 0.036, 0.036], [x * 1.6, -0.72 - (i % 4) * 0.04, 0.1 + z, 0.006, 0.006]], 7, UPV), D); } if (S.rute) b.add(loft([[0, 0, -0.03, 0.02, 0.02], [0, -0.05, 0.08, 0.045, 0.045], [0, -0.2, 0.2, 0.055, 0.055], [0, -0.32, 0.26, 0.012, 0.012]], 10, UPV), F);
  if (S.extra) S.extra(T, F, D); /* Besonderheiten einzelner Arten, siehe 5l-tiere.js */
  for (const k in T) if (T[k].p.length) T[k] = T[k].geometry(); else delete T[k]; return (_tierCache[key] = T);
}
let _sattel;
function sattelGeo() {
  if (_sattel) return _sattel; const b = new Batch(), L = 0x6a3a1e;
  b.add(loft([[0, 1.215, 0.42, 0.315, 0.35], [0, 1.2, 0.1, 0.318, 0.35], [0, 1.205, -0.32, 0.302, 0.36]], 20, { sub: 1 }), 0x7c3a2c).add(loft([[0, 1.55, 0.34, 0.17, 0.07], [0, 1.55, 0.26, 0.19, 0.08], [0, 1.52, 0.05, 0.17, 0.06], [0, 1.545, -0.16, 0.13, 0.07], [0, 1.57, -0.22, 0.05, 0.04]], 14), L).add(loft([[-0.2, 1.6, 0.27, 0.03, 0.04], [0, 1.68, 0.31, 0.035, 0.06], [0.2, 1.6, 0.27, 0.03, 0.04]], 10), L).add(new THREE.CylinderGeometry(0.022, 0.028, 0.13, 10), L, 0, 1.65, -0.2).add(new THREE.SphereGeometry(0.036, 10, 8), 0x4a2614, 0, 1.72, -0.2, 0, 0, 0, 1, 0.5, 1).add(new THREE.TorusGeometry(0.335, 0.022, 6, 26), 0x3a2012, 0, 1.18, -0.22, 0, 0, 0, 0.93, 1.05, 1);
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.025, 0.42, 0.24), L, s * 0.315, 1.25, 0.02, 0, 0, s * 0.1).add(new THREE.BoxGeometry(0.015, 0.38, 0.05), 0x3a2012, s * 0.35, 0.93, -0.06).add(new THREE.TorusGeometry(0.065, 0.013, 6, 14), 0x8a7a68, s * 0.355, 0.72, -0.06, 0, Math.PI / 2 - 0.3).add(new THREE.BoxGeometry(0.11, 0.24, 0.3), 0x55301a, s * 0.31, 1.2, 0.5);
  b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 14), 0x9a8a6a, 0, 1.63, 0.48, 0, 0, Math.PI / 2); return (_sattel = b.geometry());
}
class Vierbeiner {
  constructor(art, fi = 0, sattel = false) {
    const S = (this.S = TIERE[art]), T = tierTeile(art, fi); this.art = art; this.root = new THREE.Group(); this.leib = new THREE.Group(); this.root.add(this.leib); this.ph = Math.random() * 6; this.v = 0; this.fall = 0; this.t = Math.random() * 9;
    const m = (k, par, p, mat = M.fell) => { const q = new THREE.Mesh(T[k] || k, mat); q.castShadow = q.receiveShadow = true; q.position.set(...p); par.add(q); return q; };
    m('leib', this.leib, [0, 0, 0]); this.hals = m('hals', this.leib, S.halsP); this.kopf = m('kopf', this.hals, S.kopfP); if (T.schwanz) this.schwanz = m('schwanz', this.leib, [0, S.leib[1][1] + S.leib[1][4] * 0.55, S.leib[0][2] - 0.03]);
    this.ob = []; this.un = []; for (const [k, z] of [['vo', S.zv], ['ho', S.zh]]) for (const s of [-1, 1]) { const o = m(k, this.leib, [s * S.sx, S.hoch, z]); this.ob.push(o); this.un.push(m('un', o, [0, -S.l1, 0])); }
    if (sattel) { const q = new THREE.Mesh(sattelGeo(), M.mensch); q.castShadow = q.receiveShadow = true; this.leib.add(q); }
  }
  pose(dt, v, o = {}) {
    this.t += dt; this.v = damp(this.v, v, 6, dt); const S = this.S, pf = this.art === 'pferd', sc = S.hoch;
    if (o.tot) { this.fall = Math.min(1, this.fall + dt * 1.8); const e = 1 - Math.pow(1 - this.fall, 3); this.leib.rotation.z = e * 1.5 * (this.seite || (this.seite = Math.random() < 0.5 ? 1 : -1)); this.leib.position.y = -e * sc * 0.02 + e * S.sx * 1.3; this.leib.position.x = this.seite * e * sc * 0.9; this.hals.rotation.x = -e * 0.4; this.ob.forEach((l, i) => { l.rotation.x = lerp(l.rotation.x, i < 2 ? 0.35 : -0.3, 0.08); this.un[i].rotation.x = lerp(this.un[i].rotation.x, i < 2 ? -0.4 : 0.3, 0.08); }); return; }
    const gal = smooth(pf ? 6.5 : sc * 5, pf ? 9 : sc * 8, this.v), A = Math.min(0.75, (this.v / sc) * 0.13) + gal * 0.12; const f = this.v < 0.1 ? 0 : (2.2 + (this.v / sc) * 0.95) * (pf ? 1 : 1.15); this.ph += dt * f;
    const tr = [0, Math.PI, Math.PI, 0], ga = [0.0, 0.7, Math.PI, Math.PI + 0.7], hop = this.art === 'hase' ? 1 : gal;
    this.ob.forEach((l, i) => { const p = this.ph + lerp(tr[i], ga[i], hop), hin = i > 1, sw = Math.sin(p) * A; l.rotation.x = sw + (hin ? 0.12 : 0); this.un[i].rotation.x = hin ? -0.12 - Math.max(0, Math.cos(p)) * A * 1.3 : -Math.max(0, Math.cos(p)) * A * 1.7; });
    this.leib.position.y = Math.abs(Math.sin(this.ph + 0.6)) * A * sc * lerp(0.05, 0.17, hop); this.leib.rotation.x = Math.sin(this.ph + 0.9) * A * 0.13 * hop + (o.neig || 0);
    const gr = o.gras ? 1 : 0; this.gr = damp(this.gr || 0, gr, 2.5, dt); this.hals.rotation.x = -this.gr * (pf ? 1.55 : 1.45) - gal * 0.42 + Math.sin(this.ph * (hop ? 1 : 2)) * A * 0.12 + Math.sin(this.t * 0.8) * 0.03; this.hals.rotation.y = Math.sin(this.t * 0.37) * 0.14 * (1 - gal) + (o.dreh || 0); this.kopf.rotation.x = this.gr * 0.5 + gal * 0.35 + Math.sin(this.t * 1.1) * 0.03;
    if (this.schwanz) { this.schwanz.rotation.z = Math.sin(this.t * 1.9) * 0.14; this.schwanz.rotation.x = -gal * 0.75 + Math.sin(this.ph) * 0.06; }
  }
}
