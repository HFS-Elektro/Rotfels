'use strict';
/* Spielzustand, Effekte, Treffer, Pferde, Wild, Gegner, Wurfwaffen */

const G = { modus: 'menu', art: 'story', t: 0, gegner: [], freunde: [], tiere: [], pferde: [], wuerfe: [], scheiben: [], braende: [], pulver: [], npcs: [], schwer: 1, wackel: 0, aktion: null };
const HART = { leicht: 0.55, normal: 1, schwer: 1.55 };

/* ---------- Partikel, Leuchtspuren, Einschusslöcher ---------- */
const FX = {
  N: 900, i: 0,
  init(scene) {
    const g = new THREE.BufferGeometry(), N = this.N; this.d = []; for (let i = 0; i < N; i++) this.d.push({ l: 0, m: 1, v: V3(), p: V3(0, -99, 0), s: 1, w: 0, c: new THREE.Color(), a: 1, g: 0, z: 1 });
    for (const [k, n] of [['position', 3], ['col', 4], ['gr', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage));
    this.g = g; this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: TEX.puff }, h: { value: 800 } }, vertexShader: 'attribute vec4 col; attribute float gr; varying vec4 c; uniform float h; void main(){ c=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(700.,gr*h*projectionMatrix[1][1]*.5/max(.1,-p.z)); }', fragmentShader: 'varying vec4 c; uniform sampler2D map; void main(){ float a=texture2D(map,gl_PointCoord).a*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const p = new THREE.Points(g, this.m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
    this.spur = []; const tg = new THREE.BoxGeometry(0.018, 0.018, 1); tg.translate(0, 0, -0.5); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, depthWrite: false })); m.frustumCulled = false; m.visible = false; scene.add(m); this.spur.push({ m, l: 0 }); } this.si = 0;
    this.loch = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: 0x120d09, polygonOffset: true, polygonOffsetFactor: -4 }), 120); this.loch.frustumCulled = false; this.loch.count = 0; this.li = 0; scene.add(this.loch);
    this.blitz = new THREE.PointLight(0xffb060, 0, 22, 1.6); this.licht = [new THREE.PointLight(0xff8a3a, 0, 24, 1.5), new THREE.PointLight(0xff8a3a, 0, 24, 1.5)]; scene.add(this.blitz, ...this.licht); this.netze = [p, this.loch, this.blitz, ...this.licht, ...this.spur.map(s => s.m)]; /* gehören zu jeder Welt, siehe WELT.gemein */
  },
  p(pos, v, col, size, life, o = {}) { const d = this.d[(this.i = (this.i + 1) % this.N)]; d.p.copy(pos); d.v.copy(v); d.c.set(col); d.s = size; d.m = d.l = life; d.w = o.w || 0; d.g = o.g || 0; d.a = o.a || 0.8; d.z = o.z || 1.5; },
  staub(pos, n = V3(0, 1, 0), k = 6, col = 0xc9a67c, s = 1) { for (let i = 0; i < k; i++) this.p(pos, n.clone().multiplyScalar(rand(0.5, 2.4) * s).add(V3(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(0.8 * s)), col, rand(0.12, 0.3) * s, rand(0.5, 1.2), { w: 0.9 * s, a: 0.5, g: 0.6 }); },
  /* Funken: Roboter, Laserschwert, Abwehr */
  funken(pos, d, col = 0xffc060, k = 10) { for (let i = 0; i < k; i++) this.p(pos, d.clone().multiplyScalar(rand(0.3, 2.4)).add(V3(rand(-2.4, 2.4), rand(-0.6, 3), rand(-2.4, 2.4))), i % 3 ? col : 0xffffff, rand(0.025, 0.07), rand(0.18, 0.5), { g: 7, a: 1, z: 0.8 }); this.p(pos, V3(0, 0.6, 0), 0x6a6a70, 0.12, 0.7, { w: 0.5, a: 0.3 }); },
  blut(pos, d) { if (PORTAL.innen && PORTAL.innen.k === 'raumschiff') return this.funken(pos, d); for (let i = 0; i < 9; i++) this.p(pos, d.clone().multiplyScalar(rand(0.4, 2.2)).add(V3(rand(-0.8, 0.8), rand(0, 1.3), rand(-0.8, 0.8))), 0x5a0c08, rand(0.05, 0.15), rand(0.3, 0.6), { g: 5, w: 0.25, a: 0.85 }); },
  splitter(pos, n, col) { for (let i = 0; i < 7; i++) this.p(pos, n.clone().multiplyScalar(rand(1, 3)).add(V3(rand(-1.4, 1.4), rand(0, 2), rand(-1.4, 1.4))), col, rand(0.03, 0.07), rand(0.3, 0.7), { g: 9, a: 1 }); this.staub(pos, n, 3, col, 0.6); },
  muendung(pos, d, k = 1, farbe) { this.blitz.color.set(farbe || 0xffb060); this.blitz.position.copy(pos); if (farbe) { this.blitz.intensity = 34 * k; for (let i = 0; i < 4; i++) this.p(pos, d.clone().multiplyScalar(rand(1, 5)), farbe, rand(0.08, 0.2) * k, 0.07, { a: 1 }); return; } this.blitz.intensity = 60 * k; for (let i = 0; i < 4; i++) this.p(pos, d.clone().multiplyScalar(rand(2, 9)), 0xffd070, rand(0.1, 0.24) * k, 0.05, { a: 1 }); for (let i = 0; i < 6; i++) this.p(pos, d.clone().multiplyScalar(rand(0.5, 3.4)).add(V3(rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3))), 0xd0c8bc, rand(0.08, 0.18) * k, rand(0.6, 1.5), { w: 0.6 * k, a: 0.32, z: 2.5 }); },
  leucht(a, b, farbe) { const s = this.spur[(this.si = (this.si + 1) % this.spur.length)]; s.m.position.copy(a); s.m.lookAt(b.clone().multiplyScalar(-1).add(a.clone().multiplyScalar(2))); s.m.scale.set(farbe ? 2.6 : 1, farbe ? 2.6 : 1, a.distanceTo(b)); s.m.material.color.set(farbe || 0xffd890); s.l = farbe ? 0.13 : 0.09; s.m.visible = true; },
  einschuss(p, n) { const o = new THREE.Object3D(); o.position.copy(p).addScaledVector(n, 0.012); o.lookAt(p.clone().add(n)); o.updateMatrix(); this.loch.setMatrixAt(this.li, o.matrix); this.li = (this.li + 1) % 120; this.loch.count = Math.max(this.loch.count, this.li); this.loch.instanceMatrix.needsUpdate = true; },
  update(dt) {
    const P = this.g.attributes.position.array, C = this.g.attributes.col.array, S = this.g.attributes.gr.array;
    for (let i = 0; i < this.N; i++) { const d = this.d[i]; if (d.l > 0) { d.l -= dt; d.v.y -= d.g * dt; d.v.multiplyScalar(Math.exp(-d.z * dt)); d.p.addScaledVector(d.v, dt); d.s += d.w * dt; const t = Math.max(0, d.l / d.m); P[i * 3] = d.p.x; P[i * 3 + 1] = d.p.y; P[i * 3 + 2] = d.p.z; C[i * 4] = d.c.r; C[i * 4 + 1] = d.c.g; C[i * 4 + 2] = d.c.b; C[i * 4 + 3] = d.a * Math.min(1, t * 1.6); S[i] = d.s; } else S[i] = 0; }
    for (const k of ['position', 'col', 'gr']) this.g.attributes[k].needsUpdate = true;
    for (const s of this.spur) if (s.l > 0) { s.l -= dt; s.m.material.opacity = Math.max(0, s.l * 7); if (s.l <= 0) s.m.visible = false; }
    this.blitz.intensity *= Math.exp(-28 * dt); if (this.blitz.intensity < 0.1) this.blitz.intensity = 0;
    /* die zwei nächsten Feuer leuchten */
    const L = [...W.feuer, ...G.braende.map(b => b.pos)].map(f => [f, f.distanceToSquared(P1.pos)]).sort((a, b) => a[1] - b[1]);
    this.licht.forEach((l, i) => { l.color.set(0xff8a3a); if (i && P1.waffe === 'schwert' && P1.hp > 0 && G.modus !== 'menu' && !P1.schwimmt) { /* das Laserschwert leuchtet */ l.color.set(0x4a9cff); l.position.copy(P1.pos).add(V3(-Math.sin(P1.yaw) * 0.7, 1.4, -Math.cos(P1.yaw) * 0.7)); l.intensity = 7 + Math.sin(G.t * 31) * 0.5; } else if (PORTAL.innen) PORTAL.lampe(l, i); else if (L[i] && L[i][1] < 6400) { l.position.copy(L[i][0]).y += 0.7; l.intensity = (10 + 22 * (Himmel.nacht || 0)) * (0.85 + Math.sin(G.t * 11 + i * 3) * 0.08 + Math.sin(G.t * 23) * 0.07); } else l.intensity = 0; });
    for (const f of W.feuer) if (Math.random() < dt * 3 && f.distanceToSquared(P1.pos) < 4900) this.p(f.clone().add(V3(rand(-0.2, 0.2), 0.9, rand(-0.2, 0.2))), V3(rand(-0.1, 0.4), rand(0.8, 1.5), 0), 0x6a625a, 0.35, 3.5, { w: 0.45, a: 0.2, z: 0.2 });
  }
};

