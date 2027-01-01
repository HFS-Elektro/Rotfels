'use strict';
/* Echte 3D-Modelle (Microsoft Rocketbox) an die Figurensteuerung aus 3-figuren.js anschließen.
   Die alten Körperteile bleiben als unsichtbare Steuerung erhalten; das gehäutete Modell folgt ihnen.
   Alle Knochen haben in Ruhestellung die Drehung 0, D[k] ist also immer die Drehung gegenüber der Ruhestellung. */
const QT = () => new THREE.Quaternion(), XA = V3(1, 0, 0), YA = V3(0, 1, 0);
const vonB64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const achse = (v, a) => QT().setFromAxisAngle(v, a);
/* Drehung, die das Achsenpaar (a, b) auf (c, d) abbildet */
const _mbasis = (a, b) => { const x = a.clone().normalize(), z = V3().crossVectors(x, b).normalize(); return QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V3().crossVectors(z, x), z)); };
const paarDreh = (a, b, c, d) => _mbasis(c, d).multiply(_mbasis(a, b).invert());

const _formen = {}, _bilder = {}, _laedt = [];
/* Bild einlesen und melden, wenn es fertig ist: das Spiel startet erst mit allen Texturen */
const holBild = (src, fn) => _laedt.push(new Promise(ok => { const i = new Image(); i.onload = () => { fn(i); ok(); }; i.onerror = ok; i.src = src; }));
function bild(modell, k, farbe) {
  const key = modell + k; if (_bilder[key]) return _bilder[key]; const t = (_bilder[key] = new THREE.Texture()), m = MODELLDATEN.m[modell]; holBild(m.t[k], i => { t.image = i; t.needsUpdate = true; });
  if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function form(name) {
  if (_formen[name]) return _formen[name]; const d = MODELLDATEN.m[name], q = d.v ? d : MODELLDATEN.m.pferd0, buf = vonB64(q.b), n = q.v, m = q.i; let o = 0; const nimm = (T, l) => { const a = new T(buf, o, l); o += a.byteLength; return a; };
  const p = nimm(Int16Array, n * 3), u = nimm(Uint16Array, n * 2), ix = nimm(Uint16Array, m), no = nimm(Int8Array, n * 4), si = nimm(Uint8Array, n * 4), sw = nimm(Uint8Array, n * 4), g = new THREE.BufferGeometry(), P = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) P[i] = p[i] / 10000;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); let s = 0; q.gr.forEach((c, i) => { g.addGroup(s, c, i); s += c; });
  const K = q.kn.map(k => ({ n: k[0], p: k[1], r: V3(k[2], k[3], k[4]) })), id = {}; K.forEach((k, i) => (id[k.n] = i)); for (const k of ['L_Clavicle', 'R_Clavicle']) if (id[k] !== undefined) K[id[k]].p = id.Spine2;
  const ord = [], drin = new Set(), geh = i => { if (drin.has(i)) return; if (K[i].p >= 0) geh(K[i].p); drin.add(i); ord.push(i); }; K.forEach((_, i) => geh(i)); const F = (_formen[name] = { g, K, id, ord }); if (id.Head !== undefined && id.R_Hand !== undefined && K.length < 24) anpassen(F, name); return F;
}
/* Hosenbeine in den Stiefelschaft und die Schirmmütze unter den Hut drücken */
const STIEFEL = [[0.085, 0.049, 0.062], [0.14, 0.05, 0.058], [0.24, 0.058, 0.066], [0.375, 0.068, 0.076]];
function schaft(y) { let i = 0; while (i < 2 && y > STIEFEL[i + 1][0]) i++; const a = STIEFEL[i], b = STIEFEL[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function anpassen(F, name) {
  const P = F.g.attributes.position, S = F.g.attributes.skinIndex; F.bein = {}; for (const s of ['R', 'L']) { const c = F.id[s + '_Calf'], q = (F.bein[s] = [0.12, 0.2, 0.28, 0.36].map(y => umriss(F, y, y, [s + '_Calf', s + '_Foot']))), mitte = y => { const t = clamp((y - 0.12) / 0.08, 0, 2.999), i = Math.floor(t); return [lerp(q[i].x, q[i + 1].x, t - i), lerp(q[i].z, q[i + 1].z, t - i)]; }; F.bein[s].mitte = mitte;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); const wer = S.getX(i); if (y < 0.115 && (wer === c || wer === F.id[s + '_Foot'] || wer === F.id[s + '_Toe0'])) { const [mx, mz] = mitte(0.12), w = s === 'R' ? 0.2 : -0.2, co = Math.cos(w), si = Math.sin(w), dx = P.getX(i) - mx, dz = P.getZ(i) - mz, x = clamp(dx * co + dz * si, -0.03, 0.03), z = clamp(-dx * si + dz * co, -0.15, 0.045); P.setXYZ(i, mx + x * co - z * si, clamp(y, 0.02, z < -0.05 ? 0.045 : 0.115), mz + x * si + z * co); continue; } if ((wer !== c && wer !== F.id[s + '_Foot']) || y > 0.372) continue; const [mx, mz] = mitte(y), [a, b] = schaft(y), x = P.getX(i) - mx, z = P.getZ(i) - mz, e = Math.hypot(x / (a - 0.008), z / (b - 0.008)); if (e > 1) { P.setX(i, mx + x / e); P.setZ(i, mz + z / e); } } }
  F.top = 0; for (let i = 0; i < P.count; i++) if (S.getX(i) === F.id.Head) F.top = Math.max(F.top, P.getY(i));
  if (name === 'jeans') { const k = umriss(F, F.top - 0.16, F.top - 0.16, ['Head']); for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (S.getX(i) !== F.id.Head || y < F.top - 0.118) continue; const x = P.getX(i) - k.x, z = P.getZ(i) - k.z - 0.005, e = Math.hypot(x / 0.074, z / 0.092); if (e > 1) { P.setX(i, k.x + x / e); P.setZ(i, k.z + 0.005 + z / e); } } }
}
/* Vereinfachte Fassung für die Ferne: gleiche Punkte, weniger Dreiecke (nahe Punkte mit ähnlicher Textur fallen zusammen) */
function grob(g, zelle) {
  if (g.userData.grob) return g.userData.grob; const P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal, S = g.attributes.skinIndex, ix = g.index ? g.index.array : null, n = ix ? ix.length : P.count, map = new Map(), rep = new Int32Array(P.count), c = g.attributes.color, q = new THREE.BufferGeometry(), L = [];
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i) / zelle, P.getY(i) / zelle, P.getZ(i) / zelle, ix ? U.getX(i) * 14 : c.getX(i) * 40, ix ? U.getY(i) * 14 : c.getY(i) * 40, N.getX(i) * 0.8, N.getZ(i) * 0.8].map(Math.round).join() + S.getX(i); if (!map.has(k)) map.set(k, i); rep[i] = map.get(k); }
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); for (const e of g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) { const a = L.length; for (let i = e.start; i < e.start + e.count; i += 3) { const x = rep[ix ? ix[i] : i], y = rep[ix ? ix[i + 1] : i + 1], z = rep[ix ? ix[i + 2] : i + 2]; if (x !== y && y !== z && x !== z) L.push(x, y, z); } if (g.groups.length) q.addGroup(a, L.length - a, e.materialIndex); } q.setIndex(L); return (g.userData.grob = q);
}
/* Ein Skelett mit direkt gesetzten Matrizen: deutlich billiger als ein Baum aus Bone-Objekten */
class Haut {
  constructor(F, par, teile) {
    this.F = F; const n = F.K.length; this.D = F.K.map(QT); this.P = F.K.map(k => k.r.clone()); const s = (this.sk = new THREE.Skeleton(F.K.map(() => new THREE.Bone()))); s.update = () => {}; s.computeBoneTexture(); this.netze = [];
    for (const [g, mat] of teile) { const m = new THREE.SkinnedMesh(g, mat); m.bindMode = 'detached'; m.skeleton = s; m.bindMatrix.identity(); m.bindMatrixInverse.identity(); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(V3(0, 0.95, 0), 2); par.add(m); this.netze.push(m); }
    this.schreib();
  }
  /* Feinheit nach Entfernung zur Kamera, mit etwas Spiel gegen Flackern */
  stufe(par) { const c = MAIN.cam; if (!c) return; const e = par.matrixWorld.elements, d = Math.hypot(e[12] - c.position.x, e[14] - c.position.z) * (c.fov / 72), fern = this.fern ? d > 6.5 : d > 8, sch = this.sch ? d < 50 : d < 46; if (sch !== this.sch) { this.sch = sch; for (const m of this.netze) m.castShadow = sch; } if (fern !== this.fern) { this.fern = fern; for (const m of this.netze) { m.userData.fein = m.userData.fein || m.geometry; m.geometry = fern ? grob(m.userData.fein, 0.035) : m.userData.fein; } } const weit = this.weit ? d > 26 : d > 30; if (fern && weit !== this.weit) { this.weit = weit; for (const m of this.netze) { const q = grob(m.userData.fein, 0.035); m.geometry = weit ? grob(q, 0.07) : q; } } if (!fern) this.weit = false; }
  /* Ferne oder nicht sichtbare Körper seltener neu berechnen */
  ruht(par) { const c = MAIN.cam; if (!c || !this.fern) return false; const p = par.position, e = c.matrixWorld.elements, x = p.x - e[12], z = p.z - e[14], d = Math.hypot(x, z), hinten = -(x * e[8] + z * e[10]) < d * 0.35; this.takt = (this.takt || 0) + 1; return this.takt % (hinten ? 4 : d > 45 ? 3 : d > 24 ? 2 : 1) !== 0; }
  /* Vorwärtskette: Lage aller Knochen aus den Drehungen */
  kette() { const { K, ord } = this.F; for (const i of ord) { const k = K[i]; if (k.p >= 0) this.P[i].subVectors(k.r, K[k.p].r).applyQuaternion(this.D[k.p]).add(this.P[k.p]); } }
  schreib() { const B = this.sk.boneMatrices, K = this.F.K; for (let i = 0; i < K.length; i++) { const q = this.D[i], p = this.P[i], r = K[i].r, m = _mh4.makeRotationFromQuaternion(q), e = m.elements; e[12] = p.x - e[0] * r.x - e[4] * r.y - e[8] * r.z; e[13] = p.y - e[1] * r.x - e[5] * r.y - e[9] * r.z; e[14] = p.z - e[2] * r.x - e[6] * r.y - e[10] * r.z; m.toArray(B, i * 16); } this.sk.boneTexture.needsUpdate = true; }
}
const _mh4 = new THREE.Matrix4();

