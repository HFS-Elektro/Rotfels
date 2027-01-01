'use strict';
/* Versteckte Portale in andere Welten. Jedes Portal ist ein Eintrag in PORTALE und bringt seinen Auftrag in NEBEN mit (portal: Schlüssel).
   Die andere Welt steht hoch über der Karte. Solange PORTAL.innen gesetzt ist, liegt draußen alles auf Eis: Gegner, Pferde, Tiere,
   Zug, Uhrzeit. Am Brett und auf der Karte taucht ein Portal nie auf; verraten wird es nur durch Summen, Schimmern und einen Kompass, der zittert.
   Neues Portal: Eintrag hier (Ort, Farbe, baue, start) und die Schritte dazu, Vorbild ist das Raumschiff. */
const PORTALE = {
  raumschiff: { stufe: 5, x: 291, z: -126, yaw: 1.7, farbe: 0x46c8ff, auftrag: 'portal_raumschiff', mitte: [-150, 300, -70], welt: () => SCHIFF, waffen: ['blaster', 'schwert'], tod: 'Das Schiff flickt dich wieder zusammen.' },
  gegenwart: { stufe: 7, x: 112, z: -116, yaw: -1.76, farbe: 0xffa23c, auftrag: 'portal_gegenwart', mitte: [0, 300, 0], welt: () => HEUTE, waffen: ['uzi', 'sniper'], tod: 'Ein Notarzt bringt dich wieder auf die Beine.' }
};

/* Wirbelnde Fläche im Torbogen */
function portalScheibe(r, farbe) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: wind, f: { value: new THREE.Color(farbe) }, k: { value: 1 } }, vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; uniform float t,k; uniform vec3 f; void main(){ float r=length(p), a=atan(p.y,p.x), s=sin(a*3.+r*9.-t*2.6)*.5+.5, q=sin(a*5.-r*14.+t*3.7)*.5+.5; float h=pow(s,2.)*.6+q*.35+smoothstep(.75,1.,r)*1.1; vec3 c=mix(f*.25,f,h)+vec3(1.)*pow(max(0.,1.-r*1.6),3.)*.7+vec3(.6,.8,1.)*pow(s*q,4.); gl_FragColor=vec4(c,(.55+h*.4)*k*smoothstep(1.,.96,r)); }' }));
  m.renderOrder = 3; return m;
}

const PORTAL = {
  innen: null, vor: null, aussen: null, da: [], ht: 0,
  /* Tore in der Landschaft aufstellen */
  init() {
    for (const k in PORTALE) {
      const P = PORTALE[k], y = W.hoehe(P.x, P.z), g = new THREE.Group(), b = new Batch(), l = new Batch(), r = seeded(41); g.position.set(P.x, y, P.z); g.rotation.y = P.yaw;
      for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2 + 0.2; b.add(steinGeo(i + 3, 1), i % 3 ? 0x4a4248 : 0x5c5058, Math.cos(a) * 1.5, 1.35 + Math.sin(a) * 1.5, 0, a, r() * 3, a, 0.5, 0.42, 0.42); if (i % 2) l.add(new THREE.BoxGeometry(0.05, 0.17, 0.02), P.farbe, Math.cos(a) * 1.42, 1.35 + Math.sin(a) * 1.42, 0.33, 0, 0, a + 0.4); }
      for (const [x, z, s] of [[-2.3, -0.5, 0.9], [2.4, -0.3, 1.05], [-1.6, -1.3, 1.2], [1.4, -1.4, 1.3], [0, -1.7, 1.5], [-3, 0.6, 0.5], [3.1, 0.8, 0.45]]) b.add(steinGeo(Math.round(x * 7) + 50, 2), 0x8f4a30, x, s * 0.35, z, 0, x, 0, s);
      const s = portalScheibe(1.24, P.farbe); s.position.y = 1.35; g.add(b.mesh(M.rock), l.mesh(M.licht, false), s); W.scene.add(g); const c = Math.cos(P.yaw), q = Math.sin(P.yaw), w = (x, z) => [P.x + x * c + z * q, P.z - x * q + z * c];
      P.cols = [[-2, -0.6, 1], [2, -0.6, 1], [0, -1.3, 1.1]].map(([x, z, R]) => W.cyl(...w(x, z), R, 3, y, 'stein')); P.frei = () => Auftrag.siege(P.auftrag) > 0 || P.waffen.some(q => P1.waffen[q]); this.da_(P, false); const v = w(0, 1.5); P.pos = V3(P.x, y, P.z); P.davor = V3(v[0], W.hoehe(...v), v[1]); P.g = g; P.s = s; this.da.push(P); P.k = k;
    }
  },
  /* Vor dem nötigen Level gibt es das Portal nicht: kein Fels, kein Summen, kein Zittern im Kompass. Wer drüben schon etwas geholt hat, behält es und den Zugang */
  offen(P) { return P.frei() || STUFE.wert() >= P.stufe; },
  da_(P, an) { P.an = an; for (const c of P.cols) c.off = !an; },
  /* Wie stark stört das nächste Portal? 0..1, für Kompass und Ton */
  nahe() { if (this.innen || WELT.fern || G.art === 'wellen') return 0; let m = 0; for (const P of this.da) if (P.an) m = Math.max(m, 1 - P.pos.distanceTo(P1.pos) / 75); return clamp(m, 0, 1); },
  stoer() { const n = this.nahe(); return n ? (Math.sin(G.t * 9) + Math.sin(G.t * 23.7) * 0.6) * n * 0.45 : 0; },
  sperre() { return Auftrag.akt || Auftrag.warte ? 'Erst den laufenden Auftrag beenden' : G.gegner.some(g => !g.tot && g.zust === 'kampf') ? 'Erst die Banditen abschütteln' : ''; },
  aktion(add) { if (G.art === 'wellen') return; for (const P of this.da) if (P.an) add(P.davor, 2.3, 'Durch das Portal gehen', () => { const s = this.sperre(); s ? UI.meldung(s) : this.rein(P); }); },
  update(dt) {
    const an = G.art !== 'wellen'; for (const P of this.da) { const d = P.pos.distanceTo(P1.pos); const da = an && this.offen(P); if (da !== P.an) this.da_(P, da); P.g.visible = da && d < 230; P.s.visible = da; if (!da || d > 60) continue; if (Math.random() < dt * 14) { const a = rand(6.28); FX.p(P.pos.clone().add(V3(Math.cos(a) * 1.3, 1.35 + Math.sin(a) * 1.3, 0).applyAxisAngle(YA, P.yaw)), V3(rand(-0.4, 0.4), rand(0.1, 0.9), rand(-0.4, 0.4)), P.farbe, rand(0.03, 0.08), rand(0.6, 1.4), { a: 0.9, z: 0.4 }); } if ((this.ht -= dt) <= 0) { this.ht = 1.2; Ton.play('summ', P.pos); } }
  },
  /* ---------- Hin und zurück ---------- */
  rein(P) {
    Auftrag.warte = true; Ton.play(P.ton || 'portal'); UI.blende(() => {
      Auftrag.warte = false; if (P1.hp <= 0 || G.modus === 'menu' || Auftrag.akt) return; this.vor = [P.davor.x, P.davor.z, P.yaw + Math.PI]; this.innen = P; BOOT.weg(); KNIFF.weg();
      const A = (this.aussen = { eigen: P1.eigen, cover: W.cover, tier: BEGL.da, zeit: W.zeit }); for (const k of ['gegner', 'tiere', 'pferde', 'freunde', 'wuerfe', 'braende', 'pulver', 'scheiben']) { A[k] = G[k]; G[k] = []; } this.sicht(false); P1.eigen = null;
      this.hin(P.welt(), P);
      const a = { id: P.auftrag, t: 0, P, sch: 0, hatte: { ...P1.waffen }, waffe: P1.waffe }; Auftrag.akt = a; NEBEN[P.auftrag].start(a);
    });
  },
  /* Bild und Ton der anderen Welt an und wieder aus, auch für die gemeinsame Runde (7i-bord.js) */
  hin(S, P) { W.cover = []; S.an(P); MAIN.cam.far = S.weit || 260; MAIN.cam.updateProjectionMatrix(); Himmel.dom.visible = !!S.weit; const f = W.scene.fog; [f.near, f.far] = S.nebel || [45, 250]; },
  heim() { MAIN.cam.far = 1400; MAIN.cam.updateProjectionMatrix(); Himmel.dom.visible = true; const f = W.scene.fog; f.near = 90; f.far = 640; Himmel.lastEl = 9; W.grasX = 1e9; },
  sicht(an) { const A = this.aussen; for (const k of ['gegner', 'tiere', 'pferde', 'freunde']) for (const e of A[k]) (e.mensch || e.modell).root.visible = an; for (const w of A.wuerfe) w.m.visible = an; for (const b of A.braende) for (const m of b.m) m.visible = an; if (A.tier) A.tier.m.root.visible = an; },
  /* Zurück vor das Portal; ohne Sieg bleiben die Fundstücke drüben */
  raus(a, sieg) {
    const P = this.innen; if (!P) return; KNIFF.weg(); entferne(() => true); kistenWeg(); for (const w of G.wuerfe) W.scene.remove(w.m); for (const b of G.braende) for (const m of b.m) W.scene.remove(m); P.welt().aus(); const A = this.aussen; this.innen = null;
    for (const k of ['gegner', 'tiere', 'pferde', 'freunde', 'wuerfe', 'braende', 'pulver', 'scheiben']) G[k] = A[k]; W.cover = A.cover; P1.eigen = A.eigen; W.zeit = A.zeit; this.sicht(true); this.aussen = null;
    if (!sieg) { for (const k of P.waffen) if (!a.hatte[k]) delete P1.waffen[k]; if (!P1.waffen[P1.waffe]) { P1.waffe = a.waffe; P1.modell.setWaffe(a.waffe); } }
    P1.griff = null; P1.pos.set(this.vor[0], 0, this.vor[1]); P1.pos.y = W.boden(this.vor[0], this.vor[1], W.hoehe(this.vor[0], this.vor[1]) + 0.5); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = false; P1.yaw = P.yaw + Math.PI; P1.pitch = 0;
    this.heim();
  },
  /* Nach dem Tod drüben: am letzten Kontrollpunkt der anderen Welt weiter */
  nochmal() { const a = Auftrag.akt; entferne(() => true); for (const w of G.wuerfe) W.scene.remove(w.m); G.wuerfe = []; for (const b of G.braende) b.t = 0; P1.reset(); P1.hp = 100; const m = P1.modell; m.fall = 0; m.tr = null; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.kopf.rotation.set(0, 0, 0); m.setWaffe(P1.waffe); P1.verband = Math.max(2, P1.verband); NEBEN[a.id].nochmal(a); },
  /* Licht, Himmel und Lampen der anderen Welt; läuft jedes Bild nach Himmel.update */
  blick(cam) { if (this.innen) this.innen.welt().blick(cam); },
  lampe(l, i) { this.innen.welt().lampe(l, i); }
};