/* ---------- Bewegung ---------- */
/* tief = darf auch ins tiefe Wasser: der Spieler und sein schwimmendes Pferd */
function bewege(p, dx, dz, r, h, tief = p === P1.pos) {
  const ox = p.x, oz = p.z, d = Math.hypot(dx, dz); if (d < 1e-6) return true; const h0 = W.hoehe(ox, oz); p.x += dx; p.z += dz; const hit = W.schieben(p, r, h);
  const h1 = W.hoehe(p.x, p.z); if (h1 > p.y - 0.4 && h1 - h0 > d * 1.05 && W.normale(p.x, p.z).y < 0.72 && !(tief && p !== P1.pos && h1 < WASSER + 1)) { p.x = ox; p.z = oz; return false; }
  if (!tief && h1 < WASSER - 1.55 && (h1 < h0 || (WELT.fern && W.boden(ox, oz, p.y) > WASSER)) && !(WELT.fern && W.boden(p.x, p.z, p.y) > WASSER)) { /* an der Küste tragen Stege und Schiffe, über deren Rand geht niemand von selbst */ p.x = ox; p.z = oz; return false; }
  const R = Math.hypot(p.x, p.z); if (R > 366) { p.x *= 366 / R; p.z *= 366 / R; return false; } return !hit;
}
/* Stelle, an der ein Strahl einer Strecke am nächsten kommt: t auf dem Strahl, q Abstand, P Punkt auf der Strecke */
function strahlNah(o, d, a, b) {
  const u = V3().subVectors(b, a), w = V3().subVectors(o, a), B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), k = C - B * B; const s = k > 1e-6 ? clamp((E - B * D) / k, 0, 1) : 0, P = a.clone().addScaledVector(u, s), t = V3().subVectors(P, o).dot(d); return { t, q: o.clone().addScaledVector(d, t).distanceTo(P), P };
}
/* Zuschlag zur Trefferfläche in Metern: wächst mit der Entfernung, weil Gegner dort im Bild kleiner werden. Auf Schwer zählt der Umriss der Figur (hautStrahl). */
const TREFFER = { leicht: d => Math.min(0.7, 0.12 + d * 0.012), normal: d => Math.min(0.35, 0.04 + d * 0.005), schwer: () => 0 };
/* Trifft der Strahl das sichtbare Netz der Figur? Rechnet die Punkte wie die Grafikkarte aus und merkt sie sich für diesen Augenblick. */
function hautStrahl(g, o, d, max) {
  const H = g.mensch.haut, F = H.F, B = H.sk.boneMatrices; if (!g.hautN || g.hautZ !== G.t) { g.hautZ = G.t; g.hautN = H.netze.map(m => { m.updateWorldMatrix(true, false); const A = m.geometry.attributes, P = A.position, I = A.skinIndex, G_ = A.skinWeight, W_ = m.matrixWorld.elements, L = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let a = 0, b = 0, c = 0, s = 0; for (let k = 0; k < 4; k++) { const w = G_.getComponent(i, k); if (!w) continue; const e = I.getComponent(i, k) * 16; s += w; a += w * (B[e] * x + B[e + 4] * y + B[e + 8] * z + B[e + 12]); b += w * (B[e + 1] * x + B[e + 5] * y + B[e + 9] * z + B[e + 13]); c += w * (B[e + 2] * x + B[e + 6] * y + B[e + 10] * z + B[e + 14]); } a /= s; b /= s; c /= s; L[i * 3] = W_[0] * a + W_[4] * b + W_[8] * c + W_[12]; L[i * 3 + 1] = W_[1] * a + W_[5] * b + W_[9] * c + W_[13]; L[i * 3 + 2] = W_[2] * a + W_[6] * b + W_[10] * c + W_[14]; } return { L, I, ix: m.geometry.index ? m.geometry.index.array : null, n: P.count }; }); }
  let best = max, wer = -1; for (const { L, I, ix, n } of g.hautN) for (let i = 0, l = ix ? ix.length : n; i < l; i += 3) {
    const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3, ax = L[a], ay = L[a + 1], az = L[a + 2], ux = L[b] - ax, uy = L[b + 1] - ay, uz = L[b + 2] - az, vx = L[c] - ax, vy = L[c + 1] - ay, vz = L[c + 2] - az, px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue;
    const tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (d.x * qx + d.y * qy + d.z * qz) / det; if (v < 0 || u + v > 1) continue; const t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0 && t < best) { best = t; wer = I.getX(a / 3); }
  }
  if (wer < 0) return null; const n = F.K[wer].n; return { t: best, kopf: /Head|Neck/.test(n) && o.clone().addScaledVector(d, best).distanceTo(g.mensch.kopfPos()) < 0.2, bein: !g.pferd && /Thigh|Calf|Foot|Toe/.test(n) };
}
/* Annäherung Strahl – Kapsel, liefert Entfernung oder null */
function strahlKapsel(o, d, a, b, r) {
  const u = V3().subVectors(b, a), w = V3().subVectors(o, a), B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), k = C - B * B; let s = k > 1e-6 ? clamp((E - B * D) / k, 0, 1) : 0; const t = B * s - D; if (t < 0) return null;
  const q = o.clone().addScaledVector(d, t).distanceTo(a.clone().addScaledVector(u, s)); return q < r ? Math.max(0, t - Math.sqrt(r * r - q * q)) : null;
}
/* Was trifft ein Schuss? */
function treffer(o, d, max, von) {
  const w = W.strahl(o, d, max); let R = { t: w.t, n: w.n, mat: w.mat, col: w.col, art: w.n ? 'welt' : null }; const z = (t, art, e, x = {}) => { if (t !== null && t < R.t) R = { t, art, e, ...x }; };
  const nah = []; for (const g of G.gegner) { if (g === von || g.tot || g.pos.distanceToSquared(o) > (max + 4) ** 2) continue; if (von instanceof Gegner && !von.rivale) continue; /* eigenes Team: der Schuss geht durch */ if (g.rivale && NETZ.gegen && !GEFECHT.darf(von ? von.code : NETZ.ich, GEFECHT.code(g))) continue; const m = g.mensch, gr = g.T.gr || 1, k = m.kopfPos(), hf = m.huefte.getWorldPosition(V3()), fuss = V3(g.pos.x, g.pos.y + 0.1, g.pos.z);
    if (!von && OPT.schwer === 'schwer' && m.haut) { if (strahlNah(o, d, fuss, k).q < 1.1) { const h = hautStrahl(g, o, d, max); if (h) z(h.t, 'gegner', g, { kopf: h.kopf, bein: h.bein }); } continue; }
    const rumpf = m.rumpf.localToWorld(V3(0, 0.4, 0)); if (!von) { const teile = [{ ...strahlNah(o, d, k, k.clone().add(V3(0, 0.05, 0))), r: 0.155 * gr, x: { kopf: true } }, { ...strahlNah(o, d, hf, rumpf), r: 0.25 * gr, x: {} }]; if (!g.pferd) teile.push({ ...strahlNah(o, d, fuss, hf), r: 0.19, x: { bein: true } }); const T = teile.sort((a, b) => a.q - a.r - b.q + b.r)[0]; if (T.t > 0 && T.q - T.r < TREFFER[OPT.schwer](g.pos.distanceTo(P1.pos))) nah.push({ ...T, g }); }
    z(strahlKapsel(o, d, k, k.clone().add(V3(0, 0.05, 0)), 0.155 * gr), 'gegner', g, { kopf: true }); z(strahlKapsel(o, d, hf, rumpf, 0.25 * gr), 'gegner', g); if (!g.pferd) z(strahlKapsel(o, d, fuss, hf, 0.19 * gr), 'gegner', g, { bein: true }); }
  if (!von && NETZ.gegen) GEFECHT.strahl(o, d, max, z, nah); if (!von) RUF.strahl(o, d, max, z);
  if (!(von instanceof Gegner)) for (const g of [...G.tiere, ...G.pferde]) { if (g.tot || g === P1.pferd || g.pos.distanceToSquared(o) > (max + 4) ** 2) continue; const m = g.modell, S = m.S, y = S.leib[3][1], a = m.leib.localToWorld(V3(0, y, S.zv)), b = m.leib.localToWorld(V3(0, y, S.zh)); z(strahlKapsel(o, d, a, b, S.leib[3][4] * (g.art === 'hase' ? 1.5 : 1.05)), 'tier', g); z(strahlKapsel(o, d, m.kopf.localToWorld(V3(0, 0, 0)), m.kopf.localToWorld(V3(...S.kopf[3].slice(0, 3))), S.kopf[2][4] * 1.15), 'tier', g, { kopf: true }); }
  for (const b of G.pulver) if (!b.weg) z(strahlKapsel(o, d, b.pos, b.pos.clone().add(V3(0, 0.8, 0)), 0.36), 'pulver', b);
  if (!von) for (const s of G.scheiben) if (!s.weg) z(strahlKapsel(o, d, s.pos, s.pos.clone().add(V3(0, 0.32, 0)), 0.1 + TREFFER[OPT.schwer](s.pos.distanceTo(o)) * 0.4), 'scheibe', s);
  if (von && !von.freund) for (const p of NETZ.ziele()) { const u = p.fuss(), k = p.auge(); if (p.hp > 0 && !(von.rivale && !GEFECHT.darf(von.code, GEFECHT.code(p)))) z(strahlKapsel(o, d, u.add(V3(0, 0.3, 0)), k, 0.32), 'spieler', p); }
  /* knapp daneben: zählt nur, wenn sonst nichts getroffen wurde und der Gegner frei zu sehen ist */
  if (!R.art || R.art === 'welt') { nah.sort((a, b) => a.q - a.r - b.q + b.r); for (const N of nah) if (N.t < R.t && W.sicht(o, N.P)) { R = { t: N.t, art: 'gegner', e: N.g, ...N.x }; break; } }
  return R;
}
/* Ein Projektil abfeuern (Spieler oder Gegner) */
function schuss(o, d, W_, von, spurAb, dmgF = 1) {
  const r = treffer(o, d, W_.reichw * 1.5, von), p = o.clone().addScaledVector(d, r.t); if (spurAb && r.t > (W_.strahl ? 0.5 : 3)) FX.leucht(spurAb, p, W_.strahl);
  if (W_.spreng && r.art) setTimeout(() => explosion(p.clone().addScaledVector(d, -0.2), 3.4, 110), 0);
  const fall = r.t > W_.reichw ? 0.5 : W_.kugeln ? clamp(1.25 - r.t / 38, 0.2, 1) : 1, dmg = W_.dmg * fall * dmgF;
  if (r.art === 'gegner') { FX.blut(p, d); r.e.schaden(dmg * (r.kopf ? 2.8 : r.bein ? 0.65 : 1), d, { kopf: r.kopf, laut: true, schwert: W_.zurueck, ...(von && von.rivale ? { von: von.code, wo: von.pos } : {}) }); if (!von) UI.treffer(r.kopf, r.e.tot); }
  else if (r.art === 'tier') { FX.blut(p, d); r.e.schaden(dmg * (r.kopf ? 2.5 : 1), d); if (!von) UI.treffer(r.kopf, r.e.tot); }
  else if (r.art === 'scheibe') r.e.schaden();
  else if (r.art === 'spieler' && von.rivale) GEFECHT.trifft(r.e, von, dmg, o);
  else if (r.art === 'spieler' && r.e !== P1) r.e.schaden(dmg, o); else if (r.art === 'spieler') P1.wehrtAb(d) ? P1.lenkZurueck(p, d, W_, von) : P1.schaden(P1.auto ? AUTO.schutz(dmg) : dmg, o); else if (r.art === 'pulver') explosion(r.e.pos.clone().add(V3(0, 0.4, 0)), 6.5, 150, r.e, { feind: von instanceof Gegner, von: von && von.rivale ? von.code : 0 });
  else if (r.art === 'welt' && p.y < WASSER - 0.05 && o.y > WASSER && r.mat === 'erde') { const q = o.clone().addScaledVector(d, r.t * (o.y - WASSER) / (o.y - p.y)); FX.staub(q, V3(0, 1, 0), 6, 0xdceae8, 0.9); if (q.distanceTo(P1.pos) < 45) Ton.play('platsch', q); }
  else if (r.art === 'welt') { if (r.col && r.col.auto) AUTO.getroffen(r.col.auto, dmg, p, r.n, von); else r.mat === 'erde' || r.mat === 'stein' ? FX.staub(p, r.n, 5, r.mat === 'erde' ? 0xc9a67c : 0xb08a70) : FX.splitter(p, r.n, 0x9a7448); if (r.mat !== 'erde' && !(r.col && (r.col.auto || r.col.schiff))) FX.einschuss(p, r.n); if (p.distanceTo(P1.pos) < 45) Ton.play('einschlag', p); }
  if (von && r.art !== 'spieler') { const t = d.dot(V3().subVectors(P1.auge(), o)); if (t > 0 && t < r.t + 2 && o.clone().addScaledVector(d, t).distanceTo(P1.auge()) < 2.2) Ton.play('zisch'); }
  return r;
}
function laerm(pos, r) { if (PORTAL.innen && PORTAL.innen.eng) r *= 0.4; /* Fels schluckt den Schall, Regen und Sturm übertönen ihn */ r *= WETTER.ohr(); for (const g of G.gegner) if (!g.tot) g.hoert(pos, r); for (const t of G.tiere) if (!t.tot && t.pos.distanceTo(pos) < r * 0.8 && t.art !== 'wolf') t.flieh(pos); }
/* o.feind = von Gegnern, trifft in der Runde alle Spieler. o.bild = woanders ausgelöst, hier nur zu sehen: den Schaden an Gegnern rechnet das Gerät, von dem sie kommt */
function explosion(pos, r, dmg, quelle, o = {}) { BEGL.knall(pos, r, dmg);
  if (quelle) { if (quelle.weg) return; quelle.weg = true; quelle.mesh.visible = false; quelle.col.off = true; } if (!o.bild && !o.still) NETZ.knall(pos, r, dmg, quelle, o.feind, o.von);
  Ton.play('bumm', pos); FX.blitz.position.copy(pos).y += 1; FX.blitz.intensity = 500; G.wackel = Math.max(G.wackel, clamp(1.6 - pos.distanceTo(P1.pos) / 30, 0, 1.2));
  for (let i = 0; i < 26; i++) FX.p(pos, V3(rand(-1, 1), rand(0, 1.3), rand(-1, 1)).normalize().multiplyScalar(rand(3, 14)), pick([0xffc860, 0xff8a2a, 0xffe8b0]), rand(0.7, 1.7), rand(0.15, 0.4), { w: 5, a: 0.95, z: 3 }); for (let i = 0; i < 34; i++) FX.p(pos, V3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 9)), pick([0x5a4a3c, 0x8a7258, 0xb09070]), rand(0.8, 1.8), rand(1.5, 3.8), { w: 1.6, a: 0.55, z: 1.7 }); for (let i = 0; i < 24; i++) FX.p(pos, V3(rand(-7, 7), rand(4, 13), rand(-7, 7)), 0x4a3626, rand(0.05, 0.14), rand(0.8, 1.6), { g: 14, a: 1, z: 0.3 });
  const f = e => { const d = e.pos.clone().add(V3(0, 0.8, 0)).distanceTo(pos); return d < r ? dmg * (1 - (d / r) * 0.75) : 0; }, weg = e => V3().subVectors(e.pos, pos).normalize();
  if (!o.bild) for (const g of [...G.gegner]) if (!g.tot && f(g)) g.schaden(f(g), weg(g), { laut: true, knall: true, von: o.von || (o.feind ? 0 : undefined) }); if (!o.bild) for (const t of [...G.tiere, ...G.pferde, ...(o.feind ? [] : RUF.leute())]) if (!t.tot && t !== P1.pferd && f(t)) t.schaden(f(t), weg(t));
  /* schont = ein Auto, das ein Mitspieler zerstört hat: miteinander schadet es den anderen nicht */ if (!o.schont && (o.von ? GEFECHT.schadet(o.von) : !o.bild || o.feind) && f(P1)) { if (NETZ.gegen) GEFECHT.merke(o.von); P1.schaden(f(P1) * 0.5, pos); } if (!o.bild) for (const b of G.pulver) if (!b.weg && b.pos.distanceTo(pos) < r) setTimeout(() => explosion(b.pos.clone().add(V3(0, 0.4, 0)), 6.5, 150, b, o), 180 + Math.random() * 200);
  if (ORTE.mine.torMesh.visible && pos.distanceTo(ORTE.mine.torPos) < r + 1) { ORTE.mine.torZu(false); G.torGesprengt = true; FX.staub(ORTE.mine.torPos, V3(0, 1, 1), 30, 0x7a5a40, 3); }
  if (Auftrag.akt && NEBEN[Auftrag.akt.id].knall) NEBEN[Auftrag.akt.id].knall(Auftrag.akt, pos, r); if (NETZ.tal && !o.bild) TALA.knall(pos, r); if (NETZ.heute) STADT.knall(pos, r, o); laerm(pos, 130);
}
function pulverfass(x, z) { const y = W.boden(x, z, 99), b = new Batch(); b.add(lathe([[0, 0], [0.25, 0], [0.33, 0.42], [0.25, 0.84], [0, 0.84]], 14), 0x8a241a); const k = new Batch(); for (const q of [0.14, 0.42, 0.7]) k.add(new THREE.CylinderGeometry(q === 0.42 ? 0.34 : 0.305, q === 0.42 ? 0.34 : 0.305, 0.05, 14), 0xd0b060, 0, q, 0); const g = new THREE.Group(); g.add(b.mesh(M.wood), k.mesh(M.metal)); g.position.set(x, y, z); W.scene.add(g); G.pulver.push({ pos: V3(x, y, z), mesh: g, col: W.cyl(x, z, 0.34, 0.85, y), weg: false }); }