/* ---------- Bewegungsaufnahmen ---------- */
const CLIP = {}, HK = MODELLDATEN.knochen, HI = {}; HK.forEach((k, i) => (HI[k] = i));
for (const k in MODELLDATEN.clips) { const c = MODELLDATEN.clips[k]; CLIP[k] = { ...c, q: new Int16Array(vonB64(c.q)) }; }
/* Phase 0 = rechter Fuß ganz vorn, damit Gehen und Rennen sauber überblenden */
function clipLage(c, t, D, p) { const n = HK.length, x = ((t % 1) + 1) % 1 * c.f, a = Math.floor(x) % c.f, b = (a + 1) % c.f, f = x - Math.floor(x); for (let i = 0; i < n; i++) { const u = (a * n + i) * 4, v = (b * n + i) * 4; D[i].set(c.q[u], c.q[u + 1], c.q[u + 2], c.q[u + 3]).normalize().slerp(_mq1.set(c.q[v], c.q[v + 1], c.q[v + 2], c.q[v + 3]).normalize(), f); } p.set(lerp(c.p[a * 3], c.p[b * 3], f), lerp(c.p[a * 3 + 1], c.p[b * 3 + 1], f), lerp(c.p[a * 3 + 2], c.p[b * 3 + 2], f)); }
const _mq1 = QT(), _DA = HK.map(QT), _DB = HK.map(QT), _mpa = V3(), _mpb = V3();
for (const k of ['geh', 'renn']) { let best = 9, t0 = 0; for (let i = 0; i < 48; i++) { clipLage(CLIP[k], i / 48, _DA, _mpa); const z = V3(0, -1, 0).applyQuaternion(_DA[HI.R_Thigh]).z + V3(0, -1, 0).applyQuaternion(_DA[HI.R_Calf]).z; if (z < best) { best = z; t0 = i / 48; } } CLIP[k].t0 = t0; }

