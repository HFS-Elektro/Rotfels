'use strict';
/* Spielzustand, Effekte, Treffer, Pferde, Wild, Gegner, Wurfwaffen */

const G = { modus: 'menu', art: 'story', t: 0, gegner: [], freunde: [], tiere: [], pferde: [], wuerfe: [], braende: [], pulver: [], npcs: [], schwer: 1, wackel: 0, aktion: null };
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
    this.blitz = new THREE.PointLight(0xffb060, 0, 22, 1.6); this.licht = [new THREE.PointLight(0xff8a3a, 0, 24, 1.5), new THREE.PointLight(0xff8a3a, 0, 24, 1.5)]; scene.add(this.blitz, ...this.licht);
  },
  p(pos, v, col, size, life, o = {}) { const d = this.d[(this.i = (this.i + 1) % this.N)]; d.p.copy(pos); d.v.copy(v); d.c.set(col); d.s = size; d.m = d.l = life; d.w = o.w || 0; d.g = o.g || 0; d.a = o.a || 0.8; d.z = o.z || 1.5; },
  staub(pos, n = V3(0, 1, 0), k = 6, col = 0xc9a67c, s = 1) { for (let i = 0; i < k; i++) this.p(pos, n.clone().multiplyScalar(rand(0.5, 2.4) * s).add(V3(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(0.8 * s)), col, rand(0.12, 0.3) * s, rand(0.5, 1.2), { w: 0.9 * s, a: 0.5, g: 0.6 }); },
  blut(pos, d) { for (let i = 0; i < 9; i++) this.p(pos, d.clone().multiplyScalar(rand(0.4, 2.2)).add(V3(rand(-0.8, 0.8), rand(0, 1.3), rand(-0.8, 0.8))), 0x5a0c08, rand(0.05, 0.15), rand(0.3, 0.6), { g: 5, w: 0.25, a: 0.85 }); },
  splitter(pos, n, col) { for (let i = 0; i < 7; i++) this.p(pos, n.clone().multiplyScalar(rand(1, 3)).add(V3(rand(-1.4, 1.4), rand(0, 2), rand(-1.4, 1.4))), col, rand(0.03, 0.07), rand(0.3, 0.7), { g: 9, a: 1 }); this.staub(pos, n, 3, col, 0.6); },
  muendung(pos, d, k = 1) { this.blitz.position.copy(pos); this.blitz.intensity = 60 * k; for (let i = 0; i < 4; i++) this.p(pos, d.clone().multiplyScalar(rand(2, 9)), 0xffd070, rand(0.1, 0.24) * k, 0.05, { a: 1 }); for (let i = 0; i < 6; i++) this.p(pos, d.clone().multiplyScalar(rand(0.5, 3.4)).add(V3(rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3))), 0xd0c8bc, rand(0.08, 0.18) * k, rand(0.6, 1.5), { w: 0.6 * k, a: 0.32, z: 2.5 }); },
  leucht(a, b) { const s = this.spur[(this.si = (this.si + 1) % this.spur.length)]; s.m.position.copy(a); s.m.lookAt(b.clone().multiplyScalar(-1).add(a.clone().multiplyScalar(2))); s.m.scale.z = a.distanceTo(b); s.l = 0.09; s.m.visible = true; },
  einschuss(p, n) { const o = new THREE.Object3D(); o.position.copy(p).addScaledVector(n, 0.012); o.lookAt(p.clone().add(n)); o.updateMatrix(); this.loch.setMatrixAt(this.li, o.matrix); this.li = (this.li + 1) % 120; this.loch.count = Math.max(this.loch.count, this.li); this.loch.instanceMatrix.needsUpdate = true; },
  update(dt) {
    const P = this.g.attributes.position.array, C = this.g.attributes.col.array, S = this.g.attributes.gr.array;
    for (let i = 0; i < this.N; i++) { const d = this.d[i]; if (d.l > 0) { d.l -= dt; d.v.y -= d.g * dt; d.v.multiplyScalar(Math.exp(-d.z * dt)); d.p.addScaledVector(d.v, dt); d.s += d.w * dt; const t = Math.max(0, d.l / d.m); P[i * 3] = d.p.x; P[i * 3 + 1] = d.p.y; P[i * 3 + 2] = d.p.z; C[i * 4] = d.c.r; C[i * 4 + 1] = d.c.g; C[i * 4 + 2] = d.c.b; C[i * 4 + 3] = d.a * Math.min(1, t * 1.6); S[i] = d.s; } else S[i] = 0; }
    for (const k of ['position', 'col', 'gr']) this.g.attributes[k].needsUpdate = true;
    for (const s of this.spur) if (s.l > 0) { s.l -= dt; s.m.material.opacity = Math.max(0, s.l * 7); if (s.l <= 0) s.m.visible = false; }
    this.blitz.intensity *= Math.exp(-28 * dt); if (this.blitz.intensity < 0.1) this.blitz.intensity = 0;
    /* die zwei nächsten Feuer leuchten */
    const L = [...W.feuer, ...G.braende.map(b => b.pos)].map(f => [f, f.distanceToSquared(P1.pos)]).sort((a, b) => a[1] - b[1]);
    this.licht.forEach((l, i) => { if (L[i] && L[i][1] < 6400) { l.position.copy(L[i][0]).y += 0.7; l.intensity = (10 + 22 * (Himmel.nacht || 0)) * (0.85 + Math.sin(G.t * 11 + i * 3) * 0.08 + Math.sin(G.t * 23) * 0.07); } else l.intensity = 0; });
    for (const f of W.feuer) if (Math.random() < dt * 3 && f.distanceToSquared(P1.pos) < 4900) this.p(f.clone().add(V3(rand(-0.2, 0.2), 0.9, rand(-0.2, 0.2))), V3(rand(-0.1, 0.4), rand(0.8, 1.5), 0), 0x6a625a, 0.35, 3.5, { w: 0.45, a: 0.2, z: 0.2 });
  }
};

