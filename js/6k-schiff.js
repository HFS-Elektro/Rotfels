'use strict';
/* Das Segelschiff an der Küste (Kapitel 2, Etappe 2): Deck zum Herumlaufen, Ruder, Kanonen, Anlegen, Gegnerschiff, Entern.
   Nicht verwechseln: SCHIFF ist das Raumschiff (6c-portale.js), NETZ.schiff dessen Level in der Runde.

   Deck: Kollisionskästen gehen nur achsparallel, ein Schiff dreht sich. Deshalb hat jedes Schiff ein eigenes kleines Raster K in seinen
   eigenen Maßen (K erbt alles von W). Die Schiffe stehen in W.decks; W.boden, W.schieben und W.strahl fragen sie am Ende selbst ab und
   rechnen dafür in Schiffsmaße um. Gehen, Schießen, Sicht und Gegner brauchen also keinen Sonderfall. Wer an Bord ist, wird in setz()
   mitgenommen. Schiffsmaße: Bug bei -z, x nach Steuerbord, y = 0 ist die Wasserlinie.
   P1.steuer ist gesetzt, solange der Spieler am Ruder steht; SEGLER.steuer ersetzt dann in P1.update das Laufen. */
const SL = 13, SB = 3.4, SD = 3.1, SH = 1.5, SHZ = 6.5, TORZ = 0.8; /* halbe Länge, halbe Breite, Deck, Höhe des Achterdecks, dessen Vorderkante, halbe Breite der Pforte */
/* halbe Breite des Rumpfs an der Stelle z */
function rumpfB(z) { const t = clamp((SL - z) / (2 * SL), 0, 1); return Math.max(0.12, SB * (t < 0.5 ? lerp(0.76, 1, smooth(0, 0.4, t)) : Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2.4)))); }

class Segler {
  constructor(o) {
    Object.assign(this, { name: o.name, eigen: !!o.eigen, hpMax: o.hp, hp: o.hp, rohre: o.rohre, x: 0, z: 0, yaw: 0, v: 0, gas: 0, ruder: 0, wend: 0, sx: 0, sz: 0, hub: 0, nick: 0, roll: 0, see: 0.3, ph: o.ph || 0, lad: [0, 0], stoss: [0, 0], salve: [], fest: '', anl: null, segelK: 0, sinkt: 0, off: false });
    this.raster(); this.modell(o); this.m4 = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.stell();
  }