/* ---------- Menschen ---------- */
const LOOK = {
  passant0: ['hemd', 0xdfe6f0], passant1: ['jacke', 0xe8e0d8], passant2: ['hemd', 0xa8c8a0], cole: ['sakko', 0xa8b8d8], gang0: ['jacke', 0x55555e], gang1: ['hemd', 0x44444c], gang2: ['weste', 0x5a5a64], viktor: ['sakko', 0x6a6a74],
  spieler: ['jeans', 0xd8d0c4], bandit0: ['weste', 0xe6d8c6], bandit1: ['jacke', 0xd8c0a4], bandit2: ['hemd', 0xd2bfa4], bandit3: ['bart', 0xa08a70], jack: ['weste', 0xb09a94], harlan: ['hemd', 0x6a6a78], falke: ['jacke', 0xffffff, 'falke'], krieger0: ['weste', 0xffffff, 'krieger0'], krieger1: ['hemd', 0xffffff, 'krieger1'], krieger2: ['jacke', 0xffffff, 'krieger2'], aeltester: ['sakko', 0xffffff, 'aeltester'], sheriff: ['sakko', 0xe8d4b8], buerger: ['bart', 0xe0ccb0], buerger1: ['hemd', 0xe8dcc8], buerger2: ['jacke', 0xe0ccb4]
};
const _koerper = {};
function menschMat(modell, ton, stil = '') {
  const key = modell + ton + stil; if (_koerper[key]) return _koerper[key]; const mk = (c, n, o = {}) => new THREE.MeshStandardMaterial({ map: bild(modell, c, true), ...(n ? { normalMap: bild(modell, n) } : {}), roughness: 0.84, ...o }), L = [mk('b', 'bn', { color: ton }), mk('h', 'hn', { roughness: 0.66, color: 0xeadfd4 })]; if (stil) { L[0].map = lederBild(modell, stil); L[0].normalScale.set(0.42, 0.42); L[1].color.set(PALETTEN[stil].haut).lerp(new THREE.Color(0xf4ead8), 0.42); }
  if (MODELLDATEN.m[modell].t.o) L.push(mk('o', null, { alphaTest: 0.35, side: THREE.DoubleSide })); return (_koerper[key] = L);
}
/* Umriss des Modells in einer Höhe, damit Hut, Gurt und Stiefel wirklich passen */
function umriss(F, y0, y1, knochen) { const P = F.g.attributes.position, S = F.g.attributes.skinIndex, ids = new Set(knochen.map(k => F.id[k])), ix = F.g.index.array, y = (y0 + y1) / 2; let a = [9, -9, 9, -9]; for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const p = ix[i + k], q = ix[i + (k + 1) % 3], b = P.getY(p), c = P.getY(q); if (b > y === c > y || !ids.has(S.getX(p)) || !ids.has(S.getX(q))) continue; const t = (y - b) / (c - b), x = lerp(P.getX(p), P.getX(q), t), z = lerp(P.getZ(p), P.getZ(q), t); a = [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], z), Math.max(a[3], z)]; } if (a[0] > a[1]) return { x: 0, z: 0, rx: 0.08, rz: 0.08 }; return { x: (a[0] + a[1]) / 2, z: (a[2] + a[3]) / 2, rx: (a[1] - a[0]) / 2, rz: (a[3] - a[2]) / 2 }; }
const _zubehoer = {};
function zubehoer(pal, modell) {
  const key = pal + modell; if (_zubehoer[key]) return _zubehoer[key]; const F = form(modell), p = PALETTEN[pal], teile = [], neu = (...w) => { const b = new Batch(); teile.push([b, w]); return b; }, box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const top = F.top;
  if (p.volk) indianerSchmuck(F, p, pal, neu, box); else if (p.heute) { if (p.muetze) { /* Schirmmütze */ const k = umriss(F, top - 0.095, top - 0.05, ['Head']), b = neu([F.id.Head, 1]), X = k.rx + 0.009, Z = k.rz + 0.009; b.add(vloft([[top - 0.105, X, Z, k.x, k.z], [top - 0.05, X, Z, k.x, k.z], [top - 0.005, X * 0.86, Z * 0.88, k.x, k.z], [top + 0.018, X * 0.5, Z * 0.52, k.x, k.z], [top + 0.022, 0.01, 0.01, k.x, k.z]], 22), p.hut).add(new THREE.CylinderGeometry(1, 1, 0.008, 22, 1, false, Math.PI / 2, Math.PI), p.hut, k.x, top - 0.1, k.z - Z * 0.62, 0.14, 0, 0, X * 0.92, 1, Z * 1.15); } } else if (p.hutart) hutBau(F, p, neu, modell); else { /* Hut */ const k = umriss(F, top - 0.095, top - 0.05, ['Head']), b = neu([F.id.Head, 1]), sx = (k.rx + 0.007) / 0.088, sz = (k.rz + 0.007) / 0.106, y = top - (modell === 'jeans' ? 0.292 : 0.262);
    const br = lathe([[0.07, 0.004], [0.13, 0], [0.19, 0.002], [0.215, 0.008], [0.19, 0.012], [0.13, 0.012], [0.07, 0.016]], 36), q = br.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, q.getY(i) + x * x * 1.7 - z * z * 0.55); q.setX(i, x * 0.92 * sx); q.setZ(i, z * 1.1 * sz); } br.computeVertexNormals();
    b.add(br, p.hut, k.x, y + 0.188, k.z, 0.05).add(vloft([[0.18, 0.088, 0.106], [0.25, 0.08, 0.1], [0.3, 0.07, 0.092], [0.315, 0.05, 0.08], [0.295, 0.012, 0.04]].map(r => [r[0] + y, r[1] * sx, r[2] * sz, k.x, k.z]), 22), p.hut).add(vloft([[0.196, 0.0895, 0.1085], [0.222, 0.0865, 0.1055]].map(r => [r[0] + y, r[1] * sx, r[2] * sz, k.x, k.z]), 22, 1), 0x1c1410); }
  if (!p.volk && !p.heute) { /* Halstuch */ const b = neu([F.id.Spine2, 0.5], [F.id.Neck, 0.5]), k = umriss(F, 1.555, 1.565, ['Neck', 'Head']), X = Math.min(k.rx, 0.075), Z = Math.min(k.rz, 0.085); b.add(vloft([[1.462, X + 0.026, Z + 0.024, k.x, k.z + 0.008], [1.49, X + 0.034, Z + 0.03, k.x, k.z + 0.004], [1.525, X + 0.024, Z + 0.018, k.x, k.z], [1.55, X + 0.008, Z + 0.006, k.x, k.z]], 22), p.tuch).add(new THREE.ConeGeometry(0.062, 0.13, 5), p.tuch, k.x, 1.435, k.z - Z - 0.032, Math.PI + 0.2, 0, 0, 1, 1, 0.3); }
  if (p.maske) { const m = umriss(F, top - 0.205, top - 0.205, ['Head']), o = umriss(F, top - 0.165, top - 0.165, ['Head']), v0 = m.z - m.rz - 0.012, v1 = o.z - o.rz - 0.01, r = [[-0.305, 0.06, v0 + 0.035, 0.05], [-0.268, 0.07, v0 + 0.004, 0.055], [-0.235, 0.074, v0, 0.06], [-0.205, m.rx + 0.012, v0, 0.065], [-0.18, o.rx + 0.004, (v0 + v1) / 2, 0.072], [-0.156, o.rx + 0.008, v1, 0.075]].map(([h, rx, v, hi]) => [top + h, rx, (hi - v) / 2, 0, (hi + v) / 2]); neu([F.id.Head, 1]).add(vloft(r, 28, 1), p.tuch); }
  if (pal !== 'aeltester' && !p.heute) { /* Revolvergurt */ const k = umriss(F, 0.95, 1.03, ['Pelvis', 'Spine', 'R_Thigh', 'L_Thigh']), b = neu([F.id.Spine, 1]), X = k.rx + 0.008, Z = k.rz + 0.008; b.add(vloft([[0.955, X, Z, k.x, k.z], [1.012, X, Z, k.x, k.z]], 28, 1), 0x4a2c18).add(box(0.055, 0.046, 0.012), 0xc0a050, k.x, 0.984, k.z - Z); for (let i = 0; i < 18; i++) { const a = 0.35 + i / 18 * 2.5; b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.042, 6), 0xc09848, k.x + Math.cos(a) * (X + 0.004), 0.984, k.z + Math.sin(a) * (Z + 0.004)); } if (pal !== 'buerger') neu([F.id.Spine, 0.45], [F.id.R_Thigh, 0.55]).add(loft([[X + 0.016, 1.0, 0.0, 0.017, 0.05], [X + 0.02, 0.9, 0, 0.022, 0.048], [X + 0.02, 0.8, 0, 0.018, 0.03], [X + 0.018, 0.765, 0, 0.01, 0.018]], 12, UPV), 0x55331c); }
  for (const s of ['R', 'L']) { /* Stiefelschäfte */ const b = neu([F.id[s + '_Calf'], 1]), r = STIEFEL.map(q => [q[0], q[1], q[2], ...F.bein[s].mitte(q[0])]); b.add(vloft([...r, [0.392, r[3][1] + 0.002, r[3][2] + 0.002, r[3][3], r[3][4]]], 20), p.stiefel); const [fx, fz] = F.bein[s].mitte(0.12), w = s === 'R' ? -0.2 : 0.2, f = neu([F.id[s + '_Foot'], 1]), co = Math.cos(w), si = Math.sin(w), fuss = new Batch(); fuss.add(loft([[0, 0.066, 0.072, 0.03, 0.036], [0, 0.066, 0.05, 0.043, 0.05], [0, 0.066, 0, 0.05, 0.056], [0, 0.056, -0.07, 0.049, 0.045], [0, 0.045, -0.13, 0.048, 0.034], [0, 0.038, -0.18, 0.038, 0.026], [0, 0.034, -0.215, 0.02, 0.018], [0, 0.033, -0.225, 0.006, 0.008]], 18), p.stiefel).add(vloft([[0.06, 0.047, 0.06], [0.1, 0.05, 0.061], [0.14, 0.05, 0.059]], 18), p.stiefel).add(box(0.066, 0.034, 0.058), p.volk ? p.stiefel : 0x1c120b, 0, 0.017, 0.035).add(loft([[0, 0.014, 0.0, 0.043, 0.006], [0, 0.012, -0.1, 0.05, 0.007], [0, 0.012, -0.17, 0.042, 0.007], [0, 0.014, -0.22, 0.016, 0.006]], 12), p.volk ? 0x6a4c30 : 0x1c120b); f.addGeo(fuss.geometry(), new THREE.Matrix4().makeRotationY(w).setPosition(fx, 0, fz), 0xffffff); f.c.length = 0; f.c.push(...fuss.c); }
  if (p.stern) neu([F.id.Spine2, 1]).add(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 5), 0xe0c050, -0.085, 1.33, -umriss(F, 1.31, 1.35, ['Spine2', 'Spine1']).rz * 0.94, Math.PI / 2 - 0.1);
  if (p.mantel) { const k = umriss(F, 0.95, 1.05, ['Pelvis', 'Spine']), h = [[1.06, k.rx + 0.018, k.rz + 0.018, k.x, k.z], [0.85, k.rx + 0.035, k.rz + 0.04, k.x, k.z], [0.5, k.rx + 0.09, k.rz + 0.11, k.x, k.z + 0.02]], b = neu('mantel'); b.add(vloft(h, 40), p.weste); /* vorn offen, innen gefüttert */ const v = { p: b.p.slice(), n: b.n.slice(), u: b.u.slice(), c: b.c.slice() }; for (const q of ['p', 'n', 'u', 'c']) b[q].length = 0; for (let i = 0; i < v.p.length / 9; i++) { const o = i * 9, cx = (v.p[o] + v.p[o + 3] + v.p[o + 6]) / 3 - k.x, cy = (v.p[o + 1] + v.p[o + 4] + v.p[o + 7]) / 3, cz = (v.p[o + 2] + v.p[o + 5] + v.p[o + 8]) / 3 - k.z; if ((cz < 0 && Math.abs(cx) < 0.05 + (1.06 - cy) * 0.14) || Math.abs(v.n[o + 1]) > 0.9) continue; for (const [d, f] of [[[0, 1, 2], 1], [[0, 2, 1], -1]]) for (const j of d) { for (let t = 0; t < 3; t++) { b.p.push(v.p[o + j * 3 + t] - (f < 0 ? v.n[o + j * 3 + t] * 0.006 : 0)); b.n.push(v.n[o + j * 3 + t] * f); b.c.push(v.c[o + j * 3 + t] * (f < 0 ? 0.7 : 1)); } b.u.push(v.u[i * 6 + j * 2], v.u[i * 6 + j * 2 + 1]); } } }
  if (p.extra) banditenTeile(F, p, neu, box);
  const T = { p: [], n: [], u: [], c: [], si: [], sw: [] }; for (const [b, w] of teile) { const m = b.p.length / 3; for (let i = 0; i < m; i++) { if (w[0] === 'zopf') { const t = smooth(top - 0.17, 1.38, b.p[i * 3 + 1]); T.si.push(F.id.Head, F.id.Spine2, 0, 0); T.sw.push(1 - t, t, 0, 0); } else if (w[0] === 'mantel') { const x = b.p[i * 3], t = clamp((1.02 - b.p[i * 3 + 1]) / 0.4, 0, 0.75), r = smooth(-0.14, 0.14, x); T.si.push(F.id.Spine, F.id.R_Thigh, F.id.L_Thigh, 0); T.sw.push(1 - t, t * r, t * (1 - r), 0); } else { const a = w[0], c = w[1] || [0, 0]; T.si.push(a[0], c[0], 0, 0); T.sw.push(a[1], c[1], 0, 0); } } for (const k of ['p', 'n', 'u', 'c']) for (const x of b[k]) T[k].push(x); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 3], ['skinWeight', 'sw', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(T[a]), n)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(T.si), 4)); return (_zubehoer[key] = grob(g, p.volk ? 0.0032 : 0.009));
}