/* ---------- Bewegung ---------- */
function bewege(p, dx, dz, r, h) {
  const ox = p.x, oz = p.z, d = Math.hypot(dx, dz); if (d < 1e-6) return true; const h0 = W.hoehe(ox, oz); p.x += dx; p.z += dz; const hit = W.schieben(p, r, h);
  const h1 = W.hoehe(p.x, p.z); if (h1 > p.y - 0.4 && h1 - h0 > d * 1.05 && W.normale(p.x, p.z).y < 0.72) { p.x = ox; p.z = oz; return false; }
  const R = Math.hypot(p.x, p.z); if (R > 366) { p.x *= 366 / R; p.z *= 366 / R; return false; } return !hit;
}
/* Annäherung Strahl – Kapsel, liefert Entfernung oder null */
function strahlKapsel(o, d, a, b, r) {
  const u = V3().subVectors(b, a), w = V3().subVectors(o, a), B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), k = C - B * B; let s = k > 1e-6 ? clamp((E - B * D) / k, 0, 1) : 0; const t = B * s - D; if (t < 0) return null;
  const q = o.clone().addScaledVector(d, t).distanceTo(a.clone().addScaledVector(u, s)); return q < r ? Math.max(0, t - Math.sqrt(r * r - q * q)) : null;
}
/* Was trifft ein Schuss? */
function treffer(o, d, max, von) {
  const w = W.strahl(o, d, max); let R = { t: w.t, n: w.n, mat: w.mat, art: w.n ? 'welt' : null }; const z = (t, art, e, x = {}) => { if (t !== null && t < R.t) R = { t, art, e, ...x }; };
  for (const g of G.gegner) { if (g === von || g.tot || g.pos.distanceToSquared(o) > (max + 4) ** 2) continue; if (von instanceof Gegner) continue; const m = g.mensch, k = m.kopfPos(), hf = m.huefte.getWorldPosition(V3()); z(strahlKapsel(o, d, k, k.clone().add(V3(0, 0.05, 0)), 0.155), 'gegner', g, { kopf: true }); z(strahlKapsel(o, d, hf, m.rumpf.localToWorld(V3(0, 0.4, 0)), 0.25), 'gegner', g); if (!g.pferd) z(strahlKapsel(o, d, V3(g.pos.x, g.pos.y + 0.1, g.pos.z), hf, 0.19), 'gegner', g, { bein: true }); }
  if (!(von instanceof Gegner)) for (const g of [...G.tiere, ...G.pferde]) { if (g.tot || g === P1.pferd || g.pos.distanceToSquared(o) > (max + 4) ** 2) continue; const m = g.modell, S = m.S, y = S.leib[3][1], a = m.leib.localToWorld(V3(0, y, S.zv)), b = m.leib.localToWorld(V3(0, y, S.zh)); z(strahlKapsel(o, d, a, b, S.leib[3][4] * (g.art === 'hase' ? 1.5 : 1.05)), 'tier', g); z(strahlKapsel(o, d, m.kopf.localToWorld(V3(0, 0, 0)), m.kopf.localToWorld(V3(...S.kopf[3].slice(0, 3))), S.kopf[2][4] * 1.15), 'tier', g, { kopf: true }); }
  for (const b of G.pulver) if (!b.weg) z(strahlKapsel(o, d, b.pos, b.pos.clone().add(V3(0, 0.8, 0)), 0.36), 'pulver', b);
  if (von && !von.freund) { const p = P1, u = p.fuss(), k = p.auge(); if (p.hp > 0) z(strahlKapsel(o, d, u.add(V3(0, 0.3, 0)), k, 0.32), 'spieler', p); }
  return R;
}
/* Ein Projektil abfeuern (Spieler oder Gegner) */
function schuss(o, d, W_, von, spurAb, dmgF = 1) {
  const r = treffer(o, d, W_.reichw * 1.5, von), p = o.clone().addScaledVector(d, r.t); if (spurAb && r.t > 3) FX.leucht(spurAb, p);
  const fall = r.t > W_.reichw ? 0.5 : W_.kugeln ? clamp(1.25 - r.t / 38, 0.2, 1) : 1, dmg = W_.dmg * fall * dmgF;
  if (r.art === 'gegner') { FX.blut(p, d); r.e.schaden(dmg * (r.kopf ? 2.8 : r.bein ? 0.65 : 1), d, { kopf: r.kopf, laut: true }); if (!von) UI.treffer(r.kopf, r.e.tot); }
  else if (r.art === 'tier') { FX.blut(p, d); r.e.schaden(dmg * (r.kopf ? 2.5 : 1), d); if (!von) UI.treffer(r.kopf, r.e.tot); }
  else if (r.art === 'spieler') P1.schaden(dmg, o); else if (r.art === 'pulver') explosion(r.e.pos.clone().add(V3(0, 0.4, 0)), 6.5, 150, r.e);
  else if (r.art === 'welt') { r.mat === 'erde' || r.mat === 'stein' ? FX.staub(p, r.n, 5, r.mat === 'erde' ? 0xc9a67c : 0xb08a70) : FX.splitter(p, r.n, 0x9a7448); if (r.mat !== 'erde') FX.einschuss(p, r.n); if (p.distanceTo(P1.pos) < 45) Ton.play('einschlag', p); }
  if (von && r.art !== 'spieler') { const t = d.dot(V3().subVectors(P1.auge(), o)); if (t > 0 && t < r.t + 2 && o.clone().addScaledVector(d, t).distanceTo(P1.auge()) < 2.2) Ton.play('zisch'); }
  return r;
}
function laerm(pos, r) { for (const g of G.gegner) if (!g.tot) g.hoert(pos, r); for (const t of G.tiere) if (!t.tot && t.pos.distanceTo(pos) < r * 0.8 && t.art !== 'wolf') t.flieh(pos); }
function explosion(pos, r, dmg, quelle) {
  if (quelle) { if (quelle.weg) return; quelle.weg = true; quelle.mesh.visible = false; quelle.col.off = true; }
  Ton.play('bumm', pos); FX.blitz.position.copy(pos).y += 1; FX.blitz.intensity = 500; G.wackel = Math.max(G.wackel, clamp(1.6 - pos.distanceTo(P1.pos) / 30, 0, 1.2));
  for (let i = 0; i < 26; i++) FX.p(pos, V3(rand(-1, 1), rand(0, 1.3), rand(-1, 1)).normalize().multiplyScalar(rand(3, 14)), pick([0xffc860, 0xff8a2a, 0xffe8b0]), rand(0.7, 1.7), rand(0.15, 0.4), { w: 5, a: 0.95, z: 3 }); for (let i = 0; i < 34; i++) FX.p(pos, V3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 9)), pick([0x5a4a3c, 0x8a7258, 0xb09070]), rand(0.8, 1.8), rand(1.5, 3.8), { w: 1.6, a: 0.55, z: 1.7 }); for (let i = 0; i < 24; i++) FX.p(pos, V3(rand(-7, 7), rand(4, 13), rand(-7, 7)), 0x4a3626, rand(0.05, 0.14), rand(0.8, 1.6), { g: 14, a: 1, z: 0.3 });
  const f = e => { const d = e.pos.clone().add(V3(0, 0.8, 0)).distanceTo(pos); return d < r ? dmg * (1 - (d / r) * 0.75) : 0; }, weg = e => V3().subVectors(e.pos, pos).normalize();
  for (const g of [...G.gegner]) if (!g.tot && f(g)) g.schaden(f(g), weg(g), { laut: true }); for (const t of [...G.tiere, ...G.pferde]) if (!t.tot && t !== P1.pferd && f(t)) t.schaden(f(t), weg(t));
  if (f(P1)) P1.schaden(f(P1) * 0.5, pos); for (const b of G.pulver) if (!b.weg && b.pos.distanceTo(pos) < r) setTimeout(() => explosion(b.pos.clone().add(V3(0, 0.4, 0)), 6.5, 150, b), 180 + Math.random() * 200);
  if (ORTE.mine.torMesh.visible && pos.distanceTo(ORTE.mine.torPos) < r + 1) { ORTE.mine.torZu(false); G.torGesprengt = true; FX.staub(ORTE.mine.torPos, V3(0, 1, 1), 30, 0x7a5a40, 3); }
  laerm(pos, 130);
}
function pulverfass(x, z) { const y = W.boden(x, z, 99), b = new Batch(); b.add(lathe([[0, 0], [0.25, 0], [0.33, 0.42], [0.25, 0.84], [0, 0.84]], 14), 0x8a241a); const k = new Batch(); for (const q of [0.14, 0.42, 0.7]) k.add(new THREE.CylinderGeometry(q === 0.42 ? 0.34 : 0.305, q === 0.42 ? 0.34 : 0.305, 0.05, 14), 0xd0b060, 0, q, 0); const g = new THREE.Group(); g.add(b.mesh(M.wood), k.mesh(M.metal)); g.position.set(x, y, z); W.scene.add(g); G.pulver.push({ pos: V3(x, y, z), mesh: g, col: W.cyl(x, z, 0.34, 0.85, y), weg: false }); }

