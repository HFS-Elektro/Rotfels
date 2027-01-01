'use strict';
/* Fähigkeiten und lautlose Griffe. Punkte gibt es für Missionen, befreite Lager und Nebenaufträge (P1.punkt),
   gelernt wird im Inventarfenster. P1.koennen[id] = 1 heißt gelernt. */
const KOENNEN = {
  sturz: { art: 'Griffe', name: 'Sturzangriff', text: 'Von Dächern, Felsen und Wagen auf ahnungslose Gegner springen.', preis: 1 },
  matt: { art: 'Griffe', name: 'Schachmatt', text: 'Nach einem Griff gleich den Nächsten ausschalten, bis zu drei hintereinander. Geht auch, wenn sie dich bemerken.', preis: 2 },
  reiter: { art: 'Griffe', name: 'Aus dem Sattel', text: 'Reiter vom Pferd reißen, auch mitten im Kampf.', preis: 1 },
  baer: { art: 'Griffe', name: 'Bärengriff', text: 'Angeschlagene Gegner im Kampf niederringen (unter halber Gesundheit).', preis: 2 },
  beute: { art: 'Griffe', name: 'Flinke Finger', text: 'Wen du mit einem Griff ausschaltest, den durchsuchst du dabei gleich.', preis: 1 },
  tiefe: { art: 'Griffe', name: 'Aus der Tiefe', text: 'Vom Wasser aus ahnungslose Gegner am Ufer packen, auch aus vier Metern. Im Wasser wirst du viel schlechter bemerkt.', preis: 1 },
  lasso: { art: 'Griffe', name: 'Lasso', text: 'Mit der Wurftaste bis 12 Meter weit. Ahnungslose ziehst du lautlos zu dir heran und schaltest sie aus, Reiter reißt du vom Pferd, im Kampf liegt der Gegner drei Sekunden am Boden. Anführer und Eisenbrüste reißen sich los.', preis: 2, allein: true },
  fesseln: { art: 'Griffe', name: 'Fesseln', text: 'Wer am Lasso am Boden liegt, den kannst du fesseln: lautlos und ohne Toten.', preis: 1, braucht: 'lasso', allein: true },
  leise: { art: 'Sinne', name: 'Leiser Schritt', text: 'Geduckt bist du schneller und Gegner bemerken dich ein Drittel schlechter.', preis: 1 },
  spuren: { art: 'Sinne', name: 'Fährtenleser', text: 'Geduckt markierst du alle Gegner im Umkreis von 30 Metern.', preis: 1 },
  lupe: { art: 'Sinne', name: 'Klarer Blick', text: 'Nach jedem Griff läuft die Zeit 3 Sekunden lang langsamer.', preis: 2 },
  ablenken: { art: 'Sinne', name: 'Ablenken', text: 'Mit der Wurftaste ein Steinchen werfen, so oft du willst: Gegner im Umkreis von 18 Metern sehen dort nach, ohne Alarm. Der zweite Stein kurz danach macht sie misstrauisch.', preis: 1, allein: true },
  rauch: { art: 'Sinne', name: 'Rauchbombe', text: 'Im Handwerk aus Schwarzpulver und Stoff. Acht Sekunden lang sieht niemand durch die Wolke, Verfolger verlieren dich, und lautlose Griffe gehen darin auch mitten im Kampf.', preis: 2, allein: true },
  ruhig: { art: 'Schütze', name: 'Ruhige Hand', text: 'Alle Waffen treffen 30 % genauer.', preis: 1 },
  ziehen: { art: 'Schütze', name: 'Schnelles Ziehen', text: 'Sind Gegner nah und du wechselst zu Revolver oder Bogen, läuft die Zeit eine Sekunde langsamer und der erste Schuss sitzt genau. Danach 12 Sekunden Pause.', preis: 2, allein: true },
  faecher: { art: 'Schütze', name: 'Fächern', text: 'Revolver ohne Zielen: Schusstaste halten leert die Trommel rasend schnell, aber ungenau. Nicht mit zwei Revolvern.', preis: 2, allein: true },
  zaeh: { art: 'Überleben', name: 'Zähe Haut', text: 'Du steckst 15 % weniger Schaden ein.', preis: 2 },
  wund: { art: 'Überleben', name: 'Wundkunde', text: 'Ein Verband heilt 80 statt 50 Gesundheit.', preis: 1 },
  lunge: { art: 'Überleben', name: 'Perlentaucher', text: 'Deine Luft reicht 50 statt 30 Sekunden, und du schwimmst schneller.', preis: 1 },
  rudel: { art: 'Begleiter', name: 'Rudelführer', text: 'Dein Tier braucht ein Drittel kürzere Pausen und hält deutlich mehr aus.', preis: 2, allein: true },
  /* braucht = erst danach zu lernen, allein = nicht in der gemeinsamen Runde.
     fund = nicht zu kaufen: lernt man in den Portalen (P1.lern) und sieht es erst danach */
  zweiuzi: { art: 'Aus fremden Welten', name: 'Zwei Uzis', text: 'In jeder Hand eine Uzi: fast doppelt so schnell und doppelt so viel Schuss, aber ungenauer. Nur zu Fuß. Wechsel mit der Waffentaste oder im Waffenrad.', preis: 0, fund: true },
  klingeblaster: { art: 'Aus fremden Welten', name: 'Klinge und Blaster', text: 'Rechts das Laserschwert, links der Blaster. Die Schusstaste schießt, und wer nah vor dir steht, bekommt die Klinge. Abwehren geht weiter. Nur zu Fuß. Wechsel mit der Taste des Schwerts oder im Waffenrad.', preis: 0, fund: true }
};