/* Handmaße in Ruhestellung: Richtung der Finger, Zeigefingerseite, Handfläche */
const HAND = [0, 1].map(i => { const s = i ? -1 : 1, f = V3(0.61 * s, -0.73, -0.32).normalize(), n = V3(-0.78 * s, -0.63, -0.05).normalize(); return { f, n, a: V3(-0.03 * s, 0.12, -0.99).normalize(), griff: f.clone().multiplyScalar(0.078).addScaledVector(n, 0.03) }; });
const SEITE = ['R', 'L'];
/* Hand relativ zur Waffe: Fingerrichtung und Handfläche */
const spiegelQ = q => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
const griffDreh = { pistole: paarDreh(HAND[0].f, HAND[0].n, V3(0.1, -0.12, -0.99), V3(-1, 0, -0.1)), lang: paarDreh(HAND[0].f, HAND[0].n, V3(0.12, -0.42, -0.9), V3(-1, 0, -0.13)), stuetz: paarDreh(HAND[1].f, HAND[1].n, V3(0.62, 0.25, -0.75), V3(0.35, 0.9, 0.1)), frei: paarDreh(HAND[1].f, HAND[1].n, V3(0.35, -0.1, -0.93), V3(0.9, -0.3, 0.3)) };
/* Arm lösen: Schulter, Griffpunkt, Handdrehung -> Drehungen und Lagen für Oberarm, Unterarm, Hand */
function armLoesen(H, i, griff, hq, pol) {
  const { K, id } = H.F, s = SEITE[i], u = id[s + '_UpperArm'], f = id[s + '_Forearm'], h = id[s + '_Hand'], ru = V3().subVectors(K[f].r, K[u].r), rf = V3().subVectors(K[h].r, K[f].r), L1 = ru.length(), L2 = rf.length(), S = H.P[u], wr = griff.clone().sub(HAND[i].griff.clone().applyQuaternion(hq)), d = wr.sub(S), len = clamp(d.length(), 0.1, L1 + L2 - 0.004); d.normalize();
  const a = Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1)), ax = V3().crossVectors(d, pol).normalize(), o = d.clone().applyAxisAngle(ax, a), el = o.clone().multiplyScalar(L1), un = d.clone().multiplyScalar(len).sub(el).normalize(), nr = V3().crossVectors(ru, rf).normalize(), nz = V3().crossVectors(o, un).normalize();
  H.D[u].copy(paarDreh(ru, nr, o, nz)); const q = paarDreh(rf, nr, un, nz), A = HAND[i].a.clone().applyQuaternion(q), B = HAND[i].a.clone().applyQuaternion(hq); A.addScaledVector(un, -A.dot(un)).normalize(); B.addScaledVector(un, -B.dot(un)).normalize(); const w = Math.atan2(V3().crossVectors(A, B).dot(un), A.dot(B)); H.D[u].premultiply(achse(o, w * 0.18)); H.D[f].copy(q.premultiply(achse(un, w * 0.6))); H.D[h].copy(hq);
  H.P[f].copy(S).add(el); H.P[h].copy(S).addScaledVector(d, len);
}
const _unsichtbar = o => { o.layers.mask = 0; o.castShadow = false; };
const MenschAlt = Mensch; let _bNr = 0;
Mensch = class extends MenschAlt {
  constructor(pal, waffe) {
    super(pal, waffe); for (const o of [this.huefte, this.rumpf, this.kopf, ...this.oa, ...this.ua, ...this.sk, ...this.wa]) _unsichtbar(o);
    const nr = pal === 'buerger' ? _bNr++ % 3 : 0, [modell, ton, stil] = LOOK[pal + (nr || '')], F = form(modell); this.pal = pal; const H = (this.haut = new Haut(F, this.leib, [[F.g, BANDLOOK.mat(pal, menschMat(modell, ton, stil))], [zubehoer(pal, modell), M.mensch]])), r = k => F.K[F.id[k]].r;
    this.R0 = SEITE.map(s => ({ th: QT().setFromUnitVectors(V3().subVectors(r(s + '_Calf'), r(s + '_Thigh')).normalize(), NEGY), ca: QT().setFromUnitVectors(V3().subVectors(r(s + '_Foot'), r(s + '_Calf')).normalize(), NEGY), oa: QT().setFromUnitVectors(V3().subVectors(r(s + '_Forearm'), r(s + '_UpperArm')).normalize(), NEGY), ua: QT().setFromUnitVectors(V3().subVectors(r(s + '_Hand'), r(s + '_Forearm')).normalize(), NEGY) }));
    this.takt = Math.random(); this.atem = Math.random(); this.hw = 0; this.pb = 0; H.D.forEach((d, i) => d.identity()); this.folge(0, {});
  }
  kopfPos(out = V3()) { const H = this.haut, h = H.F.id.Head; return this.leib.localToWorld(out.set(0, 0.085, -0.01).applyQuaternion(H.D[h]).add(H.P[h])); }
  pose(dt, s) { super.pose(dt, s); if (!this.haut) return; this.rest = (this.rest || 0) + dt; if (!s.tot && this.haut.ruht && this.haut.ruht(this.root)) return; this.folge(this.rest, s); this.rest = 0; }
  folge(dt, s) {
    const H = this.haut, D = H.D, P = H.P, id = H.F.id, K = H.F.K, vor = s.vor || 0, seit = s.seit || 0, v = this.v, W1 = this.waffe && !s.ohneWaffe ? this.waffe : null;
    /* Grundbewegung aus den Aufnahmen */
    const lauf = smooth(2.3, 4.6, v), ruh = 1 - smooth(0.05, 0.9, v), schritt = lerp(1.15, 2.1, lauf) * Math.pow(Math.max(1, v / lerp(1, 2.9, lauf)), 0.55); this.takt += (dt * v / schritt) * (vor < -0.2 ? -1 : 1); this.atem += dt / CLIP.steh.d;
    clipLage(CLIP.geh, this.takt + CLIP.geh.t0, D, P[id.Pelvis]); const pe = P[id.Pelvis]; const misch = (c, t, w) => { if (w <= 0.001) return; clipLage(c, t, _DA, _mpa); for (let i = 0; i < D.length; i++) D[i].slerp(_DA[i], w); pe.lerp(_mpa, w); }; misch(CLIP.renn, this.takt + CLIP.renn.t0, lauf); misch(CLIP.steh, this.atem, ruh);
    /* Hüfte dreht sich in die Laufrichtung */
    const hz = v > 0.4 ? clamp(Math.atan2(seit, Math.max(0.01, Math.abs(vor))) * (vor < -0.2 ? 1 : -1), -1.15, 1.15) : 0; this.hw = damp(this.hw, s.sitz || s.tot ? 0 : hz, 8, dt); const hq = achse(YA, this.hw); for (const k of ['Pelvis', 'Spine', 'R_Thigh', 'L_Thigh', 'R_Calf', 'L_Calf', 'R_Foot', 'L_Foot', 'R_Toe0', 'L_Toe0']) D[id[k]].premultiply(hq); D[id.Spine1].premultiply(achse(YA, this.hw * 0.4)); pe.applyQuaternion(hq);
    /* Beine, die nicht aus der Aufnahme kommen: Sattel, Ducken, Sturz */
    const wb = s.sitz || s.tot || s.steig ? 1 : this.duck, rq = this.rumpf.quaternion; if (wb > 0.01) { SEITE.forEach((k, i) => { const a = this.sk[i].quaternion, b = a.clone().multiply(this.wa[i].quaternion); D[id[k + '_Thigh']].slerp(a.clone().multiply(this.R0[i].th), wb); D[id[k + '_Calf']].slerp(b.clone().multiply(this.R0[i].ca), wb); const f = s.tot ? b.clone().multiply(achse(XA, -0.5 * this.fall)) : achse(YA, (i ? 1 : -1) * 0.2).multiply(achse(XA, s.sitz ? 0.12 : 0)); D[id[k + '_Foot']].slerp(f, wb); D[id[k + '_Toe0']].slerp(f, wb); }); D[id.Pelvis].slerp(QT(), wb); D[id.Spine].slerp(QT().slerp(rq, 0.25), wb); _mpa.set(0, this.huefte.position.y - 0.03, 0); pe.lerp(_mpa, wb); }
    /* Oberkörper: beim Zielen folgt er der Steuerung */
    const wo = s.tot || s.sitz ? 1 : Math.max(this.aim, this.duck, W1 ? 0.3 : 0), nq = QT(); [['Spine', 0.2], ['Spine1', 0.6], ['Spine2', 1]].forEach(([k, f]) => { if (k !== 'Spine' || s.sitz) D[id[k]].slerp(nq.identity().slerp(rq, f), wo); }); if (s.sitz) D[id.Pelvis].slerp(rq, 0.12); if (wo > 0) { for (const k of ['R_Clavicle', 'L_Clavicle']) D[id[k]].slerp(rq, wo); }
    D[id.Head].copy(rq).multiply(this.kopf.quaternion); D[id.Neck].copy(D[id.Spine2]).slerp(D[id.Head], 0.5); H.kette();
    if (this.duck > 0.01 && !s.sitz && !s.tot) { const u = Math.min(P[id.R_Foot].y, P[id.L_Foot].y) - K[id.R_Foot].r.y; pe.y -= u * this.duck; H.kette(); }
    /* Arme */
    if (s.tot) this.oa.forEach((a, i) => { const k = SEITE[i], q = rq.clone().multiply(a.quaternion), u = q.clone().multiply(this.ua[i].quaternion); D[id[k + '_UpperArm']].copy(q).multiply(this.R0[i].oa); D[id[k + '_Forearm']].copy(u).multiply(this.R0[i].ua); D[id[k + '_Hand']].copy(D[id[k + '_Forearm']]); H.kette(); });
    else {
      this.rumpf.updateMatrix(); this.huefte.updateMatrix(); const G4 = _mh5.multiplyMatrices(this.huefte.matrix, this.rumpf.matrix), wq = QT(), pol = (x, y, z) => V3(x, y, z).applyQuaternion(rq); let R = false;
      if (W1) { W1.updateMatrix(); const T = _mh6.multiplyMatrices(G4, W1.matrix); wq.copy(rq).multiply(W1.quaternion); const lang = !!W1.griffL; armLoesen(H, 0, W1.griffR.clone().applyMatrix4(T), wq.clone().multiply(lang ? griffDreh.lang : griffDreh.pistole), pol(0.75, -1, 0.35)); this.G = V3().setFromMatrixPosition(T);
        const W2 = this.waffe2; if (W2 && !s.sitz) { W2.updateMatrix(); armLoesen(H, 1, V3(-W2.griffR.x, W2.griffR.y, W2.griffR.z).applyMatrix4(_mh6.multiplyMatrices(G4, W2.matrix)), rq.clone().multiply(W2.quaternion).multiply(griffDreh.pistoleL || (griffDreh.pistoleL = spiegelQ(griffDreh.pistole))), pol(-0.75, -1, 0.35)); R = true; }
        else if ((s.lade || 0) > 0.1) { armLoesen(H, 1, V3(-0.03, 0.02, lang ? -0.1 + Math.sin(this.lz2 = (this.lz2 || 0) + dt * 12) * 0.05 : -0.05).applyMatrix4(T), wq.clone().multiply(griffDreh.frei), pol(-0.7, -1, 0.2)); R = true; }
        else if (lang) { armLoesen(H, 1, W1.griffL.clone().applyMatrix4(T), wq.clone().multiply(griffDreh.stuetz), pol(-0.55, -1, 0.2)); R = true; } }
      if (this.nass > 0.05) { const f = (1 - Math.cos((s.zug || 0) * Math.PI * 2)) / 2; for (const i of [0, 1]) { const x = i ? -1 : 1; armLoesen(H, i, V3(x * (0.12 + 0.42 * f), 1.92 - 0.55 * f, -0.12 - 0.1 * f), i ? griffDreh.frei : griffDreh.pistole, V3(x, -0.6, 0.5)); } }
      if (s.sitz) { const zg = V3(-0.05, 1.16, -0.36); if (!R) armLoesen(H, 1, zg, griffDreh.frei, V3(-0.8, -1, 0.4)); if (!W1) armLoesen(H, 0, V3(0.04, 1.2, -0.36), griffDreh.pistole, V3(0.8, -1, 0.4)); }
      if (s.paddel !== undefined) BOOT.figur(H, this.leib, s.paddel, s.sitz); else if (H.paddel) H.paddel.visible = false; if (s.lenk !== undefined) AUTO.figur(H, s.lenk); if (s.haende) s.haende(H); /* wer die Hände braucht, setzt sie selbst: Streicheln, Lagerleben */
    }
    H.schreib(); H.stufe(this.root);
  }
};
const _mh5 = new THREE.Matrix4(), _mh6 = new THREE.Matrix4();

