'use strict';
/* Aussehen der eigenen Figur: Haut, Haare, Bart, Kleidung. Gilt je Seite, gespeichert in OPT.look, nicht im Spielstand.
   '' heißt überall: so lassen, wie das Modell von Haus aus ist. Geändert werden nur Material und Geometrie der Spielerfigur,
   Gegner mit demselben Modell bleiben, wie sie sind. Die Gesichtsbilder von „jeans“ und „jacke“ liegen deckungsgleich,
   deshalb lassen sich Bart und glattes Kinn von einem aufs andere übertragen. Maße in Bildpunkten von 1024. */
const HAUTTOENE = { hell: ['Hell', 0xe8bd9c], rosig: ['Rosig', 0xdca283], beige: ['Beige', 0xcf9a72], oliv: ['Oliv', 0xb48658], braun: ['Braun', 0x97633e], dunkel: ['Dunkelbraun', 0x75492e], tief: ['Tiefbraun', 0x5a3a29] };
const HAARTOENE = { schwarz: ['Schwarz', 0x15110f], braun: ['Braun', 0x3f2817], hell: ['Hellbraun', 0x6e4a2a], rot: ['Rot', 0x8a3a18], blond: ['Blond', 0xb08a4c], grau: ['Grau', 0x85807a], weiss: ['Weiß', 0xcfcac0] };
const STOFFE = { weiss: ['Weiß', 0xd6cfc0], sand: ['Sand', 0xb09468], braun: ['Braun', 0x6a452a], rot: ['Rot', 0x8c261c], gruen: ['Grün', 0x4a5a34], blau: ['Blau', 0x34506e], lila: ['Lila', 0x54385e], schwarz: ['Schwarz', 0x262220] };
const LEDER = { natur: ['Natur', 0x8a6238], hell: ['Hell', 0xb8986a], braun: ['Braun', 0x4a2e1c], rot: ['Rotbraun', 0x6e2c1a], grau: ['Grau', 0x6a645c], schwarz: ['Schwarz', 0x1c1816], weiss: ['Weiß', 0xd0c6b2] };
const BAERTE = { glatt: ['Keiner'], stoppeln: ['Stoppeln'], schnurr: ['Schnurrbart'], kinn: ['Kinnbart'], voll: ['Vollbart'], lang: ['Langer Bart'] };
/* Reihen im Fenster: [Schlüssel, Beschriftung, Auswahl, Kopf nah zeigen]; Auswahl mit Farbe wird ein Farbpunkt, sonst ein Wort */
const LOOKREIHEN = {
  cowboy: [['haut', 'Haut', HAUTTOENE, 1], ['haar', 'Haare', HAARTOENE, 1], ['bart', 'Bart', BAERTE, 1], ['hut', 'Hut', LEDER, 1], ['tuch', 'Halstuch', STOFFE, 1], ['maske', 'Tuch vorm Gesicht', { '': ['Nein'], ja: ['Ja'] }, 1], ['hemd', 'Hemd', STOFFE], ['muster', 'Muster', { '': ['Einfarbig'], karo: ['Kariert'], streif: ['Gestreift'] }], ['hose', 'Hose', STOFFE], ['mantel', 'Mantel', { '': ['Ohne'], ...LEDER }], ['stiefel', 'Stiefel', LEDER]],
  indianer: [['haut', 'Haut', HAUTTOENE, 1], ['haar', 'Haare', HAARTOENE, 1], ['bart', 'Bart', BAERTE, 1], ['tuch', 'Stirnband', STOFFE, 1], ['federn', 'Federn', { 0: ['0'], 1: ['1'], 2: ['2'], 3: ['3'], 5: ['5'] }, 1], ['schmuck', 'Verdienter Kopfschmuck', { '': ['Zeigen'], aus: ['Nicht zeigen'] }, 1], ['hemd', 'Hemd', LEDER], ['hose', 'Hose', LEDER], ['schurz', 'Lendenschurz', STOFFE], ['stiefel', 'Mokassins', LEDER]]
};
const LOOKGRUND = { cowboy: { bart: 'kinn' }, indianer: { bart: 'glatt', federn: '2' } };