/* ---------- Roboter ---------- */
Object.assign(GTYP, {
  robo: { hp: 90, w: 'blaster', dmg: 4, pause: [1, 2], nah: 10, mag: 7, pal: 'robo', roboter: true, strahl: 0xff4028, name: 'Wachroboter' },
  robostark: { hp: 190, w: 'blaster', dmg: 5.5, pause: [0.6, 1.2], nah: 7, mag: 12, pal: 'robostark', roboter: true, strahl: 0xff9020, name: 'Schwerer Wachroboter' },
  waechter: { hp: 2400, w: 'blaster', dmg: 7, pause: [0.25, 0.6], nah: 12, mag: 16, pal: 'waechter', roboter: true, strahl: 0xff2060, name: 'Der Wächter', boss: true, schild: true, gr: 1.4 },
  klinge: { hp: 1500, w: 'schwert', dmg: 24, pause: [1, 2], nah: 2, mag: 1, pal: 'klinge', roboter: true, name: 'Der Klingenmeister', boss: true, gr: 1.12 }
});
const ROBOFARBEN = { robo: { a: 0xc8ccd2, b: 0x3a3f46, c: 0x6c737c, licht: 0xff3a20 }, robostark: { a: 0xb06a28, b: 0x2c2a2a, c: 0x6a645c, licht: 0xffa020 }, waechter: { a: 0x24262e, b: 0x121318, c: 0xb08a3c, licht: 0xff2060 }, klinge: { a: 0x6a1a20, b: 0x17181c, c: 0xc8ccd2, licht: 0xff3a30 } };
/* Teile wie bei menschTeile, dazu leuchtende Augen und Brustlicht */
function roboTeile(id) {
  if (_menschCache[id]) return _menschCache[id]; const F = ROBOFARBEN[id], T = {}, neu = k => (T[k] = new Batch()), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), zyl = (r, l, n = 14) => new THREE.CylinderGeometry(r, r, l, n), kug = r => new THREE.SphereGeometry(r, 14, 10), stark = id !== 'robo';
  let b = neu('rumpf'); b.add(vloft([[-0.02, 0.085, 0.075], [0.1, 0.08, 0.07], [0.14, 0.1, 0.09]], 12), F.b).add(vloft([[0.12, 0.13, 0.1], [0.2, 0.175, 0.125], [0.34, 0.215, 0.145], [0.43, 0.2, 0.125], [0.475, 0.09, 0.08]], 8, 2), F.a).add(box(0.2, 0.12, 0.05), F.c, 0, 0.3, -0.13, 0.12).add(box(0.24, 0.24, 0.08), F.b, 0, 0.32, 0.14).add(zyl(0.028, 0.2), F.c, -0.07, 0.34, 0.19).add(zyl(0.028, 0.2), F.c, 0.07, 0.34, 0.19).add(zyl(0.045, 0.1), F.b, 0, 0.51, 0);
  for (const s of [-1, 1]) { b.add(kug(stark ? 0.105 : 0.082), F.a, s * 0.215, 0.41, 0, 0, 0, 0, 1, 0.85, 1); if (stark) b.add(box(0.13, 0.03, 0.2), F.c, s * 0.23, 0.5, 0, 0, 0, -s * 0.25); }
  b = neu('huefte'); b.add(vloft([[-0.12, 0.08, 0.075], [-0.04, 0.145, 0.105], [0.04, 0.14, 0.1], [0.07, 0.09, 0.08]], 8, 2), F.a).add(zyl(0.05, 0.3), F.b, 0, -0.05, 0, 0, 0, Math.PI / 2).add(box(0.1, 0.09, 0.03), F.c, 0, 0, -0.105);
  b = neu('kopf'); b.add(vloft([[0.0, 0.06, 0.07], [0.03, 0.082, 0.1], [0.12, 0.092, 0.112], [0.2, 0.082, 0.1], [0.24, 0.045, 0.06]], 10, 2), F.a).add(box(0.15, 0.055, 0.03), 0x0c0d10, 0, 0.125, -0.1).add(box(0.09, 0.05, 0.03), F.b, 0, 0.04, -0.09).add(zyl(0.03, 0.2), F.c, 0, 0.12, 0, 0, 0, Math.PI / 2).add(zyl(0.005, 0.13, 6), F.b, 0.085, 0.25, 0.03); if (stark) b.add(box(0.02, 0.05, 0.2), F.c, 0, 0.245, 0);
  b = neu('oberarm'); b.add(zyl(0.032, 0.27), F.b, 0, -0.14, 0).add(vloft([[-0.03, 0.05, 0.05], [-0.09, 0.058, 0.06], [-0.2, 0.046, 0.048]], 8, 2), F.a).add(kug(0.045), F.c, 0, -0.29, 0);
  b = neu('unterarm'); b.add(zyl(0.027, 0.22), F.b, 0, -0.11, 0).add(vloft([[-0.04, 0.046, 0.046], [-0.1, 0.055, 0.057], [-0.22, 0.038, 0.04]], 8, 2), F.a).add(box(0.05, 0.075, 0.07), F.b, 0, -0.28, 0); for (let i = 0; i < 3; i++) b.add(box(0.045, 0.02, 0.018), F.c, -0.02, -0.325, -0.024 + i * 0.024);
  b = neu('schenkel'); b.add(zyl(0.036, 0.42), F.b, 0, -0.21, 0).add(vloft([[0.0, 0.07, 0.08], [-0.1, 0.078, 0.088], [-0.32, 0.055, 0.062]], 8, 2), F.a).add(kug(0.055), F.c, 0, -0.44, 0);
  b = neu('wade'); b.add(zyl(0.03, 0.4), F.b, 0, -0.2, 0).add(vloft([[-0.06, 0.055, 0.06], [-0.14, 0.066, 0.078], [-0.34, 0.044, 0.052]], 8, 2), F.a).add(box(0.1, 0.05, 0.25), F.b, 0, -0.445, -0.05).add(box(0.085, 0.045, 0.13), F.a, 0, -0.41, -0.06, -0.2);
  for (const k in T) T[k] = T[k].geometry(); const l = (T.kopfL = new Batch()), r = (T.rumpfL = new Batch()); l.add(box(0.125, 0.018, 0.012), F.licht, 0, 0.128, -0.118).add(kug(0.009), F.licht, 0.085, 0.318, 0.03); r.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), F.licht, 0, 0.3, -0.162, Math.PI / 2 + 0.12).add(box(0.012, 0.16, 0.012), F.licht, -0.08, 0.34, 0.225).add(box(0.012, 0.16, 0.012), F.licht, 0.08, 0.34, 0.225); T.kopfL = l.geometry(); T.rumpfL = r.geometry(); return (_menschCache[id] = T);
}
class Roboter extends MenschAlt {
  constructor(pal, waffe) {
    roboTeile(pal); super(pal, waffe); const T = _menschCache[pal]; this.pal = pal; for (const o of [this.huefte, this.rumpf, this.kopf, ...this.oa, ...this.ua, ...this.sk, ...this.wa]) o.material = M.robo;
    this.glut = [[T.kopfL, this.kopf], [T.rumpfL, this.rumpf]].map(([g, o]) => { const m = new THREE.Mesh(g, M.licht); o.add(m); return m; }); if (pal === 'waechter') { this.root.scale.setScalar(GTYP.waechter.gr); this.schild = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: 0xff3a80, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.schild.scale.set(0.72, 1.15, 0.72); this.schild.position.y = 0.98; this.leib.add(this.schild); }
  }
  pose(dt, s) { super.pose(dt, s); if (s.tot) for (const m of this.glut) m.visible = Math.sin(this.fall * 60) > 0.3 && this.fall < 0.9; if (this.schild) { this.sg = damp(this.sg || 0, 0, 5, dt); this.schild.material.opacity = s.tot ? 0 : 0.045 + Math.sin(G.t * 4) * 0.015 + this.sg * 0.4; } }
}