/* ---------- Wurfwaffen ---------- */
const WURF = { dynamit: { name: 'Dynamit' }, brand: { name: 'Brandflasche' }, messer: { name: 'Wurfmesser' }, koeder: { name: 'Köder' }, tomahawk: { name: 'Tomahawk' }, /* koennen = erst mit dieser Fähigkeit (5k-kniffe.js), frei = braucht keinen Vorrat */ rauch: { name: 'Rauchbombe', koennen: 'rauch' }, stein: { name: 'Steinchen', koennen: 'ablenken', frei: true }, lasso: { name: 'Lasso', koennen: 'lasso', frei: true } };
/* was sich mit T und im Waffenrad wählen lässt; den Tomahawk gibt es erst aus der Mine */
const wurfListe = () => Object.keys(WURF).filter(k => (k !== 'tomahawk' || P1.up.tomahawk) && KNIFF.kann(k));
function werfen(art, o, d) {
  const axt = art === 'tomahawk', b = new Batch(); if (axt) { art = 'messer'; b.add(new THREE.CylinderGeometry(0.014, 0.017, 0.42, 8), 0x7a4a28, 0, 0, 0.02, Math.PI / 2).add(new THREE.BoxGeometry(0.014, 0.15, 0.07), 0xb8bec4, 0, 0.05, -0.15).add(new THREE.BoxGeometry(0.006, 0.03, 0.11), 0xd8dce0, 0, 0.125, -0.15).add(new THREE.BoxGeometry(0.02, 0.06, 0.02), 0xa8341f, 0, -0.03, 0.2); } else if (art === 'dynamit') for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), 0xa02a1c, Math.cos(i * 2.1) * 0.022, 0, Math.sin(i * 2.1) * 0.022); else if (art === 'brand') b.add(lathe([[0, 0], [0.04, 0], [0.04, 0.13], [0.014, 0.18], [0.014, 0.24], [0, 0.24]], 10), 0x4a6a3a); else if (art === 'messer') b.add(new THREE.BoxGeometry(0.004, 0.03, 0.17), 0xc0c4c8, 0, 0, -0.08).add(new THREE.BoxGeometry(0.015, 0.025, 0.1), 0x4a2a18, 0, 0, 0.05); else if (art === 'stein') b.add(steinGeo(3, 1), 0x8f8a80, 0, 0, 0, 0, 0, 0, 0.07); else if (art === 'rauch') b.add(new THREE.SphereGeometry(0.062, 12, 9), 0x4a4640).add(new THREE.TorusGeometry(0.063, 0.008, 6, 14), 0x8a7a5a).add(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), 0xd8c8a0, 0, 0.08, 0); else b.add(steinGeo(2, 1), 0x8a3a30, 0, 0, 0, 0, 0, 0, 0.12);
  const m = b.mesh(art === 'messer' ? M.stahl : M.mensch); m.position.copy(o); W.scene.add(m); const k = art === 'messer' ? 30 : 15; G.wuerfe.push({ art, axt, m, pos: m.position, v: d.clone().multiplyScalar(k).add(V3(0, art === 'messer' ? 1 : 3.2, 0)).add(P1.pferd ? P1.pferd.richtung().multiplyScalar(P1.pferd.v) : V3()), t: 0 });
}
/* Pfeil: fliegt sichtbar, fällt, bleibt stecken. wer = 'spieler' oder ein Freund */
/* art = Waffe, deren Pfeil oder Bolzen es ist */
function pfeil(o, d, v, dmg, wer, brand = false, art = 'bogen') { const m = new THREE.Mesh(art === 'armbrust' ? (_waffenCache.armbrust || (waffenModell('armbrust'), _waffenCache.armbrust)).h : _waffenCache.bogen ? _waffenCache.bogen.h : (waffenModell('bogen'), _waffenCache.bogen.h), M.mensch); m.castShadow = true; m.position.copy(o); m.lookAt(o.clone().sub(d)); W.scene.add(m); G.wuerfe.push({ art: 'pfeil', m, pos: m.position, v: d.clone().multiplyScalar(v), t: 0, dmg, wer, brand, bolzen: art === 'armbrust' }); }
function updateWuerfe(dt) {
  for (const w of G.wuerfe) {
    w.t += dt; const weg = () => { w.weg = true; W.scene.remove(w.m); };
    if (!w.liegt) {
      w.v.y -= (w.art === 'pfeil' ? 7 : 13) * dt; const l = w.v.length() * dt, d = w.v.clone().normalize(), r = w.art === 'messer' || w.art === 'brand' || w.art === 'pfeil' ? treffer(w.pos, d, l + 0.05) : { ...W.strahl(w.pos, d, l + 0.05) }; if (!r.art && r.n) r.art = 'welt';
      if (w.art === 'messer' || w.art === 'pfeil') w.m.lookAt(w.pos.clone().sub(d)), w.axt && w.m.rotateX(-w.t * 19); else w.m.rotation.x += dt * 12;
      if (r.art) {
        w.pos.addScaledVector(d, Math.max(0, r.t - 0.04));
        if (w.bild && ['pfeil', 'messer', 'brand'].includes(w.art)) { /* Wurf eines Mitspielers: hier nur zu sehen */ if (r.art === 'welt' && w.art !== 'brand') { if (w.art === 'pfeil') w.pos.addScaledVector(d, -0.42); w.liegt = true; } else weg(); }
        else if (w.art === 'pfeil') { if (w.brand && r.art !== 'pulver') feuerflaeche(w.pos.clone(), 0.42); if (r.e && r.e.schaden) { r.e.schaden(w.dmg * (r.kopf ? 2.6 : r.bein ? 0.65 : 1), d, { leise: true, kopf: r.kopf, wer: w.wer }); FX.blut(w.pos, d); if (w.wer === 'spieler') UI.treffer(r.kopf, r.e.tot); weg(); } else if (r.art === 'pulver') { weg(); } else { w.pos.addScaledVector(d, -0.42); w.liegt = true; Ton.play('einschlag', w.pos); w.auf = w.wer === 'spieler'; } }
        else if (w.art === 'messer') { if (r.e && r.e.schaden) { r.e.schaden(w.axt ? (r.e.boss ? 150 : 260) : r.e.boss ? 70 : 150, d, { leise: true }); FX.blut(w.pos, d); Ton.play('treffer', w.pos); UI.treffer(r.kopf, r.e.tot); weg(); } else { w.liegt = true; Ton.play('einschlag', w.pos); w.auf = true; } }
        else if (w.art === 'rauch') { KNIFF.rauch(w.pos.clone()); weg(); } else if (w.art === 'stein') { KNIFF.klack(w.pos.clone(), w.von); weg(); } else if (w.art === 'brand') { feuerflaeche(w.pos.clone()); weg(); } else { const n = r.n || V3(0, 1, 0); w.v.addScaledVector(n, -2 * w.v.dot(n)).multiplyScalar(0.32); w.pos.addScaledVector(n, 0.05); if (w.v.length() < 1) { w.liegt = true; if (w.art === 'koeder') Ton.play('heulen', w.pos.clone().add(V3(60, 0, 30))); } }
      } else w.pos.addScaledVector(w.v, dt);
    }
    if (w.art === 'dynamit') { if (Math.random() < 0.7) FX.p(w.pos, V3(rand(-1, 1), rand(1, 2), rand(-1, 1)), 0xffd060, 0.06, 0.2, { a: 1 }); if (w.t % 0.4 < dt) Ton.play('lunte', w.pos); if (w.t > 2.6) { if (!w.bild) explosion(w.pos.clone(), 8, 190, null, { feind: w.feind }); weg(); } }
    if (w.art === 'koeder' && w.t > 45) weg(); if ((w.art === 'pfeil' || (w.bild && w.art === 'messer')) && !w.auf && w.t > 25) weg(); if (w.auf && (w.t > 60 || w.pos.distanceTo(P1.pos) < 1.7)) { if (w.t <= 60 && w.bolzen) { P1.gibMun('bolzen', 1); UI.meldung('Bolzen aufgehoben'); } else if (w.t <= 60 && w.art === 'pfeil') { P1.gibMun('pfeil', 1); UI.meldung('Pfeil aufgehoben'); } else if (w.t <= 60) { P1.gib(w.axt ? 'tomahawk' : 'messer', 1); UI.meldung(w.axt ? 'Tomahawk aufgehoben' : 'Wurfmesser aufgehoben'); } weg(); }
  }
  G.wuerfe = G.wuerfe.filter(w => !w.weg);
  const nass = PORTAL.innen ? 1 : WETTER.feuer(); for (const b of G.braende) { b.t -= dt * nass; b.k += dt; if (b.k > 0.4) { b.k = 0; if (!NETZ.folgt) for (const e of [...G.gegner, ...G.tiere, ...RUF.leute()]) if (!e.tot && e.pos.distanceTo(b.pos) < 3.4 * b.gr) e.schaden(b.gr < 1 ? 9 : 17, V3(0, 1, 0), { laut: true, von: b.von }); if ((!b.bild || GEFECHT.schadet(b.von)) && P1.pos.distanceTo(b.pos) < 3 * b.gr) { if (NETZ.gegen) GEFECHT.merke(b.von); P1.schaden(6, b.pos); } } if (Math.random() < 0.3) FX.p(b.pos.clone().add(V3(rand(-2, 2) * b.gr, 0.8, rand(-2, 2) * b.gr)), V3(0.3, 2, 0), 0x3a3430, 0.7, 2, { w: 0.9, a: 0.35, z: 0.3 }); if (b.t <= 0) for (const m of b.m) W.scene.remove(m); } G.braende = G.braende.filter(b => b.t > 0);
}
/* gr < 1: kleine Flamme von Brandpfeil und Drachenschrot */
function feuerflaeche(pos, gr = 1, bild = false) { if (!bild) NETZ.feuer(pos, gr); if (gr < 1) pos.y = W.boden(pos.x, pos.z, pos.y); Ton.play('einschlag', pos); laerm(pos, 40); const m = []; for (let i = 0; i < 12 * gr; i++) { const q = new THREE.Mesh(W.flammeGeo, M.flamme), a = i * 2.4, r = Math.sqrt(i / 12) * 2.7 * (gr < 1 ? 0.7 : 1); q.position.set(pos.x + Math.cos(a) * r, 0, pos.z + Math.sin(a) * r); q.position.y = W.boden(q.position.x, q.position.z, pos.y + 0.5) + 0.1; W.scene.add(q); m.push(q); } G.braende.push({ pos: pos.clone(), t: 9 * gr, k: 0, m, gr, bild }); }