  /* ---------- Deck: Kästen in Schiffsmaßen ---------- */
  raster() {
    const K = (this.K = Object.create(W)); Object.assign(K, { grid: new Map(), stamp: 0, decks: [], ebene: null, sammel: null, hoehe: () => -99 });
    const box = (x0, x1, y0, y1, z0, z1) => K.addCol({ t: 'b', x0, x1, y0, y1, z0, z1, mat: 'holz', schiff: this }); this.tor = [[], []]; this.plank = [];
    const Z = []; for (let z = -SL; z < SL; z++) Z.push([z, z + 1]); Z.splice(SL - 1, 2, [-1, -TORZ], [-TORZ, TORZ], [TORZ, 1]); /* mittschiffs die Pforte */
    for (const [z0, z1] of Z.flatMap(([a, b]) => (a < SHZ && b > SHZ ? [[a, SHZ], [SHZ, b]] : [[a, b]]))) {
      const a = rumpfB(z0), b = rumpfB(z1), y = z0 >= SHZ ? SD + SH : SD; box(-Math.max(a, b), Math.max(a, b), -1.7, y, z0, z1);
      for (const i of [0, 1]) { const s = i ? 1 : -1, p = s * (Math.min(a, b) - 0.1), q = s * (Math.max(a, b) + 0.08), c = box(Math.min(p, q), Math.max(p, q), y, z0 >= 4 ? SD + SH + 1 : y + 1, z0, z1); /* neben den Stufen höher, sonst steigt man von oben darüber */ if (z0 === -TORZ) this.tor[i].push(c); }
    }
    box(-SB, SB, SD + SH, SD + SH + 1, SL - 0.15, SL + 0.1);
    for (const s of [-1, 1]) { /* Stufen bis an die Bordwand, damit niemand dazwischengerät */ box(s * 2.2 - 0.9, s * 2.2 + 0.9, SD, SD + 0.5, SHZ - 1.2, SHZ); box(s * 2.2 - 0.9, s * 2.2 + 0.9, SD, SD + 1, SHZ - 0.6, SHZ); for (const z of this.rohre) { const b = rumpfB(z); box(Math.min(s * (b - 1.35), s * b), Math.max(s * (b - 1.35), s * b), SD, SD + (z > 3 ? 1.75 : 0.95), z - 0.42, z + 0.42); } /* neben der Treppe höher, sonst klettert man über die Kanone ins Wasser */ const c = box(Math.min(s * (SB - 0.4), s * (SB + 2.6)), Math.max(s * (SB - 0.4), s * (SB + 2.6)), SD - 0.1, SD + 0.18, -0.85, 0.85); c.off = true; this.plank.push(c); }
    box(-0.9, 0.9, SD, SD + 0.35, -3.1, -1.5); box(-0.3, 0.3, SD + SH, SD + SH + 1.2, 8.35, 8.65); if (!this.eigen) box(-0.55, 0.55, SD + SH, SD + SH + 0.75, 11.2, 11.9);
    for (const [z, h] of this.MAST) K.addCol({ t: 'c', x: 0, z, r: 0.3, y0: SD - 1, y1: SD + h, mat: 'holz', schiff: this });
  }
  get MAST() { return [[-5.6, 15], [3.4, 17.5]]; }
  /* kurze Wege: außerhalb dieses Kreises geht das Schiff niemanden etwas an */
  fern(x, z, r) { const a = x - this.x, b = z - this.z; return this.off || a * a + b * b > (SL + 2 + r) ** 2; }
  lok(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = x - this.x, b = z - this.z; return [a * c - b * s, a * s + b * c]; }
  /* Höhe in Schiffsmaßen: das Deck neigt sich mit den Wellen */
  ly(lx, y, lz) { const e = this.m4.elements; return (y - e[13] - e[1] * lx - e[9] * lz) / e[5]; }
  wy(lx, y, lz) { const e = this.m4.elements; return e[13] + e[1] * lx + e[5] * y + e[9] * lz; }
  welt(x, y, z) { return V3(x, y, z).applyMatrix4(this.m4); }
  boden(x, z, y, g) { if (this.fern(x, z, 1)) return g; const [a, b] = this.lok(x, z), h = this.K.boden(a, b, this.ly(a, y, b)); return h < -50 ? g : Math.max(g, this.wy(a, h, b)); }
  schieben(p, r, h) {
    if (this.fern(p.x, p.z, r)) return false; const [a, b] = this.lok(p.x, p.z), q = V3(a, this.ly(a, p.y, b), b); let hit = this.K.schieben(q, r, h);
    /* Pferde bleiben an Land: die Planke ist für sie eine Wand */ if (r >= 0.6) for (const i of [0, 1]) if (!this.plank[i].off && Math.abs(q.z) < 0.7 + r && q.y > 1.5 && (i ? q.x : -q.x) > 0 && Math.abs(q.x) < SB + 2.7 + r) { q.x = (i ? 1 : -1) * (SB + 2.7 + r); hit = true; }
    if (hit) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); p.x = this.x + q.x * c + q.z * s; p.z = this.z - q.x * s + q.z * c; } return hit;
  }
  strahl(o, d, max) {
    if (this.off) return null; const t = clamp((this.x - o.x) * d.x + (WASSER + 8 - o.y) * d.y + (this.z - o.z) * d.z, 0, max); if ((o.x + d.x * t - this.x) ** 2 + (o.z + d.z * t - this.z) ** 2 > 400) return null;
    const r = this.K.strahl(o.clone().applyMatrix4(this.inv), d.clone().transformDirection(this.inv), max); return r.col ? { ...r, n: r.n.transformDirection(this.m4) } : null;
  }
  /* steht jemand auf diesem Deck? */
  anBord(p) { if (this.fern(p.x, p.z, 0)) return false; const [a, b] = this.lok(p.x, p.z), y = this.ly(a, p.y, b); return Math.abs(b) < SL && Math.abs(a) < rumpfB(b) + 0.15 && y > SD - 1 && y < SD + 9; }

  /* ---------- Lage ---------- */
  stell() { const g = this.g; g.position.set(this.x, WASSER + this.hub, this.z); g.rotation.set(this.nick, this.yaw, this.roll, 'YXZ'); g.updateMatrix(); this.m4.copy(g.matrix); this.inv.copy(this.m4).invert(); }
  /* neue Lage; alles, was an Bord ist, kommt mit */
  setz(x, z, yaw, dt = 0) {
    const mit = [], D = []; if (!this.off) {
      const p = P1, nimm = (q, fn) => { if (q && this.anBord(q)) mit.push([q, q.clone().applyMatrix4(this.inv), fn]); }, dreh = e => dy => { e.yaw += dy; }; if (!p.pferd && !p.schwimmt) nimm(p.pos, dreh(p));
      for (const g of [...G.gegner, ...G.freunde]) { nimm(g.pos, dreh(g)); for (const k of ['heim', 'letzte', 'ziel', 'zl']) if (g[k] && g[k].isVector3) D.push(g[k]); } const b = BEGL.da; if (b && !TIERART[b.art].fliegt) nimm(b.pos, dreh(b));
      for (const w of G.wuerfe) nimm(w.pos); for (const k of KISTEN) nimm(k.pos, dy => { k.g.position.copy(k.pos); k.g.rotation.y += dy; }); for (const f of G.braende) { nimm(f.pos); for (const m of f.m) nimm(m.position); } for (const q of D) { const r = q.clone(); r.y = this.wy(0, SD + 0.5, 0); if (this.anBord(r)) mit.push([q, r.applyMatrix4(this.inv)]); }
    }
    const dy = wrapAngle(yaw - this.yaw); this.x = x; this.z = z; this.yaw = yaw; const A = (this.see = damp(this.see, lerp(0.25, 1, smooth(-60, 60, x)) * (this.fest ? 0.35 : 1), 0.8, dt)), t = G.t + this.ph;
    if (!this.sinkt) { this.hub = Math.sin(t * 0.9) * 0.15 * A; this.nick = Math.sin(t * 0.72 + 1) * 0.017 * A; this.roll = Math.sin(t * 0.55) * 0.03 * A + this.wend * clamp(this.v, 0, 9) * 0.006; } this.stell(); for (const [q, l, fn] of mit) { q.copy(l.applyMatrix4(this.m4)); if (fn) fn(dy); }
  }
  /* Was ist dort im Weg? flach = Grund oder Rand der Karte, dx/dz = weg von Stegen und dem anderen Schiff */
  pruef(x, z, yaw) {
    const s = Math.sin(yaw), c = Math.cos(yaw), R = { flach: Math.hypot(x, z) > 345, grund: -99, dx: 0, dz: 0 }, D = W.decks; W.decks = [];
    for (const l of [-12, -9, -5.5, -2, 2, 5.5, 9, 12]) { const r = Math.max(0.5, rumpfB(l)), a = x + s * l, b = z + c * l; for (const k of [-1, 0, 1]) R.grund = Math.max(R.grund, W.hoehe(a + c * r * k, b - s * r * k)); const q = V3(a, WASSER - 0.7, b); if (W.schieben(q, r, 4.2)) { const u = q.x - a, v = q.z - b; if (Math.abs(u) > Math.abs(R.dx)) R.dx = u; if (Math.abs(v) > Math.abs(R.dz)) R.dz = v; } }
    W.decks = D; if (R.grund > WASSER - 1.9) R.flach = true;
    for (const S of SEGLER.L) if (S !== this && !S.off && !S.sinkt && Math.hypot(S.x - x, S.z - z) < 2 * SL + 2) for (const l of [-11, -7, -3, 0, 3, 7, 11]) for (const m of [-11, -7, -3, 0, 3, 7, 11]) { const a = x + s * l - S.x - Math.sin(S.yaw) * m, b = z + c * l - S.z - Math.cos(S.yaw) * m, d = Math.hypot(a, b) || 0.01, k = rumpfB(l) + rumpfB(m) + 0.15 - d; if (k > 0) { const u = (a / d) * k, v = (b / d) * k; if (Math.abs(u) > Math.abs(R.dx)) R.dx = u; if (Math.abs(v) > Math.abs(R.dz)) R.dz = v; R.an = S; } }
    return R;
  }
  /* Fahrt nach gas (-1..1,5) und ruder (-1 links, 1 rechts) */
  fahr(dt) {
    const ziel = this.gas > 0 ? this.gas * 6.2 : this.gas * 1.8; this.v = damp(this.v, ziel, ziel > this.v ? 0.5 : this.gas < 0 && this.v > 0 ? 0.9 : 0.35, dt); if (!this.gas && Math.abs(this.v) < 0.05) this.v = 0; this.wend = damp(this.wend, this.ruder, 1.8, dt);
    const yaw = this.yaw - this.wend * 0.36 * (0.35 + 0.65 * Math.min(1, Math.abs(this.v) / 5)) * dt, x = this.x - Math.sin(yaw) * this.v * dt + this.sx * dt, z = this.z - Math.cos(yaw) * this.v * dt + this.sz * dt; this.sx *= Math.exp(-0.7 * dt); this.sz *= Math.exp(-0.7 * dt);
    const jetzt = this.pruef(x, z, yaw), vorher = jetzt.flach ? this.pruef(this.x, this.z, this.yaw) : null;
    if (jetzt.flach && !(vorher.flach && (jetzt.grund < vorher.grund || Math.hypot(x, z) < Math.hypot(this.x, this.z) - 1e-4))) { /* aufgelaufen: Fahrt weg, drehen geht weiter, rutscht langsam ins Tiefe */
      if (this.eigen && Math.abs(this.v) > 1) { Ton.play('crash', this.g.position); G.wackel = Math.max(G.wackel, 0.25); SEGLER.sag(Math.hypot(x, z) > 345 ? 'Dort ist die Seekarte leer, dreh um' : 'Zu flach für das Schiff'); } this.v *= -0.25; const n = W.normale(this.x, this.z), l = Math.hypot(n.x, n.z) || 1, rand_ = Math.hypot(x, z) > 345, k = 0.9 * dt; this.setz(rand_ ? this.x * (1 - 0.004 * dt) : this.x + (n.x / l) * k, rand_ ? this.z * (1 - 0.004 * dt) : this.z + (n.z / l) * k, this.pruef(this.x, this.z, yaw).grund <= vorher.grund ? yaw : this.yaw, dt); return;
    }
    if (jetzt.dx || jetzt.dz) { if (Math.abs(this.v) > 2.5 && !(this.bumsT > G.t)) { this.bumsT = G.t + 1.5; Ton.play('crash', this.g.position); if (P1.deck === this) G.wackel = Math.max(G.wackel, 0.3); } this.v *= Math.exp(-2.2 * dt); }
    this.setz(x + jetzt.dx, z + jetzt.dz, yaw, dt);
  }

  /* ---------- Planke ---------- */
  /* seite: 0 = Backbord, 1 = Steuerbord, -1 = eingeholt */
  planke(seite, pforte = seite) { for (const i of [0, 1]) { this.plank[i].off = i !== seite; this.pm[i].visible = i === seite; for (const c of this.tor[i]) c.off = i === pforte; this.seil[i].visible = i !== pforte; } }

  /* ---------- Modell ---------- */
  modell(o) {
    const g = (this.g = new THREE.Group()), C = o.farben, H = new Batch(), h = new Batch(), e = new Batch(), gl = new Batch(); if (!M.rumpf) { M.rumpf = M.wood.clone(); M.rumpf.side = THREE.DoubleSide; }
    /* Rumpf aus Bändern; fl = Flächen aus je vier Ecken */
    const fl = (B, col, Q, f) => { const p = [], u = []; for (const q of Q) for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); u.push(...f(q[k])); } const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G_.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G_.computeVertexNormals(); B.add(G_, col); };
    const Z = [-SL, -12.6, -12, -11, -9.5, -8, -6, -4, -2, -TORZ, TORZ, 2, 4, SHZ, 8, 10, 11.5, SL], oben = (z, hi) => (hi ? SD + SH : SD), wand = q => [q[2] * 0.3, q[1] * 0.55], band = (a, b, ok = () => true) => { const Q = []; for (let i = 0; i < Z.length - 1; i++) { const z0 = Z[i], z1 = Z[i + 1]; if (!ok(z0)) continue; const hi = z0 >= SHZ; for (const s of [-1, 1]) { const A = a(z0, hi), B = a(z1, hi), D = b(z1, hi), E_ = b(z0, hi); Q.push([[s * A[0], A[1], z0], [s * B[0], B[1], z1], [s * D[0], D[1], z1], [s * E_[0], E_[1], z0]]); } } return Q; };
    const bug = z => smooth(-8, -SL, z), r = (k, y) => z => [rumpfB(z) * k, y], kiel = z => [0.1, -1.6 + bug(z) * 1.2 + smooth(9, SL, z) * 0.7], bauch = r(0.8, -0.4), gurt = r(1, 1.3), deck = (z, hi) => [rumpfB(z) * 0.985, oben(z, hi)], reling = (z, hi) => [rumpfB(z) * 0.985, oben(z, hi) + 0.96 + bug(z) * 0.35];
    fl(H, C.kiel, band(kiel, bauch), wand); fl(H, C.rumpf, band(bauch, gurt), wand); fl(H, C.band, band(gurt, r(1.005, 1.85)), wand); fl(H, C.rumpf, band(r(1.005, 1.85), deck), wand); fl(H, C.reling, band(deck, reling, z => z !== -TORZ), wand);
    { const b = rumpfB(SL), t = SD + SH + 0.96; fl(H, C.rumpf, [[[-b * 0.8, -0.4, SL], [b * 0.8, -0.4, SL], [b, 1.3, SL], [-b, 1.3, SL]], [[-b, 1.3, SL], [b, 1.3, SL], [b, t, SL], [-b, t, SL]]], q => [q[0] * 0.3, q[1] * 0.55]); for (const x of [-1.5, 0, 1.5]) { h.box(1, 1.15, 0.1, C.band, x, 3.2, SL + 0.03); gl.box(0.76, 0.9, 0.06, 0xffffff, x, 3.2, SL + 0.08); } h.box(2 * b + 0.3, 0.2, 0.25, C.band, 0, 4.15, SL + 0.05).box(2 * b + 0.3, 0.2, 0.25, C.band, 0, 2.3, SL + 0.05); }
    /* Decks, Stufe zum Achterdeck, Handläufe */
    fl(H, 0xa88a62, Z.slice(0, -1).map((z0, i) => { const z1 = Z[i + 1], y = z0 >= SHZ ? SD + SH : SD, a = rumpfB(z0), b = rumpfB(z1); return [[-a, y, z0], [-b, y, z1], [b, y, z1], [a, y, z0]]; }), q => [q[2] * 0.25, q[0] * 0.9]);
    h.box(2 * rumpfB(SHZ) - 0.05, SH, 0.1, 0x7a5638, 0, SD + SH / 2, SHZ + 0.03, { vert: true }).box(1.1, 1.25, 0.08, 0x4a2f1c, 0, SD + 0.63, SHZ - 0.03, { vert: true });
    for (const s of [-1, 1]) { for (let i = 0; i < Z.length - 1; i++) if (Z[i] !== -TORZ) { const z0 = Z[i], z1 = Z[i + 1], a = rumpfB(z0), b = rumpfB(z1), y = (z0 >= SHZ ? SD + SH : SD) + 1, l = Math.hypot(b - a, z1 - z0) + 0.04; h.box(0.2, 0.09, l, C.lauf, (s * (a + b)) / 2, y + bug((z0 + z1) / 2) * 0.35, (z0 + z1) / 2, { ry: s * Math.atan2(b - a, z1 - z0) }); } h.box(1.8, 0.1, 0.62, 0x9a7a54, s * 2.2, SD + 0.46, SHZ - 0.9).box(1.8, 0.1, 0.62, 0x9a7a54, s * 2.2, SD + 0.96, SHZ - 0.3).box(1.76, 0.42, 0.08, 0x6a4a30, s * 2.2, SD + 0.2, SHZ - 1.14).box(1.76, 0.92, 0.08, 0x6a4a30, s * 2.2, SD + 0.45, SHZ - 0.55).box(0.08, 0.92, 0.6, 0x6a4a30, s * 1.34, SD + 0.45, SHZ - 0.3).box(0.08, 0.42, 1.2, 0x6a4a30, s * 1.34, SD + 0.2, SHZ - 0.6); }
    /* Geländer des Achterdecks zwischen den Treppen, Luke, Fässer */
    h.box(2.5, 0.08, 0.1, C.lauf, 0, SD + SH + 0.92, SHZ + 0.1); for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) h.box(0.08, 0.9, 0.08, C.lauf, x, SD + SH + 0.46, SHZ + 0.1); h.box(1.8, 0.3, 1.6, 0x6a4a30, 0, SD + 0.15, -2.3); for (let i = 0; i < 5; i++) { h.box(1.6, 0.05, 0.08, 0x3a2618, 0, SD + 0.33, -2.9 + i * 0.3).box(0.08, 0.05, 1.4, 0x3a2618, -0.64 + i * 0.32, SD + 0.335, -2.3); }
    /* Masten, Rahen, Taue, Bugspriet */
    const tau = (a, b) => { const d = V3().subVectors(b, a), m = a.clone().add(b).multiplyScalar(0.5), q = new THREE.Euler().setFromQuaternion(QT().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); h.add(new THREE.CylinderGeometry(0.022, 0.022, d.length(), 4), 0x2a221a, m.x, m.y, m.z, q.x, q.y, q.z); }; this.segel = [];
    for (const [z, H_] of this.MAST) {
      h.add(new THREE.CylinderGeometry(0.13, 0.28, H_, 12), 0x8a6a48, 0, SD + H_ / 2, z).add(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), 0x4a3424, 0, SD + 0.25, z).add(new THREE.CylinderGeometry(0.75, 0.6, 0.7, 14, 1, true), 0x6a4a30, 0, SD + H_ * 0.62, z).add(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14), 0x6a4a30, 0, SD + H_ * 0.62 - 0.34, z);
      for (const [f, w, hs] of [[0.57, 8.4, 5.1], [0.93, 6.2, 4.6]]) { const y = SD + H_ * f; h.add(new THREE.CylinderGeometry(0.085, 0.085, w + 0.8, 8), 0x6a5238, 0, y, z - 0.32, 0, 0, Math.PI / 2); const q = new THREE.PlaneGeometry(w, hs, 10, 7), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w + 0.5, v = 0.5 - P.getY(i) / hs; P.setXYZ(i, P.getX(i) * (1 - 0.06 * Math.sin(v * Math.PI)), -v * hs, -Math.sin(v * Math.PI * 0.92) * Math.sin(u * Math.PI) * 1.15); U.setXY(i, u * w * 0.25, v * hs * 0.25); } q.computeVertexNormals(); const b = new Batch(); b.add(q, C.segel); const m = b.mesh(M.cloth); m.position.set(0, y - 0.05, z - 0.36); g.add(m); this.segel.push(m); }
      for (const s of [-1, 1]) for (const k of [-0.9, 0.3, 1.5]) tau(V3(s * rumpfB(z + k) * 0.97, SD + 1, z + k), V3(s * 0.5, SD + H_ * 0.62, z));
    }
    h.add(new THREE.CylinderGeometry(0.09, 0.19, 7.5, 9), 0x8a6a48, 0, SD + 1.5, -SL - 2.2, -1.32); tau(V3(0, SD + 2.3, -SL - 5.4), V3(0, SD + 14.4, -5.6)); tau(V3(0, SD + 1.2, -SL + 0.3), V3(0, SD + 9, -5.6)); tau(V3(0, SD + 14, -5.6), V3(0, SD + 16.6, 3.4)); for (const s of [-1, 1]) tau(V3(s * 2, SD + SH + 1, SL - 0.5), V3(0, SD + 15.5, 3.4));
    /* Flagge */ { const q = new THREE.PlaneGeometry(2.2, 1.3, 8, 2); q.translate(1.1, 0, 0); q.rotateY(-Math.PI / 2); const b = new Batch(); b.add(q, C.flagge); this.flagge = b.mesh(M.cloth); this.flagge.position.set(0, SD + 16.8, 3.55); g.add(this.flagge); }
    /* Ruder mit Säule, Hecklaterne */
    h.box(0.3, 0.95, 0.3, 0x5a3c26, 0, SD + SH + 0.48, 8.5, { vert: true }); { const b = new Batch(); b.add(new THREE.TorusGeometry(0.46, 0.04, 7, 24), 0x8a5a34).add(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12), 0x6a4226, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.022, 0.022, 1.28, 7), 0x9a6a40, 0, 0, 0, 0, 0, (i * Math.PI) / 4); this.rad = b.mesh(M.wood); this.rad.position.set(0, SD + SH + 1.08, 8.74); g.add(this.rad); }
    h.box(0.1, 1.5, 0.1, 0x3a2a1c, 0, SD + SH + 1.3, SL - 0.1); gl.add(new THREE.CylinderGeometry(0.16, 0.13, 0.36, 8), 0xffffff, 0, SD + SH + 2.2, SL - 0.1); e.add(new THREE.ConeGeometry(0.22, 0.2, 8), 0x3a3632, 0, SD + SH + 2.48, SL - 0.1);
    /* Truhe des Gegners */ if (!this.eigen) { h.box(1.05, 0.5, 0.65, 0x6a4226, 0, SD + SH + 0.25, 11.55).box(1.09, 0.2, 0.69, 0x7a4e2c, 0, SD + SH + 0.6, 11.55); for (const x of [-0.38, 0.38]) e.box(0.07, 0.74, 0.71, 0xa08850, x, SD + SH + 0.37, 11.55); }
    /* Kanonen je Seite als eigene Gruppe, damit sie beim Schuss zurückrollen; dazu Pfortenseil und Planke */
    this.kan = []; this.pm = []; this.seil = []; for (const i of [0, 1]) {
      const s = i ? 1 : -1, k = new THREE.Group(), a = new Batch(), b = new Batch(); for (const z of this.rohre) { const x = s * (rumpfB(z) - 0.62); b.add(new THREE.CylinderGeometry(0.13, 0.2, 1.75, 14), 0x35353a, x + s * 0.32, SD + 0.66, z, 0, 0, -s * Math.PI / 2).add(new THREE.TorusGeometry(0.145, 0.035, 7, 16), 0x2a2a2e, x + s * 1.17, SD + 0.66, z, 0, Math.PI / 2, 0).add(new THREE.SphereGeometry(0.11, 10, 8), 0x2a2a2e, x - s * 0.62, SD + 0.66, z); a.box(0.95, 0.26, 0.5, 0x7a4a2c, x, SD + 0.36, z); for (const u of [-0.3, 0.3]) for (const v of [-0.3, 0.3]) a.add(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12), 0x4a2f1c, x + u, SD + 0.14, z + v, Math.PI / 2); }
      k.add(a.mesh(M.wood), b.mesh(M.metal)); g.add(k); this.kan.push(k);
      const t = new Batch(); t.add(new THREE.CylinderGeometry(0.03, 0.03, 2 * TORZ, 6), 0xcbb48a, s * 3.33, SD + 0.85, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.03, 0.03, 2 * TORZ, 6), 0xcbb48a, s * 3.33, SD + 0.45, 0, Math.PI / 2); const q = t.mesh(M.cloth); g.add(q); this.seil.push(q);
      const p = new Batch(); for (const z of [-0.6, -0.2, 0.2, 0.6]) p.box(3, 0.07, 0.38, 0x9a7a54, s * (SB + 1.1), SD + 0.145, z, { vary: 0.15 }); for (let x = 0; x < 6; x++) p.box(0.06, 0.05, 1.55, 0x6a4a30, s * (SB - 0.1 + x * 0.48), SD + 0.19, 0); const pm = p.mesh(M.wood); pm.visible = false; g.add(pm); this.pm.push(pm);
    }
    g.add(H.mesh(M.rumpf), h.mesh(M.wood), e.mesh(M.metal), gl.mesh(M.glass)); g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); W.scene.add(g); this.planke(-1);
  }
  /* Segel, Flagge, Ruder, Rückstoß, Kielwasser */
  zeig(dt) {
    const lahm = this.lahm || this.sinkt, soll = lahm ? 0.3 : this.fest || this.anker ? 0.08 : this.gas > 0 ? 1 : 0.55; this.segelK = damp(this.segelK, soll, 1.3, dt); this.segel.forEach((m, i) => { m.scale.y = lahm && i % 2 ? 0.5 : this.segelK; m.scale.z = (0.35 + 0.65 * clamp(this.v / 6, 0, 1)) * (1 + Math.sin(G.t * 1.7 + i) * 0.06) * this.segelK + 0.05; });
    this.flagge.rotation.y = Math.sin(G.t * 1.9) * 0.22; this.flagge.scale.x = 1; this.flagge.rotation.x = Math.sin(G.t * 2.7) * 0.08; this.rad.rotation.z = damp(this.rad.rotation.z, -this.ruder * 2.4, 3, dt); for (const i of [0, 1]) { this.stoss[i] = damp(this.stoss[i], 0, 2.2, dt); this.kan[i].position.x = (i ? -1 : 1) * this.stoss[i] * 0.55; this.lad[i] = Math.max(0, this.lad[i] - dt); }
    const v = Math.abs(this.v); if (v > 1.5 && !this.off && dist2d(this.x, this.z, P1.pos.x, P1.pos.z) < 180) { if (Math.random() < dt * v * 2.2) { const s = Math.random() < 0.5 ? -1 : 1; FX.staub(this.welt(s * rand(0.6, 1.3), 0.1, -SL + 0.8), V3(0, 1, 0), 1, 0xe4f0ee, 0.5 + v * 0.1); } if (Math.random() < dt * v * 2.4) FX.p(this.welt(rand(-2.2, 2.2), 0.08, SL + 0.6), V3(0, 0.05, 0), 0xdceae8, 0.5, 3.2, { w: 0.55, a: 0.3, z: 0.4 }); }
  }

  /* ---------- Breitseite ---------- */
  /* i = Seite, T = Zielpunkt */
  feuer(i, T) { if (this.lad[i] > 0) return false; this.lad[i] = this.ladezeit; this.rohre.forEach((z, n) => this.salve.push({ t: n * 0.13 + Math.random() * 0.05, i, z, T: T.clone().add(V3(Math.sin(this.yaw) * z * 0.55, 0, Math.cos(this.yaw) * z * 0.55)) })); return true; }
  get ladezeit() { return this.eigen ? 5 : 7.5 / Math.sqrt(G.schwer); }
  schuesse(dt) {
    for (const q of this.salve) if ((q.t -= dt) <= 0) { const s = q.i ? 1 : -1, o = this.welt(s * (rumpfB(q.z) + 0.75), SD + 0.68, q.z), d = V3(q.T.x - o.x, 0, q.T.z - o.z), l = d.length() || 1, t = l / 47, g = () => (Math.random() + Math.random() - 1) * (this.eigen ? 0.03 : 0.05); d.multiplyScalar(47 / l); d.x += d.z * g(); d.z -= d.x * g(); d.y = (q.T.y - o.y + 4.9 * t * t) / t * (1 + g()); SEGLER.kugel(o, d, this); this.stoss[q.i] = 1; }
    this.salve = this.salve.filter(q => q.t > 0);
  }
}