/* ---------- Wurfwaffen ---------- */
const WURF = { dynamit: { name: 'Dynamit' }, brand: { name: 'Brandflasche' }, messer: { name: 'Wurfmesser' }, koeder: { name: 'Köder' } };
function werfen(art, o, d) {
  const b = new Batch(); if (art === 'dynamit') for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), 0xa02a1c, Math.cos(i * 2.1) * 0.022, 0, Math.sin(i * 2.1) * 0.022); else if (art === 'brand') b.add(lathe([[0, 0], [0.04, 0], [0.04, 0.13], [0.014, 0.18], [0.014, 0.24], [0, 0.24]], 10), 0x4a6a3a); else if (art === 'messer') b.add(new THREE.BoxGeometry(0.004, 0.03, 0.17), 0xc0c4c8, 0, 0, -0.08).add(new THREE.BoxGeometry(0.015, 0.025, 0.1), 0x4a2a18, 0, 0, 0.05); else b.add(steinGeo(2, 1), 0x8a3a30, 0, 0, 0, 0, 0, 0, 0.12);
  const m = b.mesh(art === 'messer' ? M.stahl : M.mensch); m.position.copy(o); W.scene.add(m); const k = art === 'messer' ? 30 : 15; G.wuerfe.push({ art, m, pos: m.position, v: d.clone().multiplyScalar(k).add(V3(0, art === 'messer' ? 1 : 3.2, 0)).add(P1.pferd ? P1.pferd.richtung().multiplyScalar(P1.pferd.v) : V3()), t: 0 });
}
/* Pfeil: fliegt sichtbar, fällt, bleibt stecken. wer = 'spieler' oder ein Freund */
function pfeil(o, d, v, dmg, wer) { const m = new THREE.Mesh(_waffenCache.bogen ? _waffenCache.bogen.h : (waffenModell('bogen'), _waffenCache.bogen.h), M.mensch); m.castShadow = true; m.position.copy(o); m.lookAt(o.clone().sub(d)); W.scene.add(m); G.wuerfe.push({ art: 'pfeil', m, pos: m.position, v: d.clone().multiplyScalar(v), t: 0, dmg, wer }); }
function updateWuerfe(dt) {
  for (const w of G.wuerfe) {
    w.t += dt; const weg = () => { w.weg = true; W.scene.remove(w.m); };
    if (!w.liegt) {
      w.v.y -= (w.art === 'pfeil' ? 7 : 13) * dt; const l = w.v.length() * dt, d = w.v.clone().normalize(), r = w.art === 'messer' || w.art === 'brand' || w.art === 'pfeil' ? treffer(w.pos, d, l + 0.05) : { ...W.strahl(w.pos, d, l + 0.05) }; if (!r.art && r.n) r.art = 'welt';
      if (w.art === 'messer' || w.art === 'pfeil') w.m.lookAt(w.pos.clone().sub(d)); else w.m.rotation.x += dt * 12;
      if (r.art) {
        w.pos.addScaledVector(d, Math.max(0, r.t - 0.04));
        if (w.art === 'pfeil') { if (r.e && r.e.schaden) { r.e.schaden(w.dmg * (r.kopf ? 2.6 : r.bein ? 0.65 : 1), d, { leise: true, kopf: r.kopf, wer: w.wer }); FX.blut(w.pos, d); if (w.wer === 'spieler') UI.treffer(r.kopf, r.e.tot); weg(); } else if (r.art === 'pulver') { weg(); } else { w.pos.addScaledVector(d, -0.42); w.liegt = true; Ton.play('einschlag', w.pos); w.auf = w.wer === 'spieler'; } }
        else if (w.art === 'messer') { if (r.e && r.e.schaden) { r.e.schaden(r.e.boss ? 70 : 150, d, { leise: true }); FX.blut(w.pos, d); Ton.play('treffer', w.pos); UI.treffer(r.kopf, r.e.tot); weg(); } else { w.liegt = true; Ton.play('einschlag', w.pos); w.auf = true; } }
        else if (w.art === 'brand') { feuerflaeche(w.pos.clone()); weg(); } else { const n = r.n || V3(0, 1, 0); w.v.addScaledVector(n, -2 * w.v.dot(n)).multiplyScalar(0.32); w.pos.addScaledVector(n, 0.05); if (w.v.length() < 1) { w.liegt = true; if (w.art === 'koeder') Ton.play('heulen', w.pos.clone().add(V3(60, 0, 30))); } }
      } else w.pos.addScaledVector(w.v, dt);
    }
    if (w.art === 'dynamit') { if (Math.random() < 0.7) FX.p(w.pos, V3(rand(-1, 1), rand(1, 2), rand(-1, 1)), 0xffd060, 0.06, 0.2, { a: 1 }); if (w.t % 0.4 < dt) Ton.play('lunte', w.pos); if (w.t > 2.6) { explosion(w.pos.clone(), 8, 190); weg(); } }
    if (w.art === 'koeder' && w.t > 45) weg(); if (w.art === 'pfeil' && !w.auf && w.t > 25) weg(); if (w.auf && (w.t > 60 || w.pos.distanceTo(P1.pos) < 1.7)) { if (w.t <= 60 && w.art === 'pfeil') { P1.gibMun('pfeil', 1); UI.meldung('Pfeil aufgehoben'); } else if (w.t <= 60) { P1.inv.messer = (P1.inv.messer || 0) + 1; UI.meldung('Wurfmesser aufgehoben'); } weg(); }
  }
  G.wuerfe = G.wuerfe.filter(w => !w.weg);
  for (const b of G.braende) { b.t -= dt; b.k += dt; if (b.k > 0.4) { b.k = 0; for (const e of [...G.gegner, ...G.tiere]) if (!e.tot && e.pos.distanceTo(b.pos) < 3.4) e.schaden(17, V3(0, 1, 0), { laut: true }); if (P1.pos.distanceTo(b.pos) < 3) P1.schaden(6, b.pos); } if (Math.random() < 0.3) FX.p(b.pos.clone().add(V3(rand(-2, 2), 0.8, rand(-2, 2))), V3(0.3, 2, 0), 0x3a3430, 0.7, 2, { w: 0.9, a: 0.35, z: 0.3 }); if (b.t <= 0) for (const m of b.m) W.scene.remove(m); } G.braende = G.braende.filter(b => b.t > 0);
}
function feuerflaeche(pos) { Ton.play('einschlag', pos); laerm(pos, 40); const m = []; for (let i = 0; i < 12; i++) { const q = new THREE.Mesh(W.flammeGeo, M.flamme), a = i * 2.4, r = Math.sqrt(i / 12) * 2.7; q.position.set(pos.x + Math.cos(a) * r, 0, pos.z + Math.sin(a) * r); q.position.y = W.boden(q.position.x, q.position.z, pos.y + 0.5) + 0.1; W.scene.add(q); m.push(q); } G.braende.push({ pos: pos.clone(), t: 9, k: 0, m }); }