/* Arme für die Ego-Sicht: nur Ärmel und Hände des Spielermodells */
class EgoArme {
  constructor(par, pal = 'spieler') {
    const F = form(LOOK[pal][0]), ids = new Set(SEITE.flatMap(s => ['UpperArm', 'Forearm', 'Hand'].map(k => F.id[s + '_' + k]))), S = F.g.attributes.skinIndex, ix = F.g.index.array, [e] = F.g.groups, g = F.g.clone(), L = []; g.clearGroups(); for (let i = e.start; i < e.start + e.count; i += 3) if ([0, 1, 2].every(k => ids.has(S.getX(ix[i + k])))) L.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(L);
    this.H = new Haut(F, par, [[g, menschMat(...LOOK[pal])[0]]]); for (const m of this.H.netze) { m.frustumCulled = false; m.castShadow = false; }
    /* Rand am Schulterstück soll nicht am Rumpf hängen */
    const W2 = g.attributes.skinWeight.clone(), I2 = g.attributes.skinIndex.clone(); for (let i = 0; i < I2.count; i++) { let s = 0; for (let k = 0; k < 4; k++) if (ids.has(I2.getComponent(i, k))) s += W2.getComponent(i, k); else W2.setComponent(i, k, 0); if (s > 0) for (let k = 0; k < 4; k++) W2.setComponent(i, k, W2.getComponent(i, k) / s); } g.setAttribute('skinWeight', W2);
  }
  setze(i, schulter, griff, hq, pol) { this.H.P[this.H.F.id[SEITE[i] + '_UpperArm']].copy(schulter); armLoesen(this.H, i, griff, hq, pol); }
  fertig() { this.H.schreib(); }
}