const AUSSEHEN = {
  offen: false, nah: 0, nahZ: 0, dreh: 0, zone: {}, eigen: {}, basis: {},
  seite: () => (OPT.seite === 'indianer' ? 'indianer' : 'cowboy'),
  /* Auswahl einer Seite, Unbekanntes fällt auf den Anfangswert zurück */
  werte(s, L = (OPT.look || {})[s] || {}) { const o = {}; for (const [k, , A] of LOOKREIHEN[s]) { const w = L[k] === undefined ? undefined : String(L[k]); o[k] = w !== undefined && (w === '' || Object.hasOwn(A, w)) ? w : LOOKGRUND[s][k] || ''; } return o; },
  farbe(s, k, W_ = this.werte(s)) { const w = W_[k], R = LOOKREIHEN[s].find(r => r[0] === k); return w && R[2][w] ? R[2][w][1] : null; },

  /* ---------- Figur umkleiden ---------- */
  /* Ohne weitere Angaben die eigene Figur; Mitspieler geben ihre Figur (ohne Ego-Arme), Seite und geprüften Werte mit */
  anwenden(pal, f = P1.figuren[pal], s = pal === 'falke' ? 'indianer' : 'cowboy', w = this.werte(s)) {
    if (!f) return; const [modell] = LOOK[pal], p = PALETTEN[pal], B = this.basis[pal] || (this.basis[pal] = { ...p }), c = k => { const x = this.farbe(s, k, w); return x === null ? B[k] : x; };
    for (const k in p) if (!(k in B)) delete p[k]; Object.assign(p, B); for (const k of ['haut', 'haar', 'hut', 'tuch', 'stiefel', 'schurz']) if (k in B) p[k] = c(k);
    if (s === 'cowboy') { p.maske = w.maske ? 1 : 0; p.mantel = w.mantel ? 1 : 0; if (w.mantel) p.weste = LEDER[w.mantel][1]; } else { p.hemd = c('hemd'); p.hose = c('hose'); p.weste = w.hemd ? new THREE.Color(p.hemd).multiplyScalar(0.8).getHex() : B.weste; p.federn = +w.federn; if (f === P1.figuren[pal]) { p.schmuck = VOEGEL.zeigt = VOEGEL.stufe(); if (p.schmuck) p.federn = 0; } else p.schmuck = 0; }
    const nr = (this.nr = (this.nr || 0) + 1), E = this.eigen[pal] || (this.eigen[pal] = {});
    /* Hut, Tuch, Stiefel, Schmuck neu bauen */
    delete _zubehoer[pal + modell]; const z = zubehoer(pal, modell), H = f.m.haut, alt = H.netze[1].userData.fein || H.netze[1].geometry;
    const kopf = this.kopfForm(modell, w.bart); this.netz(H, 0, kopf); this.netz(H, 1, z); if (E.z) { this.fort(E.z); } if (E.g && E.g !== kopf) this.fort(E.g); E.z = z; E.g = kopf; if (alt !== z && !E.war) E.war = alt;
    /* Material einmal je Figur kopieren, danach nur noch die Bilder tauschen */
    if (!E.mat) { E.mat = menschMat(...LOOK[pal]).map(m => m.clone()); H.netze[0].material = E.mat; if (f.e) f.e.H.netze[0].material = E.mat[0]; }
    const kb = this.kopfBild(modell, w, s), K = E.mat[1]; if (E.kb) E.kb.dispose(); E.kb = kb; K.map = kb || bild(modell, 'h', true); K.color.set(s === 'indianer' && !w.haut ? new THREE.Color(B.haut).lerp(new THREE.Color(0xf4ead8), 0.42) : 0xeadfd4);
    const setz = t => { if (E.bb && E.bb !== t) E.bb.dispose(); E.bb = t; E.mat[0].map = t; };
    if (s === 'cowboy') { const t = this.kleidung(modell, w, LOOK[pal][1]); if (t) setz(t); else { if (E.bb) E.bb.dispose(); E.bb = null; E.mat[0].map = bild(modell, 'b', true); } }
    else { const key = modell + pal, vor = _bilder[key]; delete _bilder[key]; const t = lederBild(modell, pal); _bilder[key] = vor; _laedt.at(-1).then(() => { if (E.nr === nr) setz(t); else t.dispose(); }); }
    E.nr = nr;
  },
  fort(g) { for (const q of [g, g.userData.grob, g.userData.grob && g.userData.grob.userData.grob]) if (q) q.dispose(); },
  netz(H, i, g) { const m = H.netze[i]; m.geometry = m.userData.fein = g; H.fern = undefined; H.weit = false; },

  /* ---------- Bärte: Deckung 0..1 im Gesichtsbild ---------- */
  bartDecke(art, x, y) {
    const X = Math.abs(x - 512), lippe = Math.hypot(X / 60, (y - 417) / 21), schnurr = () => { const q = X / 78; if (q > 1) return 0; const yc = 386 + q * q * 40, d = 13 - q * 6; return smooth(1.25, 0.6, Math.abs(y - yc) / d) * smooth(1, 0.85, q) * (X < 4 ? 0.75 : 1); };
    if (art === 'schnurr') return schnurr(); if (art === 'kinn') return Math.max(schnurr() * 0.9, smooth(1.12, 0.8, Math.hypot(X / 84, (y - 500) / 62)), smooth(16, 7, Math.abs(X - 76)) * smooth(395, 415, y) * smooth(480, 455, y));
    /* Voll: Wangenlinie, Kiefer, Hals */
    const oben = X < 70 ? 436 : X < 200 ? lerp(424, 392, Math.pow((X - 70) / 130, 0.8)) : lerp(392, 330, smooth(200, 222, X)), unten = (art === 'lang' ? 628 : 578) - Math.pow(X / 232, 2) * 88, v = smooth(oben - 9, oben + 13, y) * smooth(unten, unten - 34, y) * smooth(234, 214, X);
    const w = Math.max(v, schnurr(), smooth(20, 8, Math.abs(X - 74)) * smooth(392, 410, y) * smooth(480, 455, y)); return w * (y > 402 ? smooth(0.92, 1.12, lippe) : 1);
  },
  /* Bart als Form: die Punkte des Gesichts heben sich entlang ihrer Normalen, beim langen Bart auch nach unten */
  kopfForm(modell, art) {
    const F = form(modell); if (!['schnurr', 'voll', 'lang'].includes(art) && !(art === 'kinn' && modell !== 'jeans')) { const g = F.g.clone(); g.userData = {}; return g; }
    const g = F.g.clone(), e = g.groups[1], ix = g.index.array, P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal, dran = new Set(), weg = new Set(); g.userData = {};
    const Q = new Float32Array(P.array), dick = { schnurr: 0.0065, kinn: 0.006, voll: 0.0125, lang: 0.015 }[art];
    for (let i = e.start; i < e.start + e.count; i++) { const k = ix[i]; if (weg.has(k)) continue; weg.add(k); const x = U.getX(k) * 1024, y = (1 - U.getY(k)) * 1024; if (x < 270 || x > 754 || y > 660 || y < 320) continue; const d = this.bartDecke(art, x, y); if (d < 0.02) continue; const h = dick * d * (art === 'voll' || art === 'lang' ? (Math.abs(x - 512) < 80 && y < 440 ? 0.6 : 1) : 1); Q[k * 3] += N.getX(k) * h; Q[k * 3 + 1] += N.getY(k) * h; Q[k * 3 + 2] += N.getZ(k) * h;
      if (art === 'lang') { const X = Math.abs(x - 512) / 150, t = Math.max(0, 1 - X * X) * smooth(438, 530, y) * smooth(640, 575, y); Q[k * 3 + 1] -= 0.105 * t; Q[k * 3 + 2] -= 0.022 * t; } dran.add(k); }
    P.array = Q; g.setAttribute('position', new THREE.BufferAttribute(Q, 3));
    /* Normalen rund um den Bart neu, über gleiche Punkte hinweg gemittelt */
    const S = new Map(), key = k => [Q[k * 3], Q[k * 3 + 1], Q[k * 3 + 2]].map(v => Math.round(v * 20000)).join(), a = V3(), b = V3(), c = V3(); for (let i = e.start; i < e.start + e.count; i += 3) { const T = [ix[i], ix[i + 1], ix[i + 2]]; if (!T.some(k => dran.has(k))) continue; a.fromArray(Q, T[0] * 3); b.fromArray(Q, T[1] * 3).sub(a); c.fromArray(Q, T[2] * 3).sub(a); b.cross(c); for (const k of T) { const n = key(k); if (!S.has(n)) S.set(n, V3()); S.get(n).add(b); } }
    const M2 = N.clone(); for (const k of dran) { const n = S.get(key(k)); if (n) { n.normalize(); M2.setXYZ(k, n.x, n.y, n.z); } } g.setAttribute('normal', M2); return g;
  },

  /* ---------- Gesicht ---------- */
  daten(modell, k) { const i = bild(modell, k, true).image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { c, g, im: g.getImageData(0, 0, c.width, c.height), B: c.width }; },
  mittel(d, B, x0, x1, y0, y1) { const m = [0, 0, 0]; let n = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const o = (y * B + x) * 4; for (let k = 0; k < 3; k++) m[k] += d[o + k]; n++; } return m.map(v => v / n); },
  kopfBild(modell, w, s) {
    if (!w.haut && !w.haar && w.bart === LOOKGRUND[s].bart) return null; const D = this.daten(modell, 'h'), d = D.im.data, B = D.B, rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255], WA = [384, 452, 330, 366], mi = this.mittel(d, B, ...WA), jeans = modell === 'jeans', f = B / 1024;
    const im = (x, y) => y > 583 + (x - 160) * 0.81 && x < 380 ? 0 : jeans && (y > 728 || (y < 250 && (x < 345 || x > 660))) ? 0 : 1; /* Auge, Mund und Mütze nicht einfärben */
    const gemalt = w.bart === 'kinn' && !w.haar, /* Kinnbart vom Foto, umgefärbt wird er neu gemalt */ ml = (mi[0] + mi[1] + mi[2]) / 3; let q = null, r = null;
    /* Kinn vom anderen Kopf: glatt für den Cowboy, Kinnbart für den Indianer */
    if (jeans !== gemalt) { q = this.daten(jeans ? 'jacke' : 'jeans', 'h').im.data; const m = this.mittel(q, B, ...WA); r = mi.map((v, k) => v / m[k]); }
    const haut = w.haut ? rgb(HAUTTOENE[w.haut][1]).map((v, k) => v / mi[k]) : null, haar = w.haar ? rgb(HAARTOENE[w.haar][1]) : null, hl = haar ? (haar[0] + haar[1] + haar[2]) / 3 : 0;
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      const o = (y * B + x) * 4, u = x / f, v = y / f; if (!im(u, v)) continue;
      if (q && v > 355 && v < 660 && u > 250 && u < 774) { const X = Math.abs(u - 512), t = jeans ? smooth(262, 215, X) * smooth(372, 392, v) * smooth(655, 600, v) : Math.max(smooth(1.3, 1.02, Math.hypot(X / 88, (v - 505) / 62)), smooth(1.25, 1, Math.hypot(X / 92, (v - 418) / 44))) * smooth(368, 380, v); if (t > 0) for (let k = 0; k < 3; k++) d[o + k] = lerp(d[o + k], q[o + k] * r[k], t); }
      const lu = (d[o] + d[o + 1] + d[o + 2]) / 3, dunkel = smooth(78, 42, lu) * (v > 268 && v < 312 && Math.abs(Math.abs(u - 512) - 70) < 48 ? 0.15 : 1) * (v > 345 && v < 374 && Math.abs(u - 512) < 40 ? 0 : 1);
      if (haut) { const a = 1 - dunkel; for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, lerp(d[o + k], (d[o + k] * haut[k] + (lu / ml) * mi[k] * haut[k]) / 2, a)); }
      if (haar && dunkel > 0) { const l = clamp(lu / 34, 0.35, 2.1), z = lerp(l, 0.7 + l * 0.3, smooth(40, 160, hl)); for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, lerp(d[o + k], haar[k] * z, dunkel)); }
    }
    D.g.putImageData(D.im, 0, 0); if (!gemalt && w.bart !== 'glatt') this.malBart(D.g, w.bart, haar || (jeans ? [34, 26, 21] : [48, 36, 27]), f);
    const t = new THREE.CanvasTexture(D.c); t.flipY = bild(modell, 'h', true).flipY; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  },
  /* Haare einzeln malen, immer gleich (fester Zufall) */
  malBart(g, art, c, f) {
    const r = seeded(77), st = art === 'stoppeln', form = st ? 'voll' : art, n = st ? 15000 : art === 'schnurr' ? 2600 : 17000; g.save(); g.scale(f, f); g.lineCap = 'round';
    if (!st) for (let y = 330; y < 640; y += 3) for (let x = 276; x < 750; x += 3) { const d = this.bartDecke(form, x + 1.5, y + 1.5); if (d > 0.05) { g.fillStyle = `rgba(${c.map(v => Math.round(v * 0.62)).join()},${(d * 0.8).toFixed(2)})`; g.fillRect(x, y, 3.2, 3.2); } }
    for (let i = 0; i < n; i++) { const sch = art === 'schnurr', x = sch ? 430 + r() * 164 : 274 + r() * 476, y = sch ? 368 + r() * 70 : 326 + r() * 310, d = this.bartDecke(form, x, y), z = r(), h = r(), l0 = r(), k = r(); if (d < 0.08 || z > d * 1.2) continue; const X = x - 512, mund = Math.abs(X) < 80 && y < 432, a = mund ? Math.PI / 2 - Math.sign(X || 1) * lerp(0.5, 1.25, Math.min(1, Math.abs(X) / 45)) : Math.PI / 2 - clamp(X / 260, -0.75, 0.75) * 0.6 + (h - 0.5) * 0.7, l = st ? 1.5 + l0 * 2 : 7 + l0 * 9, hell = 0.55 + k * 0.95;
      g.strokeStyle = `rgba(${c.map(v => Math.min(255, Math.round(v * hell + (st ? 8 : 5)))).join()},${st ? 0.42 : 0.8})`; g.lineWidth = st ? 1 : 0.9 + h * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.restore();
  },

  /* ---------- Hemd und Hose des Cowboys ---------- */
  /* je Bildpunkt: 1 Hemd, 2 Hose, 3 Haut; dazu Lage quer und längs in halben Zentimetern für das Muster */
  zonen(modell) {
    if (this.zone[modell]) return this.zone[modell]; const F = form(modell), i0 = bild(modell, 'b', true).image, B = i0.width, H = i0.height, A = F.g.attributes, ix = F.g.index.array, id = F.id, Z = new Uint8Array(B * H), Q = new Uint8Array(B * H), L = new Uint8Array(B * H), [e] = F.g.groups, R = {}, hand = new Set([id.R_Hand, id.L_Hand]);
    for (const s of ['R', 'L']) { const u = F.K[id[s + '_UpperArm']].r, w = F.K[id[s + '_Hand']].r; R[id[s + '_UpperArm']] = R[id[s + '_Forearm']] = { u, d: V3().subVectors(w, u).normalize() }; }
    for (let i = e.start; i < e.start + e.count; i += 3) {
      const V = [ix[i], ix[i + 1], ix[i + 2]], X = V.map(k => A.uv.getX(k) * B), Y = V.map(k => (1 - A.uv.getY(k)) * H), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(D) < 1e-9) continue; const b = A.skinIndex.getX(V[0]), P = V.map(k => [A.position.getX(k), A.position.getY(k), A.position.getZ(k)]), haut = V.filter(k => hand.has(A.skinIndex.getX(k))).length > 1 ? 1 : 0, rn = 1.6 / Math.sqrt(Math.abs(D) + 1) + 0.01;
      for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 1); y <= Math.min(H - 1, Math.ceil(Math.max(...Y)) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...X)) - 1); x <= Math.min(B - 1, Math.ceil(Math.max(...X)) + 1); x++) {
        const u = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / D, v = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / D, w = 1 - u - v; if (u < -rn || v < -rn || w < -rn) continue; const o = y * B + x, p = k => P[0][k] * u + P[1][k] * v + P[2][k] * w, px = p(0), py = p(1), pz = p(2), a = R[b]; let q, l;
        if (a) { l = (px - a.u.x) * a.d.x + (py - a.u.y) * a.d.y + (pz - a.u.z) * a.d.z; q = Math.atan2(pz - a.u.z - a.d.z * l, py - a.u.y - a.d.y * l) * 0.05; } else { l = py; q = Math.abs(px) < 0.13 ? px : Math.sign(px) * 0.13 + pz * Math.sign(px); } Z[o] = haut ? 3 : 1; Q[o] = clamp(128 + q * 250, 0, 255); L[o] = clamp(l * 125, 0, 255); if (!haut && !a && py < 0.985) Z[o] = 2; /* die Grenze liegt unter dem Gürtel */ else if ((haut || a) && Math.hypot(px, py - 1.43) > 0.6) Z[o] = 4; /* Handgelenk: Ärmel oder Haut entscheidet die Farbe */
      }
    }
    return (this.zone[modell] = { Z, Q, L, B, H });
  },
  kleidung(modell, w, ton) {
    if (!w.haut && !w.hemd && !w.hose && !w.muster) return null; const z = this.zonen(modell), D = this.daten(modell, 'b'), d = D.im.data, rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255], TN = rgb(ton).map(v => v / 255), F = [0, w.hemd && rgb(STOFFE[w.hemd][1]), w.hose && rgb(STOFFE[w.hose][1]), w.haut && rgb(HAUTTOENE[w.haut][1])].map(c => c && c.map((v, k) => v / TN[k])), S = [0, 0, 0, 0], N = [0, 0, 0, 0];
        const wer = i => { /* vor dem Färben fragen */ const q = z.Z[i]; if (q !== 4) return q; const o = i * 4; return d[o] > d[o + 2] * 1.3 ? 3 : 1; };
    for (let i = 0; i < z.Z.length; i += 7) { const k = wer(i); if (!k) continue; const o = i * 4; S[k] += (d[o] + d[o + 1] + d[o + 2]) / 3; N[k]++; } for (let k = 1; k < 4; k++) S[k] /= N[k] || 1;
    for (let i = 0; i < z.Z.length; i++) {
      const k = wer(i); if (!k) continue; const o = i * 4, lu = (d[o] + d[o + 1] + d[o + 2]) / 3 / S[k], f = F[k]; if (f) { const l = k === 3 ? Math.pow(lu, 0.8) : lerp(1, lu, 0.85); for (let c = 0; c < 3; c++) d[o + c] = Math.min(255, f[c] * l); }
      if (k === 1 && w.muster) { const a = z.Q[i], b = z.L[i]; let m = 1; if (w.muster === 'streif') m = a % 8 < 2 ? 0.5 : 1; else { const u = a % 12 < 6, v = b % 7 < 3.5; m = (u ? 0.68 : 1) * (v ? 0.68 : 1); if (a % 12 === 3 || a % 12 === 9) m *= 1.22; } for (let c = 0; c < 3; c++) d[o + c] = Math.min(255, d[o + c] * m); }
    }
    D.g.putImageData(D.im, 0, 0); const t = new THREE.CanvasTexture(D.c); t.flipY = bild(modell, 'b', true).flipY; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  },

  /* ---------- Fenster ---------- */
  init() {
    const F = $('aussehen'); $('b-look').addEventListener('click', () => { Ton.init(); this.auf(); }); F.addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (!b) return; const [k, v] = b.dataset.look.split(':'); this.nahZ = LOOKREIHEN[this.seite()].find(r => r[0] === k)[3] || 0; this.setz({ [k]: v }); });
    $('a-zufall').addEventListener('click', () => { const o = {}; for (const [k, , A] of LOOKREIHEN[this.seite()]) o[k] = pick(['', ...Object.keys(A)].filter(v => v !== '' || !['bart', 'federn'].includes(k))); if (Math.random() < 0.7) o.maske = ''; if (o.schmuck) o.schmuck = ''; this.nahZ = 0; this.setz(o); }); $('a-reset').addEventListener('click', () => { if (OPT.look) delete OPT.look[this.seite()]; this.setz({}); });
    /* Figur drehen: neben der Liste ziehen */
    let zug = null; F.addEventListener('pointerdown', e => { if (e.target.closest('#a-kasten')) return; zug = e.clientX; F.setPointerCapture(e.pointerId); }); F.addEventListener('pointermove', e => { if (zug === null) return; this.dreh += (e.clientX - zug) * 0.01; zug = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) F.addEventListener(n, () => { zug = null; });
  },
  setz(o) { const s = this.seite(), L = OPT.look || (OPT.look = {}); L[s] = { ...this.werte(s), ...o }; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); Ton.play('klick'); this.anwenden(s === 'indianer' ? 'falke' : 'spieler'); this.liste(); },
  auf() { this.dreh = 0; this.nahZ = 0; this.liste(); UI.zeige('aussehen'); },
  liste() {
    const s = this.seite(), w = this.werte(s), B = LOOKREIHEN[s]; $('a-titel').textContent = s === 'indianer' ? 'Aussehen: Indianer' : 'Aussehen: Cowboy';
    $('a-liste').innerHTML = B.map(([k, n, A]) => { const farbig = Object.values(A).some(v => v[1] !== undefined), E = farbig && !('' in A) ? [['', ['Original', null]], ...Object.entries(A)] : Object.entries(A).sort((a, b) => (a[0] === '' ? -1 : b[0] === '' ? 1 : 0)); return `<div class="a-reihe" role="group" aria-label="${n}"><span>${n}</span><div class="farben">` + E.map(([id, [t, c]]) => { const an = w[k] === id, dt = `data-look="${k}:${id}" aria-pressed="${an}"`; return c || c === null ? `<button ${dt} title="${t}" aria-label="${t}" class="${an ? 'an' : ''}" style="background:${c === null ? 'linear-gradient(135deg,#8a6a48 50%,#d6cfc0 50%)' : '#' + c.toString(16).padStart(6, '0')}"></button>` : `<button ${dt} class="wort ${an ? 'an' : ''}">${t}</button>`; }).join('') + '</div></div>'; }).join('');
  },
  /* Platz der Figur im Menübild; im Fenster „Aussehen“ rückt sie bei Kopfthemen heran */
  platz(cam, dt) { this.offen = $('aussehen').style.display === 'flex'; this.nah = damp(this.nah, this.offen ? (this.nahZ ? 1 : 0) : 0, 7, dt); const n = this.nah, b = Math.min(1, cam.aspect / 1.6); return V3(lerp(0.78 * b, 0.33 * b, n), lerp(-1.42, -1.66, n), lerp(-2.0, -0.92, n)); }
};