/* ---------- Pferde ---------- */
class Pferd {
  constructor(x, z, fi = 0) { this.art = 'pferd'; this.modell = new Vierbeiner('pferd', fi, true); this.pos = V3(x, W.boden(x, z, 99), z); this.yaw = rand(6); this.v = 0; this.vy = 0; this.hp = 220; this.kraft = 100; this.reiter = null; this.t = rand(5); this.ziel = null; W.scene.add(this.modell.root); G.pferde.push(this); this.pose(0.016); }
  richtung() { return V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  schaden(d) { if (this === P1.eigen) { this.scheu = 4; return; } this.hp -= d; this.scheu = 5; if (this.hp <= 0 && !this.tot) { this.tot = true; Ton.play('wiehern', this.pos); if (this.reiter instanceof Gegner) this.reiter.absteigen(); this.tZeit = 0; } }
  laufe(dt, ziel, lenk) {
    this.v = damp(this.v, ziel, ziel > this.v ? 1.3 : 2.6, dt); this.yaw += lenk * dt; const d = this.richtung(), im = W.hoehe(this.pos.x, this.pos.z) < WASSER - 0.2 ? 0.55 : 1;
    if (Math.abs(this.v) > 0.05) { const ok = bewege(this.pos, d.x * this.v * dt * im, d.z * this.v * dt * im, 0.62, 1.9); this.frei = ok; if (!ok) this.v *= Math.exp(-5 * dt); }
    const g = W.boden(this.pos.x, this.pos.z, this.pos.y); if (this.pos.y > g + 0.05 || this.vy > 0) { this.vy -= 15 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= g) { this.pos.y = g; this.vy = 0; if (this === P1.pferd) Ton.play('huf'); } } else this.pos.y = damp(this.pos.y, g, 18, dt);
    this.hs = (this.hs || 0) + Math.abs(this.v) * dt; if (this.hs > (this.v > 8 ? 1.5 : 1)) { this.hs = 0; Ton.play('huf', this === P1.pferd ? null : this.pos); if (this.v > 5) FX.staub(this.pos.clone().addScaledVector(d, -0.7), V3(0, 1, 0), 2, 0xc9a67c, 1.3); }
  }
  /* Kurs auf einen Punkt nehmen */
  kurs(dt, x, z, v) { const w = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)); let l = clamp(wrapAngle(w - this.yaw) * 2.6, -2.1, 2.1); if (this.frei === false) this.aus = 0.9; if (this.aus > 0) { this.aus -= dt; l = 2.2 * (this.ausR || (this.ausR = Math.random() < 0.5 ? -1 : 1)); } else this.ausR = 0; this.laufe(dt, v, l); }
  pose(dt) { const m = this.modell, e = 0.8, d = this.richtung(), n = Math.atan2(W.hoehe(this.pos.x + d.x * e, this.pos.z + d.z * e) - W.hoehe(this.pos.x - d.x * e, this.pos.z - d.z * e), 2 * e); this.neig = damp(this.neig || 0, clamp(n, -0.5, 0.5) + clamp(this.vy * 0.06, -0.3, 0.3), 7, dt); m.root.position.copy(this.pos); m.root.rotation.y = this.yaw; m.pose(dt, Math.abs(this.v), { gras: !this.reiter && this.v < 0.3 && this.t % 14 > 6, neig: this.neig, tot: this.tot }); }
  update(dt) {
    this.t += dt; const d = this.pos.distanceTo(P1.pos); this.modell.root.visible = d < 260;
    if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.tZeit > 40) this.weg = true; return; }
    if (!this.reiter) {
      if (this.ruf) { if (d < 4.5) this.ruf = false; else this.kurs(dt, P1.pos.x, P1.pos.z, clamp(d * 0.6, 3, 13)); }
      else if (this.scheu > 0) { this.scheu -= dt; const q = V3().subVectors(this.pos, P1.pos).normalize(); this.kurs(dt, this.pos.x + q.x * 20 + 8, this.pos.z + q.z * 20, 9); } else this.laufe(dt, 0, 0);
      if (this !== P1.eigen && d > 240) this.weg = true;
    } this.pose(dt);
  }
}