/* ---------- Pferde ---------- */
class Pferd {
  constructor(x, z, fi = 0) { this.art = 'pferd'; this.modell = new Vierbeiner('pferd', fi, true); this.pos = V3(x, W.boden(x, z, 99), z); this.yaw = rand(6); this.v = 0; this.vy = 0; this.hp = 220; this.kraft = 100; this.reiter = null; this.t = rand(5); this.ziel = null; W.scene.add(this.modell.root); G.pferde.push(this); this.pose(0.016); }
  richtung() { return V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  schaden(d) { if (NETZ.folgt && this !== P1.eigen) { if (this.reiter instanceof Nachbild) NETZ.melde(1, 'p', this.reiter.nid, d); return; } if (this === P1.eigen) { this.scheu = 4; return; } this.hp -= d; this.scheu = 5; if (this.hp <= 0 && !this.tot) { this.tot = true; Ton.play('wiehern', this.pos); if (this.reiter instanceof Gegner) this.reiter.absteigen(); this.tZeit = 0; } }
  laufe(dt, ziel, lenk) {
    this.v = damp(this.v, ziel, ziel > this.v ? 1.3 : 2.6, dt); this.yaw += lenk * dt; const d = this.richtung(), hh = WELT.trocken(this.pos) ? 1 : W.hoehe(this.pos.x, this.pos.z), frei = !(this.reiter instanceof Gegner); this.nass = frei && hh < this.SCHWIMM; /* Pferde mit Banditen bleiben im Flachen */ const im = this.nass ? 0.42 : hh < WASSER - 0.2 ? 0.55 : WETTER.pferd();
    if (Math.abs(this.v) > 0.05) { const ok = bewege(this.pos, d.x * this.v * dt * im, d.z * this.v * dt * im, 0.62, 1.9, frei); this.frei = ok; if (!ok) this.v *= Math.exp(-5 * dt); }
    let g = W.boden(this.pos.x, this.pos.z, this.pos.y); if (frei && g < this.SCHWIMM) { g = this.SCHWIMM + Math.sin(this.t * 2.1) * 0.03; if (this.vy < -3) SEE.platsch(this.pos, 1.4); } if (this.pos.y > g + 0.05 || this.vy > 0) { this.vy -= 15 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= g) { this.pos.y = g; this.vy = 0; if (this === P1.pferd) Ton.play('huf'); } } else this.pos.y = damp(this.pos.y, g, 18, dt);
    this.hs = (this.hs || 0) + Math.abs(this.v) * dt; if (this.hs > (this.v > 8 ? 1.5 : 1)) { this.hs = 0; if (this.nass) { SEE.platsch(this.pos, 0.35); return; } Ton.play('huf', this === P1.pferd ? null : this.pos); if (this.v > 5) FX.staub(this.pos.clone().addScaledVector(d, -0.7), V3(0, 1, 0), 2, 0xc9a67c, 1.3); }
  }
  /* Höhe der Hufe, wenn es schwimmt: der Rücken schaut gerade noch heraus */
  get SCHWIMM() { return WASSER - 1.38; }
  /* Kurs auf einen Punkt nehmen */
  kurs(dt, x, z, v) { const w = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)); let l = clamp(wrapAngle(w - this.yaw) * 2.6, -2.1, 2.1); if (this.frei === false) this.aus = 0.9; if (this.aus > 0) { this.aus -= dt; l = 2.2 * (this.ausR || (this.ausR = Math.random() < 0.5 ? -1 : 1)); } else this.ausR = 0; this.laufe(dt, v, l); }
  pose(dt) { const m = this.modell, e = 0.8, d = this.richtung(), n = Math.atan2(W.hoehe(this.pos.x + d.x * e, this.pos.z + d.z * e) - W.hoehe(this.pos.x - d.x * e, this.pos.z - d.z * e), 2 * e) * (this.nass ? 0 : 1) + (this.nass ? 0.16 : 0); this.neig = damp(this.neig || 0, clamp(n, -0.5, 0.5) + clamp(this.vy * 0.06, -0.3, 0.3), 7, dt); m.root.position.copy(this.pos); m.root.rotation.y = this.yaw; m.pose(dt, Math.abs(this.v), { gras: !this.reiter && this.v < 0.3 && this.t % 14 > 6, neig: this.neig, tot: this.tot }); }
  update(dt) {
    this.t += dt; const d = this.pos.distanceTo(P1.pos); this.modell.root.visible = d < 260;
    if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.tZeit > 40) this.weg = true; return; }
    if (!this.reiter) {
      if (this.ruf) { if (d < 4.5 || P1.schwimmt) this.ruf = false; else this.kurs(dt, P1.pos.x, P1.pos.z, clamp(d * 0.6, 3, 13)); }
      else if (this.scheu > 0) { this.scheu -= dt; const q = V3().subVectors(this.pos, P1.pos).normalize(); this.kurs(dt, this.pos.x + q.x * 20 + 8, this.pos.z + q.z * 20, 9); } else if (WELT.fern && (this.nass || (this.pos.y < W.hoehe(this.pos.x, this.pos.z) + 1.6 && W.hoehe(this.pos.x, this.pos.z) < (this.meerT > 0 ? 0.1 : WASSER - 0.5)))) { /* Küste: durch die Gassen der Stege an den Strand; wer festhängt, steht nach 90 Sekunden dort */ const q = WELT.da.ufer_(this.pos); this.meerT = (this.meerT || 0) + dt; if (this.meerT > 90) { this.pos.copy(freiePos(-150, 132, 4)); this.meerT = 0; } else this.kurs(dt, q.x, q.z, 6.8); } else if (this.nass || (W.hoehe(this.pos.x, this.pos.z) < WASSER - 0.5 && dist2d(this.pos.x, this.pos.z, SEE.x, SEE.z) < 62)) { /* nie im See stehen bleiben: schwimmt von selbst ans Ufer */ const q = V3(this.pos.x - SEE.x, 0, this.pos.z - SEE.z).normalize(); this.kurs(dt, this.pos.x + q.x * 20, this.pos.z + q.z * 20, 6.8); } else { this.meerT = 0; this.laufe(dt, 0, 0); }
      if (this !== P1.eigen && (d > 240 || (this.herrenlos > 0 && (this.herrenlos -= dt) <= 0))) this.weg = true;
    } this.pose(dt);
  }
}