/* Zweikampf mit dem Laserschwert: holt sichtbar aus (hol), schlägt (hieb) und steht danach offen (offen). Wer den Hieb abwehrt, öffnet ihn länger.
   Solange er die Klinge oben hat (nah), prallt fast alles ab, Schüsse immer. Mit weniger Leben schlägt er zwei- und dreimal hintereinander. */
class Klinge extends Gegner {
  constructor(x, z) {
    const p = SCHIFF.p(x, 0, z); super('klinge', p.x, p.z, { y: p.y + 0.5, gruppe: 'schiff', jagd: true }); this.leer = true; this.ph = 'nah'; this.pt = 1.6; this.serie = 0; this.seit = 1; this.yaw = Math.PI;
    this.mensch.root.scale.setScalar(GTYP.klinge.gr); const w = this.mensch.waffe; for (const m of w.schein) { m.material = m.material.clone(); m.material.color.set(0xff2a20); } Ton.play('schwertan', this.pos);
  }
  get offen() { return this.ph === 'offen'; }
  setz(ph, t) { this.ph = ph; this.pt = this.pd = t; this.traf = false; }
  schaden(d, dir, o = {}) {
    if (this.tot) return; const f = this.auge().add(V3(0, -0.35, 0)).addScaledVector(dir, -0.45);
    if (!o.schwert) { FX.funken(f, dir.clone().negate(), 0xff8070, 8); if (!(this.tonT > G.t)) { this.tonT = G.t + 0.12; Ton.play('abwehr', this.pos); } if (!this.sagt && !o.wo) { this.sagt = true; UI.meldung('Er wehrt jeden Schuss ab. Hier hilft nur die Klinge!'); } if (d < 9999) return; }
    else if (!this.offen && d < 9999) { FX.funken(f, dir.clone().negate(), 0xffd0c0, 18); Ton.play('abwehr', this.pos); G.wackel = Math.max(G.wackel, 0.2); if (!this.sagt2) { this.sagt2 = true; UI.meldung('Seine Klinge hält. Wehr erst seinen Hieb ab, dann steht er offen!'); } if (this.ph === 'nah') this.pt = Math.min(this.pt, 0.2); d *= 0.06; }
    super.schaden(d, dir, { ...o, leise: true });
  }
  update(dt) {
    if (this.tot) return super.update(dt); const p = this.wen(dt), dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 0.01, m = this.mensch, L = this.hp / this.maxHp, S = { leicht: 0.72, normal: 0.55, schwer: 0.42 }[OPT.schwer] || 0.55; this.zuck -= dt; this.zuSehen(); this.zust = 'kampf'; this.sieht = true; this.pt -= dt;
    let geht = false; const zu = v => { geht = true; this.geh(dt, p.pos.x - (dx / d) * 1.9, p.pos.z - (dz / d) * 1.9, v); }; if (p.hp <= 0) this.setz('nah', 2);
    if (this.ph === 'nah') {
      m.schwung = 0; if (d > 3.1) zu(d > 7 ? 5.2 : 3.4); else { geht = true; if (Math.random() < dt * 0.5) this.seit *= -1; const w = Math.atan2(-dz, -dx) + this.seit * 0.6; this.geh(dt, p.pos.x + Math.cos(w) * 2.6, p.pos.z + Math.sin(w) * 2.6, 1.7); if (this.pt <= 0 && p.hp > 0) { this.serie = L < 0.3 ? 3 : L < 0.6 ? 2 : 1; this.hol(S); } }
    } else if (this.ph === 'hol') { m.schwung = lerp(0.02, 0.15, 1 - this.pt / this.pd); if (d > 2.1) zu(3.6); if (this.pt <= 0) { this.setz('hieb', 0.3); Ton.play('schwung', this.pos); } }
    else if (this.ph === 'hieb') { m.schwung = lerp(0.15, 0.98, 1 - this.pt / this.pd); if (!this.traf && this.pt < 0.18) { this.traf = true; this.schlag(p, dx, dz, d); } if (this.ph === 'hieb' && this.pt <= 0) --this.serie > 0 ? this.hol(S * 0.72) : this.setz('offen', 0.85); }
    else { m.schwung = 0; if (this.pt <= 0) { this.setz('nah', rand(0.7, 1.5)); Ton.play('robo', this.pos); } }
    this.laden = this.offen ? 1 : 0; if (!geht) this.v.multiplyScalar(Math.exp(-9 * dt)); const b = Math.atan2(-dx, -dz); this.yaw = dampAngle(this.yaw, b, this.offen ? 1.5 : this.ph === 'hieb' ? 2 : 9, dt); this.pos.y = damp(this.pos.y, W.boden(this.pos.x, this.pos.z, this.pos.y), 16, dt); this.pose(dt, this.offen ? -0.35 : 0, 0);
    if (this.offen && Math.random() < dt * 16) FX.funken(this.pos.clone().add(V3(rand(-0.3, 0.3), 1.3, rand(-0.3, 0.3))), V3(0, 1, 0), 0xffd060, 2);
  }
  hol(t) { this.setz('hol', t); this.mensch.schwR = this.mensch.schwR === 1 ? -1 : 1; FX.funken(this.mensch.mund(), V3(0, 0.5, 0), 0xff5040, 6); Ton.play('schwertan', this.pos); }
  schlag(p, dx, dz, d) {
    if (d > 3.2 || p.hp <= 0 || Math.abs(p.pos.y - this.pos.y) > 2) return; const q = V3(dx / d, 0, dz / d);
    if (p.wehrtAb && p.wehrtAb(q)) { const o = p.auge().addScaledVector(q, -0.7).add(V3(0, -0.15, 0)); FX.funken(o, q.clone().negate(), 0xffffff, 26); FX.funken(o, V3(0, 1, 0), 0xff8a60, 14); Ton.play('abwehr'); G.wackel = Math.max(G.wackel, 0.35); p.ruckP += 0.012; if (--this.serie > 0) this.hol(0.36); else { this.setz('offen', 1.9); this.pos.addScaledVector(q, -0.35); W.schieben(this.pos, 0.35); } }
    else { p.schaden(this.T.dmg * G.schwer, this.pos); FX.funken(p.auge().addScaledVector(q, -0.5), q, 0xff6050, 8); }
  }
}