/* ---------- Wild ---------- */
const WILD = { hase: { name: 'Hase', hp: 18, lauf: 8.2, sinn: 13, beute: { hase: 1, fleisch: 1 } }, hirsch: { name: 'Hirsch', hp: 85, lauf: 11.5, sinn: 27, beute: { hirsch: 1, fleisch: 2 } }, wolf: { name: 'Kojote', hp: 75, lauf: 8.6, sinn: 24, beute: { wolf: 1, fleisch: 1 } } };
class Tier {
  constructor(art, x, z) { this.art = art; this.d = WILD[art]; this.hp = this.d.hp; this.pos = V3(x, W.boden(x, z, 99), z); this.yaw = rand(6.28); this.v = 0; this.modell = new Vierbeiner(art); this.t = rand(6); this.zust = 'ruhe'; this.r = Math.max(0.16, TIERE[art].sx * 2.2); W.scene.add(this.modell.root); G.tiere.push(this); this.pose(0.016); }
  pose(dt) { this.modell.root.position.copy(this.pos); this.modell.root.rotation.y = this.yaw; this.modell.pose(dt, this.v, { gras: this.zust === 'ruhe' && this.v < 0.1 && this.art !== 'wolf', tot: this.tot }); }
  schaden(d, dir) { this.hp -= d; if (this.hp <= 0 && !this.tot) { this.tot = true; this.v = 0; this.tZeit = 0; if (this.art === 'wolf') Ton.play('knurr', this.pos); } else { if (this.art === 'wolf') this.zust = 'jagd'; else this.flieh(P1.pos); } Ton.play('treffer', this.pos); }
  flieh(p) { if (this.zust !== 'flucht') this.fw = Math.atan2(-(this.pos.x - p.x), -(this.pos.z - p.z)) + rand(-0.5, 0.5); this.zust = 'flucht'; this.t = rand(4, 7); }
  geh(dt, w, v) { this.yaw = dampAngle(this.yaw, w, 7, dt); this.v = damp(this.v, v, 5, dt); const o = V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), ok = bewege(this.pos, o.x * this.v * dt, o.z * this.v * dt, this.r, 0.8); if (!ok || W.hoehe(this.pos.x, this.pos.z) < WASSER) this.fw = this.yaw + rand(1, 2.2) * (Math.random() < 0.5 ? -1 : 1); return ok; }
  update(dt) {
    const d = this.pos.distanceTo(P1.pos); this.t -= dt; this.modell.root.visible = d < 190; if (d > 210) { this.weg = true; return; }
    if (this.tot) { this.tZeit += dt; this.pose(dt); if (this.leer || this.tZeit > 150) this.weg = true; return; }
    const s = this.d.sinn * (P1.duck ? 0.45 : 1) * (P1.up.stiefel ? 0.7 : 1) * (P1.pferd ? 1.2 : 1);
    if (this.art === 'wolf') {
      const k = G.wuerfe.find(w => w.art === 'koeder' && w.liegt && w.pos.distanceTo(this.pos) < 130); let ziel = null, wer = null;
      if (k) { wer = G.gegner.filter(g => !g.tot && g.pos.distanceTo(k.pos) < 28).sort((a, b) => a.pos.distanceTo(this.pos) - b.pos.distanceTo(this.pos))[0]; ziel = wer ? wer.pos : k.pos; } else if (P1.hp > 0 && (d < s || (this.zust === 'jagd' && d < 60))) { if (this.zust !== 'jagd') Ton.play('knurr', this.pos); this.zust = 'jagd'; ziel = P1.pos; wer = P1; } else this.zust = 'ruhe';
      if (ziel) { const e = this.pos.distanceTo(ziel), w = Math.atan2(-(ziel.x - this.pos.x), -(ziel.z - this.pos.z)); this.beiss = (this.beiss || 0) - dt; if (!this.geh(dt, this.um > 0 ? this.fw : w, e > 1.6 ? this.d.lauf : 0)) this.um = 0.6; this.um -= dt; if (e < 2.1 && this.beiss <= 0 && wer) { this.beiss = 1.25; Ton.play('knurr', this.pos); wer === P1 ? P1.schaden(13, this.pos) : wer.schaden(30, V3(0, 0, 0), {}); } }
    } else if (d < s && P1.hp > 0) this.flieh(P1.pos);
    if (this.zust === 'flucht') { if (this.art === 'hase' && Math.random() < dt * 2) this.fw += rand(-1, 1); this.geh(dt, this.fw, this.d.lauf); if (this.t < 0) this.zust = 'ruhe'; }
    if (this.zust === 'ruhe') { if (this.t < 0) { this.t = rand(2, 7); this.fw = rand(6.28); this.wander = Math.random() < 0.45; } this.wander ? this.geh(dt, this.fw, this.art === 'hase' ? 1.2 : 1.1) : (this.v = damp(this.v, 0, 6, dt)); }
    this.pos.y = damp(this.pos.y, W.hoehe(this.pos.x, this.pos.z), 20, dt); this.pose(dt);
  }
}
let _wildT = 0;
function wildUpdate(dt) {
  if ((_wildT -= dt) > 0) return; _wildT = 0.8; const n = a => G.tiere.filter(t => t.art === a && !t.tot).length, nacht = Himmel.nacht > 0.5;
  for (const [a, k] of [['hase', 7], ['hirsch', 4], ['wolf', G.art === 'wellen' ? 0 : nacht ? 4 : 2]]) if (n(a) < k) for (let i = 0; i < 8; i++) {
    const w = rand(6.28), r = a === 'hase' ? rand(30, 80) : rand(65, 130), x = P1.pos.x + Math.cos(w) * r, z = P1.pos.z + Math.sin(w) * r; if (Math.hypot(x, z) > 345 || W.hoehe(x, z) < 0 || W.normale(x, z).y < 0.87) continue; let ok = true; for (const q in ORTE) if (dist2d(x, z, ORTE[q].x, ORTE[q].z) < ORTE[q].r + (a === 'wolf' ? 35 : 5)) ok = false; if (!ok) continue; new Tier(a, x, z); break;
  }
}