const Griff = {
  kette: 0, zahl: 0, k: 0, cam: null, AB: 0.5, /* k = wie weit die Kamera neben den beiden steht, AB = Zeitpunkt des Stichs */
  TEXT: { griff: 'Lautlos ausschalten', hinten: 'Von hinten packen', sturz: 'Von oben zuschlagen', matt: 'Schachmatt: nächster Griff', reiter: 'Aus dem Sattel reißen', baer: 'Niederringen', tiefe: 'Aus dem Wasser packen' },
  /* Wer ist gerade greifbar? Liefert { g, art } oder null */
  ziel() {
    const p = P1, K = p.koennen; if (NETZ.drin || p.hp <= 0 || p.pferd || p.boot || p.kutsche || p.steuer || p.griff || p.hieb > 0 || (Auftrag.akt && Auftrag.akt.fest)) return null; const s = Math.sin(p.yaw), c = Math.cos(p.yaw); let best = null, bd = 9; const nass = K.tiefe && SEE.nass(p);
    for (const g of G.gegner) {
      if (g.tot || g.boss || g.steckbrief || (g.liegt && g.liegt.zug)) continue; const dx = g.pos.x - p.pos.x, dz = g.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 5.5 || d >= bd) continue; const dy = p.pos.y - g.pos.y, ahnt = g.zust === 'kampf'; if (d > 0.7 && (-s * dx - c * dz) / d < 0.5) continue; let art = null;
      if (nass && !ahnt && !g.pferd && d < 4 && Math.abs(dy) < 2.9) art = 'tiefe';
      else if (g.pferd) { if (K.reiter && d < 2.7 && Math.abs(dy) < 1.6) art = 'reiter'; }
      else if (dy > 1.6) { if (K.sturz && !ahnt && dy < 9 && d < 4.5) art = 'sturz'; }
      else if (Math.abs(dy) < 1.3) { if (this.kette > 0 && K.matt) art = 'matt'; else if (d < 2.6) art = !ahnt || g.liegt ? 'griff' : g.wirr > 0 || g.ruecken(p) || KNIFF.drin(g.pos) ? 'hinten' : K.baer && g.hp < g.maxHp * 0.5 ? 'baer' : null; }
      if (art && W.sicht(p.auge(), g.auge())) { best = { g, art }; bd = d; }
    } return best;
  },
  aktion() { const z = this.ziel(); return z && { d: 0, text: this.TEXT[z.art], dauer: 0, fn: () => this.los(z) }; },
  los({ g, art }) {
    if (art !== 'matt') this.zahl = 0; this.zahl++; this.kette = 0; if (g.liegt) KNIFF.auf(g); if (g.pferd) { const y = g.pos.y; g.absteigen(); g.pos.y = Math.max(g.pos.y, y - 1); }
    const v = V3().subVectors(P1.pos, g.pos), n = V3(v.x, 0, v.z); if (n.lengthSq() < 0.01) n.set(Math.sin(P1.yaw), 0, Math.cos(P1.yaw)); n.normalize(); const sitzt = g.leben ? (g.leben.art === 'schlaf' ? 2 : 1) : 0; P1.leiter = null;
    P1.griff = { g, art, tief: sitzt, t: 0, dauer: art === 'matt' ? 1.05 : 1.4, von: v, nach: n.multiplyScalar(sitzt || g.T.roboter ? 0.72 : 0.44), still: g.zust !== 'kampf' }; g.imGriff = true; P1.ladenT = 0; P1.heilT = 0; P1.vel.set(0, 0, 0); P1.duck = false; if (P1.schwimmt || art === 'tiefe') SEE.platsch(P1.pos, 0.8); P1.schwimmt = false; Ton.play('schritt'); this.cam = null;
  },
  /* ersetzt während des Griffs die Bewegung des Spielers; alles relativ zum Gegner, damit es auch auf dem Zug passt */
  schritt(dt) {
    const p = P1, a = p.griff, g = a.g, f0 = a.t / a.dauer; a.t += dt; const f = a.t / a.dauer, e = smooth(0, a.art === 'sturz' ? 0.5 : 0.4, f); p.hieb = Math.max(0, p.hieb - dt); p.tempo = 0; p.sprint = false; p.vel.set(0, 0, 0); p.vy = 0; p.luft = false; p.ruhe = 0; p.takt = Math.max(p.takt, 0.15); p.ziel = damp(p.ziel, 0, 13, dt); p.hoeheA = damp(p.hoeheA || 1.64, 1.56, 11, dt);
    /* in der Ego-Sicht ohne Seitenkamera weiter weg, sonst steckt der Blick im Kopf des Gegners */ const ab = p.sicht === 'ego' && !this.cam ? Math.max(1, 1 / a.nach.length()) : 1;
    p.pos.set(g.pos.x + lerp(a.von.x, a.nach.x * ab, e), g.pos.y + lerp(a.von.y, 0, e) + (a.art === 'sturz' ? Math.sin(Math.min(1, f * 2) * Math.PI) * 0.5 : 0), g.pos.z + lerp(a.von.z, a.nach.z * ab, e)); p.yaw = dampAngle(p.yaw, Math.atan2(a.nach.x, a.nach.z), 14, dt); p.pitch = damp(p.pitch, -0.12, 10, dt);
    if (f0 < 0.36 && f >= 0.36) { p.hieb = 0.5; Ton.play('messer'); }
    if (f0 < this.AB && f >= this.AB && !g.tot) { const d = V3().copy(a.nach).negate().normalize(); const wo = g.pos.clone().add(V3(0, [1.28, 0.9, 0.35][a.tief], 0)), q = V3(d.z, 0.3, -d.x); FX.blut(wo, d); FX.blut(wo, q); FX.blut(wo, q.clone().negate().setY(0.3)); G.wackel = Math.max(G.wackel, 0.1); Ton.play('treffer'); g.schaden(99999, d, { leise: true }); UI.treffer(false, true); if (p.koennen.beute && !g.leer) { g.leer = true; beute([g.T]); } }
    if (f >= 1) this.ende();
  },
  ende() {
    const a = P1.griff; P1.griff = null; if (!a) return; a.g.imGriff = false; P1.hieb = 0; P1.pos.y = W.boden(P1.pos.x, P1.pos.z, P1.pos.y); W.schieben(P1.pos, 0.35); if (a.still) UI.meldung(this.zahl > 1 ? `Schachmatt, ${this.zahl} hintereinander` : 'Lautlos ausgeschaltet');
    if (P1.koennen.matt && this.zahl < 3) this.kette = 2; if (P1.koennen.lupe) G.lupe = 3;
  },
  /* ---------- Was man davon sieht ---------- */
  /* Kamera von der Seite, damit beide im Bild sind; nur wenn dort Platz ist (OPT.griffsicht schaltet sie ab) */
  blick(cam, dt) {
    const a = P1.griff; if (a && OPT.griffsicht && this.cam === null) {
      const n = a.nach.clone().normalize(), M = a.g.pos.clone().addScaledVector(n, 0.2); M.y += [1.25, 0.8, 0.5][a.tief]; let best = null, bd = 0; const s0 = this.zahl % 2 ? 1 : -1;
      for (const w of [1.15, -1.15, 1.75, -1.75, 0.6, -0.6, 2.3, -2.3]) { const d = n.clone().applyAxisAngle(YA, w * s0).setY(0.22).normalize(), t = Math.min(2.5, W.strahl(M, d, 2.8).t - 0.25); if (t > bd + 0.25) { bd = t; best = d; } } this.cam = best && bd > 1.1 ? { d: best, t: bd, M } : false;
    }
    const c = this.cam; this.k = clamp(this.k + dt * (a && c ? 5 : -4.5), 0, 1); if (!c || this.k <= 0 || P1.hp <= 0) { if (!a) this.k = 0; return; }
    if (a) { const n = a.nach; c.M.set(a.g.pos.x + n.x * 0.4, c.M.y = damp(c.M.y, a.g.pos.y + [1.25, 0.8, 0.5][a.tief], 9, dt), a.g.pos.z + n.z * 0.4); } const e = smooth(0, 1, this.k), z = c.M.clone().addScaledVector(c.d, c.t), m = new THREE.Matrix4().lookAt(z, c.M, YA); cam.position.lerp(z, e); cam.quaternion.slerp(QT().setFromRotationMatrix(m), e); if (e > 0.1) MAIN.vmAn = false;
  },
  klinge(m, p, d) { if (!m.messer) { m.messer = new THREE.Mesh(P1.vmMesser.geometry, M.stahl); m.messer.scale.setScalar(1.35); m.messer.castShadow = true; m.leib.add(m.messer); } m.messer.visible = true; m.messer.position.copy(p).addScaledVector(d, 0.05); m.messer.quaternion.setFromUnitVectors(V3(0, 0, -1), d); },
  /* Hände des Spielers: links hält dem Gegner den Mund zu, rechts holt aus und sticht */
  figur(H, m) {
    const a = P1.griff; if (!a) return; const f = a.t / a.dauer, T = [0, -0.62, -1.02][a.tief], rein = smooth(0.05, 0.28, f), los = smooth(0.68, 0.95, f), aus = smooth(0.18, 0.38, f), zu = smooth(0.42, this.AB, f), v = a.tief ? 0.2 : 0;
    const L = V3(-0.3, 1.1, -0.2).lerp(V3(0.02, 1.53 + T, -0.58 - v), rein).lerp(V3(-0.28, 1.05, -0.25), los), R = V3(0.3, 1.0, -0.15).lerp(V3(0.4, 1.62 + T * 0.5, -0.16), aus).lerp(V3(0.15, 1.3 + T, -0.3 - v), zu).lerp(V3(0.32, 1.0, -0.2), los), d = V3(0.1, 0.5, -0.9).lerp(V3(-0.25, 0.75, -0.6), aus).lerp(V3(-0.45, -0.35, -0.8), zu).lerp(V3(0.1, -0.2, -1), los).normalize();
    armLoesen(H, 1, L, griffDreh.frei, V3(-0.9, -0.5, 0.3)); armLoesen(H, 0, R, griffDreh.pistole, V3(0.9, -0.4, 0.5)); this.klinge(m, R, d);
  },
  /* Hände des Gepackten: er greift nach dem Arm vor seinem Gesicht */
  opfer(H) { const a = P1.griff; if (!a) return; const k = smooth(0.15, 0.32, a.t / a.dauer); for (const i of [0, 1]) { const s = i ? -1 : 1; armLoesen(H, i, V3(s * 0.28, 0.95, -0.1).lerp(V3(s * 0.11, 1.44 + Math.sin(G.t * 23 + i * 2) * 0.02, -0.24), k), i ? griffDreh.frei : griffDreh.pistole, V3(s * 0.9, -0.6, 0.2)); } },
  /* Messerhieb der Figur im Schulterblick, mit der linken Hand im Bogen */
  stich(H, m) { const u = 1 - P1.hieb / 0.5, g = lerp(1.35, -0.8, smooth(0.12, 0.6, u)), k = smooth(0, 0.12, u) * smooth(1, 0.78, u), d = V3(-Math.sin(g), 0.05, -Math.cos(g)).normalize(), p = V3(-0.28, 1, -0.12).lerp(V3(-Math.sin(g) * 0.5, 1.34, -Math.cos(g) * 0.5), k); armLoesen(H, 1, p, griffDreh.frei, V3(-0.9, -0.8, 0.3)); this.klinge(m, p, d); },
  /* heller Streifen hinter der Klinge, in beiden Sichten */
  spur(dt) {
    const p = P1; if (!(p.spurT > 0)) { if (this.sm) this.sm.visible = false; return; } p.spurT -= dt; if (!this.sm) { const g = new THREE.BufferGeometry(), P = [], U = [], I = [], N = 28; for (let i = 0; i <= N; i++) { const a = lerp(1.35, -0.85, i / N); for (const r of [0.62, 1.18]) { P.push(-Math.sin(a) * r, (r - 0.6) * 0.1 + (i / N - 0.5) * -0.28, -Math.cos(a) * r); U.push(i / N, r > 1 ? 1 : 0); } if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      this.sm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float f; void main(){ float h=f*1.5-u.x; float a=smoothstep(0.,.16,h)*smoothstep(.75,.1,h)*smoothstep(0.,.9,u.y)*smoothstep(1.,.96,u.y)*smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x); gl_FragColor=vec4(vec3(.95,.97,1.)*a*.8,a*.8); }' })); this.sm.frustumCulled = false; W.scene.add(this.sm); }
    this.sm.visible = true; this.sm.material.uniforms.f.value = 1 - p.spurT / 0.34; this.sm.position.set(p.pos.x, p.pos.y + (p.duck ? 0.75 : 1.32), p.pos.z); this.sm.rotation.set(p.pitch * 0.6, p.yaw, 0, 'YXZ');
  },
  /* läuft immer mit: Zeitfenster für den nächsten Griff, Markieren beim Schleichen */
  update(dt) {
    this.spur(dt); this.kette = Math.max(0, this.kette - dt); if ((this.mt = (this.mt || 0) - dt) > 0) return; this.mt = 0.4;
    if (P1.duck && P1.koennen.spuren) for (const g of G.gegner) if (!g.tot && !g.markiert && g.pos.distanceTo(P1.pos) < 30) { g.markiert = true; Ton.play('klick'); }
  },
  /* Karten im Inventarfenster */
  karten() {
    let art = ''; return STUFE.karte() + `<div class="breit whinweis"><b>${P1.punkte} ${P1.punkte === 1 ? 'Punkt' : 'Punkte'} frei</b><span>${NETZ.tal ? 'Punkte gibt es für befreite Lager.' : NETZ.schiff ? 'Punkte gibt es für jeden gewonnenen Kampf an Bord.' : NETZ.stadt ? 'Einen Punkt gibt es für jede zweite besiegte Bande.' : NETZ.gegen ? 'Einen Punkt gibt es, wenn du fünfmal jemanden erwischt hast' + (NETZ.wellen ? ', und nach jeder zweiten Welle.' : '.') : NETZ.drin ? 'Punkte gibt es nach jeder zweiten Welle.' : `Punkte gibt es für Missionen, befreite Lager und Nebenaufträge. Ahnungslose Gegner kannst du von Anfang an lautlos ausschalten: nah heran und ${TOUCH.an ? 'den Hinweis im Bild antippen' : 'E drücken'}. Auch im Kampf klappt es von hinten und bei jedem, den dein Begleiter gerade ablenkt. Wer dich entdeckt, ruft erst nach einem Augenblick Hilfe (gelbes Ausrufezeichen): Schalte ihn vorher leise aus, dann merken die anderen nichts.`}</span></div>` +
      Object.entries(KOENNEN).filter(([id, k]) => (!k.fund || P1.koennen[id]) && (!NETZ.drin || (k.art !== 'Griffe' && id !== 'lupe' && !k.allein))).map(([id, k]) => { const hat = P1.koennen[id], vor = k.braucht && !P1.koennen[k.braucht], ok = !hat && !vor && P1.punkte >= k.preis, t = k.art !== art ? `<h3 class="breit">${(art = k.art)}</h3>` : ''; return t + `<div class="karte ${hat ? 'hat' : ok ? 'geht' : ''}"><h3>${k.name}</h3><p>${k.text}</p><div class="kosten"><span class="${hat || ok ? 'da' : 'fehlt'}">${k.fund ? 'Nicht von hier' : `${k.preis} ${k.preis === 1 ? 'Punkt' : 'Punkte'}${vor ? `, erst ${KOENNEN[k.braucht].name}` : ''}`}</span></div><button data-lern="${id}" ${ok ? '' : 'disabled'}>${hat ? 'Gelernt' : 'Lernen'}</button></div>`; }).join('');
  },
  lerne(id) { const k = Object.hasOwn(KOENNEN, id) && KOENNEN[id]; if (!k || k.fund || P1.koennen[id] || P1.punkte < k.preis || (k.braucht && !P1.koennen[k.braucht]) || (k.allein && NETZ.drin)) return; P1.punkte -= k.preis; P1.koennen[id] = 1; Ton.play('erfolg'); Mission.speichern(Mission.pause > 0); }
};