const SEGLER = {
  L: [], eigen: null, feind: null, kugeln: [], sicht: 'fern', /* Liegeplätze: land = Seite, auf der der Steg liegt (-1 Westen, 1 Osten), kai = Platz auf dem Steg vor der Planke. S.ort merkt sich, welcher gilt */
  LIEG: { hafen: { x: -68.1, z: -32, land: -1, kai: [-75.2, -30.6, -Math.PI / 2], name: 'Nordsteg von Salzhafen' }, insel: { x: 114.1, z: 70, land: 1, kai: [121.2, 71.4, Math.PI / 2], name: 'Steg von Kielwasser' } }, ANKER: { x: 120, z: -90, yaw: 0.9 }, WEIT: 125, zurueckT: 0,
  sag(t) { if (this.sagT > G.t && this.sagT < G.t + 9) return; this.sagT = G.t + 4; UI.meldung(t); },

  baue() {
    this.eigen = new Segler({ name: 'Sturmschwalbe', eigen: true, hp: 120, rohre: [-7, -4.2, 2.3, 4.3], farben: { kiel: 0x3a2c24, rumpf: 0x6e4a30, band: 0xd8b25a, reling: 0x3f6a72, lauf: 0xc9ae80, segel: 0xeadfc6, flagge: 0x2f6f7a } });
    this.feind = new Segler({ name: 'Die Krähe', hp: 100, ph: 2.3, rohre: [-5.6, 2.3, 4.3], farben: { kiel: 0x241c18, rumpf: 0x3a2a22, band: 0x7a1f18, reling: 0x2a201c, lauf: 0x5a4636, segel: 0x8f8678, flagge: 0x141214 } });
    this.L = [this.eigen, this.feind]; W.decks = this.L.slice(); this.eigen.mann = [['buerger', 1.4, -4.9, 2.2], ['krieger2', -1.5, 1.7, -2], ['buerger', -0.4, -10.2, 0.2]].map(([pal, x, z, r]) => { const m = new Mensch(pal, null); W.scene.add(m.root); return { m, x, z, r, y: SD }; });
    /* Zielring auf dem Wasser */ const q = new THREE.RingGeometry(1.5, 2, 30); q.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })); this.ring.visible = false; this.ring.renderOrder = 4; W.scene.add(this.ring); this.neu();
  },
  /* alles auf Anfang: eigenes Schiff am Steg, Gegner vor Anker. Nur rufen, wenn man an der Küste ist */
  neu() { if (!this.eigen) return; P1.steuer = P1.deck = null; for (const k of this.kugeln) W.scene.remove(k.m); this.kugeln = []; this.ring.visible = false; this.heimholen(); this.feindNeu(); },
  /* immer an den Steg, auf dessen Seite der Spieler ist: Sonst säße er auf der Insel fest */
  heimholen() { const S = this.eigen, o = INSEL.seite(P1.pos) ? 'insel' : 'hafen', L = this.LIEG[o]; Object.assign(S, { ort: o, hp: S.hpMax, v: 0, gas: 0, ruder: 0, wend: 0, sx: 0, sz: 0, anl: null, salve: [], sinkt: 0, off: false, fest: 'steg', lad: [0, 0] }); S.setz(L.x, L.z, 0); S.planke(L.land > 0 ? 1 : 0); if (this.feind && this.feind.fest) this.feind.fest = ''; },
  feindNeu() { const F = this.feind, A = this.ANKER; for (const g of F.mann || []) g.weg = true; for (const k of KISTEN.filter(k => F.anBord(k.pos))) kisteWeg(k); if (G.gegner.some(g => g.weg)) aufraeumen(); Object.assign(F, { mann: null, hp: F.hpMax, v: 0, gas: 0, ruder: 0, wend: 0, sx: 0, sz: 0, anl: null, salve: [], sinkt: 0, off: false, fest: '', anker: true, lahm: false, leer: false, tun: 'anker', lad: [0, 3], weg: 0 }); F.g.visible = true; F.planke(-1); F.setz(A.x, A.z, A.yaw); },

  /* ---------- jedes Bild, vor P1.update ---------- */
  update(dt) {
    const S = this.eigen, F = this.feind, p = P1; if (!S) return; if (p.hp <= 0) p.steuer = null; if (!p.steuer) S.gas = S.ruder = 0;
    for (const A of this.L) if (A.anl) this.gleite(A, dt);
    if (S.sinkt) { S.sinkt += dt; S.hub -= dt * 0.7; S.roll += dt * 0.05; S.setz(S.x, S.z, S.yaw, dt); } else if (!S.anl) S.fest ? S.setz(S.x, S.z, S.yaw, dt) : S.fahr(dt); this.feindTu(F, dt); for (const A of this.L) { A.zeig(dt); A.schuesse(dt); } this.fliege(dt);
    p.deck = p.pferd || p.schwimmt ? null : this.L.find(A => A.anBord(p.pos)) || null; if (E.neu.KeyH && (p.deck || INSEL.seite(p.pos))) { E.neu.KeyH = false; UI.meldung('Dein Pferd wartet am Hafen'); }
    for (const a of S.mann) { const q = S.welt(a.x, a.y, a.z), d = q.distanceTo(p.pos); a.m.root.visible = d < 130 && !S.sinkt; a.m.root.position.copy(q); a.m.root.rotation.y = S.yaw + a.r; if (d < 130) a.m.pose(dt, {}); }
    if (S.fest !== 'steg' && !S.sinkt && !S.anl && !p.deck && !p.schwimmt && p.hp > 0 && dist2d(S.x, S.z, p.pos.x, p.pos.z) > 45) { this.heimholen(); WELT.cp = this.kai(); UI.meldung(S.ort === 'insel' ? 'Die Leute von Kielwasser haben die Sturmschwalbe an ihren Steg geholt' : 'Der Hafenmeister hat die Sturmschwalbe zurück an den Steg geholt'); } /* herrenlos */
    /* vertäut am falschen Ufer, etwa nach einem Tod: still herüberholen */ if (S.fest === 'steg' && !p.deck && !p.schwimmt && (S.ort === 'insel') !== INSEL.seite(p.pos)) this.heimholen();
    if (!p.steuer) this.ring.visible = false; if (S.fest === 'steg' && S.hp < S.hpMax) S.hp = Math.min(S.hpMax, S.hp + dt * 12);
  },

  /* ---------- Ruder ---------- */
  /* in der Ich-Sicht einen Schritt weiter hinten, sonst füllt das Rad das Bild */
  get RUDER() { return [0, SD + SH, this.sicht !== 'fern' && P1.sicht === 'ego' ? 10 : 9.35]; },
  ansRuder() { const S = this.eigen, p = P1; if (S.sinkt) return; p.steuer = S; p.duck = p.luft = false; p.vy = 0; p.vel.set(0, 0, 0); p.yaw = S.yaw; p.pitch = -0.16; p.trommelRest(); this.losT = 0; Ton.play('schritt'); if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Knüppel setzt Segel und lenkt. Schau zur Seite und drück Schießen: Breitseite' : 'W setzt Segel, S bremst, A und D lenken, Umschalt volle Fahrt'); if (!TOUCH.an) UI.meldung('Zur Seite schauen und klicken: Breitseite. V wechselt die Sicht'); } },
  /* ersetzt in P1.update das Laufen */
  steuer(p, dt, vor, seit, lauf) {
    const S = p.steuer, q = S.welt(...this.RUDER); if (S.sinkt || dist2d(q.x, q.z, p.pos.x, p.pos.z) > 5) { p.steuer = null; return false; } /* jemand hat den Spieler versetzt */
    p.pos.x = damp(p.pos.x, q.x, 14, dt); p.pos.z = damp(p.pos.z, q.z, 14, dt); p.pos.y = q.y; p.vel.set(0, 0, 0); p.vy = 0; p.luft = p.duck = p.schwimmt = false; p.tempo = 0;
    if (S.fest) { S.gas = S.ruder = 0; if (vor > 0 && !S.anl && !this.feind.anl) { if ((this.losT += dt) > 0.35) this.ab(); } else this.losT = 0; } else if (!S.anl) { S.gas = vor > 0 ? Math.min(1, vor) * (lauf ? 1.45 : 1) : vor < 0 ? -1 : 0; S.ruder = clamp(seit, -1, 1); }
    this.ziele(S); if (E.linksNeu) this.breitseite(S); E.linksNeu = E.links = false; for (const k of ['KeyF', 'KeyG', 'KeyR', 'KeyJ', 'KeyC', 'Space']) E.neu[k] = false; p.schussT = 9; return true;
  },
  /* Wohin zeigt das Fadenkreuz? Ziel auf dem Wasser oder am Gegnerschiff, in Reichweite der Kanonen */
  ziele(S) {
    const c = MAIN.cam, o = c.position, d = c.getWorldDirection(V3()), F = this.feind, r = F.strahl(o, d, 260); let T = r ? o.clone().addScaledVector(d, r.t) : d.y < -0.004 ? o.clone().addScaledVector(d, Math.min(400, (WASSER - o.y) / d.y)) : o.clone().addScaledVector(d, 400); if (!r) T.y = WASSER;
    const v = V3(T.x - S.x, 0, T.z - S.z), l = v.length() || 1, k = clamp(l, 16, 140); if (k !== l) { T = V3(S.x + (v.x / l) * k, WASSER, S.z + (v.z / l) * k); }
    if (TOUCH.an && OPT.hilfe && !F.off && !F.sinkt && dist2d(T.x, T.z, F.x, F.z) < 20) { const t = k / 47; T.set(F.x - Math.sin(F.yaw) * F.v * t, WASSER + 1.8, F.z - Math.cos(F.yaw) * F.v * t); } /* Zielhilfe am Handy */
    const [x, z] = S.lok(T.x, T.z); this.T = T; this.seite = x > 0 ? 1 : 0; this.quer = Math.abs(x) / (Math.hypot(x, z) || 1) > 0.6; const R = this.ring; R.visible = this.quer; R.position.set(T.x, WASSER + 0.25, T.z); R.scale.setScalar(1 + k / 70); R.material.color.set(S.lad[this.seite] > 0 ? 0xd8603a : 0xffe9b8); R.material.opacity = S.lad[this.seite] > 0 ? 0.45 : 0.85;
  },
  breitseite(S) { if (S.fest === 'steg') return this.sag('Nicht am Steg! Erst ablegen'); if (!this.quer) return this.sag('Die Kanonen schießen nur zur Seite'); if (S.fest) return this.sag('Zu nah für die Kanonen'); if (!S.feuer(this.seite, this.T)) { Ton.play('klick'); return; } const F = this.feind; if (F.tun === 'anker' && dist2d(F.x, F.z, this.T.x, this.T.z) < 40) this.wecke(); },
  /* Kamera hinter dem Schiff; true = erledigt */
  kamera(p, cam, dt) {
    if (!p.steuer || this.sicht !== 'fern' || p.hp <= 0) return false; const S = p.steuer, w = G.wackel; G.wackel *= Math.exp(-5 * dt); UI.optik(''); MAIN.vmAn = false; cam.fov = damp(cam.fov, E.rechts ? 34 : 68, 9, dt); cam.updateProjectionMatrix(); cam.rotation.set(p.pitch + rand(-1, 1) * w * 0.02, p.yaw + rand(-1, 1) * w * 0.02, rand(-1, 1) * w * 0.02, 'YXZ');
    const d = cam.getWorldDirection(V3()); cam.position.set(S.x, WASSER + 11.5, S.z).addScaledVector(d, -26 * lerp(OPT.abstand, 1, 0.5)); cam.position.y = Math.max(cam.position.y, WASSER + 1.6, W.hoehe(cam.position.x, cam.position.z) + 1); return true;
  },
  figur(H, leib) { const S = P1.steuer; if (!S) return; leib.updateWorldMatrix(true, false); const w = this.eigen.rad.rotation.z * 0.25; for (const i of [0, 1]) { const a = (i ? Math.PI - 0.15 : 0.15) + w; armLoesen(H, i, leib.worldToLocal(S.welt(Math.cos(a) * 0.46, SD + SH + 1.08 + Math.sin(a) * 0.46, 8.8)), i ? griffDreh.frei : griffDreh.pistole, V3(i ? -0.9 : 0.9, -0.8, 0.3)); } },

  /* ---------- Anlegen, Ablegen, Entern ---------- */
  /* sanft an einen Platz ziehen */
  gleite(A, dt) { const a = A.anl, k = Math.min(1, (a.t += dt) / a.d), s = k * k * (3 - 2 * k), y = Math.min(1, k * 1.6), e = y * y * (3 - 2 * y); A.v = 0; A.wend = 0; A.setz(lerp(a.x0, a.x, s), lerp(a.z0, a.z, s), a.y0 + wrapAngle(a.yaw - a.y0) * e, dt); if (k >= 1) { A.anl = null; a.fn(); } },
  zieh(A, x, z, yaw, d, fn) { A.gas = A.ruder = 0; A.anl = { t: 0, d, x0: A.x, z0: A.z, y0: A.yaw, x, z, yaw, fn }; },
  /* Liegeplatz in Reichweite: 'hafen', 'insel' oder '' */
  amSteg() { const S = this.eigen; for (const k in this.LIEG) { const L = this.LIEG[k]; if (dist2d(S.x, S.z, L.x, L.z) < 25 && (L.x - S.x) * L.land > -2) return k; } return ''; },
  anlegen() {
    const S = this.eigen, k = this.amSteg(), L = this.LIEG[k], y = Math.abs(wrapAngle(S.yaw)) < Math.PI / 2 ? 0 : Math.PI; if (!L) return; if (Math.abs(S.v) > 4.5) return this.sag('Zu schnell zum Anlegen, nimm Fahrt weg'); if (Math.abs(wrapAngle(S.yaw - y)) > 1.05) return this.sag('Leg dich längs an den Steg');
    this.zieh(S, L.x, L.z, y, 3.4, () => { S.fest = 'steg'; S.ort = k; S.yaw = y; S.planke((y ? 1 : 0) ^ (L.land > 0 ? 1 : 0)); P1.steuer = null; Ton.play('bau'); UI.meldung(k === 'insel' ? 'Angelegt. Die Leute von Kielwasser flicken den Rumpf' : 'Angelegt. Die Werft flickt den Rumpf'); WELT.cp = this.kai(); Mission.speichern(false); });
  },
  /* Platz auf dem Steg vor der Planke */
  kai() { const [x, z, yaw] = this.LIEG[this.eigen.ort].kai; return { x, z, yaw }; },
  ab() {
    const S = this.eigen, F = this.feind, war = S.fest; if (!war) return; const c = Math.cos(S.yaw), s = Math.sin(S.yaw); S.fest = ''; S.planke(-1); Ton.play('bau'); WELT.cp = this.kai();
    if (war === 'steg') { S.sx = -1.5 * this.LIEG[S.ort].land; UI.gross('Leinen los', S.ort === 'insel' ? 'Salzhafen liegt im Westen' : this.unterwegs ? 'Kurs aufs offene Meer' : 'Das Meer liegt im Osten'); this.unterwegs = true; return; }
    const [lx] = S.lok(F.x, F.z), q = lx > 0 ? -1 : 1; S.sx = c * q * 1.6; S.sz = -s * q * 1.6; F.fest = ''; F.planke(-1); if (F.leer) { this.sinke(F); UI.meldung('Die Krähe läuft voll und sinkt'); }
  },
  kannEntern() { const S = this.eigen, F = this.feind; return F.lahm && !F.sinkt && !F.off && !F.fest && !F.anl && dist2d(S.x, S.z, F.x, F.z) < 34; }, /* Bug an Heck liegen die Mitten fast 30 m auseinander */
  entern() {
    const S = this.eigen, F = this.feind; if (Math.abs(S.v) > 5) return this.sag('Zu schnell, nimm Fahrt weg'); S.v = 0; const [lx] = S.lok(F.x, F.z), q = lx > 0 ? 1 : 0, gleich = Math.abs(wrapAngle(F.yaw - S.yaw)) < Math.PI / 2, d = (q ? 1 : -1) * (2 * SB + 0.75), c = Math.cos(S.yaw), s = Math.sin(S.yaw);
    S.fest = 'prise'; this.zieh(F, S.x + c * d, S.z - s * d, gleich ? S.yaw : S.yaw + Math.PI, 2.8, () => { F.fest = 'prise'; S.planke(q); F.planke(-1, gleich ? 1 - q : q); P1.steuer = null; Ton.play('bau'); UI.gross('Entern!', 'Über die Planke auf das andere Schiff'); this.los_(); });
  },
  loslassen() { const S = P1.steuer; P1.steuer = null; if (S) S.gas = S.ruder = 0; },
  /* Taste E am Ruder */
  hinweis() {
    const S = this.eigen; if (S.anl || this.feind.anl) return null; if (!S.fest && this.kannEntern()) return { d: 0, text: this.feind.name + ' entern', dauer: 0, fn: () => this.entern() }; if (!S.fest && this.amSteg()) return { d: 0, text: 'Anlegen', dauer: 0, fn: () => this.anlegen() }; return { d: 0, text: 'Ruder loslassen', still: true /* am Handy reicht der Hufeisen-Knopf */, dauer: 0, fn: () => this.loslassen() };
  },
  aktion(add) {
    const p = P1, S = this.eigen, F = this.feind; if (!S || p.pferd) return;
    if (p.schwimmt) { for (const A of this.L) if (!A.off && !A.sinkt && (A === S || A.lahm || A.tun === 'hafen') && !A.fern(p.pos.x, p.pos.z, 0)) { const [x, z] = A.lok(p.pos.x, p.pos.z); if (Math.abs(z) < SL + 1.5 && Math.abs(x) < rumpfB(z) + 2.2) add(p.pos, 1, 'An Bord klettern', () => this.klettere(A), 0.6); } return; }
    if (p.deck === S && !S.sinkt) add(S.welt(0, SD + SH, 8.9), 1.7, 'Ans Ruder', () => this.ansRuder());
    if (p.deck === F && !F.leer) add(F.welt(0, SD + SH, 11), 1.9, 'Truhe der Krähe öffnen', () => { if (F.mann && F.mann.some(g => !g.tot)) return UI.meldung('Erst die Mannschaft besiegen'); this.beute(); }, 0.8);
  },
  klettere(A) { const [x] = A.lok(P1.pos.x, P1.pos.z), q = A.welt(x > 0 ? 2.4 : -2.4, SD + 0.05, 0); P1.schwimmt = P1.getaucht = false; P1.pos.copy(q); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = false; Ton.play('schritt'); },
  beute() { const F = this.feind, n = 90 + Math.floor(rand(0, 40)); F.leer = true; P1.geld += n; P1.gib('pulver', 3); P1.gib('metall', 3); P1.gib('stoff', 2); P1.stat.prise = (P1.stat.prise || 0) + 1; Ton.play('geld'); UI.meldung(`+${n} $, 3 Schwarzpulver, 3 Altmetall, 2 Stoff`); UI.dialog([['Du', 'Der Kahn nimmt Wasser. Zurück auf die Sturmschwalbe und Leinen los.']]); },

  /* ---------- Kugeln und Treffer ---------- */
  kugel(o, v, von) {
    if (!this.kg) this.kg = new THREE.SphereGeometry(0.17, 10, 8); const m = new THREE.Mesh(this.kg, this.km || (this.km = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.6, metalness: 0.4 }))); m.position.copy(o); W.scene.add(m); this.kugeln.push({ p: o.clone(), v, von, t: 0, m }); const d = v.clone().normalize();
    FX.muendung(o, d, 2.6); for (let i = 0; i < 9; i++) FX.p(o, d.clone().multiplyScalar(rand(2, 11)).add(V3(rand(-1, 1), rand(0, 1.2), rand(-1, 1))), 0xd8d4cc, rand(0.5, 1), rand(1.4, 2.8), { w: 1.1, a: 0.42, z: 2.2 }); Ton.play('kanone', o); if (P1.deck === von) G.wackel = Math.max(G.wackel, 0.14);
  },
  fliege(dt) {
    for (const k of this.kugeln) {
      k.t += dt; const weg = () => { k.weg = true; W.scene.remove(k.m); }; if (k.t > 8) { weg(); continue; } k.v.y -= 9.8 * dt; const l = k.v.length() * dt, d = k.v.clone().normalize(); let S = null, r = null; for (const A of this.L) if (A !== k.von && !A.sinkt) { const q = A.strahl(k.p, d, l); if (q && (!r || q.t < r.t)) { r = q; S = A; } }
      if (r) { k.p.addScaledVector(d, r.t); weg(); this.treffer(S, k.p, d, k.von); continue; } const D = W.decks; W.decks = []; const w = k.p.y > WASSER ? W.strahl(k.p, d, l) : { n: null }; W.decks = D; const neu = k.p.clone().addScaledVector(d, l);
      if (neu.y < WASSER && !(w.n && k.p.y + d.y * w.t > WASSER)) { const q = k.p.clone().addScaledVector(d, clamp((k.p.y - WASSER) / Math.max(0.01, k.p.y - neu.y), 0, 1) * l); q.y = WASSER; weg(); this.fontaene(q); continue; }
      if (w.n) { const q = k.p.clone().addScaledVector(d, w.t); weg(); FX.staub(q, w.n, 16, 0xb09a78, 2.2); Ton.play('einschlag', q); if (q.distanceTo(P1.pos) < 3 && !k.von.eigen) P1.schaden(20 * G.schwer, q); continue; } k.p.copy(neu); k.m.position.copy(neu);
    } this.kugeln = this.kugeln.filter(k => !k.weg);
  },
  fontaene(q) { for (let i = 0; i < 22; i++) FX.p(q, V3(rand(-1.4, 1.4), rand(3, 11), rand(-1.4, 1.4)), 0xe6f2f0, rand(0.25, 0.6), rand(0.7, 1.5), { w: 0.8, a: 0.6, g: 11, z: 0.5 }); Ton.play('platsch', q); if (q.distanceTo(P1.pos) < 12) G.wackel = Math.max(G.wackel, 0.12); },
  treffer(S, q, d, von) {
    for (let i = 0; i < 3; i++) FX.splitter(q, d.clone().negate(), 0x8a6238); for (let i = 0; i < 12; i++) FX.p(q, V3(rand(-5, 5), rand(1, 7), rand(-5, 5)), 0x6a4a2c, rand(0.08, 0.2), rand(0.7, 1.4), { g: 11, a: 1, z: 0.4 }); FX.staub(q, V3(0, 1, 0), 7, 0x8a7a68, 1.6); Ton.play('crash', q); if (S.sinkt) return;
    if (S.schonT > G.t && S.schonT < G.t + 4) return; for (const g of G.gegner) if (!g.tot && g.deck === S && g.pos.distanceTo(q) < 2.6) g.schaden(140, d, { laut: true, knall: true }); S.hp -= von.eigen ? 8 : 5 * G.schwer;
    if (S.eigen) { if (P1.deck === S) { G.wackel = Math.max(G.wackel, 0.45); UI.richtung(Math.atan2(-(von.x - P1.pos.x), -(von.z - P1.pos.z))); if (P1.pos.distanceTo(q) < 2.6) P1.schaden(14 * G.schwer, q); } if (S.hp < S.hpMax * 0.3 && !(this.warnT > G.t)) { this.warnT = G.t + 25; UI.meldung('Der Rumpf hält nicht mehr lange! Zurück an den Steg'); } if (S.hp <= 0) this.untergang(); return; }
    UI.treffer(false, S.hp <= 0); if (S.tun === 'anker') this.wecke(); if (!S.lahm && S.hp <= S.hpMax * 0.32) { S.hp = Math.max(S.hp, 24); S.schonT = G.t + 3; /* der Rest derselben Breitseite versenkt sie nicht */ S.lahm = true; S.tun = 'lahm'; UI.gross('Mast und Ruder getroffen', 'Fahr nah heran und entere die Krähe'); } else if (S.hp <= 0 && !S.fest && !S.anl) { this.sinke(S); P1.geld += 30; UI.gross('Versenkt', 'Die Truhe ist mit untergegangen. Treibgut: +30 $'); } else S.hp = Math.max(S.hp, 1);
  },
  sinke(S) { S.sinkt = 0.01; S.gas = 0; S.fest = ''; S.lahm = true; Ton.play('bumm', S.g.position); for (const g of S.mann || []) if (!g.tot) g.schaden(9999, V3(1, 0, 0), { leise: true }); },
  /* das eigene Schiff geht unter: Abblende, man kommt am Steg wieder zu sich */
  untergang() {
    const S = this.eigen; if (S.sinkt) return; S.hp = 0; S.sinkt = 0.01; P1.steuer = null; Ton.play('bumm', S.g.position); UI.gross('Die Sturmschwalbe sinkt', 'Fischer ziehen dich aus dem Wasser'); UI.blende(() => {
      if (P1.hp <= 0 || G.modus === 'menu' || WELT.ort !== 'kueste') return; const n = Math.min(25, P1.geld); P1.geld -= n; this.heimholen(); this.feindNeu(); this.anLand(); UI.meldung(n ? `Bergung und Werft: -${n} $` : 'Die Werft hat das Schiff geborgen'); Mission.speichern(false); });
  },
  anLand() { const k = this.kai(), p = P1; p.schwimmt = p.getaucht = p.luft = false; p.leiter = p.griff = p.steuer = null; p.vel.set(0, 0, 0); p.vy = 0; p.pos.set(k.x, W.boden(k.x, k.z, KUEH + 0.5), k.z); p.yaw = k.yaw; p.pitch = 0; WELT.cp = k; },

  /* ---------- Gegnerschiff ---------- */
  wecke() { const F = this.feind; if (F.tun !== 'anker' || F.sinkt) return; F.tun = 'jagd'; F.anker = false; F.lad = [3, 3]; Ton.play('glocke', F.g.position); UI.gross(F.name, 'Sie hissen die schwarze Flagge und greifen an'); },
  kampf() { const F = this.feind; return !!F && F.tun === 'jagd' && !F.sinkt && !F.off; },
  /* nach einem Tod: die Krähe liegt wieder vor Anker, das eigene Schiff am Steg */
  tod() { const S = this.eigen; if (!S) return; const see = S.fest !== 'steg'; this.neu(); if (see) WELT.cp = this.kai(); },
  /* fünf Mann, erst in der Nähe gebaut */
  mannschaft(F) { F.mann = [['revolver', -1.8, -8.2], ['gewehr', 1.2, -3.9], ['flinte', -1.1, 1.6], ['revolver', 1.3, 3.1], ['gewehr', 0.9, 7.6]].map(([t, x, z]) => { const y = z > SHZ ? SD + SH : SD, q = F.welt(x, y, z), g = new Gegner(t, q.x, q.z, { y: q.y + 0.3, gruppe: 'kraehe', ...kraehenLook(x * 10 + z * 3) }); g.deck = F; g.yaw = F.yaw + (x > 0 ? -1.57 : 1.57); return g; }); },
  /* Gegner an Bord stehen auf ihrem Posten, bis geentert wird oder der Spieler nah an das lahme Schiff kommt; true = nichts weiter zu tun */
  mann(g, dt) { const F = g.deck; if (F.wach_ || F.sinkt) return false; if (F.lahm && g.pos.distanceTo(P1.pos) < 38) { this.los_(); return false; } g.zust = 'wache'; g.wach = 0; g.ruf = 0; g.sieht = false; g.v.set(0, 0, 0); g.pos.y = W.boden(g.pos.x, g.pos.z, g.pos.y); g.pose(dt, 0, 0); return true; },
  los_() { const F = this.feind; if (F.wach_) return; F.wach_ = true; for (const g of F.mann || []) if (!g.tot) { g.dauer = true; g.alarm(P1.pos, false); } },
  feindTu(F, dt) {
    if (F.tun === 'hafen') { F.v = 0; return F.setz(F.x, F.z, F.yaw, dt); } /* liegt für die Hafengeschichte am Südsteg */ const S = this.eigen, d = dist2d(F.x, F.z, S.x, S.z), A = this.ANKER, pd = dist2d(F.x, F.z, P1.pos.x, P1.pos.z);
    if (F.off) { F.gas = 0; if ((F.weg += dt) > 240 && pd > 190) this.feindNeu(); return; }
    if (F.sinkt) { F.sinkt += dt; F.hub -= dt * (0.15 + F.sinkt * 0.05); F.roll += dt * 0.035; F.nick -= dt * 0.012; F.setz(F.x, F.z, F.yaw, dt); if (Math.random() < dt * 9) FX.staub(V3(F.x + rand(-5, 5), WASSER + 0.1, F.z + rand(-5, 5)), V3(0, 1, 0), 3, 0xdceae8, 1.4); if (F.sinkt > 13) { F.off = true; F.weg = 0; F.g.visible = false; for (const g of F.mann || []) g.weg = true; for (const k of KISTEN.filter(k => dist2d(k.pos.x, k.pos.z, F.x, F.z) < SL + 1 && k.pos.y < SD)) kisteWeg(k); F.mann = null; } return; }
    if (F.mann && !F.fest && !F.lahm && F.mann.every(g => g.weg)) F.mann = null; if (!F.mann && pd < 185) { F.wach_ = false; this.mannschaft(F); } if (F.anl) return; if (F.fest) { F.v = 0; return F.setz(F.x, F.z, F.yaw, dt); } F.gas = F.ruder = 0; const auf = !S.fest && !S.sinkt && P1.deck === S;
    if (F.lahm) { if (pd > 260) return this.feindNeu(); return F.fahr(dt); }
    if (F.tun === 'anker') { if (auf && d < this.WEIT) this.wecke(); F.v = 0; return F.setz(F.x, F.z, F.yaw, dt); }
    let w; if (F.tun === 'jagd' && (d > 290 || S.fest || S.sinkt)) { F.tun = 'heim'; if (!S.sinkt) UI.meldung('Die Krähe dreht ab'); } if (F.tun === 'heim' && auf && d < this.WEIT * 0.8) F.tun = 'jagd';
    /* Kurs auf ein Ziel, um die Insel herum */ const um = T => { const [x, z] = INSEL.umweg(F.x, F.z, T.x, T.z); return Math.atan2(-(x - F.x), -(z - F.z)); }, zu = um(S);
    if (F.tun === 'heim') { const l = dist2d(F.x, F.z, A.x, A.z); F.hp = Math.min(F.hpMax, F.hp + dt * 2); if (l < 8) { F.tun = 'anker'; F.anker = true; F.v = 0; return; } w = um(A); F.gas = l < 30 ? 0.5 : 1; }
    else { /* herankommen, dann quer legen und im Bogen um den Gegner fahren */ if ((F.seiteT = (F.seiteT || 0) - dt) < 0) { F.seiteT = 9; F.um = wrapAngle(F.yaw - zu) > 0 ? 1 : -1; } w = d > 85 ? zu : zu + F.um * lerp(1.95, 1.15, smooth(32, 75, d)); F.gas = d > 85 ? 1.3 : d < 32 ? 1.1 : 0.85; this.schiesst(F, S, d); }
    /* Land und Rand der Karte voraus: aufs offene Meer zurück */ const vx = F.x - Math.sin(F.yaw) * 34, vz = F.z - Math.cos(F.yaw) * 34; if (Math.hypot(vx, vz) > 325 || W.hoehe(vx, vz) > WASSER - 3 || vx < -30) w = um(F.tun === 'jagd' && INSEL.d(vx, vz) > -12 ? S : A); F.ruder = clamp(-wrapAngle(w - F.yaw) * 1.8, -1, 1); F.fahr(dt);
  },
  schiesst(F, S, d) { if (d > 112 || P1.hp <= 0) return; const [x, z] = F.lok(S.x, S.z), i = x > 0 ? 1 : 0; if (F.lad[i] > 0 || Math.abs(x) / (Math.hypot(x, z) || 1) < 0.72) return; const t = d / 47, s = (2.5 + d * 0.075) / Math.sqrt(G.schwer), e = () => (Math.random() + Math.random() - 1) * s; F.feuer(i, V3(S.x - Math.sin(S.yaw) * S.v * t + e(), WASSER + 1.7, S.z - Math.cos(S.yaw) * S.v * t + e())); },

  /* ---------- Grenze im Wasser ---------- */
  /* darf dieser Punkt jenseits der Strömung sein? Schwimmer bleiben in der Nähe ihres Schiffs */
  halte(p) { const S = this.eigen; if (!S || p !== P1.pos) return false; if (P1.deck || P1.steuer || INSEL.nah(p)) return true; for (const A of this.L) if (!A.off) { const d = dist2d(p.x, p.z, A.x, A.z); if (d < 48) { if (d > 44 && p.x > -22) { p.x = A.x + ((p.x - A.x) / d) * 44; p.z = A.z + ((p.z - A.z) / d) * 44; } return true; } } return false; },

  /* ---------- Spielstand ---------- */
  /* [x, z, yaw, hp], wenn der Spieler auf See ist */
  speicher() { const S = this.eigen; return S && !S.sinkt && S.fest !== 'steg' && (P1.deck || (P1.schwimmt && P1.pos.x > -22)) ? [S.x, S.z, S.yaw, S.hp] : undefined; },
  laden(a) { const S = this.eigen; if (!S || !a) return; const r = S.pruef(a[0], a[1], a[2]); if (r.flach || r.dx || r.dz) return; S.fest = ''; S.planke(-1); S.setz(a[0], a[1], a[2]); S.hp = clamp(a[3], 20, S.hpMax); const p = P1; p.pos.copy(S.welt(0, SD + SH + 0.05, 10.2)); p.yaw = S.yaw; p.deck = S; WELT.cp = this.kai(); },

  /* ---------- Anzeige ---------- */
  text() {
    const S = this.eigen, F = this.feind; if (!S || (!P1.deck && !P1.steuer)) return ''; if (F.fest) return F.leer ? 'Zurück auf die Sturmschwalbe, ans Ruder und Leinen los' : F.mann && F.mann.some(g => !g.tot) ? 'Besiege die Mannschaft der Krähe' : 'Öffne die Truhe auf dem Achterdeck der Krähe'; if (F.lahm && !F.sinkt && !F.off) return 'Fahr längsseits an die Krähe und entere sie'; if (this.kampf()) return 'Breitseite! Dreh der Krähe die Seite zu, die geladen ist';
    return S.fest === 'steg' ? 'An Bord der Sturmschwalbe: Geh ans Ruder auf dem Achterdeck und setz Segel' : 'Auf See. Anlegen kannst du am Nordsteg von Salzhafen und in der Bucht der Insel im Osten';
  },
  ziel() { const S = this.eigen, F = this.feind; if (!S || !P1.deck) return null; if (F.fest && !F.leer && !(F.mann && F.mann.some(g => !g.tot))) return F.welt(0, SD + SH, 11.5); if (F.fest && F.leer) return S.welt(0, SD + SH, 8.9); if (S.fest === 'steg') return P1.steuer ? null : S.welt(0, SD + SH, 8.9); return F.lahm && !F.sinkt && !F.off && !F.fest ? F.g.position : null; },
  punkte(P, s) { const S = this.eigen; if (!S) return; P(S, '#5fd0c8', s * 1.2); const F = this.feind; if (!F.off && !F.sinkt) P(F, F.tun === 'anker' ? '#8a8078' : '#e2492e', s * 1.2); },
  /* Magazinanzeige unten rechts: geladene Kanonen der Seite, zu der man schaut */
  rohr() { const S = this.eigen, l = S.lad[this.seite || 0]; return [l > 0 ? Math.ceil(l) + ' s' : String(S.rohre.length), `Kanonen ${this.seite ? 'Steuerbord' : 'Backbord'}${l > 0 ? ', laden' : ''}`]; },
  balken(g, b) {
    const S = this.eigen, F = this.feind; if (!S || (!P1.steuer && P1.deck !== S) || S.fest === 'steg') return; const mx = b / 2, w = Math.min(150, b * 0.16), kb = b < 760 ? 24 : 40, leiste = (x, y, br, k, c) => { g.fillStyle = 'rgba(20,12,8,.7)'; g.fillRect(x, y, br, 9); g.fillStyle = c; g.fillRect(x + 1.5, y + 1.5, (br - 3) * clamp(k, 0, 1), 6); };
    leiste(mx - w / 2, 62, w, S.hp / S.hpMax, S.hp < S.hpMax * 0.3 ? '#e2492e' : '#5fd0c8'); for (const i of [0, 1]) leiste(i ? mx + w / 2 + 6 : mx - w / 2 - 6 - kb, 62, kb, 1 - S.lad[i] / S.ladezeit, S.lad[i] > 0 ? '#c98a3a' : '#fff3d6');
    if (F.tun !== 'anker' && !F.off && !F.sinkt && dist2d(F.x, F.z, S.x, S.z) < 300) { const q = Math.min(360, b * 0.3); g.fillStyle = '#f6e7c4'; g.fillText(F.name, mx, 90); leiste(mx - q / 2, 96, q, F.hp / F.hpMax, '#b3261a'); }
  }
};