/* ---------- Gegner ---------- */
const GTYP = {
  revolver: { hp: 90, w: 'revolver', dmg: 7, pause: [0.75, 1.5], nah: 11, mag: 6 }, gewehr: { hp: 105, w: 'gewehr', dmg: 11, pause: [1.3, 2.4], nah: 24, mag: 8 },
  flinte: { hp: 130, w: 'flinte', dmg: 6, pause: [1.4, 2.4], nah: 6, mag: 2, kugeln: 6 }, scharf: { hp: 80, w: 'sharps', dmg: 26, pause: [3, 4.4], nah: 60, mag: 1, weit: 110 }, jack: { hp: 1100, w: 'revolver', dmg: 13, pause: [0.35, 0.8], nah: 13, mag: 12, boss: true, pal: 'jack', name: 'Der Rote Jack' },
  harlan: { hp: 1250, w: 'gewehr', dmg: 15, pause: [0.6, 1.3], nah: 18, mag: 14, boss: true, pal: 'harlan', name: 'Colonel Harlan' }
};
class Gegner {
  constructor(typ, x, z, o = {}) {
    const T = (this.T = GTYP[typ]); this.typ = typ; this.hp = this.maxHp = T.hp * (o.hpF || 1); this.boss = T.boss; this.mensch = new Mensch(T.pal || 'bandit' + Math.floor(Math.random() * 4), T.w); this.pos = V3(x, W.boden(x, z, o.y === undefined ? 99 : o.y), z); if (o.y === undefined) this.pos.y = W.boden(x, z, W.hoehe(x, z)); this.heim = this.pos.clone(); this.yaw = rand(6.28);
    this.zust = 'wache'; this.wach = 0; this.t = rand(3); this.denk = rand(0.3); this.feuer = rand(1, 2); this.mag = T.mag; this.camp = o.camp; this.fest = o.fest; this.gruppe = o.gruppe; this.letzte = null; this.v = V3(); this.laden = 0; W.scene.add(this.mensch.root); G.gegner.push(this);
    if (o.pferd) { this.pferd = new Pferd(x, z, Math.floor(rand(5))); this.pferd.reiter = this; this.pferd.hp = 150; this.rw = Math.random() < 0.5 ? 1 : -1; } if (o.jagd) { this.zust = 'kampf'; this.dauer = true; this.wach = 1; } this.pose(0.016, 0, 0);
  }
  auge() { return V3(this.pos.x, this.pos.y + (this.pferd ? 2.45 : this.duck ? 1.05 : 1.62), this.pos.z); }
  hoert(p, r) { const d = this.pos.distanceTo(p); if (d > r || this.zust === 'kampf') return; if (d < r * 0.45) { this.alarm(p); } else { this.zust = 'suche'; this.letzte = p.clone().add(V3(rand(-6, 6), 0, rand(-6, 6))); this.wach = Math.max(this.wach, 0.6); this.t = 9; } }
  alarm(p, kette = true) { if (this.zust === 'kampf' || this.tot) return; this.zust = 'kampf'; this.wach = 1; this.letzte = (p || P1.pos).clone(); this.feuer = rand(0.7, 1.6); this.erst = true; Ton.play('alarm', this.pos); if (kette) for (const g of G.gegner) if (g !== this && !g.tot && g.pos.distanceTo(this.pos) < 38) g.alarm(p, false); }
  schaden(d, dir, o = {}) {
    if (this.tot) return; if (this.zust !== 'kampf' && o.leise) d *= 3; this.hp -= d; this.zuck = 0.25; if (this.hp <= 0) { this.stirb(dir); if (!o.leise) for (const g of G.gegner) if (!g.tot && g.pos.distanceTo(this.pos) < 25) g.hoert(this.pos, 60); else; Ton.play(o.kopf ? 'kopf' : 'schrei', this.pos); } else { Ton.play(o.kopf ? 'kopf' : 'treffer', this.pos); this.alarm(P1.pos); }
  }
  stirb(dir) { this.tot = true; this.hp = 0; this.tZeit = 0; const f = V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); this.vorn = dir.dot(f) > 0; if (this.pferd) this.absteigen(); P1.stat.kills++; if (typeof Mission !== 'undefined') Mission.kill(this); }
  absteigen() { const p = this.pferd; if (!p) return; this.pferd = null; p.reiter = null; p.scheu = 5; this.pos.copy(p.pos).add(V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)).multiplyScalar(1)); W.schieben(this.pos, 0.35); this.pos.y = W.boden(this.pos.x, this.pos.z, this.pos.y); }
  geh(dt, x, z, v) {
    let dx = x - this.pos.x, dz = z - this.pos.z; const d = Math.hypot(dx, dz); if (d < 0.5) { this.v.multiplyScalar(Math.exp(-8 * dt)); return true; } dx /= d; dz /= d;
    if (this.um > 0) { this.um -= dt; const c = Math.cos(this.umW), s = Math.sin(this.umW), a = dx * c - dz * s; dz = dx * s + dz * c; dx = a; }
    for (const g of G.gegner) if (g !== this && !g.tot) { const q = dist2d(g.pos.x, g.pos.z, this.pos.x, this.pos.z); if (q < 1.6 && q > 0.01) { dx += ((this.pos.x - g.pos.x) / q) * 0.6; dz += ((this.pos.z - g.pos.z) / q) * 0.6; } }
    this.v.x = damp(this.v.x, dx * v, 7, dt); this.v.z = damp(this.v.z, dz * v, 7, dt); const ox = this.pos.x, oz = this.pos.z; bewege(this.pos, this.v.x * dt, this.v.z * dt, 0.34, 1.7); const w = dist2d(ox, oz, this.pos.x, this.pos.z);
    if (w < v * dt * 0.35) { this.steck = (this.steck || 0) + dt; if (this.steck > 0.3) { this.steck = 0; this.um = rand(0.7, 1.7); this.umW = (this.umS = (this.umS || (Math.random() < 0.5 ? 1 : -1)) * (Math.random() < 0.25 ? -1 : 1)) * rand(1, 1.9); } } else this.steck = 0; return false;
  }
  pose(dt, pitch, dreh) {
    const m = this.mensch, c = Math.cos(this.yaw), s = Math.sin(this.yaw), vor = -(this.v.x * s + this.v.z * c), seit = this.v.x * c - this.v.z * s; m.root.position.copy(this.pos); if (this.pferd) { m.root.position.y += 0.63 + this.pferd.modell.leib.position.y; } m.root.rotation.y = this.pferd ? this.pferd.yaw : this.yaw;
    m.pose(dt, { vor, seit, duck: this.duck, aim: this.zust === 'kampf' && !(this.laden > 0) ? 1 : 0, pitch: pitch + (this.zuck > 0 ? 0.2 : 0), sitz: !!this.pferd, drehung: dreh || 0, galopp: this.pferd ? this.pferd.v / 13 : 0, tot: this.tot, vorn: this.vorn, lade: this.laden > 0 ? 1 : 0 });
  }
  update(dt) {
    const p = P1, dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.mensch.root.visible = d < 250; this.zuck -= dt; const sch = d < 42; if (sch !== this.sch) { this.sch = sch; for (const r of [this.mensch.root, this.pferd && this.pferd.modell.root]) if (r) r.traverse(m => { if (m.isMesh) m.castShadow = sch; }); }
    if (this.tot) { this.tZeit += dt; this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 12, dt); if (this.mensch.fall < 1) this.pose(dt, 0, 0); if (this.tZeit > 90 || this.weg) { this.weg = true; } return; }
    /* Wahrnehmung */
    this.denk -= dt; if (this.denk <= 0) { this.denk = 0.22; const R = this.zust === 'kampf' ? 130 : (this.fest ? 80 : 58) * (1 - 0.35 * Himmel.nacht), w = Math.abs(wrapAngle(Math.atan2(-dx, -dz) - this.yaw)); this.sieht = p.hp > 0 && d < R && (this.zust === 'kampf' || w < 1.05 || d < 2.2) && W.sicht(this.auge(), p.auge()); }
    if (this.zust !== 'kampf') { if (this.sieht) { this.wach += dt * (0.16 + 1.7 * Math.pow(1 - Math.min(1, d / 60), 1.6)) * (p.duck ? 0.42 : 1) * (p.pferd ? 1.5 : 1) * (p.up.stiefel ? 0.7 : 1); if (this.wach > 0.5 && this.zust === 'wache') { this.zust = 'suche'; this.letzte = p.pos.clone(); this.t = 6; } if (this.wach >= 1) this.alarm(p.pos); } else this.wach = Math.max(0, this.wach - dt * 0.12); }
    let pitch = 0, dreh = 0, blick = this.yaw;
    if (this.zust === 'wache') { this.duck = false; this.t -= dt; if (this.fest) { this.v.set(0, 0, 0); if (this.t < 0) { this.t = rand(2, 5); this.bl = rand(6.28); } blick = this.bl || 0; } else { if (this.t < 0) { this.t = rand(4, 10); this.zl = Math.random() < 0.6 ? this.heim.clone().add(V3(rand(-9, 9), 0, rand(-9, 9))) : null; } if (this.zl) { if (this.geh(dt, this.zl.x, this.zl.z, 1.35)) this.zl = null; if (this.v.lengthSq() > 0.1) blick = Math.atan2(-this.v.x, -this.v.z); } else this.v.multiplyScalar(Math.exp(-8 * dt)); } }
    else if (this.zust === 'suche') { this.t -= dt; const L = this.letzte; blick = Math.atan2(-(L.x - this.pos.x), -(L.z - this.pos.z)); if (!this.fest && !this.geh(dt, L.x, L.z, 2.3)) { } else blick += Math.sin(G.t * 1.4) * 1.3; if (this.t < 0) { this.zust = 'wache'; this.wach *= 0.4; } }
    else {
      if (this.dauer || this.sieht) { this.letzte = p.pos.clone(); this.weg_ = 0; } else { this.weg_ = (this.weg_ || 0) + dt; if (this.weg_ > 26 && d > 55) { this.zust = 'suche'; this.t = 8; } }
      const Z = p.auge(); Z.y -= 0.25; const A = this.auge(), r = Math.hypot(Z.x - A.x, Z.z - A.z); pitch = Math.atan2(Z.y - A.y + 0.18, r); blick = Math.atan2(-(this.letzte.x - this.pos.x), -(this.letzte.z - this.pos.z)); if (p.hp <= 0) { this.zust = 'suche'; this.t = 5; }
      if (this.pferd) { const h = this.pferd; this.kr = (this.kr || Math.atan2(-dz, -dx)) ; this.kr = Math.atan2(this.pos.z - p.pos.z, this.pos.x - p.pos.x) + this.rw * 0.75; const R = 19; h.kurs(dt, p.pos.x + Math.cos(this.kr) * R, p.pos.z + Math.sin(this.kr) * R, d > 40 ? 11.5 : 8); if (Math.random() < dt * 0.06) this.rw *= -1; this.pos.copy(h.pos); dreh = clamp(wrapAngle(blick - h.yaw), -2.2, 2.2); this.v.set(0, 0, 0); }
      else if (!this.fest) {
        this.takt = (this.takt || 0) - dt; const nah = this.T.nah;
        if (this.takt <= 0) {
          this.takt = rand(2, 4.4); this.ziel = null; this.duckT = 0;
          if (!this.sieht) this.ziel = this.letzte.clone().add(V3(rand(-5, 5), 0, rand(-5, 5)));
          else if (this.typ !== 'flinte' && Math.random() < 0.65) { let b = 1e9; for (const c of W.cover) { const e = dist2d(c.x, c.z, this.pos.x, this.pos.z), f = dist2d(c.x, c.z, p.pos.x, p.pos.z); if (e > 15 || f < 6 || f > 55) continue; const s = e + Math.abs(f - nah) * 0.5; if (s < b) { b = s; const k = (c.r + 0.65) / f; this.ziel = V3(c.x + (c.x - p.pos.x) * k, 0, c.z + (c.z - p.pos.z) * k); this.duckT = 1; } } }
          if (!this.ziel) { const w = Math.atan2(-dz, -dx) + rand(-0.5, 0.5), k = lerp(d, nah, 0.6); this.ziel = V3(p.pos.x + Math.cos(w) * k, 0, p.pos.z + Math.sin(w) * k); }
        }
        const da = this.geh(dt, this.ziel.x, this.ziel.z, this.typ === 'flinte' ? 4.4 : this.sieht ? 3.2 : 4.1); this.duck = da && this.duckT && (this.laden > 0 || Math.sin(G.t * 1.7 + this.heim.x) > 0.25); if (!da && !this.sieht && this.v.lengthSq() > 1) blick = Math.atan2(-this.v.x, -this.v.z);
      }
      /* Schießen */
      if (this.laden > 0) { this.laden -= dt; if (this.laden <= 0) this.mag = this.T.mag; } else if (this.sieht && !this.duck && p.hp > 0 && d < (this.T.weit || 85)) { this.feuer -= dt; if (this.feuer <= 0 && Math.abs(wrapAngle(blick - this.yaw)) < 0.5 || (this.feuer <= 0 && this.pferd)) this.schiess(d); }
      if (this.boss && !this.pferd && (this.dyn = (this.dyn === undefined ? 9 : this.dyn) - dt) < 0 && d < 30 && d > 9) { this.dyn = rand(9, 14); const o = this.auge(), v = V3().subVectors(p.pos, o); v.y = 0; const l = v.length(); werfen('dynamit', o, V3(0, 0, 0)); const w = G.wuerfe[G.wuerfe.length - 1], tf = 1.35; w.v.set(v.x / tf, 4.6 + 0.5, v.z / tf); w.v.y = (13 * tf) / 2 - 1.5 / tf; UI.meldung('Dynamit! Weg da!'); }
    }
    if (!this.pferd) { this.yaw = dampAngle(this.yaw, blick, 7, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); } else this.yaw = this.pferd.yaw + dreh;
    this.pose(dt, pitch, dreh);
  }
  schiess(d) {
    const T = this.T, W_ = WAFFEN[T.w], m = this.mensch.mund(), Z = P1.auge(); Z.y -= 0.22; const o = this.auge(), sp = P1.tempo || 0, f = (0.026 + sp * 0.0045 + (this.pferd ? 0.013 : 0) + (P1.duck ? 0.004 : 0)) * (this.erst ? 3 : 1) * (this.boss ? 0.7 : 1) / Math.sqrt(G.schwer); this.erst = false; const dir = V3().subVectors(Z, o).normalize(), g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
    for (let i = 0; i < (T.kugeln || 1); i++) { const q = dir.clone().add(V3(g(), g() * 0.8, g()).multiplyScalar(f * (T.kugeln ? 2.4 : 1))).normalize(); schuss(o, q, { ...W_, dmg: T.dmg, kugeln: T.kugeln }, this, m, G.schwer); }
    FX.muendung(m, dir); Ton.play(W_.sound, this.pos); this.mensch.kick = 1; this.mag--; this.feuer = rand(...T.pause); if (this.mag <= 0) this.laden = rand(1.8, 2.8);
  }
}
/* ---------- Verbündete: folgen dem Spieler oder halten ihren Platz und schießen auf Banditen ---------- */
class Freund {
  constructor(pal, waffe, x, z, folgt) { this.freund = true; this.pal = pal; this.waffe = waffe; this.folgt = folgt; this.mensch = new Mensch(pal, waffe); this.pos = V3(x, W.boden(x, z, W.hoehe(x, z)), z); this.heim = this.pos.clone(); this.yaw = rand(6.28); this.v = V3(); this.zust = 'wache'; this.zuck = 0; this.laden = 0; this.denk = rand(0.5); this.feuer = rand(1, 2.5); this.nr = G.freunde.length; W.scene.add(this.mensch.root); G.freunde.push(this); this.pose(0.016, 0, 0); }
  auge() { return V3(this.pos.x, this.pos.y + (this.duck ? 1.05 : 1.6), this.pos.z); }
  update(dt) {
    const p = P1.pos, d = this.pos.distanceTo(p); this.mensch.root.visible = d < 200; let blick = this.yaw, pitch = 0;
    if (this.folgt && d > 55) { const a = P1.yaw + Math.PI + (this.nr - 1) * 0.5, q = freiePos(p.x - Math.sin(a) * 13, p.z - Math.cos(a) * 13, 3); this.pos.copy(q); this.v.set(0, 0, 0); }
    if ((this.denk -= dt) <= 0) { this.denk = 0.5 + Math.random() * 0.3; let b = 62, z = null; for (const g of G.gegner) if (!g.tot && (g.zust === 'kampf' || g.pos.distanceTo(this.pos) < 14)) { const e = g.pos.distanceTo(this.pos); if (e < b && W.sicht(this.auge(), g.auge())) { b = e; z = g; } } this.gegner = z; }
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
/* Räumt Listen auf und entfernt Modelle */
function aufraeumen() { const tote = G.gegner.filter(g => g.tot && g.tZeit > 4); if (tote.length > 12) { const w = tote.sort((a, b) => b.pos.distanceTo(P1.pos) - a.pos.distanceTo(P1.pos))[0]; if (!w.boss) w.weg = true; else tote[1].weg = true; } for (const k of ['gegner', 'tiere', 'pferde']) for (const e of G[k]) if (e.weg) { W.scene.remove(k === 'gegner' ? e.mensch.root : e.modell.root); } for (const k of ['gegner', 'tiere', 'pferde']) G[k] = G[k].filter(e => !e.weg); }
function entferne(filter) { for (const g of G.gegner) if (filter(g)) { g.weg = true; if (g.pferd) { g.pferd.weg = true; } } aufraeumen(); }