/* ---------- Wild ---------- */
const WILD = { hase: { name: 'Hase', hp: 18, lauf: 8.2, sinn: 13, beute: { hase: 1, fleisch: 1 } }, hirsch: { name: 'Hirsch', hp: 85, lauf: 11.5, sinn: 27, beute: { hirsch: 1, fleisch: 2 } }, wolf: { name: 'Kojote', hp: 75, lauf: 8.6, sinn: 24, beute: { wolf: 1, fleisch: 1 } } };
const UFER = WASSER + 0.12; /* tiefer gehen Hasen und Kojoten nicht */
class Tier {
  constructor(art, x, z, modell = art, fi = 0) { this.art = art; this.tid = ++_tierNr; this.d = WILD[art]; this.hp = this.d.hp; this.pos = V3(x, W.boden(x, z, 99), z); this.yaw = rand(6.28); this.v = 0; this.modell = new Vierbeiner(modell, fi); this.t = rand(6); this.zust = 'ruhe'; this.r = Math.max(0.16, TIERE[art].sx * 2.2); W.scene.add(this.modell.root); G.tiere.push(this); this.pose(0.016); }
  pose(dt) { this.modell.root.position.copy(this.pos); this.modell.root.rotation.y = this.yaw; this.modell.pose(dt, this.v, { gras: this.zust === 'ruhe' && this.v < 0.1 && this.art !== 'wolf' && !this.wittert, tot: this.tot }); }
  schaden(d, dir, o) { this.hp -= d; if (this.hp <= 0 && !this.tot) { this.tot = true; this.v = 0; this.tZeit = 0; if (this.art === 'wolf') Ton.play('knurr', this.pos); } else { if (this.art === 'wolf') this.zust = 'jagd'; else this.flieh((o && o.wo) || P1.pos); } Ton.play('treffer', this.pos); }
  /* der nächste lebende Spieler; allein immer P1 */
  wen() { if (!NETZ.host) return P1; let b = P1, bd = 1e9; for (const p of NETZ.ziele()) if (p.hp > 0) { const d = this.pos.distanceTo(p.pos); if (d < bd) { bd = d; b = p; } } return b; }
  flieh(p) { if (this.zust !== 'flucht') this.fw = Math.atan2(-(this.pos.x - p.x), -(this.pos.z - p.z)) + rand(-0.5, 0.5); this.zust = 'flucht'; this.t = rand(4, 7); }
  /* Hasen und Kojoten gehen nicht ins Wasser, Hirsche waten. nass: kommt in dieser Richtung bald Wasser? */
  nass(w, l = 1.2 + this.v * 0.35) { if (this.art === 'hirsch') return false; const h0 = Math.min(UFER, W.hoehe(this.pos.x, this.pos.z)); for (const d of [l * 0.5, l]) if (W.hoehe(this.pos.x - Math.sin(w) * d, this.pos.z - Math.cos(w) * d) < h0 - 0.001) return true; return false; }
  /* am Ufer entlang ausweichen: die trockene Richtung, die dem Ziel am nächsten liegt */
  ufer(w) { if (!this.nass(w)) { this.uS = 0; return w; } for (let i = 1; i < 9; i++) for (const s of this.uS ? [this.uS] : Math.random() < 0.5 ? [1, -1] : [-1, 1]) if (!this.nass(w + s * i * 0.36)) { this.uS = s; return w + s * (i * 0.36 + 0.15); } this.uS = 0; return w + Math.PI; }
  geh(dt, w, v) { if (v > 0) { const u = this.ufer(w); if (u !== w) { if (w === this.fw && this.zust !== 'jagd') this.fw = u; w = u; } } this.yaw = dampAngle(this.yaw, w, 7, dt); this.v = damp(this.v, v, 5, dt); const o = V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), ax = this.pos.x, az = this.pos.z, h0 = W.hoehe(ax, az); let ok = bewege(this.pos, o.x * this.v * dt, o.z * this.v * dt, this.r, 0.8); if (this.art !== 'hirsch') { const h = W.hoehe(this.pos.x, this.pos.z); if (h < UFER && h < h0) { this.pos.x = ax; this.pos.z = az; return true; } } if (!ok || W.hoehe(this.pos.x, this.pos.z) < WASSER) this.fw = this.yaw + rand(1, 2.2) * (Math.random() < 0.5 ? -1 : 1); return ok; }
  update(dt) {
    const p = this.wen(), d = this.pos.distanceTo(p.pos); this.t -= dt; this.modell.root.visible = (p === P1 ? d : this.pos.distanceTo(P1.pos)) < 190; if (d > 210) { this.weg = true; return; }
    if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.leer || this.tZeit > 150) this.weg = true; return; }
    const s = this.d.sinn * (p.duck ? 0.45 : 1) * (p.up.stiefel ? 0.7 : 1) * (p.pferd ? 1.2 : 1);
    if (this.art === 'wolf') {
      const k = G.wuerfe.find(w => w.art === 'koeder' && w.liegt && w.pos.distanceTo(this.pos) < 130); let ziel = null, wer = null;
      if (k) { wer = G.gegner.filter(g => !g.tot && g.pos.distanceTo(k.pos) < 28).sort((a, b) => a.pos.distanceTo(this.pos) - b.pos.distanceTo(this.pos))[0]; ziel = wer ? wer.pos : k.pos; } else if (p.hp > 0 && !(this.satt > 0) && (d < s || (this.zust === 'jagd' && d < 60))) { if (this.zust !== 'jagd') Ton.play('knurr', this.pos); this.zust = 'jagd'; ziel = p.pos; wer = p; } else if (this.zust !== 'flucht') this.zust = 'ruhe'; this.satt = (this.satt || 0) - dt;
      if (ziel) { const e = this.pos.distanceTo(ziel), w = Math.atan2(-(ziel.x - this.pos.x), -(ziel.z - this.pos.z)); this.beiss = (this.beiss || 0) - dt; if (e > 1.6 && this.nass(w, 1.6)) { /* Wasser dazwischen: am Ufer knurren, dann aufgeben */ this.v = 0; this.yaw = dampAngle(this.yaw, w, 7, dt); if ((this.amUfer = (this.amUfer || 0) + dt) % 3 < dt) Ton.play('knurr', this.pos); if (this.amUfer > 7) { this.amUfer = 0; this.satt = 25; this.flieh(ziel); } } else if (!this.geh(dt, this.um > 0 ? this.fw : w, e > 1.6 ? this.d.lauf : 0)) this.um = 0.6; this.um -= dt; if (e < 2.1 && this.beiss <= 0 && wer) { this.beiss = 1.25; Ton.play('knurr', this.pos); wer === p ? p.schaden(13, this.pos) : wer.schaden(30, V3(0, 0, 0), {}); } }
    } else if (d < s && p.hp > 0) { this.wittert = false; this.tr = null; this.flieh(p.pos); }
    if (this.zust === 'flucht') { if (this.art === 'hase' && Math.random() < dt * 2) this.fw += rand(-1, 1); this.geh(dt, this.fw, this.d.lauf); if (this.t < 0) this.zust = 'ruhe'; }
    if (this.zust === 'ruhe' && !(this.art === 'hirsch' && TIERLEBEN.trinkt(this, dt))) { if (this.t < 0) { this.t = rand(2, 7); this.fw = rand(6.28); this.wander = Math.random() < 0.45; } this.wander ? this.geh(dt, this.fw, this.art === 'hase' ? 1.2 : 1.1) : (this.v = damp(this.v, 0, 6, dt)); }
    this.pos.y = damp(this.pos.y, W.hoehe(this.pos.x, this.pos.z), 20, dt); this.pose(dt);
  }
}
let _wildT = 0, _gegnerNr = 0, _tierNr = 0;
function wildUpdate(dt) {
  if ((_wildT -= dt) > 0) return; _wildT = 0.8; const Z = NETZ.ziele(), viele = Z.length > 1; /* gemeinsam: bei jedem Spieler etwas, zusammen nicht zu viel */
  for (const p of Z) { const n = a => G.tiere.filter(t => t.art === a && !t.tot && !t.H && (!viele || t.pos.distanceTo(p.pos) < 200)).length, nacht = Himmel.nacht > 0.5; if (viele && G.tiere.length > 26) return;
  for (const [a, k] of viele ? [['hase', 3], ['hirsch', 2], ['wolf', nacht ? 2 : 1]] : [['hase', 7], ['hirsch', 4], ['wolf', G.art === 'wellen' ? 0 : nacht ? 4 : 2]]) if (n(a) < k) for (let i = 0; i < 8; i++) {
    const w = rand(6.28), r = a === 'hase' ? rand(30, 80) : rand(65, 130), x = p.pos.x + Math.cos(w) * r, z = p.pos.z + Math.sin(w) * r; if (Math.hypot(x, z) > 345 || W.hoehe(x, z) < 0 || W.normale(x, z).y < 0.87) continue; let ok = true; for (const q in ORTE) if (dist2d(x, z, ORTE[q].x, ORTE[q].z) < ORTE[q].r + (a === 'wolf' ? 35 : 5)) ok = false; if (!ok) continue; new Tier(a, x, z); break;
  } }
}

