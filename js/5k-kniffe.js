'use strict';
/* Neue Fähigkeiten, nur allein im Spiel: Lasso, Fesseln, Rauchbombe, Steinchen, schnelles Ziehen, Fächern.
   g.liegt = Gegner liegt am Lasso am Boden (t Sekunden), g.gefesselt = gefesselt: zählt wie ausgeschaltet (tot), aber nicht als Toter. */
const KNIFF = {
  WEIT: 12, LIEGT: 3, WOLKE: 6, DAUER: 8, STEIN: 18, ZIEHPAUSE: 12, wolken: [], l: null, sperre: 0, ziehT: -99, ziehBis: 0,
  kann(k) { const n = WURF[k].koennen; return !n || (!!P1.koennen[n] && !NETZ.drin); },
  /* Wie oft der gewählte Wurf noch da ist */
  zahl(k = P1.wurf) { return WURF[k].frei ? '∞' : P1.inv[k] || 0; },
  fest() { return !!(Auftrag.akt && Auftrag.akt.fest); },

  /* ---------- Lasso ---------- */
  hand() { const p = P1, s = Math.sin(p.yaw), c = Math.cos(p.yaw); if (p.sicht === 'ego' && !p.pferd) return MAIN.cam.position.clone().add(V3(0.24, -0.3, -0.55).applyQuaternion(MAIN.cam.quaternion)); const h = (p.pferd ? 2.1 : p.duck ? 0.9 : 1.3) + p.pos.y; return V3(p.pos.x + c * 0.3 - s * 0.35, h, p.pos.z - s * 0.3 - c * 0.35); },
  ziel() {
    const o = MAIN.cam.position, d = MAIN.cam.getWorldDirection(V3()); let best = null, bq = 1e9;
    for (const g of G.gegner) { if (g.tot || g.imGriff || g.liegt) continue; const e = g.pos.distanceTo(P1.pos); if (e > this.WEIT) continue; const m = g.auge().setY(g.pos.y + (g.pferd ? 2 : g.leben && g.leben.art === 'schlaf' ? 0.4 : 1.1)), v = m.clone().sub(o), t = v.dot(d); if (t < 0.3) continue; const q = v.addScaledVector(d, -t).length(); if (q < 0.55 + e * 0.06 && q < bq && (W.sicht(P1.auge(), m) || W.sicht(P1.auge(), g.auge()))) { bq = q; best = g; } }
    return best;
  },
  lasso() {
    const p = P1; if (this.l || p.hieb > 0 || this.sperre > 0) return; if (p.auto || p.kutsche || p.boot || p.steuer || p.mg || p.schwimmt || p.getaucht || p.leiter || p.drohne || p.griff || p.streich || p.jetAn || this.fest()) return UI.meldung('Hier kannst du das Lasso nicht schwingen');
    const g = this.ziel(), d = MAIN.cam.getWorldDirection(V3()), a = p.auge(), r = g ? null : W.strahl(a, d, this.WEIT - 1), wo = g ? null : a.clone().addScaledVector(d, r.t - 0.1);
    this.l = { phase: 'flug', t: 0, g, wo, dauer: clamp((g ? g.pos.distanceTo(p.pos) : r.t) / 26, 0.14, 0.5) }; p.hieb = 0.45; p.ladenT = 0; Ton.play('lasso'); this.sperre = 1;
  },
  fest_(g) { return g.boss && !g.steckbrief ? 'Ein Anführer reißt sich los!' : g.T.platte ? 'Die Eisenbrust reißt sich los!' : g.T.roboter ? 'Am Metall rutscht das Lasso ab' : g.T.zaehLasso && !g.pferd && g.hp > g.maxHp * 0.25 ? g.T.name + ' reißt sich los! Erst schwächen.' : ''; },
  faengt(g) {
    const l = this.l, nein = this.fest_(g); if (nein) { UI.meldung(nein); g.zuck = 0.4; g.alarm(P1.pos); l.phase = 'heim'; l.t = 0; return; } Ton.play('zurr', g.pos); G.wackel = Math.max(G.wackel, 0.08);
    const ritt = !!g.pferd, still = !ritt && g.zust !== 'kampf'; if (ritt) { const y = g.pos.y; g.absteigen(); g.pos.y = Math.max(g.pos.y, y); } if (g.leben) LAGERLEBEN.ende(g); if (g.steckbrief) STECK.gefangen(g);
    g.liegt = { t: this.LIEGT, still, e: 0, zug: still && !g.bord }; g.wirr = 0; g.v.set(0, 0, 0); g.ruf = 0; if (!still) g.alarm(P1.pos); g.yaw = Math.atan2(-(P1.pos.x - g.pos.x), -(P1.pos.z - g.pos.z)); l.phase = 'haelt';
  },
  /* ersetzt Gegner.update, solange er liegt; liefert false, sobald er wieder steht */
  liegen(g, dt) {
    const l = g.liegt; g.v.set(0, 0, 0); g.duck = false; g.sieht = false; l.e = Math.min(1, l.e + dt * 4.5); const am = this.l && this.l.g === g, gebunden = G.aktion && G.aktion.fessel === g;
    if (l.zug && am) { const dx = P1.pos.x - g.pos.x, dz = P1.pos.z - g.pos.z, d = Math.hypot(dx, dz); l.z = (l.z || 0) + dt; if (d > 1.5 && l.z < 1.9) { const v = Math.min(9, 2 + d * 1.2) * dt; bewege(g.pos, dx / d * v, dz / d * v, 0.3, 0.8); if (Math.random() < dt * 20) FX.staub(g.pos, V3(0, 1, 0), 1, 0xc9a67c, 0.6); } else { l.zug = false; l.t = P1.koennen.fesseln ? 4 : this.LIEGT; if (!P1.koennen.fesseln && !P1.pferd && !P1.griff && d < 2.6 && Math.abs(P1.pos.y - g.pos.y) < 1.5) { Griff.los({ g, art: 'griff' }); return true; } if (P1.koennen.fesseln) UI.meldung(TOUCH.an ? 'Hinweis halten: fesseln. Messer-Knopf: ausschalten' : 'E halten: fesseln. F: ausschalten'); } }
    else if (!gebunden) l.t -= dt;
    g.pos.y = damp(g.pos.y, W.boden(g.pos.x, g.pos.z, g.pos.y + 0.3), 12, dt); this.haltung(g, dt, l.e); if (l.t > 0) return true;
    this.auf(g); g.feuer = rand(0.8, 1.5); if (g.zust !== 'kampf') g.alarm(P1.pos); else { g.letzte = P1.pos.clone(); g.weg_ = 0; } return false;
  },
  auf(g) { g.liegt = null; const m = g.mensch; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.duck = 0; if (this.l && this.l.g === g) { this.l.phase = 'heim'; this.l.t = 0; } },
  /* auf dem Rücken, die Arme am Körper; gefesselt liegen die Hände vor dem Bauch zusammen */
  haltung(g, dt, e) { const m = g.mensch, r = m.root, b = g.gefesselt; r.position.copy(g.pos); r.rotation.y = g.yaw; m.pose(dt, { duck: e < 0.9 && e > 0.05, ohneWaffe: true, pitch: Math.sin(G.t * (b ? 3 : 9) + g.nid) * 0.12, haende: H => LAGERLEBEN.ruhe(H, b ? 0.03 : 0.16, b ? 1.02 : 1.08, -0.16, true) }); m.leib.rotation.x = 1.53 * e; m.leib.rotation.z = Math.sin(G.t * (b ? 1.3 : 7) + g.nid) * (b ? 0.03 : 0.07) * e; m.leib.position.y = 0.09 * e; if (e > 0.98) m.duck = 0; },
  seil(g) { if (!this.seilM) { const b = new Batch(); for (const y of [0.98, 1.03, 1.2, 1.26]) b.add(new THREE.TorusGeometry(y < 1.1 ? 0.185 : 0.2, 0.013, 6, 18), 0xc2a06a, 0, y, 0, Math.PI / 2); for (const y of [0.16, 0.21]) b.add(new THREE.TorusGeometry(0.15, 0.013, 6, 16), 0xc2a06a, 0, y, 0, Math.PI / 2); this.seilM = b.geometry(); } g.seil = new THREE.Mesh(this.seilM, M.mensch); g.mensch.leib.add(g.seil); },
  /* Hinweis: wer liegt, lässt sich fesseln. Gesuchte, die aufgeben, auch ohne die Fähigkeit */
  aktion() {
    const p = P1; if (NETZ.drin || p.pferd || p.griff || p.hp <= 0 || p.auto || p.kutsche || p.boot) return null; let best = null, bd = 2.3; for (const g of G.gegner) { if (g.tot || g.boss && !g.steckbrief || !(g.ergibt || g.unten > 0 || (g.liegt && !g.liegt.zug && p.koennen.fesseln))) continue; const d = dist2d(g.pos.x, g.pos.z, p.pos.x, p.pos.z); if (d < bd && Math.abs(g.pos.y - p.pos.y) < 1.5) { bd = d; best = g; } }
    return best && { d: 0, text: best.steckbrief ? best.T.name + ' fesseln' : 'Fesseln', dauer: 1.1, fessel: best, fn: () => this.fesseln(best) };
  },
  fesseln(g) {
    if (g.tot) return; if (this.l && this.l.g === g) { this.l.phase = 'heim'; this.l.t = 0; } g.liegt = null; g.ergibt = false; g.unten = 0; g.wirr = 0; g.ruf = 0; g.v.set(0, 0, 0); g.gefesselt = true; g.lieg0 = 0.5; g.zust = 'wache'; if (g.leben) LAGERLEBEN.ende(g); this.seil(g); Ton.play('zurr', g.pos);
    g.tot = true; g.tZeit = 0; Mission.kill(g); if (g.steckbrief) return STECK.gefesselt(g); UI.meldung('Gefesselt, lautlos und ohne Toten');
  },

  /* ---------- Rauch und Stein ---------- */
  rauch(pos) {
    const g = new THREE.Group(), n = TOUCH.an ? 16 : 30, y = W.boden(pos.x, pos.z, pos.y + 0.5), T = []; for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.puff, color: pick([0xb8b4ac, 0xa8a49c, 0xc8c4bc]), transparent: true, opacity: 0, depthWrite: false, rotation: rand(6.28) })), a = i * 2.4, r = Math.sqrt((i + 0.5) / n) * this.WOLKE * 0.72; m.userData = { x: Math.cos(a) * r, y: 0.7 + (i % 3) * 0.95, z: Math.sin(a) * r, g: rand(4.2, 6), w: rand(-0.25, 0.25) }; g.add(m); T.push(m); }
    g.position.set(pos.x, y, pos.z); W.scene.add(g); this.wolken.push({ pos: V3(pos.x, y + 1.2, pos.z), g, T, t: 0 }); Ton.play('zisch', pos); for (const t of G.tiere) if (!t.tot && t.art !== 'wolf' && t.pos.distanceTo(pos) < 20) t.flieh(pos);
  },
  /* Liegt Rauch zwischen a und b (oder steht einer darin)? */
  zu(a, b) { for (const w of this.wolken) { if (w.t > this.DAUER) continue; const R = this.WOLKE * smooth(0, 0.7, w.t), v = b.clone().sub(a), k = clamp(w.pos.clone().sub(a).dot(v) / Math.max(1e-6, v.lengthSq()), 0, 1); if (a.clone().addScaledVector(v, k).distanceTo(w.pos) < R * 0.92) return true; } return false; },
  drin(p) { return this.wolken.some(w => w.t < this.DAUER && dist2d(w.pos.x, w.pos.z, p.x, p.z) < this.WOLKE && Math.abs(w.pos.y - 1.2 - p.y) < 3.5); },
  klack(pos, von) {
    Ton.play('kiesel', pos); FX.staub(pos, V3(0, 1, 0), 3, 0xc9a67c, 0.6); let n = 0, arg = false;
    for (const g of G.gegner) { const d = g.pos.distanceTo(pos); if (g.tot || g.liegt || g.zust === 'kampf' || d > this.STEIN || (g.camp && LAGERLEBEN.taub(g, d, this.STEIN))) continue; const zwei = G.t - (g.steinT === undefined ? -99 : g.steinT) < 14; g.steinT = G.t; g.zust = 'suche'; g.t = zwei ? 10 : 7; g.letzte = (zwei ? von : pos).clone().add(V3(rand(-1, 1), 0, rand(-1, 1))); if (zwei) { g.wach = Math.max(g.wach, 0.6); arg = true; } n++; }
    if (n) UI.meldung(arg ? 'Der zweite Stein macht sie misstrauisch: Sie suchen, woher er kam' : n === 1 ? 'Einer sieht nach' : n + ' Gegner sehen nach');
  },

  /* ---------- Schütze ---------- */
  /* nach dem Waffenwechsel: der erste Schuss sitzt, die Zeit läuft eine Sekunde langsamer */
  ziehen(k) { const p = P1; if (!p.koennen.ziehen || NETZ.drin || this.fest() || p.hp <= 0 || !(PISTOLEN.includes(k) || k === 'bogen') || G.t - this.ziehT < this.ZIEHPAUSE || !G.gegner.some(g => !g.tot && g.pos.distanceTo(p.pos) < 70 && (g.zust === 'kampf' || g.pos.distanceTo(p.pos) < 30))) return; this.ziehT = G.t; this.ziehBis = G.t + 2; p.wechsel *= 0.55; G.lupe = Math.max(G.lupe || 0, 1); Ton.play('zieh'); },
  gezogen(k) { if (G.t > this.ziehBis || !(PISTOLEN.includes(k) || k === 'bogen')) return false; this.ziehBis = 0; return true; },
  faecher() { const p = P1; return !!p.koennen.faecher && !NETZ.drin && !this.fest() && PISTOLEN.includes(p.waffe) && !p.akimbo() && p.ziel < 0.35 && !E.rechts; },

  /* ---------- läuft jedes Bild ---------- */
  update(dt) {
    this.sperre -= dt; for (const w of this.wolken) { w.t += dt; const e = smooth(0, 0.7, w.t), a = 0.92 * smooth(0, 0.35, w.t) * smooth(this.DAUER + 1.6, this.DAUER - 0.8, w.t); for (const m of w.T) { const u = m.userData; m.position.set(u.x * e, u.y * (0.4 + 0.6 * e) + w.t * 0.05, u.z * e); m.scale.setScalar(u.g * (0.3 + 0.7 * e)); m.material.opacity = a; m.material.rotation += u.w * dt; } if (w.t > this.DAUER + 1.6) this.wolkeWeg(w); } if (this.wolken.some(w => w.weg)) this.wolken = this.wolken.filter(w => !w.weg);
    const l = this.l; if (!l) return; l.t += dt; const g = l.g; if (P1.hp <= 0 || (g && (g.weg || (g.tot && l.phase !== 'heim')))) return this.ab();
    if (l.phase === 'flug' && l.t >= l.dauer) { if (g && !g.tot && !g.imGriff && g.pos.distanceTo(P1.pos) < this.WEIT + 3) this.faengt(g); else { l.phase = 'heim'; l.t = 0; } } if (l.phase === 'haelt' && !g.liegt) { l.phase = 'heim'; l.t = 0; } if (l.phase === 'heim' && l.t > 0.3) return this.ab();
    this.zeichne(l);
  },
  wolkeWeg(w) { w.weg = true; W.scene.remove(w.g); for (const m of w.T) m.material.dispose(); },
  zeichne(l) {
    if (!this.m) { const c = new THREE.CylinderGeometry(0.014, 0.014, 1, 5); c.rotateX(Math.PI / 2); const mat = new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 0.9 }); this.m = new THREE.InstancedMesh(c, mat, 14); this.m.frustumCulled = false; this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.014, 6, 22), mat); this.ring.frustumCulled = false; }
    if (!this.m.parent) W.scene.add(this.m, this.ring); const a = this.hand(), g = l.g, b = g ? (g.liegt || g.tot ? g.mensch.leib.localToWorld(V3(0, 1.1, 0)) : V3(g.pos.x, g.pos.y + (g.pferd ? 2 : 1.25), g.pos.z)) : l.wo.clone(); let k = 1; if (l.phase === 'flug') k = l.t / l.dauer; else if (l.phase === 'heim') k = 1 - l.t / 0.3; const ende = a.clone().lerp(b, k); if (l.phase === 'flug') ende.y += Math.sin(k * Math.PI) * 0.7;
    const O = new THREE.Object3D(), D = l.phase === 'haelt' ? 0.12 : 0.35, P = i => a.clone().lerp(ende, i / 14).add(V3(0, -Math.sin(i / 14 * Math.PI) * D + (l.phase === 'flug' ? Math.sin(i * 1.9 + l.t * 30) * 0.05 : 0), 0)); let p = P(0); for (let i = 0; i < 14; i++) { const q = P(i + 1); O.position.copy(p).lerp(q, 0.5); O.lookAt(q); O.scale.set(1, 1, Math.max(0.01, p.distanceTo(q))); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); p = q; } this.m.instanceMatrix.needsUpdate = true;
    this.ring.position.copy(ende); if (l.phase === 'haelt' && g) { this.ring.scale.setScalar(0.66); this.ring.quaternion.copy(g.mensch.leib.getWorldQuaternion(QT())).multiply(QT().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2)); } else { this.ring.scale.setScalar(l.phase === 'flug' ? 0.6 + k * 0.6 : 0.5); this.ring.rotation.set(Math.PI / 2 + Math.sin(l.t * 20) * 0.3, 0, l.t * 20); }
  },
  ab() { this.l = null; this.sperre = Math.max(this.sperre, 0.5); if (this.m && this.m.parent) { W.scene.remove(this.m); W.scene.remove(this.ring); } },
  /* Hauptmenü, Laden, Welt gewechselt */
  weg() { this.ab(); for (const w of this.wolken) this.wolkeWeg(w); this.wolken = []; this.ziehBis = 0; this.ziehT = -99; }
};
