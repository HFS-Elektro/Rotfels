'use strict';
/* Floß und Kajak: Treibholz sammeln, im Handwerk bauen, am Ufer zu Wasser lassen, paddeln.
   Gebaut ist gebaut (P1.up.floss, P1.up.kajak); das Boot selbst wird nicht gespeichert, man lässt es am nächsten Ufer neu ins Wasser.
   BOOT.akt ist das Boot im Wasser, P1.boot ist gesetzt, solange der Spieler darauf sitzt oder steht. Boote blicken nach -Z. */
const BOOT = {
  ART: {
    floss: { v: 4.4, vs: 6, lenk: 1, l: 1.8, b: 1.2, deck: 0.22, auge: 1.64, auf: 'Aufs Floß steigen', lass: 'Floß zu Wasser lassen' },
    kajak: { v: 6.4, vs: 9.2, lenk: 1.5, l: 1.9, b: 0.4, deck: -0.1, auge: 1.02, auf: 'Ins Kajak steigen', lass: 'Kajak zu Wasser lassen' }
  },
  akt: null, holz: [], TIEF: WASSER - 0.35,
  hat: () => (P1.up.kajak ? 'kajak' : P1.up.floss ? 'floss' : null),

  /* ---------- Treibholz am Ufer ---------- */
  baue(scene) {
    const r = seeded(515), L = this.holz, platz = (x, z) => { const y = W.hoehe(x, z); if (Math.hypot(x, z) < 330 && y < 0.5 && y > -0.95 && W.normale(x, z).y > 0.86 && !W.schieben(V3(x, y, z), 0.5) && L.every(k => dist2d(k.x, k.z, x, z) > 7)) { L.push({ x, y, z, r: r() * 6.28, s: 0.8 + r() * 0.5, da: true, t: 0 }); return true; } };
    for (let i = 0; i < 52; i++) { const x = -310 + (i / 51) * 600 + (r() - 0.5) * 8, s = i % 2 ? 1 : -1; for (let q = 9; q < 24; q += 0.7) if (W.hoehe(x, flussZ(x) + s * q) > -0.85) { platz(x, flussZ(x) + s * q); break; } }
    for (let i = 0; i < 12; i++) { const p = SEE.ufer(i * 0.52 + r() * 0.3, 0.2); platz(p.x, p.z); }
    const b = new Batch(); b.add(new THREE.CylinderGeometry(0.1, 0.13, 1.7, 9), 0xb09a7c, 0, 0.09, 0, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.035, 0.055, 0.6, 6), 0xa08a6c, 0.3, 0.2, 0.16, 0.8, 0, 0.4).add(new THREE.CylinderGeometry(0.07, 0.09, 1.2, 8), 0x9c8668, -0.15, 0.07, 0.24, 0, 0.3, Math.PI / 2);
    this.hm = new THREE.InstancedMesh(b.geometry(), M.wood, L.length); this.hm.castShadow = this.hm.receiveShadow = true; this.hm.frustumCulled = false; scene.add(this.hm); L.forEach((_, i) => this.holzStell(i));
  },
  holzStell(i) { const k = this.holz[i], o = new THREE.Object3D(); o.position.set(k.x, k.y, k.z); o.rotation.y = k.r; o.scale.setScalar(k.da ? k.s : 0); o.updateMatrix(); this.hm.setMatrixAt(i, o.matrix); this.hm.instanceMatrix.needsUpdate = true; },

  /* ---------- Modelle ---------- */
  modell(art) {
    const g = new THREE.Group(), b = new Batch(), r = seeded(art.length * 7);
    if (art === 'floss') {
      for (let i = 0; i < 7; i++) { const l = 3.7 + r() * 0.5; b.add(new THREE.CylinderGeometry(0.17, 0.2, l, 11), [0x94785a, 0x86694c, 0xa08462][i % 3], (i - 3) * 0.375, 0, (r() - 0.5) * 0.25, Math.PI / 2, 0, 0); for (const z of [-1.35, 1.35]) b.add(new THREE.TorusGeometry(0.215, 0.022, 5, 12), 0xcbb48a, (i - 3) * 0.375, 0, z); }
      for (const z of [-1.35, 1.35]) b.add(new THREE.CylinderGeometry(0.06, 0.07, 2.75, 8), 0x7a5e42, 0, 0.2, z, 0, 0, Math.PI / 2); b.add(new THREE.BoxGeometry(0.55, 0.36, 0.42), 0x8d6a45, 0.85, 0.36, 1.0, 0, 0.3, 0).add(new THREE.TorusGeometry(0.17, 0.045, 6, 16), 0xcbb48a, -0.85, 0.25, 1.0, Math.PI / 2);
      g.add(b.mesh(M.wood));
    } else {
      const c = 0xb98d58; b.add(loft([[0, 0.24, 2.25, 0.02, 0.03], [0, 0.12, 1.85, 0.12, 0.11], [0, 0.05, 1.1, 0.29, 0.17], [0, 0.04, 0, 0.35, 0.19], [0, 0.05, -1.1, 0.29, 0.17], [0, 0.12, -1.85, 0.12, 0.11], [0, 0.26, -2.25, 0.02, 0.03]], 18), c).add(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 22), 0x2a1a10, 0, 0.215, 0.08, 0, 0, 0, 1, 1, 1.5).add(new THREE.TorusGeometry(0.27, 0.028, 7, 26), 0x6a4226, 0, 0.235, 0.08, Math.PI / 2, 0, 0, 1, 1.5, 1);
      /* bemalte Bänder */ for (const [z, a, h, f] of [[1.45, 0.215, 0.145, 0x9a2f22], [1.3, 0.25, 0.158, 0xe6d6b0], [-1.45, 0.215, 0.145, 0x9a2f22], [-1.3, 0.25, 0.158, 0xe6d6b0]]) b.add(new THREE.TorusGeometry(1, 0.05, 5, 26), f, 0, 0.09, z, 0, 0, 0, a, h, 0.8);
      g.add(b.mesh(M.fell));
    }
    g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g;
  },
  /* Doppelpaddel längs X, Hände greifen bei ±0,27 */
  paddel() { const b = new Batch(); b.add(new THREE.CylinderGeometry(0.017, 0.017, 1.9, 9), 0x9a744a, 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(1, 12, 8), 0xb88a56, s * 1.08, 0, 0, 0, 0, 0, 0.24, 0.085, 0.014).add(new THREE.CylinderGeometry(0.019, 0.019, 0.05, 9), 0x9a2f22, s * 0.72, 0, 0, 0, 0, Math.PI / 2); return b.mesh(M.fell); },
  dreh(ph) { const a = ph * Math.PI * 2; return QT().setFromEuler(new THREE.Euler(0, Math.cos(a) * 0.42, Math.sin(a) * 0.55, 'YXZ')); },
  /* Handdrehung um den quer liegenden Schaft: Handrücken nach oben */
  hand(i, q) { const H = this._h || (this._h = [QT().setFromAxisAngle(V3(0, 0, 1), Math.PI / 2).multiply(griffDreh.pistole), QT().setFromAxisAngle(V3(0, 0, 1), -Math.PI / 2).multiply(spiegelQ(griffDreh.pistole))]); return q.clone().multiply(H[i]); },
  /* Ego-Sicht */
  arme(EA, A, an) {
    if (!this.pv) { this.pv = this.paddel(); this.pv.traverse(m => (m.frustumCulled = false)); MAIN.vmScene.add(this.pv); } this.pv.visible = an; if (!an) return;
    const q = this.dreh(P1.boot.ph), c = V3(0, -0.15 - (1 - P1.paddelt) * 0.5, -0.6); this.pv.position.copy(c); this.pv.quaternion.copy(q); for (const i of [0, 1]) { const s = i ? -1 : 1; EA.setze(i, A[i].o.position, V3(s * 0.2, 0, 0).applyQuaternion(q).add(c), this.hand(i, q), V3(s * 0.9, -0.7, 0.3)); }
  },
  /* Schulterblick: wird aus Mensch.folge gerufen, Maße im Körper der Figur */
  figur(H, leib, ph, sitz) {
    if (!this.pf) this.pf = this.paddel(); if (this.pf.parent !== leib) leib.add(this.pf); const q = this.dreh(ph), c = V3(0, sitz ? 1.2 : 1.12, -0.42); this.pf.visible = true; this.pf.position.copy(c); this.pf.quaternion.copy(q); for (const i of [0, 1]) { const s = i ? -1 : 1; armLoesen(H, i, V3(s * 0.27, 0, 0).applyQuaternion(q).add(c), this.hand(i, q), V3(s * 0.8, -1, 0.3)); }
  },

  /* ---------- Fahren ---------- */
  /* höchster Grund unter dem Rumpf; fahrbar, solange er unter TIEF bleibt */
  grund(A, x, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); let h = -99; for (const [q, l] of [[0, 0], [0, A.l], [0, -A.l], [A.b, A.l * 0.6], [-A.b, A.l * 0.6], [A.b, -A.l * 0.6], [-A.b, -A.l * 0.6]]) h = Math.max(h, W.hoehe(x + c * q - s * l, z - s * q - c * l)); return h; },
  fahr(p, dt, vor, seit, lauf) {
    const b = p.boot, A = this.ART[b.art]; if (dist2d(p.pos.x, p.pos.z, b.pos.x, b.pos.z) > 6) { p.boot = null; return false; } /* jemand hat den Spieler versetzt */
    const ziel = vor > 0 ? (lauf ? A.vs : A.v) * Math.min(1, vor) : vor < 0 ? -1.8 : 0; b.v = damp(b.v, ziel, ziel ? 1.3 : 0.7, dt);
    const g0 = this.grund(A, b.pos.x, b.pos.z, b.yaw), ok = (x, z, w) => { const g = this.grund(A, x, z, w); return g < this.TIEF || g < g0; }, w = b.yaw - seit * A.lenk * (0.55 + 0.45 * Math.min(1, Math.abs(b.v) / 3)) * dt; 
    /* am Ufer: dreht weiter und rutscht dabei ins tiefere Wasser */ const rutsch = () => { const n = W.normale(b.pos.x, b.pos.z), l = Math.hypot(n.x, n.z) || 1, x = b.pos.x + (n.x / l) * 1.6 * dt, z = b.pos.z + (n.z / l) * 1.6 * dt; if (!W.schieben(V3(x, WASSER - 0.4, z), 0.8, 1.4) && W.hoehe(x, z) < this.TIEF) { b.pos.x = x; b.pos.z = z; } };
    if (seit) { const frei = ok(b.pos.x, b.pos.z, w); if (!frei) rutsch(); const m = frei ? w : b.yaw + (w - b.yaw) * 0.5; p.yaw += m - b.yaw; b.yaw = m; }
    const dx = -Math.sin(b.yaw) * b.v * dt, dz = -Math.cos(b.yaw) * b.v * dt, q = V3(b.pos.x + dx, WASSER - 0.4, b.pos.z + dz); if (W.schieben(q, 0.8, 1.4)) b.v *= Math.exp(-3 * dt);
    if (Math.hypot(q.x, q.z) < 345 && ok(q.x, q.z, b.yaw)) { b.pos.x = q.x; b.pos.z = q.z; } else { if (Math.abs(b.v) > 2.5) Ton.play('bau'); b.v *= Math.exp(-7 * dt); if (ok(b.pos.x + dx, b.pos.z, b.yaw)) b.pos.x += dx * 0.6; else if (ok(b.pos.x, b.pos.z + dz, b.yaw)) b.pos.z += dz * 0.6; else if (vor) rutsch(); }
    const zug = !!(vor || seit); if (zug) { const v = b.ph; b.ph += dt * (lauf ? 0.95 : 0.62); if (Math.floor(b.ph * 2 + 0.5) !== Math.floor(v * 2 + 0.5)) { const s = Math.sin(b.ph * 6.283) > 0 ? -1 : 1, c = Math.cos(b.yaw), n = Math.sin(b.yaw); Ton.play('zug'); FX.staub(V3(b.pos.x + c * s * 1.1 - n * 0.4, WASSER + 0.04, b.pos.z - n * s * 1.1 - c * 0.4), V3(0, 1, 0), 4, 0xdceae8, 0.5); if (lauf) laerm(b.pos, 9); } }
    if (Math.abs(b.v) > 2.5 && Math.random() < dt * 9) FX.staub(V3(b.pos.x + Math.sin(b.yaw) * A.l, WASSER + 0.03, b.pos.z + Math.cos(b.yaw) * A.l), V3(0, 1, 0), 1, 0xdceae8, 0.45);
    p.paddelt = damp(p.paddelt || 0, zug && !E.rechts && p.schussT > 1 && p.ladenT <= 0 && p.hieb <= 0 && p.heilT <= 0 ? 1 : 0, 11, dt);
    p.pos.set(b.pos.x, WASSER + A.deck, b.pos.z); p.vel.set(0, 0, 0); p.vy = 0; p.luft = p.schwimmt = p.duck = false; p.tempo = Math.abs(b.v); if (E.neu.KeyE && !G.aktion) { E.neu.KeyE = false; this.aus(); } return true;
  },
  /* Stelle zum Aussteigen: nächster Punkt, an dem man stehen kann */
  land() { const b = this.akt; for (let r = 1.8; r < 6.5; r += 0.5) for (let i = 0; i < 14; i++) { const w = P1.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45, x = b.pos.x - Math.sin(w) * r, z = b.pos.z - Math.cos(w) * r, y = W.hoehe(x, z); if (y > WASSER - 0.45 && y < WASSER + 2.2 && W.normale(x, z).y > 0.75 && !W.schieben(V3(x, y, z), 0.35)) return V3(x, y, z); } return null; },
  aus() {
    const b = P1.boot, l = this.land(); if (!b) return; P1.boot = null; P1.paddelt = 0; b.v = 0; if (l) { P1.pos.copy(l); Ton.play('schritt'); return; }
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), d = this.ART[b.art].b + 0.9; P1.pos.set(b.pos.x + c * d, Math.max(SEE.HOCH, W.hoehe(b.pos.x + c * d, b.pos.z - s * d)), b.pos.z - s * d); SEE.platsch(P1.pos, 0.8);
  },
  /* freies Wasser beim Spieler, zuerst in Blickrichtung */
  wasser(art) { const A = this.ART[art], p = P1.pos; for (const r of [2.6, 4, 5.5, 7]) for (let i = 0; i < 12; i++) { const w = P1.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.52, x = p.x - Math.sin(w) * r, z = p.z - Math.cos(w) * r; if (W.hoehe(x, z) > this.TIEF) continue; for (const y of [w, w + 1.57, w - 1.57]) if (this.grund(A, x, z, y) < this.TIEF - 0.1 && !W.schieben(V3(x, WASSER - 0.4, z), 1, 1.4)) return { x, z, yaw: y }; } return null; },
  lass(art, o) { this.weg(); const m = this.modell(art); W.scene.add(m); this.akt = { art, m, pos: V3(o.x, WASSER, o.z), yaw: o.yaw, v: 0, ph: 0 }; this.stell(0.016); SEE.platsch(this.akt.pos, 1.5); UI.meldung(TOUCH.an ? 'Steig ein: Hinweis im Bild antippen' : 'Steig ein: noch einmal E'); },
  auf() { const b = this.akt; P1.boot = b; b.v = 0; P1.schwimmt = false; P1.duck = false; P1.pos.copy(b.pos); P1.yaw = b.yaw; P1.pitch = 0; P1.paddelt = 0; Ton.play('schritt'); if (!this.erklaert) { this.erklaert = true; UI.meldung(TOUCH.an ? 'Knüppel paddelt und lenkt. Schießen geht auch vom Boot' : 'W paddelt, A und D lenken, Umschalt schneller, E steigt aus. Schießen geht auch vom Boot'); } },
  weg() { if (P1.boot) P1.boot = null; if (this.akt) { W.scene.remove(this.akt.m); this.akt.m.traverse(m => m.geometry && m.geometry.dispose()); } this.akt = null; },
  /* Taste E */
  hinweis() { const b = P1.boot; if (Math.abs(b.v) > 3) return null; if (!(this.landT > G.t && this.landT < G.t + 1)) { this.landT = G.t + 0.25; this.landDa = !!this.land(); } return this.landDa ? { d: 0, text: 'Aussteigen', dauer: 0, fn: () => this.aus() } : null; },
  aktion(add) {
    const p = P1.pos, art = this.hat(); this.holz.forEach((k, i) => { if (k.da) add(k, 1.9, 'Treibholz nehmen', () => { k.da = false; k.t = 240; this.holzStell(i); P1.gib('holz', 1); Ton.play('bau'); UI.meldung(`+1 Treibholz, du hast ${P1.inv.holz}`); }, 0.4); });
    if (this.akt && !P1.getaucht) add(this.akt.pos, 7.6, this.ART[this.akt.art].auf, () => this.auf()); if (!art || P1.schwimmt || W.hoehe(p.x, p.z) > 1.6 || (this.akt && this.akt.art === art && dist2d(this.akt.pos.x, this.akt.pos.z, p.x, p.z) < 18)) return;
    if (!(this.wT > G.t && this.wT < G.t + 1)) { this.wT = G.t + 0.3; this.w = this.wasser(art); } const o = this.w; if (o) add(V3(p.x + 2.2, p.y, p.z), 3, this.ART[art].lass, () => this.lass(art, o), 1);
  },
  stell() { const b = this.akt, t = G.t; b.m.position.set(b.pos.x, WASSER + Math.sin(t * 1.3) * 0.03 + 0.02, b.pos.z); b.m.rotation.set(Math.sin(t * 1.1) * 0.012 + clamp(b.v, 0, 9) * 0.004, b.yaw, Math.sin(t * 0.9) * 0.018, 'YXZ'); },
  update(dt) {
    if (this.pf && !(P1.boot && P1.paddelt > 0.5)) this.pf.visible = false; if (this.akt) { if (!P1.boot) this.akt.v = 0; this.stell(); }
    if ((this.ht = (this.ht || 0) - dt) < 0) { this.ht = 2; this.holz.forEach((k, i) => { if (!k.da && (k.t -= 2) <= 0 && dist2d(k.x, k.z, P1.pos.x, P1.pos.z) > 40) { k.da = true; this.holzStell(i); } }); }
  }
};