/* ---------- Gegner ---------- */
const GTYP = {
  revolver: { hp: 90, w: 'revolver', dmg: 7, pause: [0.75, 1.5], nah: 11, mag: 6 }, gewehr: { hp: 105, w: 'gewehr', dmg: 11, pause: [1.3, 2.4], nah: 24, mag: 8 },
  flinte: { hp: 130, w: 'flinte', dmg: 6, pause: [1.4, 2.4], nah: 6, mag: 2, kugeln: 6 }, scharf: { hp: 80, w: 'sharps', dmg: 26, pause: [3, 4.4], nah: 60, mag: 1, weit: 110 }, jack: { hp: 1100, w: 'revolver', dmg: 13, pause: [0.35, 0.8], nah: 13, mag: 12, boss: true, pal: 'jack', name: 'Der Rote Jack' },
  harlan: { hp: 1250, w: 'gewehr', dmg: 15, pause: [0.6, 1.3], nah: 18, mag: 14, boss: true, pal: 'harlan', name: 'Colonel Harlan' },
  /* dritter Teil der Geschichte. Schwarzer Dorn gibt auf, statt zu sterben (dornKampf in 6-missionen.js) */
  ezra: { hp: 950, w: 'flinte', dmg: 7, pause: [0.8, 1.6], nah: 8, mag: 6, kugeln: 6, lauf: 3.6, platte: true, boss: true, gr: 1.1, pal: 'ezra', name: 'Ezra Harlan' }, dorn: { hp: 520, w: 'gewehr', dmg: 11, pause: [0.8, 1.6], nah: 16, mag: 10, boss: true, pal: 'krieger2', name: 'Schwarzer Dorn' },
  /* ab Level 4 und 5 (5g-stufe.js). platte = Eisen vor der Brust, hält Schüsse von vorn ab; lauf = Tempo; wirft = Dynamit aus der Ferne */
  /* zwei = in jeder Hand eine Waffe, schießt abwechselnd, dafür ungenauer und mit langer Ladepause */
  doppel: { hp: 105, w: 'revolver', dmg: 6.5, pause: [0.3, 0.62], nah: 10, mag: 12, zwei: true, pal: 'doppel', name: 'Revolverheld' },
  schlaeger: { hp: 210, w: 'flinte', dmg: 6, pause: [1.2, 2], nah: 4, mag: 2, kugeln: 6, lauf: 4.1, platte: true, gr: 1.09, pal: 'schlaeger', name: 'Eisenbrust' }, werfer: { hp: 95, w: 'revolver', dmg: 7, pause: [1, 1.9], nah: 20, mag: 6, wirft: true, pal: 'werfer', name: 'Dynamitwerfer' }
};
/* Sekunden, bis ein Bandit Hilfe ruft, und bis er dich ohne Sicht aufgibt */
const RUFZEIT = { leicht: 2.8, normal: 2, schwer: 1.2 }, VERGISS = { leicht: 8, normal: 10, schwer: 15 };
class Gegner {
  constructor(typ, x, z, o = {}) {
    const T = (this.T = GTYP[typ]); this.nid = ++_gegnerNr; this.typ = typ; this.hp = this.maxHp = T.hp * (o.hpF || 1) * STUFE.zaeh(); this.boss = T.boss; this.mensch = new (T.roboter ? Roboter : Mensch)((Array.isArray(T.pal) ? T.pal[(this.pal = o.pal === undefined ? Math.floor(Math.random() * T.pal.length) : o.pal % T.pal.length)] : T.pal) || 'bande' + (this.pal = o.pal === undefined ? Math.floor(Math.random() * 4) : o.pal, this.look = o.look !== undefined ? o.look : o.gruppe === 'rivale' ? this.pal : BANDLOOK.nr(o.nr || this.nid)), T.w); if (!T.roboter) this.mensch.root.scale.setScalar(T.gr || (T.pal ? 1 : BANDLOOK.gr(o.nr || this.nid))); this.pos = V3(x, W.boden(x, z, o.y === undefined ? 99 : o.y), z); if (o.y === undefined) this.pos.y = W.boden(x, z, W.hoehe(x, z)); this.heim = this.pos.clone(); this.yaw = rand(6.28); if (T.zwei) this.mensch.setZweite(T.w);
    this.zust = 'wache'; this.wach = 0; this.t = rand(3); this.denk = rand(0.3); this.feuer = rand(1, 2); this.mag = T.mag; this.camp = o.camp; this.fest = o.fest; this.gruppe = o.gruppe; this.letzte = null; this.v = V3(); this.laden = 0; W.scene.add(this.mensch.root); G.gegner.push(this);
    if (o.pferd) { this.pferd = new Pferd(x, z, (this.fi = o.fi === undefined ? Math.floor(rand(5)) : o.fi)); this.pferd.reiter = this; this.pferd.hp = 150; this.rw = Math.random() < 0.5 ? 1 : -1; } if (o.jagd) { this.zust = 'kampf'; this.dauer = true; this.wach = 1; } this.pose(0.016, 0, 0);
  }
  auge() { return V3(this.pos.x, this.pos.y + (this.pferd ? 2.45 : this.leben && this.leben.art === 'schlaf' ? 0.4 : this.duck ? 1.05 : 1.62), this.pos.z); }
  hoert(p, r) { const d = this.pos.distanceTo(p); if (d > r || this.liegt || this.zust === 'kampf' || (this.camp && LAGERLEBEN.taub(this, d, r))) return; if (d < r * 0.45) { this.alarm(p); } else { this.zust = 'suche'; this.letzte = p.clone().add(V3(rand(-6, 6), 0, rand(-6, 6))); this.wach = Math.max(this.wach, 0.6); this.t = 9; } }
  alarm(p, kette = true) { if (this.zust === 'kampf' || this.tot) return; this.zust = 'kampf'; this.wach = 1; this.letzte = (p || P1.pos).clone(); this.feuer = rand(0.7, 1.6); this.erst = true; Ton.play(this.T.roboter ? 'robo' : 'alarm', this.pos); if (kette) NETZ.drin ? this.rufe() : (this.ruf = RUFZEIT[OPT.schwer]); }
  /* Allein im Spiel ruft er die anderen erst nach einem Augenblick (ruf zählt herunter): wer ihn vorher ausschaltet, bleibt bei den übrigen unbemerkt */
  rufe() { this.ruf = 0; for (const g of G.gegner) if (g !== this && !g.tot && g.pos.distanceTo(this.pos) < 38) g.alarm(this.letzte, false); }
  /* p steht in seinem Rücken */
  ruecken(p) { const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1; return (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / d < -0.25; }
  schaden(d, dir, o = {}) {
    if (this.tot) return; if (this.zust !== 'kampf' && o.leise && !this.boss) d *= 3; if (this.T.schild && !o.schwert) { d *= 0.12; this.mensch.sg = 1; if (!this.sagt && !o.wo) { this.sagt = true; UI.meldung('Der Schild hält Schüsse ab. Nimm das Laserschwert!'); } } if (this.T.platte && !o.kopf && !o.schwert && !o.knall && dir.x * -Math.sin(this.yaw) + dir.z * -Math.cos(this.yaw) < -0.25) { d *= 0.25; FX.funken(this.pos.clone().add(V3(-Math.sin(this.yaw) * 0.3, 1.35, -Math.cos(this.yaw) * 0.3)), dir.clone().negate(), 0xffd890, 8); if (!STUFE.platteT || STUFE.platteT < G.t) { STUFE.platteT = G.t + 40; UI.meldung('Die Eisenplatte hält. Ziel auf den Kopf oder greif ihn von hinten an!'); } } this.hp -= d; this.zuck = 0.25; if (this.hp <= 0) { this.stirb(dir); if (NETZ.gegen && !this.rivale) GEFECHT.erlegt(this, o.von); if (!o.leise) for (const g of G.gegner) if (!g.tot && g.pos.distanceTo(this.pos) < 25) g.hoert(this.pos, 60); else; Ton.play(this.T.roboter ? 'robotod' : o.kopf ? 'kopf' : 'schrei', this.pos); if (this.T.roboter) FX.funken(this.pos.clone().add(V3(0, 1.1, 0)), dir, 0xffb040, 26); } else { Ton.play(o.kopf ? 'kopf' : 'treffer', this.pos); this.alarm(o.wo || P1.pos); }
  }
  stirb(dir) { this.tot = true; this.hp = 0; this.tZeit = 0; const f = V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); this.vorn = dir.dot(f) > 0; if (this.liegt) { KNIFF.auf(this); this.mensch.fall = 0.93; this.vorn = false; } if (this.leben) LAGERLEBEN.tod(this); if (this.pferd) this.absteigen(); P1.stat.kills++; if (typeof Mission !== 'undefined') Mission.kill(this); }
  absteigen() { const p = this.pferd; if (!p) return; this.pferd = null; p.reiter = null; p.scheu = 5; if (NETZ.drin) p.herrenlos = 8; /* jedes Gerät lässt es für sich weglaufen */ this.pos.copy(p.pos).add(V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)).multiplyScalar(1)); W.schieben(this.pos, 0.35); this.pos.y = W.boden(this.pos.x, this.pos.z, this.pos.y); }
  geh(dt, x, z, v) {
    if (this.gruppe === 'fort') { const q = FORT.lenk(this, x, z); if (q) [x, z] = q; } if (NETZ.heute) [x, z] = STADT.weg2(this, x, z); else if (PORTAL.innen && PORTAL.innen.eng) [x, z] = MINE.lenk(this, x, z);
    let dx = x - this.pos.x, dz = z - this.pos.z; const d = Math.hypot(dx, dz); if (d < 0.5) { this.v.multiplyScalar(Math.exp(-8 * dt)); return true; } dx /= d; dz /= d;
    if (this.um > 0) { this.um -= dt; const c = Math.cos(this.umW), s = Math.sin(this.umW), a = dx * c - dz * s; dz = dx * s + dz * c; dx = a; }
    for (const g of G.gegner) if (g !== this && !g.tot) { const q = dist2d(g.pos.x, g.pos.z, this.pos.x, this.pos.z); if (q < 1.6 && q > 0.01) { dx += ((this.pos.x - g.pos.x) / q) * 0.6; dz += ((this.pos.z - g.pos.z) / q) * 0.6; } }
    this.v.x = damp(this.v.x, dx * v, 7, dt); this.v.z = damp(this.v.z, dz * v, 7, dt); const ox = this.pos.x, oz = this.pos.z; bewege(this.pos, this.v.x * dt, this.v.z * dt, 0.34, 1.7); const w = dist2d(ox, oz, this.pos.x, this.pos.z);
    if (w < v * dt * 0.35) { this.steck = (this.steck || 0) + dt; if (this.steck > 0.3) { this.steck = 0; this.um = rand(0.7, 1.7); this.umW = (this.umS = (this.umS || (Math.random() < 0.5 ? 1 : -1)) * (Math.random() < 0.25 ? -1 : 1)) * rand(1, 1.9); } } else this.steck = 0; return false;
  }
  /* Wachen auf dem Zug bleiben auf ihrem Wagenstück; true = angekommen */
  bordGang(dt, v) {
    const B = this.bord, p = this.pos; if ((B.t = (B.t || 0) - dt) <= 0) { B.t = rand(2.5, 6); B.ziel = rand(B.a, B.b); this.bl = rand(6.28); }
    const da = this.geh(dt, Zug.x + B.ziel, GLEIS.z + B.z, v); p.x = clamp(p.x, Zug.x + B.a - 0.3, Zug.x + B.b + 0.3); p.z = clamp(p.z, GLEIS.z - 0.75, GLEIS.z + 0.75); return da;
  }
  pose(dt, pitch, dreh) {
    if (this.leben) return LAGERLEBEN.pose(this, dt); const m = this.mensch, c = Math.cos(this.yaw), s = Math.sin(this.yaw), vor = -(this.v.x * s + this.v.z * c), seit = this.v.x * c - this.v.z * s; m.root.position.copy(this.pos); if (this.pferd) { m.root.position.y += 0.63 + this.pferd.modell.leib.position.y; } m.root.rotation.y = this.pferd ? this.pferd.yaw : this.yaw;
    m.pose(dt, { vor, seit, duck: this.duck, aim: this.zust === 'kampf' && !(this.laden > 0) ? 1 : 0, pitch: pitch + (this.zuck > 0 ? 0.2 : 0), sitz: !!this.pferd, drehung: dreh || 0, galopp: this.pferd ? this.pferd.v / 13 : 0, tot: this.tot, vorn: this.vorn, lade: this.laden > 0 ? 1 : 0, ...(this.imGriff && !this.tot ? { ohneWaffe: true, haende: H => Griff.opfer(H) } : {}) });
  }
  /* Auf wen er es abgesehen hat. In der Runde der nächste lebende Spieler; gewechselt wird nur, wenn ein anderer deutlich näher ist */
  wen(dt) {
    if (!NETZ.host) return P1; const L = NETZ.ziele(), a = this.wer, da = !!a && L.includes(a), ok = da && a.hp > 0; this.werT = (this.werT || 0) - dt; if (ok && this.werT > 0) return a; this.werT = rand(0.4, 0.8);
    let b = ok ? a : null, bd = ok ? this.pos.distanceTo(a.pos) * 0.7 : 1e9; for (const q of L) if (q !== a && q.hp > 0) { const e = this.pos.distanceTo(q.pos); if (e < bd) { bd = e; b = q; } } return (this.wer = b || (da ? a : P1));
  }
  /* Zeichnen und Schatten richten sich nach dem, der hier vor dem Bild sitzt */
  zuSehen() { const d = dist2d(this.pos.x, this.pos.z, P1.pos.x, P1.pos.z); this.mensch.root.visible = d < 250; const sch = d < 42; if (sch !== this.sch) { this.sch = sch; for (const r of [this.mensch.root, this.pferd && this.pferd.modell.root]) if (r) r.traverse(m => { if (m.isMesh) m.castShadow = sch; }); } }
  update(dt) {
    const p = this.wen(dt), dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.zuck -= dt; this.zuSehen();
    if (this.tot) { this.tZeit += dt; this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 12, dt); if (this.gefesselt) { if ((this.lieg0 = Math.min(1, this.lieg0 + dt * 2)) < 1 || this.pos.distanceTo(P1.pos) < 50) KNIFF.haltung(this, dt, this.lieg0); } else if (this.mensch.fall < 1) this.pose(dt, 0, 0); if (this.tZeit > TOTZEIT - 2) this.mensch.root.position.y = this.pos.y - (this.tZeit - TOTZEIT + 2) * 0.3; if (this.tZeit > TOTZEIT && !this.weg) { this.weg = true; if (!this.leer) NETZ.kisteNeu(beuteKiste(this.pos, this.T), this.nid); } return; }
    if (this.imGriff) { if (P1.griff && P1.griff.g === this) { const f = P1.griff.t / P1.griff.dauer; this.v.set(0, 0, 0); this.duck = false; this.zust = 'wache'; this.pose(dt, 0, 0); if (!this.leben) { this.mensch.leib.rotation.x = 0.2 * smooth(0.12, 0.35, f); this.yaw = dampAngle(this.yaw, Math.atan2(P1.griff.nach.x, P1.griff.nach.z), 15, dt); } return; } this.imGriff = false; }
    if (this.bord && Zug.halte(this, dt)) return; if (this.deck && SEGLER.mann(this, dt)) return;
    if (this.liegt && KNIFF.liegen(this, dt)) return;
    /* Vogel im Gesicht oder gebissen: wehrlos, bemerkt solange nichts */
    if (this.wirr > 0) { this.wirr -= dt; this.v.set(0, 0, 0); this.duck = false; this.sieht = false; if (this.pferd) { this.pferd.v = damp(this.pferd.v, 0, 3, dt); this.pos.copy(this.pferd.pos); } else this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); this.pose(dt, 0.45 + Math.sin(G.t * 13) * 0.2, 0); return; }
    if (this.leben && LAGERLEBEN.schritt(this, dt)) return;
    /* Wahrnehmung */
    this.denk -= dt; if (this.denk <= 0) { this.denk = 0.22; const R = WETTER.sichtweite(this.zust === 'kampf' ? 130 : (this.fest ? 80 : 58) * (1 - 0.35 * Himmel.nacht)), w = Math.abs(wrapAngle(Math.atan2(-dx, -dz) - this.yaw)); this.sieht = p.hp > 0 && !p.getaucht && d < R && (this.zust === 'kampf' ? NETZ.drin || PORTAL.innen || this.dauer || w < 1.9 : w < 1.05 || d < 2.2) && W.sicht(this.auge(), p.auge()); this.blind = KNIFF.wolken.length > 0 && KNIFF.zu(this.auge(), p.auge()); if (this.blind) this.sieht = false; }
    if (this.zust !== 'kampf') { if (this.sieht) { this.wach += dt * (0.16 + 1.7 * Math.pow(1 - Math.min(1, d / 60), 1.6)) * (p.duck ? 0.42 : 1) * (p.pferd ? 1.5 : 1) * (this.leben ? 0.7 : 1) * (p.up.stiefel ? 0.7 : 1) * (p.duck && p.koennen.leise ? 0.67 : 1) * (SEE.nass(p) ? (p.koennen.tiefe ? 0.4 : 0.7) : 1); if (this.wach > 0.5 && this.zust === 'wache') { this.zust = 'suche'; this.letzte = p.pos.clone(); this.t = 6; } if (this.wach >= 1) this.alarm(p.pos); } else this.wach = Math.max(0, this.wach - dt * 0.12); }
    let pitch = 0, dreh = 0, blick = this.yaw;
    if (this.zust === 'wache') { this.duck = false; this.t -= dt; if (this.leben) { this.duck = true; this.v.set(0, 0, 0); blick = this.leben.yaw; LAGERLEBEN.tu(this, dt); } else if (this.bord) { if (this.bordGang(dt, 1.2)) blick = this.bl || 0; else blick = Math.atan2(-this.v.x, -this.v.z); } else if (this.fest) { this.v.set(0, 0, 0); if (this.t < 0) { this.t = rand(2, 5); this.bl = rand(6.28); } blick = this.bl || 0; } else { if (this.t < 0) { this.t = rand(4, 10); this.zl = Math.random() < 0.6 ? this.heim.clone().add(V3(rand(-9, 9), 0, rand(-9, 9))) : null; } if (this.zl) { if (this.geh(dt, this.zl.x, this.zl.z, 1.35)) this.zl = null; if (this.v.lengthSq() > 0.1) blick = Math.atan2(-this.v.x, -this.v.z); } else this.v.multiplyScalar(Math.exp(-8 * dt)); } }
    else if (this.zust === 'suche') { this.t -= dt; if (this.bord) this.v.multiplyScalar(Math.exp(-8 * dt)); const L = this.letzte; blick = Math.atan2(-(L.x - this.pos.x), -(L.z - this.pos.z)); if (!this.fest && !this.geh(dt, L.x, L.z, 2.3)) { } else blick += Math.sin(G.t * 1.4) * 1.3; if (this.t < 0) { this.zust = 'wache'; this.wach *= 0.4; } }
    else {
      if (this.ruf > 0 && (this.ruf -= dt) <= 0) this.rufe(); if (this.dauer ? !this.blind : this.sieht) { this.letzte = p.pos.clone(); this.weg_ = 0; } else if (!this.dauer) { this.weg_ = (this.weg_ || 0) + dt * (this.blind ? 4 : 1); if (NETZ.drin ? this.weg_ > 26 && d > 55 : this.weg_ > VERGISS[OPT.schwer] && (d > 7 || this.blind)) { this.zust = 'suche'; this.t = 8; this.wach = 0.55; this.weg_ = 0; } }
      const Z = p.auge(); Z.y -= 0.25; const A = this.auge(), r = Math.hypot(Z.x - A.x, Z.z - A.z); pitch = Math.atan2(Z.y - A.y + 0.18, r); blick = Math.atan2(-(this.letzte.x - this.pos.x), -(this.letzte.z - this.pos.z)); if (p.hp <= 0 && !(NETZ.drin && this.dauer)) { this.zust = 'suche'; this.t = 5; }
      if (this.pferd) { const h = this.pferd; this.kr = (this.kr || Math.atan2(-dz, -dx)) ; const F = this.gruppe === 'fort' && FORT.S, mx = F ? F.x : p.pos.x, mz = F ? F.z : p.pos.z, R = F ? 32 : 19; /* um das Fort reiten sie außen herum */ this.kr = Math.atan2(this.pos.z - mz, this.pos.x - mx) + this.rw * 0.75; h.kurs(dt, mx + Math.cos(this.kr) * R, mz + Math.sin(this.kr) * R, d > 40 ? 11.5 : 8); if (Math.random() < dt * 0.06) this.rw *= -1; this.pos.copy(h.pos); dreh = clamp(wrapAngle(blick - h.yaw), -2.2, 2.2); this.v.set(0, 0, 0); }
      else if (this.bord) { const da = this.bordGang(dt, 2.4); this.duck = da && (this.laden > 0 || Math.sin(G.t * 1.5 + this.bord.a * 2) > 0.45); }
      else if (!this.fest) {
        this.takt = (this.takt || 0) - dt; const nah = this.T.nah;
        if (this.takt <= 0) {
          this.takt = rand(2, 4.4); this.ziel = null; this.duckT = 0;
          if (!this.sieht) this.ziel = this.letzte.clone().add(V3(rand(-5, 5), 0, rand(-5, 5)));
          else if (this.typ !== 'flinte' && !this.T.platte && Math.random() < 0.65) { let b = 1e9; for (const c of W.cover) { const e = dist2d(c.x, c.z, this.pos.x, this.pos.z), f = dist2d(c.x, c.z, p.pos.x, p.pos.z); if (e > 15 || f < 6 || f > 55) continue; const s = e + Math.abs(f - nah) * 0.5; if (s < b) { b = s; const k = (c.r + 0.65) / f; this.ziel = V3(c.x + (c.x - p.pos.x) * k, 0, c.z + (c.z - p.pos.z) * k); this.duckT = 1; } } }
          if (!this.ziel) { const w = Math.atan2(-dz, -dx) + rand(-0.5, 0.5), k = lerp(d, nah, 0.6); this.ziel = V3(p.pos.x + Math.cos(w) * k, 0, p.pos.z + Math.sin(w) * k); }
        }
        const da = this.geh(dt, this.ziel.x, this.ziel.z, this.T.lauf || this.typ === 'flinte' ? this.T.lauf || 4.4 : this.sieht ? 3.2 : 4.1); this.duck = da && this.duckT && (this.laden > 0 || Math.sin(G.t * 1.7 + this.heim.x) > 0.25); if (!da && !this.sieht && this.v.lengthSq() > 1) blick = Math.atan2(-this.v.x, -this.v.z);
      }
      /* Schießen */
      if (this.laden > 0) { this.laden -= dt; if (this.laden <= 0) this.mag = this.T.mag; } else if (this.sieht && !this.duck && p.hp > 0 && d < (this.T.weit || 85)) { this.feuer -= dt; if (this.feuer <= 0 && Math.abs(wrapAngle(blick - this.yaw)) < 0.5 || (this.feuer <= 0 && this.pferd)) this.schiess(d); }
      if (((this.boss && !this.T.roboter) || (this.T.wirft && this.sieht)) && !this.pferd && (this.dyn = (this.dyn === undefined ? 9 : this.dyn) - dt) < 0 && d < 30 && d > 9) { this.dyn = rand(9, 14); const o = this.auge(), v = V3().subVectors(p.pos, o); v.y = 0; const l = v.length(); werfen('dynamit', o, V3(0, 0, 0)); const w = G.wuerfe[G.wuerfe.length - 1], tf = 1.35; w.v.set(v.x / tf, 4.6 + 0.5, v.z / tf); w.v.y = (13 * tf) / 2 - 1.5 / tf; w.feind = true; NETZ.wurf(w); UI.meldung('Dynamit! Weg da!'); }
    }
    if (!this.pferd) { this.yaw = dampAngle(this.yaw, blick, 7, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); } else this.yaw = this.pferd.yaw + dreh;
    this.pose(dt, pitch, dreh);
  }
  schiess(d) {
    const p = this.wer || P1, T = this.T, W_ = WAFFEN[T.w], links = T.zwei && (this.links = !this.links), m = this.mensch.mund(links), Z = p.auge(); Z.y -= 0.22; const wo = [], o = this.auge(), sp = p.tempo || 0, f = (0.026 + sp * 0.0045 + (this.pferd ? 0.013 : 0) + (p.duck ? 0.004 : 0)) * (this.erst ? 3 : 1) * (this.boss ? 0.7 : 1) * (T.zwei ? 1.35 : 1) / Math.sqrt(G.schwer); this.erst = false; const dir = V3().subVectors(Z, o).normalize(), g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
    for (let i = 0; i < (T.kugeln || 1); i++) { const q = dir.clone().add(V3(g(), g() * 0.8, g()).multiplyScalar(f * (T.kugeln ? 2.4 : 1))).normalize(), r = schuss(o, q, { ...W_, dmg: T.dmg, kugeln: T.kugeln, strahl: T.strahl || W_.strahl }, this, m, G.schwer); wo.push(o.x + q.x * r.t, o.y + q.y * r.t, o.z + q.z * r.t); } if (NETZ.host) NETZ.melde(0, 'f', this.nid, ...wo);
    FX.muendung(m, dir, 1, T.strahl || W_.strahl); Ton.play(W_.sound, this.pos); this.mensch[links ? 'kick2' : 'kick'] = 1; this.mag--; this.feuer = T.salve && (this.sv = (this.sv || 0) + 1) % T.salve ? 0.1 : rand(...T.pause); if (this.mag <= 0) this.laden = T.zwei ? rand(2.8, 3.8) : rand(1.8, 2.8);
  }
}
/* ---------- Verbündete: folgen dem Spieler oder halten ihren Platz und schießen auf Banditen ---------- */
class Freund {
  constructor(pal, waffe, x, z, folgt) { this.freund = true; this.pal = pal; this.waffe = waffe; this.folgt = folgt; this.mensch = new Mensch(pal, waffe); this.pos = V3(x, W.boden(x, z, W.hoehe(x, z)), z); this.heim = this.pos.clone(); this.yaw = rand(6.28); this.v = V3(); this.zust = 'wache'; this.zuck = 0; this.laden = 0; this.denk = rand(0.5); this.feuer = rand(1, 2.5); this.nr = G.freunde.length; W.scene.add(this.mensch.root); G.freunde.push(this); this.pose(0.016, 0, 0); }
  auge() { return V3(this.pos.x, this.pos.y + (this.duck ? 1.05 : 1.6), this.pos.z); }
  update(dt) {
    const p = P1.pos, d = this.pos.distanceTo(p); this.mensch.root.visible = d < 200; let blick = this.yaw, pitch = 0;
    if (this.folgt && d > 55) { const a = P1.yaw + Math.PI + (this.nr - 1) * 0.5, q = freiePos(p.x - Math.sin(a) * 13, p.z - Math.cos(a) * 13, 3); this.pos.copy(q); this.v.set(0, 0, 0); }
    if ((this.denk -= dt) <= 0) { this.denk = 0.5 + Math.random() * 0.3; let b = 62, z = null; for (const g of G.gegner) if (!g.tot && g.gruppe !== 'ruf' && (g.zust === 'kampf' || g.pos.distanceTo(this.pos) < 14)) { const e = g.pos.distanceTo(this.pos); if (e < b && W.sicht(this.auge(), g.auge())) { b = e; z = g; } } this.gegner = z; }
    const z = this.gegner && !this.gegner.tot ? this.gegner : null; this.laden = Math.max(0, this.laden - dt); this.zust = z ? 'kampf' : 'wache';
    if (z) { const A = this.auge(), Z = z.auge(); Z.y -= 0.3; blick = Math.atan2(-(Z.x - A.x), -(Z.z - A.z)); const e = Math.hypot(Z.x - A.x, Z.z - A.z); pitch = Math.atan2(Z.y - A.y + 0.15, e); this.v.multiplyScalar(Math.exp(-7 * dt)); if ((this.feuer -= dt) <= 0 && Math.abs(wrapAngle(blick - this.yaw)) < 0.3) this.schiess(Z, e); }
    else { const w = this.nr * 2.1, zx = this.folgt ? p.x + Math.cos(w) * (3.5 + this.nr) : this.heim.x, zz = this.folgt ? p.z + Math.sin(w) * (3.5 + this.nr) : this.heim.z, e = dist2d(zx, zz, this.pos.x, this.pos.z); if (e > (this.v.lengthSq() > 0.2 ? 1.2 : 3)) { this.geh(dt, zx, zz, clamp(e * 0.7, 1.6, 6.2)); if (this.v.lengthSq() > 0.1) blick = Math.atan2(-this.v.x, -this.v.z); } else this.v.multiplyScalar(Math.exp(-7 * dt)); }
    this.duck = this.folgt && P1.duck && !z; this.yaw = dampAngle(this.yaw, blick, 7, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); this.pose(dt, pitch, 0);
  }
  schiess(Z, e) {
    const m = this.mensch.mund(), o = this.auge(), g = () => (Math.random() + Math.random() - 1) * 0.036, W_ = WAFFEN[this.waffe]; this.feuer = rand(1.9, 3.4); this.mensch.kick = 1;
    if (this.waffe === 'bogen') { const v = 52, t = e / v, d = Z.clone().sub(o).normalize(); d.y += (0.5 * 7 * t) / v; d.add(V3(g(), g() * 0.6, g())).normalize(); pfeil(o, d, v, 42, 'freund'); Ton.play('sehne', this.pos); this.laden = 0.7; return; }
    schuss(o, Z.clone().sub(o).normalize().add(V3(g(), g() * 0.7, g())).normalize(), { ...W_, dmg: 34 }, this, m); FX.muendung(m, Z.clone().sub(o).normalize()); Ton.play(W_.sound, this.pos); laerm(this.pos, 60);
  }
}
Freund.prototype.geh = Gegner.prototype.geh; Freund.prototype.pose = Gegner.prototype.pose;
function freundeWeg() { for (const f of G.freunde) W.scene.remove(f.mensch.root); G.freunde = []; }
/* Tote bleiben eine Weile liegen und versinken dann; was sie bei sich hatten, bleibt als Kiste zurück */
const TOTZEIT = 240, KISTEN = [];
let _kiste = null;
function beuteKiste(pos, T) {
  const y = W.boden(pos.x, pos.z, pos.y + 0.5), da = KISTEN.find(k => dist2d(k.pos.x, k.pos.z, pos.x, pos.z) < 1.6 && Math.abs(k.pos.y - y) < 1); if (da) { da.T.push(T); da.t = 0; return da; }
  if (!_kiste) { const h = new Batch(), m = new Batch(); h.box(0.62, 0.34, 0.42, 0x7a4c2a, 0, 0.17, 0); h.box(0.66, 0.05, 0.46, 0x8d5c36, 0, 0.36, 0); for (const s of [-0.22, 0.22]) m.box(0.05, 0.4, 0.475, 0xa08850, s, 0.195, 0); m.box(0.09, 0.1, 0.02, 0xd0b060, 0, 0.29, 0.235); _kiste = new THREE.Group(); _kiste.add(h.mesh(M.wood), m.mesh(M.metal)); }
  const g = _kiste.clone(); g.position.set(pos.x, y, pos.z); g.rotation.y = rand(6.28); W.scene.add(g); const neu = { pos: V3(pos.x, y, pos.z), g, T: [T], t: 0 }; KISTEN.push(neu); if (KISTEN.length > 40) kisteWeg(KISTEN[0]); return neu;
}
/* platz = wer sie in der gemeinsamen Runde geöffnet hat */
function kisteWeg(k, platz = 0) { if (k.id && NETZ.host) NETZ.melde(0, 'o', k.id, platz); W.scene.remove(k.g); const i = KISTEN.indexOf(k); if (i >= 0) KISTEN.splice(i, 1); }
function kistenWeg() { while (KISTEN.length) kisteWeg(KISTEN[0]); }
/* Räumt Listen auf und entfernt Modelle */
function aufraeumen() { const tote = G.gegner.filter(g => g.tot && g.tZeit > 4 && g.tZeit < TOTZEIT - 2); if (tote.length > (TOUCH.an ? 12 : 18)) { tote.sort((a, b) => !!b.leer - !!a.leer || !!a.boss - !!b.boss || b.pos.distanceTo(P1.pos) - a.pos.distanceTo(P1.pos)); tote[0].tZeit = TOTZEIT - 2; } for (const k of ['gegner', 'tiere', 'pferde']) for (const e of G[k]) if (e.weg) { W.scene.remove(k === 'gegner' ? e.mensch.root : e.modell.root); if (e.modell && e.modell.haut && e.modell.haut.dispose) e.modell.haut.dispose(); } for (const k of ['gegner', 'tiere', 'pferde']) G[k] = G[k].filter(e => !e.weg); }
/* Gesuchte und Gefangene räumt nur STECK selbst weg */
function entferne(filter) { for (const g of G.gegner) if (!g.steckbrief && filter(g)) { g.weg = true; if (g.pferd) { g.pferd.weg = true; } } aufraeumen(); }