/* ---------- Das Raumschiff ---------- */
const SCHIFF = {
  g: null, cols: [], cover: [], tueren: [], lampen: [], alarm: 0,
  /* Räume: x0, x1, z0, z1, Höhe; Bug bei -z */
  R: { fracht: [-9, 9, 0, 18, 5], gang1: [-2.6, 2.6, -9, 0, 3.4], waffen: [-10, 10, -27, -9, 5], kern: [-32, -10, -27, -9, 6.4], tresor: [10, 28, -27, -9, 5], gang2: [-2.6, 2.6, -37, -27, 3.4], bruecke: [-15, 15, -62, -37, 7] },
  NAME: { fracht: 'Frachtraum', waffen: 'Waffenkammer', kern: 'Maschinenraum', tresor: 'Archiv', bruecke: 'Brücke' },
  p(x, y, z) { return V3(this.o[0] + x, this.o[1] + y, this.o[2] + z); },
  /* Bauteile: Kasten mit Kollision, leuchtender Kasten */
  kasten(w, h, d, f, x, y, z, fest = true, o = {}) { this.B.box(w, h, d, f, x, y, z, { scale: 0.25, vary: 0.04, vert: false, ...o }); if (fest) this.col(w, h, d, x, y, z); },
  col(w, h, d, x, y, z) { const a = this.p(x - w / 2, y - h / 2, z - d / 2), c = W.addCol({ t: 'b', x0: a.x, x1: a.x + w, y0: a.y, y1: a.y + h, z0: a.z, z1: a.z + d, mat: 'eisen', off: true }); this.cols.push(c); return c; },
  hell(w, h, d, f, x, y, z, rx = 0, ry = 0, rz = 0) { this.L.add(new THREE.BoxGeometry(w, h, d), f, x, y, z, rx, ry, rz); },
  deckung(x, z, r) { const p = this.p(x, 0, z); this.cover.push({ x: p.x, z: p.z, r }); },
  /* Wand von a nach b auf einer Achse, mit Öffnungen [Mitte, Breite, Höhe, unten] */
  wand(achse, fest, a, b, h, innen, oeff = []) {
    const d = 0.3, m = fest + innen * d / 2, W_ = 0xaab0b8, stueck = (u, v, y0, y1) => { if (v - u < 0.02 || y1 - y0 < 0.02) return; achse === 'x' ? this.kasten(v - u, y1 - y0, d, W_, (u + v) / 2, (y0 + y1) / 2, m) : this.kasten(d, y1 - y0, v - u, W_, m, (y0 + y1) / 2, (u + v) / 2); };
    let u = a; for (const [c, w, hh, unten = 0] of oeff.slice().sort((p, q) => p[0] - q[0])) { stueck(u, c - w / 2, 0, h); stueck(c - w / 2, c + w / 2, hh, h); stueck(c - w / 2, c + w / 2, 0, unten); u = c + w / 2; } stueck(u, b, 0, h);
    /* Rippen, Sockel und Lichtband */
    const frei = q => !oeff.some(([c, w]) => Math.abs(q - c) < w / 2 + 0.35), n = Math.max(1, Math.round((b - a) / 3.6)), i0 = fest + innen * (d + 0.08); for (let i = 0; i <= n; i++) { const q = clamp(lerp(a, b, i / n), a + 0.45, b - 0.45); if (frei(q)) achse === 'x' ? this.kasten(0.28, h, 0.16, 0x5c636c, q, h / 2, i0, false) : this.kasten(0.16, h, 0.28, 0x5c636c, i0, h / 2, q, false); }
    for (let i = 0; i < n * 2; i++) { const q0 = lerp(a, b, i / (n * 2)), q1 = lerp(a, b, (i + 1) / (n * 2)), q = (q0 + q1) / 2, l = q1 - q0; if (!frei(q0) || !frei(q1) || !frei(q)) continue; const z = fest + innen * (d + 0.015); if (achse === 'x') { this.kasten(l, 0.35, 0.05, 0x3a4048, q, 0.18, z, false); this.hell(l, 0.045, 0.02, 0x7fdcff, q, 2.55, z); } else { this.kasten(0.05, 0.35, l, 0x3a4048, z, 0.18, q, false); this.hell(0.02, 0.045, l, 0x7fdcff, z, 2.55, q); } }
  },
  raum(n, o) {
    const [x0, x1, z0, z1, h] = this.R[n], w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; this.kasten(w, 0.5, d, 0x6b727b, mx, -0.25, mz); this.kasten(w, 0.4, d, 0x7c838c, mx, h + 0.2, mz);
    this.wand('x', z0, x0, x1, h, 1, o.n); this.wand('x', z1, x0, x1, h, -1, o.s); this.wand('z', x0, z0, z1, h, 1, o.w); this.wand('z', x1, z0, z1, h, -1, o.o);
    /* Deckenlicht und Laufstreifen */
    const nx = Math.max(1, Math.round(w / 7)), nz = Math.max(1, Math.round(d / 6)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = lerp(x0, x1, (i + 0.5) / nx), z = lerp(z0, z1, (k + 0.5) / nz); this.kasten(1.9, 0.08, 0.75, 0x4a5058, x, h - 0.03, z, false); this.hell(1.6, 0.03, 0.45, 0xf2f8ff, x, h - 0.08, z); this.lampen.push(this.p(x, h - 0.7, z)); }
    for (const s of [-1, 1]) if (w > 4) this.hell(0.05, 0.012, d - 1.2, 0x2f7fa8, mx + s * (w / 2 - 0.75), 0.004, mz);
  },
  /* Schiebetür; achse x: Durchgang in z-Richtung */
  tuer(id, x, z, achse, w = 3, h = 3) {
    const t = { id, k: 0, zu: false, p: null, fl: [] }, b = new Batch(), q = achse === 'x'; b.box(w / 2, h, 0.16, 0x868d96, 0, 0, 0, { scale: 0.25, vary: 0 }).box(0.07, h, 0.2, 0x2c3036, w / 4 - 0.035, 0, 0, { vary: 0 }).box(w / 2 - 0.3, 0.5, 0.2, 0x5c636c, -0.05, 0.4, 0, { vary: 0 }); const geo = b.geometry();
    for (const s of [1, -1]) { const m = new THREE.Mesh(geo, M.schiff); m.receiveShadow = true; m.rotation.y = (q ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0); this.g.add(m); t.fl.push({ m, s }); } t.w = w; t.h = h; t.x = x; t.z = z; t.q = q; t.c = this.col(q ? w : 0.3, h, q ? 0.3 : w, x, h / 2, z); t.p = this.p(x, 0, z);
    for (const s of [-1, 1]) q ? this.kasten(0.3, h + 0.25, 0.75, 0x4a5058, x + s * (w / 2 + 0.12), (h + 0.25) / 2, z, false) : this.kasten(0.75, h + 0.25, 0.3, 0x4a5058, x, (h + 0.25) / 2, z + s * (w / 2 + 0.12), false); q ? this.kasten(w + 0.5, 0.35, 0.75, 0x4a5058, x, h + 0.17, z, false) : this.kasten(0.75, 0.35, w + 0.5, 0x4a5058, x, h + 0.17, z, false);
    t.li = new THREE.Mesh(q ? new THREE.BoxGeometry(w * 0.7, 0.07, 0.79) : new THREE.BoxGeometry(0.79, 0.07, w * 0.7), M.ampelAn); t.li.position.set(x, h + 0.17, z); this.g.add(t.li); this.tueren.push(t); this.stell(t); return t;
  },
  stell(t) { for (const { m, s } of t.fl) { const v = -s * (t.w / 4 + t.k * (t.w / 2 - 0.06)); m.position.set(t.x + (t.q ? v : 0), t.h / 2, t.z + (t.q ? 0 : s * (t.w / 4 + t.k * (t.w / 2 - 0.06)))); } },
  sperr(id, zu) { const t = this.tueren.find(q => q.id === id); t.zu = zu; t.li.material = zu ? M.ampelZu : M.ampelAn; },
  behaelter(x, z, w = 1.6, h = 1.15, d = 1.1, f = 0x8a6a34) { this.kasten(w, h, d, f, x, h / 2, z); for (const s of [-1, 1]) this.kasten(0.12, h + 0.05, d + 0.06, 0x3a4048, x + s * w * 0.36, h / 2 + 0.01, z, false); this.hell(w * 0.35, 0.05, 0.02, 0xffb030, x, h * 0.72, z + d / 2 + 0.02); this.deckung(x, z, Math.max(w, d) * 0.55); },
  /* Pult mit schrägem Bildschirm, r = Drehung (0: Vorderseite zeigt nach +z) */
  pult(x, z, r = 0, f = 0x38b8e8, w = 1.7) {
    const m = new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, z), t = new Batch(), l = new Batch(); t.box(w, 0.85, 0.5, 0x5c636c, 0, 0.42, 0, { scale: 0.25 }).box(w + 0.1, 0.07, 0.85, 0x3a4048, 0, 0.9, 0.1, { rx: 0.25 }).box(w, 0.75, 0.08, 0x2c3036, 0, 1.4, -0.2, { rx: -0.15 }); l.add(new THREE.BoxGeometry(w - 0.16, 0.6, 0.02), 0x0c2c3c, 0, 1.41, -0.145, -0.15); for (let i = 0; i < 6; i++) l.add(new THREE.BoxGeometry(0.1 + hash2(i, 4) * (w - 0.6), 0.03, 0.01), f, -w * 0.12 + hash2(i, 7) * 0.2, 1.2 + i * 0.085, -0.155 + i * -0.0105, -0.15); for (let i = 0; i < 9; i++) l.add(new THREE.BoxGeometry(0.08, 0.02, 0.05), [f, 0xffb030, 0xf04040, 0x60e080][Math.floor(hash2(i, 9) * 4)], -w * 0.4 + i * w * 0.1, 0.945 - 0.03, 0.12 + (i % 2) * 0.12, 0.25);
    for (const [q, B] of [[t, this.B], [l, this.L]]) { const v = V3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < q.p.length; i += 3) { v.set(q.p[i], q.p[i + 1], q.p[i + 2]).applyMatrix4(m); B.p.push(v.x, v.y, v.z); v.set(q.n[i], q.n[i + 1], q.n[i + 2]).applyMatrix3(nm); B.n.push(v.x, v.y, v.z); } for (const u of q.u) B.u.push(u); for (const c of q.c) B.c.push(c); }
    const quer = Math.abs(Math.sin(r)) > 0.5; this.col(quer ? 0.9 : w, 1.1, quer ? w : 0.9, x, 0.55, z); this.deckung(x, z, 0.9);
  },
  teil(b, mat, x, y, z) { const m = b.mesh(mat, false); m.position.set(x, y, z); this.g.add(m); return m; },

  baue() {
    const F = makeSurface(512, 3.2, (u, v) => { const n = 2, a = u * n, b = v * n, i = Math.floor(a), k = Math.floor(b), x = a - i, y = b - k, r = Math.min(x, 1 - x, y, 1 - y), fuge = r < 0.018 ? 1 : 0, ton = 0.8 + hash2(i, k, 3) * 0.14, in_ = hash2(i, k, 8) > 0.45 && x > 0.2 && x < 0.8 && y > 0.3 && y < 0.7 ? 1 : 0, rand_ = in_ && (x < 0.225 || x > 0.775 || y < 0.33 || y > 0.67) ? 1 : 0, niet = Math.hypot(Math.min(x, 1 - x) - 0.07, Math.min(y, 1 - y) - 0.07) < 0.014 ? 1 : 0, dreck = fbm(u * 6, v * 6, 4, 55, 6); const c = clamp(ton * (0.84 + dreck * 0.26) - fuge * 0.5 - rand_ * 0.22 + niet * 0.12 - in_ * 0.05, 0, 1); return { h: 0.6 - fuge * 0.5 - rand_ * 0.3 + niet * 0.3 - in_ * 0.08 + dreck * 0.05, c: [c * 0.97, c * 0.99, c] }; });
    M.schiff = new THREE.MeshStandardMaterial({ ...F, vertexColors: true, roughness: 0.5, metalness: 0.45, normalScale: new THREE.Vector2(0.55, 0.55) }); M.robo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.6 }); M.ampelAn = new THREE.MeshBasicMaterial({ color: 0x4fe08a, toneMapped: false, fog: false }); M.ampelZu = new THREE.MeshBasicMaterial({ color: 0xff3a28, toneMapped: false, fog: false });
    this.g = new THREE.Group(); this.g.position.set(...this.o); this.B = new Batch(); this.L = new Batch(); const T = [0, 3, 3];
    this.raum('fracht', { n: [T] }); this.raum('gang1', { n: [T], s: [T] }); this.raum('waffen', { s: [T], n: [T], w: [[-18, 3, 3]], o: [[-18, 3, 3]] }); this.raum('kern', { o: [[-18, 3, 3]], w: [[-18, 11, 4.6, 1.1]] }); this.raum('tresor', { w: [[-18, 3, 3]], o: [[-18, 7, 3.6, 1.1]] }); this.raum('gang2', { s: [T], n: [T] }); this.raum('bruecke', { s: [T], n: [[0, 26, 6, 1]], w: [[-52, 12, 5.4, 1.1]], o: [[-52, 12, 5.4, 1.1]] });
    /* Fenster: Streben und unsichtbare Sperre */
    const fenster = (q, fest, m, w, h, u) => { q === 'x' ? this.col(w, h - u, 0.3, m, (h + u) / 2, fest) : this.col(0.3, h - u, w, fest, (h + u) / 2, m); const n = Math.round(w / 3.4); for (let i = 0; i <= n; i++) { const a = m - w / 2 + (i / n) * w; q === 'x' ? this.kasten(0.16, h - u, 0.3, 0x3a4048, a, (h + u) / 2, fest, false) : this.kasten(0.3, h - u, 0.16, 0x3a4048, fest, (h + u) / 2, a, false); } for (const y of [u, h]) q === 'x' ? this.kasten(w, 0.16, 0.5, 0x3a4048, m, y, fest, false) : this.kasten(0.5, 0.16, w, 0x3a4048, fest, y, m, false); };
    fenster('x', -61.85, 0, 26, 6, 1); fenster('z', -14.85, -52, 12, 5.4, 1.1); fenster('z', 14.85, -52, 12, 5.4, 1.1); fenster('z', -31.85, -18, 11, 4.6, 1.1); fenster('z', 27.85, -18, 7, 3.6, 1.1);
    this.tuer('gang1', 0, 0, 'x'); this.tuer('waffen', 0, -9, 'x'); this.tuer('kern', -10, -18, 'z'); this.tuer('tresor', 10, -18, 'z'); this.tuer('gang2', 0, -27, 'x'); this.tuer('bruecke', 0, -37, 'x');
    /* Frachtraum */
    for (const [x, z, w, h, d, f] of [[-6.4, 4, 2, 1.3, 1.4, 0x8a6a34], [-6.6, 6.2, 1.5, 1, 1.2, 0x4a6a58], [-6.4, 4, 1.4, 1, 1.1, 0x6a5a88], [6.5, 9, 1.8, 1.3, 2.4, 0x4a5a78], [6.6, 12.4, 1.6, 1.1, 1.6, 0x8a6a34], [-6.4, 13, 2, 2.2, 2, 0x5c636c]]) this.behaelter(x, z, w, h, d, f); this.pult(3.6, 3, 0, 0x46e6ff);
    /* Waffenkammer: Ständer in der Mitte, Regale, Deckung */
    this.kasten(1.5, 0.95, 1.5, 0x4a5058, 0, 0.47, -18); this.hell(1.54, 0.05, 1.54, 0x46e6ff, 0, 0.9, -18); this.deckung(0, -18, 1); for (const [x, z] of [[-5.8, -13], [5.8, -13], [-5.8, -23], [5.8, -23]]) { this.kasten(2.2, 1.2, 0.8, 0x5c636c, x, 0.6, z); this.hell(1.8, 0.04, 0.02, 0xffb030, x, 0.95, z + 0.42); this.hell(1.8, 0.04, 0.02, 0xffb030, x, 0.95, z - 0.42); this.deckung(x, z, 1.1); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { this.kasten(0.1, 1.2, 0.9, 0x2c3036, s * 9.6, 1.5, -11.2 - i * 1.15 - (i > 1 ? 9.2 : 0), false); this.hell(0.02, 0.9, 0.05, 0x46e6ff, s * 9.53, 1.5, -11.2 - i * 1.15 - (i > 1 ? 9.2 : 0)); }
    /* Maschinenraum: Reaktor, Rohre, Kerne auf Sockeln */
    this.B.add(new THREE.CylinderGeometry(2.1, 2.5, 0.8, 28), 0x4a5058, -21, 0.4, -18).add(new THREE.CylinderGeometry(2.4, 1.9, 1.1, 28), 0x4a5058, -21, 5.85, -18); this.col(4, 6.4, 4, -21, 3.2, -18); this.deckung(-21, -18, 2.6); for (let i = 0; i < 6; i++) { const a = i * 1.047; this.B.add(new THREE.CylinderGeometry(0.12, 0.12, 4.6, 10), 0x7c838c, -21 + Math.cos(a) * 1.85, 3.1, -18 + Math.sin(a) * 1.85); }
    for (const [x, z] of [[-28.5, -12], [-28.5, -24], [-13.5, -24.5]]) { this.B.add(new THREE.CylinderGeometry(0.5, 0.65, 1, 18), 0x5c636c, x, 0.5, z); this.col(1, 1, 1, x, 0.5, z); this.L.add(new THREE.TorusGeometry(0.5, 0.03, 8, 28), 0xffb030, x, 1, z, Math.PI / 2); } for (const [x, z] of [[-16, -12.2], [-25.6, -13.4], [-26, -22.4], [-16.4, -22.6]]) this.behaelter(x, z, 1.7, 1.2, 1, 0x4a5a78);
    for (const y of [4.4, 5]) for (const z of [-9.7, -26.3]) this.B.add(new THREE.CylinderGeometry(0.16, 0.16, 21, 12), y > 4.5 ? 0xa05a30 : 0x7c838c, -21, y, z, 0, 0, Math.PI / 2);
    /* Archiv: Vitrine mit Laserschwert, Säulen als Deckung */
    this.kasten(1.3, 0.95, 1.3, 0x3a4048, 22, 0.47, -18); this.hell(1.34, 0.05, 1.34, 0x4a8cff, 22, 0.9, -18); for (const [x, z] of [[15, -13.4], [15, -22.6], [20.5, -12.8], [20.5, -23.2], [26, -13], [26, -23]]) { this.kasten(0.8, 5, 0.8, 0x5c636c, x, 2.5, z); for (const s of [-1, 1]) this.hell(0.06, 2.6, 0.82, 0x3a6aff, x + s * 0.2, 2, z); this.deckung(x, z, 0.65); }
    /* Brücke: Kommandostand, Pulte, Säulen */
    this.kasten(8, 0.35, 5, 0x5c636c, 0, 0.17, -56); this.hell(8.04, 0.04, 5.04, 0x7fdcff, 0, 0.3, -56); this.kasten(1.1, 0.5, 1, 0x2c3036, 0, 0.6, -55); this.kasten(1.1, 1.5, 0.2, 0x2c3036, 0, 1.4, -54.4); this.pult(0, -57.6, 0, 0x60e080, 2.6); for (const s of [-1, 1]) { this.pult(s * 6.5, -58.5, 0, 0x38b8e8, 2.4); this.pult(s * 11.5, -57, -s * Math.PI / 2, 0xffb030, 2.2); this.behaelter(s * 6, -46, 2.4, 1.2, 0.9, 0x5c636c); this.behaelter(s * 11, -41.5, 1.2, 1.2, 2, 0x5c636c); this.kasten(1, 7, 1, 0x4a5058, s * 8, 3.5, -51); this.hell(1.03, 5, 0.1, 0x7fdcff, s * 8, 3, -51); this.deckung(s * 8, -51, 0.8); }
    /* Tor nach Hause: im Frachtraum erloschen, auf der Brücke nach dem Sieg offen */
    const bogen = (x, z) => { this.B.add(new THREE.TorusGeometry(1.45, 0.17, 10, 40), 0x3a4048, x, 1.5, z); this.L.add(new THREE.TorusGeometry(1.3, 0.025, 8, 40), 0x46c8ff, x, 1.5, z + 0.12); this.kasten(2.2, 0.2, 1, 0x3a4048, x, 0.1, z); }; bogen(0, 16.4); bogen(0, -40.2 + 1.4); this.tor = [[0, 16.4], [0, -38.8]].map(([x, z]) => { const s = portalScheibe(1.3, 0x46c8ff); s.position.set(x, 1.5, z); this.g.add(s); return s; });
    this.g.add(this.B.mesh(M.schiff, false), this.L.mesh(M.licht, false)); this.B = this.L = null;
    /* Bewegliches */
    this.reaktor = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.6, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x46e6ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.reaktor.position.set(-21, 3, -18); this.g.add(this.reaktor);
    this.kerne = [[-28.5, -12], [-28.5, -24], [-13.5, -24.5]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), M.ampelZu); m.position.set(x, 1.6, z); this.g.add(m); return m; });
    this.feld = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x4a8cff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.feld.position.set(22, 1.5, -18); this.g.add(this.feld); this.feldCol = this.col(2.3, 3, 2.3, 22, 1.5, -18);
    this.fundB = waffenModell('blaster'); this.fundB.position.set(0, 1.35, -18); this.fundB.scale.setScalar(1.7); this.fundS = waffenModell('schwert'); this.fundS.position.set(22, 1.3, -18); this.g.add(this.fundB, this.fundS);
    /* Medizin- und Energiestationen an der Wand: [Art, x, z] */
    this.station = [['heil', 8.4, 4], ['heil', -7.4, -26.4], ['energie', 7.4, -26.4], ['heil', -12.6, -9.7], ['heil', 12.6, -9.7], ['energie', 12.6, -26.4], ['heil', 2, -28.4], ['energie', -2, -28.4]].map(([art, x, z]) => { const b = new Batch(), h = art === 'heil'; b.add(new THREE.BoxGeometry(0.6, 0.6, 0.25), 0xe8ecf0, 0, 0, 0); const l = new Batch(), c = h ? 0x60e080 : 0x46e6ff; for (const s of [0.13, -0.13]) { if (h) l.add(new THREE.BoxGeometry(0.34, 0.1, 0.01), c, 0, 0, s).add(new THREE.BoxGeometry(0.1, 0.34, 0.01), c, 0, 0, s); else l.add(new THREE.BoxGeometry(0.12, 0.36, 0.01), c, 0, 0, s).add(new THREE.BoxGeometry(0.3, 0.06, 0.01), c, 0, 0.05, s); } const k = this.teil(b, M.robo, x, 1.3, z), q = this.teil(l, M.licht, x, 1.3, z); if (Math.abs(x) > 8 && z > 0) k.rotation.y = q.rotation.y = Math.PI / 2; return { art, p: this.p(x, 0, z), q, voll: true }; });
    this.himmel(); W.scene.add(this.g);
  },
  /* Sterne und Planet, wandern mit der Kamera mit */
  himmel() {
    const s = (this.all = new THREE.Group()), r = seeded(12), n = 2600, P = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i++) { const v = V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(200), h = Math.pow(r(), 3) * 0.95 + 0.12; P.set([v.x, v.y, v.z], i * 3); c.set([0xffffff, 0xcfe0ff, 0xffe0c0][Math.floor(r() * 3)]).multiplyScalar(h); C.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false, depthWrite: false })); st.frustumCulled = false; s.add(st);
    /* der rote Planet da unten: Wüste, ein paar Meere, Wolken */
    const t = makeCanvasTex(1024, 512, (q, w, h) => { const I = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h, a = fbm(u * 8, v * 5, 6, 91, 0), m = fbm(u * 5 + 3, v * 4, 5, 17, 0), wo = smooth(0.52, 0.72, fbm(u * 10, v * 14, 5, 44, 0)), o = (y * w + x) * 4; let f = m < 0.42 ? [38, 74, 104] : a > 0.56 ? [122, 62, 38] : a > 0.46 ? [186, 106, 62] : [206, 146, 92]; f = f.map(k => lerp(k * (0.75 + a * 0.5), 238, wo * 0.8)); I.data[o] = f[0]; I.data[o + 1] = f[1]; I.data[o + 2] = f[2]; I.data[o + 3] = 255; } q.putImageData(I, 0, 0); });
    const pl = (this.planet = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), new THREE.ShaderMaterial({ uniforms: { m: { value: t }, l: { value: V3(-0.55, 0.5, 0.65).normalize() } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 u; varying vec3 n,v; uniform sampler2D m; uniform vec3 l; void main(){ float d=max(0.,dot(n,l)); float r=pow(1.-max(0.,dot(n,v)),3.); vec3 c=texture2D(m,u).rgb*(d*1.5+.015)+vec3(.35,.6,1.)*r*(d*1.3+.04); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }))); pl.position.set(45, -42, -135); s.add(pl); s.visible = false; W.scene.add(s);
  },
  /* ---------- Betreten, Verlassen ---------- */
  an(P) {
    this.o = P.mitte; if (!this.g) { this.baue(); } this.g.visible = this.all.visible = true; for (const c of this.cols) c.off = false; W.cover = this.cover; this.alarm = 0; for (const s of this.station) { s.voll = true; s.q.visible = true; }
    if (!this.env) { const s = new THREE.Scene(), wand = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: 0x3a424c, side: THREE.BackSide })); s.add(wand); for (const [x, y, z, w, h, d, c] of [[0, 4.8, 0, 7, 0.2, 7, 0xffffff], [9.8, 1, 0, 0.2, 0.7, 16, 0x8ad8ff], [-9.8, 1, 0, 0.2, 0.7, 16, 0x8ad8ff], [0, 1, -9.8, 16, 0.7, 0.2, 0xbfe8ff]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4) })); m.position.set(x, y, z); s.add(m); } this.env = Himmel.pmrem.fromScene(s, 0.02, 0.1, 60).texture; }
    MAIN.scene.environment = MAIN.vmScene.environment = this.env;
  },
  aus() { this.g.visible = this.all.visible = false; for (const c of this.cols) c.off = true; },
  blick(cam) {
    this.all.position.copy(cam.position); this.planet.rotation.y = G.t * 0.006; const f = W.scene.fog, rot = this.alarm > 0 ? (Math.sin(G.t * 5) * 0.5 + 0.5) * Math.min(1, this.alarm) : 0; f.color.set(0x0a0f16); Himmel.sonne.intensity = 0; Himmel.hemi.intensity = 0.62 - rot * 0.25; Himmel.hemi.color.set(0xd4e4f4).lerp(new THREE.Color(0xff5040), rot); Himmel.nacht = 0.6;
    const v = MAIN.vmL; v.color.set(0xe8f2ff); v.intensity = 1.5 - rot * 0.5; v.position.set(0.3, 1, 0.4); if (Himmel.envNeu) { MAIN.scene.environment = this.env; Himmel.envNeu = false; MAIN.vmScene.environment = this.env; }
  },
  lampe(l, i) { if (!i) { this.nahL = this.lampen.map(p => [p, p.distanceToSquared(P1.pos)]).sort((a, b) => a[1] - b[1]); } l.position.copy(this.nahL[i][0]); l.color.set(this.alarm > 0 && Math.sin(G.t * 5) > 0 ? 0xff6a50 : 0xe4f0ff); l.intensity = 26; },
  /* Jetpack: im Archiv neben dem Schwert; wer das Schiff schon befreit hat, findet es gleich im Frachtraum */
  jetPlatz() { return Auftrag.siege('portal_raumschiff') ? [-5.5, 9] : [18, -21.5]; },
  jetZeig(dt) { const [x, z] = this.jetPlatz(); if (!this.fundJ) { this.fundJ = GERAET.jetBau(); this.fundJ.scale.setScalar(1.7); this.g.add(this.fundJ); } this.fundJ.visible = !P1.up.jetpack && !NETZ.drin; this.fundJ.position.set(x, 1.3 + Math.sin(G.t * 2) * 0.06, z); this.fundJ.rotation.y += dt * 0.9; },
  tick(dt) { this.jetZeig(dt);
    this.alarm = Math.max(0, this.alarm - dt); this.fundB.rotation.y += dt * 0.9; this.fundS.rotation.y += dt * 0.7; this.reaktor.material.opacity = 0.3 + Math.sin(G.t * 3) * 0.1; for (const k of this.kerne) k.rotation.y += dt * 1.3; this.feld.material.opacity = 0.28 + Math.sin(G.t * 6) * 0.07; if ((this.st = (this.st || 0) - dt) <= 0) { this.st = 1.25; Ton.play('summ', this.p(P1.pos.x - this.o[0] + 14, 0, P1.pos.z - this.o[2])); }
    for (const t of this.tueren) { const nah = !t.zu && (dist2d(t.p.x, t.p.z, P1.pos.x, P1.pos.z) < 3.8 || (NETZ.drin && [...NETZ.gast.values()].some(q => q.da && dist2d(t.p.x, t.p.z, q.pos.x, q.pos.z) < 3.8)) || G.gegner.some(g => !g.tot && dist2d(t.p.x, t.p.z, g.pos.x, g.pos.z) < 2.6)), v = t.k; t.k = clamp(t.k + (nah ? dt : -dt) * 2.6, 0, 1); if (v === 0 && t.k > 0) Ton.play('tor', t.p); if (v !== t.k) { this.stell(t); t.c.off = t.k > 0.45; } }
  },
  /* Medizin und Energie an der Wand; in der Runde hat jeder seine eigenen */
  stationen(add) { for (const q of this.station) if (q.voll && (q.art === 'heil' ? P1.hp < P1.maxHp : P1.waffen.blaster && P1.mun.zelle < P1.maxMun('zelle'))) add(q.p, 2.1, q.art === 'heil' ? 'Medizinstation benutzen' : 'Energiezellen nehmen', () => { q.voll = false; q.q.visible = false; if (q.art === 'heil') { P1.hp = P1.maxHp; Ton.play('heil'); UI.meldung('Du bist geheilt'); } else { P1.gibMun('zelle', 96); Ton.play('laden'); UI.meldung('Energiezellen aufgefüllt'); } }, 0.4); },
  wo() { const x = P1.pos.x - this.o[0], z = P1.pos.z - this.o[2]; return Object.keys(this.R).find(k => { const r = this.R[k]; return x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]; }) || ''; },
  robo(typ, x, z, o = {}) { const p = this.p(x, 0, z), g = new Gegner(typ, p.x, p.z, { y: p.y + 0.5, gruppe: 'schiff', ...o }); g.leer = true; g.yaw = rand(6.28); if (o.jagd) { FX.funken(p.clone().add(V3(0, 1, 0)), V3(0, 1, 0), 0x46c8ff, 24); Ton.play('robo', p); } return g; },
  /* Plan des Schiffs für Minikarte und Karte: f rechnet Schiffsmeter in Bildpunkte um */
  plan(g, f, s) { g.fillStyle = '#0c141c'; for (const k in this.R) { const [x0, x1, z0, z1] = this.R[k], a = f(x0, z0), b = f(x1, z0), c = f(x1, z1), d = f(x0, z1); g.fillStyle = '#2c4254'; g.strokeStyle = '#7fdcff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath(); g.fill(); g.stroke(); } const P = (x, z, c, r) => { const [a, b] = f(x, z); g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }; for (const t of this.tueren) P(t.x, t.z, t.zu ? '#ff4a38' : '#4fe08a', s * 0.6); for (const q of this.station) if (q.voll) P(q.p.x - this.o[0], q.p.z - this.o[2], q.art === 'heil' ? '#60e080' : '#46e6ff', s * 0.55); if (!NETZ.gegen) for (const e of G.gegner) if (!e.tot && (e.markiert || e.zust === 'kampf')) P(e.pos.x - this.o[0], e.pos.z - this.o[2], '#e2492e', s * 0.8); NETZ.punkte((q, c, r) => P(q.x - this.o[0], q.z - this.o[2], c, r), s * 0.8); const z = Mission.ziel(); if (z) P(z.x - this.o[0], z.z - this.o[2], '#f3c14b', s); },
  mini(g) { const S = 180, k = 3.2, x = P1.pos.x - this.o[0], z = P1.pos.z - this.o[2]; g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip(); g.fillStyle = '#0c141c'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); g.rotate(P1.yaw); this.plan(g, (a, b) => [(a - x) * k, (b - z) * k], 5); g.restore(); },
  karte(g, S) { const k = S / 92, f = (a, b) => [S / 2 + (a + 2) * k, S / 2 + (b + 22) * k]; g.fillStyle = '#0c141c'; g.fillRect(0, 0, S, S); this.plan(g, f, 9); g.textAlign = 'center'; g.font = 'bold 24px Georgia,serif'; g.fillStyle = '#d8f2ff'; for (const n in this.NAME) { const r = this.R[n]; g.fillText(this.NAME[n], ...f((r[0] + r[1]) / 2, r[2] + 4)); } const [x, y] = f(P1.pos.x - this.o[0], P1.pos.z - this.o[2]); g.save(); g.translate(x, y); g.rotate(-P1.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 6); g.lineTo(-10, 11); g.closePath(); g.fill(); g.restore(); }
};