/* ---------- Pferde, Reh, Kojote ---------- */
const TM = {
  pferd: { sc: 1.0, ton: [0xffffff, 0x77706c, 0xffffff, 0xffffff, 0xb08c78], modell: ['pferd0', 'pferd0', 'pferd1', 'pferd1', 'pferd1'], hals: 0, kopf: 0, schwanz: 1.25, hoch: 1.26, S: { leib: [0, 0, 0, [0, 1.2, 0, 0.29, 0.34]], zv: -0.5, zh: 0.62, kopf: [0, 0, [0, 0, 0, 0, 0.13], [0, -0.28, -0.36]] } },
  hirsch: { sc: 1.22, ton: [0xffffff], modell: ['hirsch'], hals: 1.0, kopf: 0.55, hoch: 0.95, S: { leib: [0, 0, 0, [0, 0.85, 0, 0.17, 0.21]], zv: -0.3, zh: 0.42, kopf: [0, 0, [0, 0, 0, 0, 0.1], [0, -0.22, -0.28]] } },
  wolf: { sc: 0.98, ton: [0xd8c0a0], modell: ['wolf'], hals: 0, kopf: 0, hoch: 0.6, S: { leib: [0, 0, 0, [0, 0.52, 0, 0.13, 0.17]], zv: -0.3, zh: 0.28, kopf: [0, 0, [0, 0, 0, 0, 0.09], [0, -0.03, -0.17]] } }
};
const _tierMat = {}, _tierBild = {};
/* Fell entfärben (Grauschimmel, Kojote), solange nötig im Zeichenblatt umrechnen */
function fellBild(modell, art) {
  const key = modell + art; if (_tierBild[key]) return _tierBild[key]; const t = (_tierBild[key] = new THREE.Texture()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  holBild(MODELLDATEN.m[modell].t.b, i => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = i.width; c.height = i.height; g.filter = art === 'grauwolf' ? 'saturate(.16) brightness(1.75) contrast(.62)' : art === 'grau' ? 'saturate(.12) brightness(1.12)' : 'saturate(.5) brightness(1.3) contrast(.72)'; g.drawImage(i, 0, 0); if (art === 'kojote') { g.filter = 'none'; g.globalAlpha = 0.4; g.fillStyle = '#94805f'; g.fillRect(0, 0, c.width, c.height); } if (art === 'grauwolf') { g.filter = 'none'; g.globalAlpha = 0.2; g.fillStyle = '#7d828a'; g.fillRect(0, 0, c.width, c.height); } t.image = c; t.needsUpdate = true; }); return t;
}
function tierMat(art, fi) {
  const key = art + fi; if (_tierMat[key]) return _tierMat[key]; const T = TM[art], m = T.modell[fi], L = [new THREE.MeshStandardMaterial({ map: art === 'wolf' ? fellBild(m, 'kojote') : art === 'grauwolf' ? fellBild(m, 'grauwolf') : art === 'pferd' && fi === 3 ? fellBild(m, 'grau') : bild(m, 'b', true), bumpMap: bild(m, 'bn'), bumpScale: 1.2, color: T.ton[fi], roughness: 0.68 })];
  if (MODELLDATEN.m[m].t.o) L.push(new THREE.MeshStandardMaterial({ map: bild(m, 'o', true), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 })); return (_tierMat[key] = L);
}
let _packGeo, _geweihGeo;
class Vierfuss {
  constructor(art, fi = 0, sattel = false) {
    const T = (this.T = TM[art]), F = form(T.modell[fi]); this.art = art; this.S = T.S; this.root = new THREE.Group(); this.leib = new THREE.Group(); this.root.add(this.leib); this.koerper = new THREE.Group(); this.koerper.scale.setScalar(T.sc); this.leib.add(this.koerper); this.kopf = new THREE.Group(); this.leib.add(this.kopf);
    this.ph = Math.random() * 6; this.v = 0; this.fall = 0; this.t = Math.random() * 9; this.H = new Haut(F, this.koerper, [[F.g, tierMat(art, fi)]]); const m = (g, p) => { const q = new THREE.Mesh(g, M.mensch); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
    if (sattel) m(_packGeo || (_packGeo = packGeo()), this.leib); if (art === 'hirsch') { const g = m(_geweihGeo || (_geweihGeo = geweihGeo()), this.kopf), k = F.K; g.position.copy(k[F.id.Ear_L].r).add(k[F.id.Ear_R].r).multiplyScalar(0.5).sub(k[F.id.Head].r).multiplyScalar(T.sc); g.rotation.x = -0.75; g.position.add(V3(0, -0.13, 0.02).applyEuler(g.rotation)); } this.pose(0, 0);
  }
  pose(dt, v, o = {}) {
    this.t += dt; this.v = damp(this.v, v, 6, dt); const T = this.T, pf = this.art === 'pferd', sc = T.hoch, H = this.H, D = H.D, id = H.F.id, X = (k, a) => { if (id[k] !== undefined) D[id[k]].setFromAxisAngle(XA, a); }; const e = o.tot ? 1 - Math.pow(1 - (this.fall = Math.min(1, this.fall + dt * 1.8)), 3) : 0;
    if (o.tot) { this.seite = this.seite || (Math.random() < 0.5 ? 1 : -1); this.leib.rotation.set(0, 0, e * 1.52 * this.seite); this.leib.position.set(this.seite * e * sc * 0.75, e * T.S.leib[3][3] * 0.78, 0); }
    const gal = o.tot ? 0 : smooth(pf ? 6.5 : sc * 5, pf ? 9 : sc * 8, this.v), A = o.tot ? 0 : Math.min(0.62, (this.v / sc) * 0.125) + gal * 0.14; this.ph += dt * (this.v < 0.1 ? 0 : (2.2 + (this.v / sc) * 0.95) * (pf ? 1 : 1.12)); const tr = [0, Math.PI, Math.PI, 0], ga = [0, 0.7, Math.PI, Math.PI + 0.7];
    if (!o.tot) { this.leib.position.set(0, Math.abs(Math.sin(this.ph + 0.6)) * A * sc * lerp(0.03, 0.13, gal), 0); this.leib.rotation.set(Math.sin(this.ph + 0.9) * A * 0.12 * gal + (o.neig || 0), 0, 0); }
    /* Beine: Gangphase je Bein, in der Schwungphase klappen die Gelenke ein */
    ['L', 'R', 'L', 'R'].forEach((s, i) => { const p = this.ph + lerp(tr[i], ga[i], gal), sw = Math.sin(p) * A, l = Math.max(0, Math.cos(p)) * A, z = e * (i % 2 ? 0.25 : 0.05); if (i < 2) { X(s + '_Clavicle', sw * 0.25); X(s + '_UpperArm', sw * 0.75 - l * 0.25 + z * 0.5); X(s + '_Forearm', sw * 1.05 + l * 0.85 + z); X(s + '_Hand', sw * 1.0 - l * 1.35 - z * 1.5); } else { X(s + '_Thigh', sw * 0.85 + l * 0.35 - z * 0.3); X(s + '_Calf', sw * 1.0 - l * 0.35 - z); X(s + '_Foot', sw * 1.0 + l * 0.25 + z * 0.5); X(s + '_Toe0', sw * 1.0 - l * 1.1 - z); X(s + '_Toe01', sw * 0.8 - l * 1.7 - z); } });
    /* Rumpf federt, Hals trägt den Kopf */
    const wip = Math.sin(this.ph + 0.4) * A * 0.12 * gal; X('Pelvis', -wip); X('Spine', -wip); X('Spine1', 0); X('Spine2', wip); this.gr = damp(this.gr || 0, o.gras ? 1 : 0, 2.2, dt); const G = this.gr, nick = Math.sin(this.ph * (gal > 0.5 ? 1 : 2)) * A * 0.1 + Math.sin(this.t * 0.8) * 0.025, senk = pf ? -1.55 : this.art === 'hirsch' ? -1.25 : -0.7, fr = (this.fr = damp(this.fr || 0, o.froh || 0, 4, dt)), hn = T.hals + fr * 0.14 + G * senk - gal * (pf ? 0.3 : T.hals * 0.45) + nick - e * T.hals * 0.6, dy = Math.sin(this.t * 0.37) * 0.16 * (1 - gal) * (1 - e) + (o.dreh || 0), kn = T.kopf + G * (pf ? -0.75 : -0.6) + gal * (pf ? 0.3 : 0) + Math.sin(this.t * 1.1) * 0.03 + (1 - G) * (pf ? 0 : 0.05);
    [['Neck', 0.5], ['Neck1', 0.85], ['Neck2', 1]].forEach(([k, f]) => D[id[k]].setFromAxisAngle(YA, dy * f).multiply(achse(XA, hn * f))); D[id.Head].setFromAxisAngle(YA, dy * 1.3).multiply(achse(XA, kn)); const ohr = Math.sin(this.t * 2.3) > 0.93 ? 0.35 : 0; for (const [k, s] of [['Ear_L', 1], ['Ear_R', -1]]) if (id[k] !== undefined) D[id[k]].copy(D[id.Head]).multiply(achse(XA, ohr * s - gal * 0.3));
    for (const k of H.F.ord) { const n = H.F.K[k].n; if (!TIERK.test(n) && H.F.K[k].p >= 0) D[k].copy(D[H.F.K[k].p]); }
    if (id.Tail !== undefined) { const sz = lerp(Math.sin(this.t * 1.9) * 0.16, Math.sin(this.t * 12) * 0.55, this.fr) * (1 - e), h = (T.schwanz || 0) * (1 - gal * 0.5) + (pf ? 0 : gal * -0.7); [['Tail', 0.35], ['Tail1', 0.8], ['Tail2', 1], ['Tail3', 1.1]].forEach(([k, f]) => { if (id[k] !== undefined) D[id[k]].setFromAxisAngle(YA, sz * f).multiply(achse(XA, h * f + Math.sin(this.ph - f) * A * 0.15)); }); }
    H.kette(); H.schreib(); H.stufe(this.root); this.kopf.position.copy(H.P[id.Head]).multiplyScalar(T.sc); this.kopf.quaternion.copy(D[id.Head]);
  }
}
const TIERK = /^(Bip01|Pelvis|Spine\d?|Neck\d?|Head|Ear_[LR]|[LR]_(Clavicle|UpperArm|Forearm|Hand|Thigh|Calf|Foot|Toe0\d?)|Tail\d?)$/;
/* Westernausrüstung zum Sattel des Modells: Horn, Decke, Taschen, Deckenrolle */
function packGeo() { const b = new Batch(), L = 0x5a3018; b.add(new THREE.CylinderGeometry(0.02, 0.026, 0.1, 10), L, 0, 1.6, -0.2).add(new THREE.SphereGeometry(0.034, 12, 8), 0x3a2012, 0, 1.655, -0.2, 0, 0, 0, 1, 0.5, 1).add(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), 0x9a8a6a, 0, 1.6, 0.42, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.083, 0.083, 0.02, 16), 0x3a2012, s * 0.17, 1.6, 0.42, 0, 0, Math.PI / 2).add(loft([[s * 0.29, 1.4, 0.45, 0.035, 0.12], [s * 0.325, 1.28, 0.45, 0.055, 0.13], [s * 0.33, 1.12, 0.45, 0.05, 0.13], [s * 0.325, 1.08, 0.45, 0.02, 0.1]], 12, UPV), L); return b.geometry(); }
function geweihGeo() { const b = new Batch(), c = 0xb8a078; for (const s of [-1, 1]) b.add(loft([[s * 0.035, 0.1, 0.0, 0.013, 0.013], [s * 0.13, 0.26, 0.1, 0.011, 0.011], [s * 0.22, 0.44, 0.06, 0.009, 0.009], [s * 0.19, 0.6, -0.06, 0.003, 0.003]], 8, { up: V3(0.3, 0, 1) }), c).add(new THREE.ConeGeometry(0.008, 0.16, 6), c, s * 0.13, 0.33, 0.03, -0.5, 0, 0).add(new THREE.ConeGeometry(0.008, 0.16, 6), c, s * 0.22, 0.51, 0.1, 0.5, 0, -s * 0.2); return b.geometry(); }
const VierAlt = Vierbeiner;
Vierbeiner = function (art, fi = 0, sattel = false) { return TM[art] ? new Vierfuss(art, fi, sattel) : new VierAlt(art, fi, sattel); };
/* Vor dem Start alle Texturen einlesen, danach auf die Grafikkarte legen: kein Ruckeln beim ersten Gegner */
/* ---------- Kleidung und Schmuck der Indianer ---------- */
/* Lederkleidung auf die vorhandene Textur malen: jeder Bildpunkt kennt seine Stelle am Körper */
function lederBild(modell, stil) {
  const key = modell + stil; if (_bilder[key]) return _bilder[key]; const t = (_bilder[key] = new THREE.Texture()), p = PALETTEN[stil], F = form(modell); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  holBild(MODELLDATEN.m[modell].t.b, img => {
    const c = document.createElement('canvas'), B = (c.width = img.width), H = (c.height = img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, B, H), d = im.data, q = d.slice(), rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
    const hemd = rgb(p.hemd), passe = rgb(p.weste), hose = rgb(p.hose), haut = rgb(p.haut), perl = [rgb(0xe8e0cc), rgb(p.tuch), rgb(0x2a5f78), rgb(0x1a1614)], A = F.g.attributes, ix = F.g.index.array, id = F.id, mod = (a, b) => ((a % b) + b) % b;
    let ms = 0, mn = 0; for (let i = 0; i < d.length; i += 64) { ms += q[i] + q[i + 1] + q[i + 2]; mn++; } const mittel = ms / mn / 3;
    /* Perlenband: v quer zum Band 0..1, u längs in Metern */
    const band = (u, v) => { const z = mod(u, 0.05) / 0.05, r = Math.abs(z - 0.5) * 2; if (v < 0.1 || v > 0.9) return perl[3]; if (v < 0.2 || v > 0.8) return perl[mod(Math.floor(u / 0.0125), 2) ? 0 : 2]; const h = Math.abs(v - 0.5) / 0.3; return r + h < 0.45 ? perl[3] : r + h < 1 ? perl[1] : r + h < 1.25 ? perl[2] : perl[0]; };
    const [e] = F.g.groups, R = {}; for (const s of ['R', 'L']) { const u = F.K[id[s + '_UpperArm']].r, w = F.K[id[s + '_Hand']].r; R[id[s + '_UpperArm']] = R[id[s + '_Forearm']] = { u, d: V3().subVectors(w, u).normalize(), l: u.distanceTo(w) }; }
    const hand = new Set([id.R_Hand, id.L_Hand]), hals = new Set([id.Neck, id.Head]);
    for (let i = e.start; i < e.start + e.count; i += 3) {
      const V = [ix[i], ix[i + 1], ix[i + 2]], X = V.map(k => A.uv.getX(k) * B), Y = V.map(k => (1 - A.uv.getY(k)) * H), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(D) < 1e-9) continue; const b = A.skinIndex.getX(V[0]), P = V.map(k => [A.position.getX(k), A.position.getY(k), A.position.getZ(k)]);
      const x0 = Math.max(0, Math.floor(Math.min(...X)) - 1), x1 = Math.min(B - 1, Math.ceil(Math.max(...X)) + 1), y0 = Math.max(0, Math.floor(Math.min(...Y)) - 1), y1 = Math.min(H - 1, Math.ceil(Math.max(...Y)) + 1), rand_ = 1.6 / Math.sqrt(Math.abs(D) + 1) + 0.01;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / D, v = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / D, w = 1 - u - v; if (u < -rand_ || v < -rand_ || w < -rand_) continue;
        const o = (y * B + x) * 4, px = P[0][0] * u + P[1][0] * v + P[2][0] * w, py = P[0][1] * u + P[1][1] * v + P[2][1] * w, pz = P[0][2] * u + P[1][2] * v + P[2][2] * w, lu = (q[o] + q[o + 1] + q[o + 2]) / 3;
        if (hand.has(b) || hals.has(b)) { const s = Math.pow(clamp(lu / 165, 0.25, 1.25), 0.8); for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, haut[k] * s * 1.12); continue; }
        const n = noise(px * 26 + 5, py * 26 + pz * 19, 3), n2 = noise(px * 140, py * 140 + pz * 90, 4), sch = clamp(1 + ((lu - mittel) / (mittel + 30)) * 0.28, 0.72, 1.2) * (0.86 + n * 0.22 + n2 * 0.1); let f = hemd, perlen = false;
        if (R[b]) { const a = R[b], l = (px - a.u.x) * a.d.x + (py - a.u.y) * a.d.y + (pz - a.u.z) * a.d.z, um = Math.atan2(pz - a.u.z - a.d.z * l, py - a.u.y - a.d.y * l) * 0.05; if (l > 0.11 && l < 0.155) { f = band(um, (l - 0.11) / 0.045); perlen = true; } else if (l > a.l - 0.075 && l < a.l - 0.035) { f = band(um, (l - a.l + 0.075) / 0.04); perlen = true; } else if (l < 0.11) f = passe; }
        else if (py < 0.88) { f = hose; const bein = px > 0 ? id.R_Thigh : id.L_Thigh, mx = F.K[bein].r.x, au = (px - mx) * Math.sign(px), l = pz - F.K[bein].r.z; if (au > 0.02 && Math.abs(l + 0.005) < 0.022) { f = band(py, (l + 0.027) / 0.044); perlen = true; } }
        else { const um = Math.atan2(px, -pz) * 0.15; if (py > 1.33) f = passe; else if (py > 1.29) { f = band(um, (py - 1.29) / 0.04); perlen = true; } else if (py < 0.93) { f = mod(um, 0.03) < 0.015 ? passe : hemd; } if (py > 1.33 && Math.abs(Math.abs(px) - 0.135) < 0.021) { f = band(pz, (Math.abs(px) - 0.114) / 0.042); perlen = true; } }
        const korn = perlen ? (mod(px * 400 + pz * 400, 1) < 0.2 || mod(py * 400, 1) < 0.2 ? 0.8 : 1.05) : 1; for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, f[k] * sch * korn);
      }
    }
    g.putImageData(im, 0, 0); t.image = c; t.needsUpdate = true;
  }); return t;
}
/* Haare mit Zöpfen, Stirnband, Federn, Brustschmuck, Lendenschurz, Köcher */
function indianerSchmuck(F, p, pal, neu, box) {
  const top = F.top, kopf = [F.id.Head, 1], sch = (y, r = 0) => { const k = umriss(F, y, y, ['Head']); return { x: k.x, z: k.z, rx: Math.min(k.rx, 0.079) + r, rz: k.rz + r }; }, stirn = sch(top - 0.07);
  { /* Haarkappe: Gesicht und Ohrenpartie bleiben frei */
    const b = neu(kopf), n = 40, H = [], hz = stirn.z, R = [[0.006, 0.002, 0.35], [0.004, -0.012, 0.66], [0, -0.03, 0.88], [-0.01, -0.055, 0.985], [0, -0.09, 1.02], [0, -0.13, 1.03], [0, -0.17, 1.0], [0, -0.21, 0.93], [0, -0.245, 0.82]], rx = Math.max(0.074, stirn.rx) + 0.011, rz = stirn.rz + 0.011;
    for (const [, dy, f] of R) { const r = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), vorn = -c, wz = (0.985 + 0.02 * Math.sin(a * 23) + 0.012 * Math.sin(a * 41 + dy * 90)) * f; r.push([stirn.x + s * rx * wz, top + dy + 0.012 - (Math.abs(s) < 0.09 && dy > -0.05 ? 0.006 : 0), hz + c * rz * wz * (vorn > 0 ? 1.0 : 1.05), a]); } H.push(r); }
    const L = [], offen = (a, dy) => { const w = Math.abs(wrapAngle(a - Math.PI)); return dy < -0.052 && w < lerp(0.72, 1.12, smooth(-0.05, -0.13, dy)); };
    for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < n; i++) { const m = (H[j][i][3] + H[j][i + 1][3]) / 2, dy = (R[j][1] + R[j + 1][1]) / 2; if (offen(m, dy)) continue; const [q, r, s, t] = [H[j][i], H[j][i + 1], H[j + 1][i + 1], H[j + 1][i]]; L.push(q, t, r, r, t, s); }
    const P = new Float32Array(L.length * 3), U = new Float32Array(L.length * 2); L.forEach((v, i) => { P.set(v.slice(0, 3), i * 3); U.set([v[3] * 2.4, v[1] * 3], i * 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const N = new Float32Array(P.length), v = V3(); for (let i = 0; i < L.length; i++) { v.set((P[i * 3] - stirn.x) / rx, clamp((P[i * 3 + 1] - top + 0.09) / 0.1, -0.1, 1), (P[i * 3 + 2] - hz) / rz); v.x += Math.sin(L[i][3] * 23) * 0.18; v.normalize(); N.set([v.x, v.y, v.z], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.add(g, p.haar);
    b.add(vloft([[top - 0.33, 0.045, 0.03, stirn.x, hz + rz * 0.72], [top - 0.25, 0.06, 0.036, stirn.x, hz + rz * 0.62], [top - 0.18, 0.066, 0.036, stirn.x, hz + rz * 0.55]], 16), p.haar); }
  for (const s of [1, -1]) { /* Zöpfe */ const b = neu('zopf'), sp = umriss(F, 1.3, 1.3, ['Spine2', 'Spine1']), vz = sp.z - sp.rz - 0.018, L = [], n = 15; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(top - 0.165, 1.2, t), r = (0.019 - t * 0.004) * (i === 0 || i === n ? 0.6 : 1) * (i % 2 ? 1.12 : 0.86); L.push([s * (lerp(0.082, 0.092, Math.sin(t * Math.PI)) + (t > 0.5 ? 0 : 0) + smooth(0.2, 0.5, t) * 0.012), y, lerp(stirn.z + 0.02, vz, smooth(0.12, 0.62, t)), r, r]); } b.add(loft(L, 9, UPV), p.haar); const E = L[n]; b.add(loft([[E[0], 1.245, vz - 0.001, 0.0185, 0.0185], [E[0], 1.205, vz, 0.0185, 0.0185]], 10, UPV), p.tuch).add(loft([[E[0], 1.205, vz, 0.011, 0.011], [E[0], 1.17, vz, 0.016, 0.014], [E[0], 1.14, vz, 0.004, 0.004]], 8, UPV), p.haar); }
  { /* Stirnband */ const b = neu(kopf), rx = Math.max(0.074, stirn.rx) + 0.0145, rz = stirn.rz + 0.0145, y = top - 0.06; b.add(vloft([[y - 0.012, rx, rz, stirn.x, stirn.z], [y + 0.014, rx * 0.985, rz * 0.985, stirn.x, stirn.z]], 32, 1), p.tuch); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; b.add(box(0.009, 0.013, 0.003), i % 2 ? 0xe8dcc0 : 0x2a5f78, stirn.x + Math.sin(a) * (rx + 0.001), y + 0.001, stirn.z + Math.cos(a) * (rz + 0.001), 0, a); }
    /* Federn: Schaft, helle Fahne, dunkle Spitze */
    for (let i = 0; i < p.federn; i++) { const k = i - (p.federn - 1) / 2, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.42 + Math.abs(k) * 0.12, 0, -k * 0.34 - (p.federn === 1 ? 0.25 : 0))).setPosition(stirn.x + k * 0.016, y - 0.005, stirn.z + rz * 0.97), f = (z, y0, y1, w0, w1, col) => b.addGeo(loft([[0, y0, 0, w0, 0.0011], [0, (y0 + y1) / 2, 0, (w0 + w1) / 2 + 0.002, 0.0013], [0, y1, 0, w1, 0.0009]], 8, UPV), m, col); f(0, 0.0, 0.045, 0.002, 0.012, 0xb8a888); f(0, 0.045, 0.15, 0.0145, 0.0165, 0xf0eade); f(0, 0.15, 0.2, 0.0165, 0.003, 0x1c1614); f(0, 0, 0.19, 0.0021, 0.0012, 0xd8c8a0); } }
  if (p.schmuck) { /* Brustschmuck aus Röhrenperlen */ const b = neu([F.id.Spine2, 0.7], [F.id.Spine1, 0.3]); for (let i = 0; i < 10; i++) { const y = 1.4 - i * 0.021, k = umriss(F, y, y, ['Spine2', 'Spine1']), z = k.z - k.rz - 0.007, l = 0.052 - Math.abs(i - 4) * 0.0022; for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.0052, 0.0052, l, 7), 0xe6dcc4, k.x + s * (l / 2 + 0.007), y, z, 0, 0, Math.PI / 2); b.add(new THREE.SphereGeometry(0.0062, 7, 5), i % 3 ? 0xa8341f : 0x2a5f78, k.x, y, z - 0.001).add(box(0.006, 0.0195, 0.006), 0x4a2c18, k.x - l - 0.009, y, z + 0.001).add(box(0.006, 0.0195, 0.006), 0x4a2c18, k.x + l + 0.009, y, z + 0.001); } }
  { /* Lendenschurz und Fransen */ const k = umriss(F, 0.95, 1.0, ['Pelvis', 'Spine', 'R_Thigh', 'L_Thigh']), b = neu('mantel'), t = (y0, y1, w0, w1, v, col) => { for (const s of [-1, 1]) { const z = k.z + s * (k.rz + v), z1 = k.z + s * (k.rz + v + 0.012); b.add(loft([[k.x, y0, z, w0, 0.003], [k.x, y1, z1, w1, 0.003]], 10, { up: V3(0, 0, 1), sub: 3 }), col); } }; t(1.0, 0.72, 0.092, 0.1, 0.006, p.schurz); t(0.72, 0.705, 0.1, 0.101, 0.018, 0xe8dcc0); t(0.705, 0.675, 0.101, 0.102, 0.019, p.tuch); t(0.675, 0.66, 0.102, 0.102, 0.02, 0xe8dcc0);
    for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283, x = Math.sin(a), z = Math.cos(a); if (Math.abs(x) < 0.5) continue; b.add(new THREE.ConeGeometry(0.0055, 0.13, 3), i % 2 ? p.hemd : p.weste, k.x + x * (k.rx + 0.012), 0.875, k.z + z * (k.rz + 0.012), Math.PI, a, 0, 1, 1, 0.4); }
    if (pal === 'aeltester') b.add(vloft([[0.955, k.rx + 0.01, k.rz + 0.01, k.x, k.z], [1.0, k.rx + 0.01, k.rz + 0.01, k.x, k.z]], 28, 1), p.tuch); }
  for (const s of ['R', 'L']) { /* Fransen außen am Bein */ const o = s === 'R' ? 1 : -1, bT = neu([F.id[s + '_Thigh'], 1]), bC = neu([F.id[s + '_Calf'], 1]); for (let i = 0; i < 26; i++) { const y = 0.8 - i * 0.0165, k = umriss(F, y, y, [s + '_Thigh', s + '_Calf']); (y > 0.5 ? bT : bC).add(new THREE.ConeGeometry(0.0034, 0.075, 3), i % 2 ? p.hose : p.weste, k.x + o * (k.rx + 0.011), y - 0.03, k.z + 0.012, 0, 0, o * -2.86, 1, 1, 0.5); } }
  if (p.koecher) { /* Köcher schräg auf dem Rücken */ const k = umriss(F, 1.25, 1.25, ['Spine2', 'Spine1']), z = k.z + k.rz + 0.055, b = neu([F.id.Spine2, 0.75], [F.id.Spine1, 0.25]), m = new THREE.Matrix4().makeRotationZ(-0.5).setPosition(k.x + 0.01, 1.22, z), a = (g, c) => b.addGeo(g, m, c); a(vloft([[-0.27, 0.02, 0.018], [-0.25, 0.038, 0.032], [0.2, 0.05, 0.04], [0.24, 0.054, 0.043]], 16), 0x7a5230); a(vloft([[0.15, 0.052, 0.042], [0.2, 0.053, 0.0425]], 16, 1), p.tuch); a(vloft([[-0.2, 0.043, 0.036], [-0.17, 0.0435, 0.0365]], 16, 1), 0xe0d4b8); for (let i = 0; i < 6; i++) { const x = Math.cos(i * 1.047) * 0.028, y = Math.sin(i * 1.047) * 0.02, q = new THREE.CylinderGeometry(0.0035, 0.0035, 0.16, 5); q.translate(x, 0.29, y); a(q, 0xc8ac78); for (const w of [0, 1.05, 2.1]) { const f = new THREE.BoxGeometry(0.024, 0.06, 0.0015); f.rotateY(w); f.translate(x, 0.34 + (i % 3) * 0.012, y); a(f, w ? 0xe8e0d0 : p.tuch); } }
    b.add(loft([[-0.12, 1.42, k.z + 0.04, 0.012, 0.004], [-0.1, 1.44, k.z - 0.05, 0.012, 0.004]], 8), 0x5a3a20); }
}
function modelleLaden() { hasenForm(); for (const k in LOOK) menschMat(...LOOK[k]); for (const a in TM) TM[a].modell.forEach((_, f) => tierMat(a, f)); return Promise.all(_laedt); }
function modelleHochladen(r) { BANDLOOK.plan(r); for (const L of [_bilder, _tierBild]) for (const k in L) if (L[k].image) r.initTexture(L[k]); for (const k in LOOK) { if (BANDKLEID[k]) continue; grob(grob(zubehoer(k.replace(/^buerger\d$/, 'buerger'), LOOK[k][0]), 0.035), 0.07); grob(grob(form(LOOK[k][0]).g, 0.035), 0.07); } for (const a in TM) for (const m of TM[a].modell) grob(grob(form(m).g, 0.035), 0.07); }