/* ---------- Auftrag im Raumschiff ---------- */
const _zielen = () => (TOUCH.an ? 'Tippe auf den Zielen-Knopf (Kreis mit Kreuz)' : 'Halte die rechte Maustaste'), ORA = 'Stimme des Schiffs';
/* start läuft auch nach einem Tod noch einmal, muss also alles selbst herstellen; cp = Platz für den Neuanfang [x, z, Blickrichtung] */
const SCHIFFSCHRITTE = [
  { cp: [0, 14.4, 0], text: 'Wo bist du? Sieh dir das leuchtende Pult an', ziel: a => SCHIFF.p(3.6, 1, 3.9), start(a) { a.pult = false; },
    aktion(a, add) { add(SCHIFF.p(3.6, 0, 4.1), 2.4, 'Leuchtendes Pult berühren', () => { a.pult = true; Ton.play('robo'); UI.dialog([[ORA, 'Besucher erkannt. Kleidung: sehr alt. Hut oder Federn: unbekannt.'], ['Du', 'Wer spricht da? Und wo ist mein Pferd?'], [ORA, 'Du bist auf einem Raumschiff, weit über deinem Tal. Der Wächter hat die Besatzung vertrieben und das Tor gesperrt.'], [ORA, 'Hilf mir, dann bringe ich dich heim. In der Waffenkammer liegt etwas Besseres als dein Schießeisen.']]); }); }, fertig: a => a.pult },
  { cp: [0, 3, 0], text: 'Geh in die Waffenkammer und nimm dir den Blaster', ziel: () => SCHIFF.p(0, 1, -18), start(a) { a.nahm = false; SCHIFF.sperr('gang1', false); SCHIFF.sperr('waffen', false); SCHIFF.fundB.visible = true; },
    aktion(a, add) { add(SCHIFF.p(0, 0, -18), 2.6, 'Blaster nehmen', () => { a.nahm = true; SCHIFF.fundB.visible = false; P1.gibWaffe('blaster'); P1.gibMun('zelle', 72); }, 0.4); }, fertig: a => a.nahm },
  { cp: [0, -15, 0], text: () => `Alarm! Schalte die Wachroboter aus: noch ${lebt('schiff')}`, ziel: () => null, start() { SCHIFF.alarm = 14; Ton.play('alarm'); UI.dialog([[ORA, 'Der Wächter hat dich bemerkt. Halte die Schusstaste gedrückt, die Energiezelle lädt sich von selbst wieder auf.']]); for (const [x, z] of [[-7.5, -20], [7.5, -20], [-7, -11.5], [7, -11.5]]) SCHIFF.robo('robo', x, z, { jagd: true }); }, fertig: () => lebt('schiff') === 0 },
  { cp: [-6.5, -18, Math.PI / 2], text: a => `Starte im Maschinenraum die drei Energiekerne: ${a.kern.filter(Boolean).length} von 3`, ziel(a) { const i = a.kern.indexOf(0); return i < 0 ? null : SCHIFF.p(SCHIFF.kerne[i].position.x, 1, SCHIFF.kerne[i].position.z); },
    start(a) { a.kern = [0, 0, 0]; for (const k of SCHIFF.kerne) k.material = M.ampelZu; SCHIFF.sperr('kern', false); UI.dialog([[ORA, 'Gut geschossen. Das Archiv liegt hinter einem Kraftfeld. Starte die drei Energiekerne, dann kann ich es abschalten.'], [ORA, 'Die Wachen im Maschinenraum wissen noch nichts von dir.']]); for (const [t, x, z] of [['robo', -15, -14.5], ['robo', -26.5, -17], ['robostark', -23, -24], ['robo', -17, -25]]) SCHIFF.robo(t, x, z); },
    aktion(a, add) { SCHIFF.kerne.forEach((k, i) => { if (!a.kern[i]) add(SCHIFF.p(k.position.x, 0, k.position.z), 2.1, 'Energiekern starten', () => { a.kern[i] = 1; k.material = M.ampelAn; Ton.play('portal'); FX.funken(SCHIFF.p(k.position.x, 1.6, k.position.z), V3(0, 1, 0), 0x60e080, 20); const n = a.kern.filter(Boolean).length; if (n === 2) { SCHIFF.alarm = 6; for (const [x, z] of [[-12.5, -12], [-12.5, -20]]) SCHIFF.robo('robo', x, z, { jagd: true }); } }, 1.4); }); }, fertig: a => a.kern.every(Boolean) },
  { cp: [6.5, -18, -Math.PI / 2], text: 'Das Kraftfeld ist aus. Hol dir im Archiv das Laserschwert', ziel: () => SCHIFF.p(22, 1, -18), start(a) { a.nahm = false; SCHIFF.feld.visible = false; SCHIFF.feldCol.off = true; SCHIFF.fundS.visible = true; SCHIFF.sperr('tresor', false); entferne(g => g.gruppe === 'schiff' && !g.tot && g.zust !== 'kampf'); UI.dialog([[ORA, 'Das Kraftfeld ist aus. Im Archiv liegt die Klinge der alten Kapitänin. Nimm sie, sie wird dir gehorchen.'], [ORA, 'Daneben schwebt ein Jetpack. Die Besatzung braucht es nicht mehr.']]); },
    aktion(a, add) { add(SCHIFF.p(22, 0, -18), 2.5, 'Laserschwert nehmen', () => { a.nahm = true; SCHIFF.fundS.visible = false; P1.gibWaffe('schwert'); }, 0.4); }, fertig: a => a.nahm },
  { cp: [20, -18, Math.PI / 2], text: () => `Probiere das Laserschwert aus: noch ${lebt('schiff')} Roboter. ${_zielen()}, um Schüsse zurückzulenken`, ziel: () => null, start() { SCHIFF.alarm = 8; UI.dialog([[ORA, `${_zielen()} und sieh den Schützen an: Die Klinge wirft ihre Schüsse zurück.`]]); for (const [t, x, z] of [['robo', 12.5, -15], ['robo', 12.5, -21], ['robo', 13.5, -18]]) SCHIFF.robo(t, x, z, { jagd: true }); }, fertig: () => lebt('schiff') === 0 },
  { cp: [0, -24, 0], text: 'Geh auf die Brücke und stell den Wächter', ziel: () => SCHIFF.p(0, 1, -40), start() { SCHIFF.sperr('gang2', false); SCHIFF.sperr('bruecke', false); UI.dialog([[ORA, 'Jetzt zur Brücke. Der Wächter trägt einen Schild: Schüsse prallen fast alle ab. Die Klinge nicht, und zurückgelenkte Schüsse auch nicht.']]); }, fertig: () => P1.pos.z < SCHIFF.p(0, 0, -40.5).z },
  /* solo = gibt es nur allein, die Runde zählt diesen Schritt nicht mit (7i-bord.js) */
  { solo: true, cp: [0, -41.5, 0], text: a => a.meister.offen ? 'Jetzt! Schlag zu, solange er offen steht' : `Zweikampf: ${_zielen()}, um seinen Hieb abzuwehren. Danach steht er offen`, ziel: a => (a.meister.pos.distanceTo(P1.pos) > 14 && !a.meister.tot ? a.meister.pos : null),
    start(a) { SCHIFF.sperr('bruecke', true); SCHIFF.alarm = 5; P1.waffen.schwert = 1; P1.nimm('schwert', false); a.meister = new Klinge(0, -50); UI.gross('Der Klingenmeister', 'Klinge gegen Klinge'); UI.dialog([['Der Klingenmeister', 'Die Klinge der Kapitänin. Zeig, ob du sie verdienst.'], [ORA, `Er war ihr Lehrer. ${_zielen()}, wenn er ausholt, und sieh ihn dabei an. Hat er zugeschlagen, bist du dran.`]]); }, fertig: a => a.meister.tot },
  { cp: [0, -41.5, 0], text: () => 'Besiege den Wächter mit dem Laserschwert' + (lebt('schiff') > 1 ? `, dazu ${lebt('schiff') - 1} Roboter` : ''), ziel: a => (a.boss && !a.boss.tot && a.boss.pos.distanceTo(P1.pos) > 14 ? a.boss.pos : null), start(a) { const neu = !P1.koennen.klingeblaster; if (P1.waffen.blaster && P1.waffen.schwert) { P1.lern('klingeblaster'); if (neu) P1.nimm('schwert', true); } P1.hp = P1.maxHp; SCHIFF.sperr('bruecke', true); SCHIFF.alarm = 9; a.phase = 0; a.boss = SCHIFF.robo('waechter', 0, -52.5, { jagd: true }); UI.dialog([...(neu ? [[ORA, 'Der Meister gibt sich geschlagen. Seine letzte Lektion: die Klinge rechts, der Blaster links. Beides zugleich.']] : []), ['Der Wächter', 'Eindringling. Dieses Schiff braucht keine Menschen mehr.']]); },
    immer(a) { const b = a.boss, f = b.hp / b.maxHp; if (!b.tot && ((a.phase === 0 && f < 0.66) || (a.phase === 1 && f < 0.33))) { a.phase++; SCHIFF.alarm = 6; UI.meldung('Der Wächter ruft Verstärkung'); for (const s of [-1, 1]) SCHIFF.robo(a.phase === 2 && s > 0 ? 'robostark' : 'robo', s * 12.5, -45, { jagd: true }); } }, fertig: a => a.boss.tot && lebt('schiff') === 0 },
  { cp: [0, -44, 0], text: 'Übernimm am Kommandopult das Schiff', ziel: () => SCHIFF.p(0, 1, -56.8), start(a) { a.pult = false; SCHIFF.sperr('bruecke', false); }, aktion(a, add) { add(SCHIFF.p(0, 0, -56.6), 2.4, 'Kommandopult übernehmen', () => { a.pult = true; Ton.play('robo'); UI.dialog([[ORA, 'Der Wächter ist abgeschaltet. Das Schiff gehört wieder sich selbst. Danke, Fremder.'], ['Du', 'Und wie komme ich heim?'], [ORA, 'Das Tor hinter dir ist offen. Behalte den Blaster und die Klinge. Und pass auf: Es gibt noch mehr solcher Tore.']]); }, 1); }, fertig: a => a.pult },
  { cp: [0, -44, Math.PI], text: 'Geh durch das Tor am Eingang der Brücke nach Hause', ziel: () => SCHIFF.p(0, 1, -39.6), start() { SCHIFF.tor[1].visible = true; Ton.play('portal'); }, aktion(a, add) { add(SCHIFF.p(0, 0, -39.8), 2.4, 'Nach Hause gehen', () => { if (Auftrag.warte) return; Auftrag.warte = true; Ton.play('portal'); UI.blende(() => { Auftrag.warte = false; if (Auftrag.akt !== a) return; Auftrag.ende(true, a.hatte.schwert ? 'Das Schiff grüßt dich' : 'Blaster und Laserschwert gehören dir', a.hatte.schwert ? 60 : 0); }); }); }, fertig: () => false }
];
NEBEN.portal_raumschiff = {
  portal: 'raumschiff', name: 'Das fremde Schiff', sieg: 'Zurück im Tal', einsatz: 0, info: () => '',
  start(a) {
    const S = SCHIFF; for (const t of S.tueren) { S.sperr(t.id, true); t.k = 0; t.c.off = false; S.stell(t); } S.tor[0].visible = true; S.tor[1].visible = false; S.feld.visible = true; S.feldCol.off = false; S.fundB.visible = S.fundS.visible = true; for (const k of S.kerne) k.material = M.ampelZu;
    this.setz(a, SCHIFFSCHRITTE[0].cp); UI.gross('Wo bin ich?', 'Das ist nicht mehr das Tal'); SCHIFFSCHRITTE[0].start(a); a.zu = 3; UI.dialog([['Du', 'Was zum … Kein Himmel. Keine Pferde. Und alles aus Eisen.']]);
  },
  setz(a, [x, z, yaw]) { const p = SCHIFF.p(x, 0, z); P1.pos.copy(p); P1.vel.set(0, 0, 0); P1.vy = 0; P1.luft = false; P1.duck = false; P1.yaw = yaw; P1.pitch = 0; P1.schwimmt = P1.getaucht = false; },
  nochmal(a) { const s = SCHIFFSCHRITTE[a.sch]; this.setz(a, s.cp); for (const q of SCHIFF.station) { q.voll = true; q.q.visible = true; } SCHIFF.alarm = 0; s.start(a); },
  update(a, dt) {
    SCHIFF.tick(dt); if (a.zu > 0 && (a.zu -= dt) <= 0) { SCHIFF.tor[0].visible = false; UI.meldung('Das Tor hinter dir ist erloschen'); } const s = SCHIFFSCHRITTE[a.sch]; if (s.immer) s.immer(a, dt); if (P1.pos.y < SCHIFF.o[1] - 6) this.setz(a, s.cp);
    if (s.fertig(a)) { Ton.play('erfolg'); a.sch++; SCHIFFSCHRITTE[a.sch].start(a); }
  },
  text(a) { const t = SCHIFFSCHRITTE[a.sch].text; return typeof t === 'function' ? t(a) : t; }, ziel(a) { return SCHIFFSCHRITTE[a.sch].ziel(a); },
  aktion(a, add) {
    const s = SCHIFFSCHRITTE[a.sch]; if (s.aktion) s.aktion(a, add); if (!P1.up.jetpack) { const [x, z] = SCHIFF.jetPlatz(); add(SCHIFF.p(x, 0, z), 2.2, 'Jetpack nehmen', () => GERAET.gib('jetpack'), 0.4); } SCHIFF.stationen(add);
  },
  weg(a, sieg) { PORTAL.raus(a, sieg); }
};
