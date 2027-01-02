'use strict';
/* Wetter in der Geschichte: klar (meist), Regen, Gewitter, Sandsturm. Zufällig, wird nicht gespeichert, ohne Schaden.
   Ruht in Portalen und Minen, im Überlebensmodus und in der gemeinsamen Runde; bei Rennen, Duell und Schießstand klart es auf.
   k = Stärke von 0 bis 1. Himmel.update ruft himmel() und licht(), MAIN.schritt ruft update(), MAIN.tickN ruft bild(). */
const WETTER = {
  ART: {
    regen: { name: 'Regen', text: 'Es fängt an zu regnen. Gegner hören und sehen etwas schlechter', dicht: 0.75, grau: 0.86, sonne: 0.35, nebel: [30, 300], hor: 0x8b939a, zen: 0x5d666f, sicht: 0.78, ohr: 0.7, feuer: 1.2, laut: 0.1, f: 2600, v: [1.5, -11, 0.8] },
    gewitter: { name: 'Gewitter', text: 'Ein Gewitter zieht auf. Gegner hören kaum noch etwas, aber Blitze verraten dich', dicht: 1, grau: 0.95, sonne: 0.2, nebel: [20, 220], hor: 0x646c76, zen: 0x383f4a, sicht: 0.7, ohr: 0.42, feuer: 2, laut: 0.15, f: 2100, v: [3.4, -13, 1.6] },
    sturm: { name: 'Sandsturm', text: 'Ein Sandsturm! Niemand sieht weiter als 35 Meter, auch du nicht', dicht: 0.6, grau: 0.92, sonne: 0.3, nebel: [2, 42], hor: 0xb98a58, zen: 0x94683f, sicht: 1, weit: 35, ohr: 0.6, feuer: 0, laut: 0.17, f: 420, v: [17, -1.4, 7] }
  },
  L: 20, art: 'klar', k: 0, t: 0, pause: 300, hell: 0, dach: 0, donner: [], envK: 0, war: false,
  gilt() { return OPT.wetter !== false && G.art === 'story' && !NETZ.drin && !PORTAL.innen && G.modus !== 'menu'; },
  /* Duell, Rennen, Schießstand */
  stoert() { const a = Auftrag.akt; return !!a && (!!a.fest || ['rennen', 'duell', 'schiessen'].includes(a.id)); },
  neu() { this.art = 'klar'; this.k = this.t = this.hell = 0; this.donner = []; this.pause = rand(240, 480); },
  /* auch für die Tests: WETTER.an_('regen', 200) */
  an_(art, t = rand(180, 300)) { this.art = art; this.t = t; this.blT = rand(5, 9); this.dachT = 0; if (this.ART[art]) UI.meldung(this.ART[art].text); },
  update(dt) {
    if (!this.gilt()) { if (this.art !== 'klar' || this.k) this.neu(); return; } const A = this.ART[this.art], ruh = this.stoert();
    if (!A) { if (!ruh && (this.pause -= dt) <= 0) { const q = Math.random(); this.an_(q < 0.45 ? 'regen' : q < 0.7 ? 'gewitter' : WELT.fern ? 'regen' : 'sturm'); } return; }
    this.t -= dt; this.k = clamp(this.k + (this.t > 0 && !ruh ? dt / 14 : -dt / (ruh ? 3 : 14)), 0, 1); if (this.k <= 0 && this.t <= 0) { this.art = 'klar'; this.pause = rand(420, 660); this.hell = 0; return; }
    this.hell = Math.max(0, this.hell - dt / 0.6); if (this.art === 'gewitter' && this.k > 0.6 && (this.blT -= dt) <= 0) this.blitz();
    for (const d of this.donner) if ((d.t -= dt) <= 0) Ton.play('donner', d.pos); this.donner = this.donner.filter(d => d.t > 0);
    if ((this.dachT = (this.dachT || 0) - dt) <= 0) { this.dachT = 0.3; const c = MAIN.cam.position; this.unter = W.strahl(c, V3(0, 1, 0), 12).t < 11.5; }
    if (this.art === 'sturm' && Math.random() < dt * 26 * this.k) { const p = MAIN.cam.position, a = rand(6.28), r = rand(4, 13); FX.p(V3(p.x + Math.cos(a) * r - 5, p.y + rand(-1.5, 1.5), p.z + Math.sin(a) * r - 2), V3(13, 0.3, 5), 0xb98a5a, rand(1.6, 3), 1.1, { w: 1.5, a: 0.2, z: 0.3 }); }
    else if (this.art !== 'sturm' && this.art !== 'klar' && this.art !== 'nebel') for (let i = 0; i < 2; i++) if (Math.random() < this.k * 0.6) { const x = P1.pos.x + rand(-7, 7), z = P1.pos.z + rand(-7, 7); FX.p(V3(x, Math.max(W.hoehe(x, z), WASSER) + 0.03, z), V3(0, 1.1, 0), 0xc4d0d8, 0.035, 0.16, { a: 0.55, g: 9 }); }
  },
  /* ein Blitz: einmal hell, weich abklingend, kein Flackern. Der Donner kommt nach der Entfernung */
  blitz() { this.blT = rand(8, 19); this.hell = 1; const d = rand(250, 2400), a = rand(6.28); this.donner.push({ t: d / 340, pos: V3(P1.pos.x + Math.cos(a) * Math.min(240, d / 9), P1.pos.y, P1.pos.z + Math.sin(a) * Math.min(240, d / 9)) }); if (!OPT.blitzschwach) this.strahl(a); },

  /* ---------- Wirkung ---------- */
  /* wie weit ein Gegner sieht, aus der Weite bei klarem Wetter */
  sichtweite(R) { const A = this.ART[this.art]; if (!A || !this.k) return R; if (A.weit) return lerp(R, Math.min(R, A.weit), this.k); return this.hell > 0.15 ? Math.max(R, 80) : R * lerp(1, A.sicht, this.k); },
  ohr() { const A = this.ART[this.art]; return A ? lerp(1, A.ohr, this.k) : 1; },
  feuer() { const A = this.ART[this.art]; return A ? 1 + A.feuer * this.k : 1; },
  pferd() { return this.art === 'sturm' ? 1 - 0.16 * this.k : 1; },
  /* weiter reicht auch die Gegneranzeige des Spielers nicht */
  blickweit() { return this.k > 0.4 && this.art === 'sturm' ? 38 : this.k > 0.4 && this.art === 'nebel' ? 30 : 1e9; },

  /* ---------- Bild ---------- */
  himmel(u) {
    const A = this.ART[this.art]; if (!A || !this.k) return; const e = this.k * A.grau, tag = lerp(0.14, 1, 1 - u.nacht.value), h = this.glanz(), C = this.c_ || (this.c_ = new THREE.Color());
    u.hor.value.lerp(C.set(A.hor).multiplyScalar(tag), e); u.zen.value.lerp(C.set(A.zen).multiplyScalar(tag), e); u.glow.value.multiplyScalar(1 - e * 0.92); u.wolke.value.lerp(C.set(A.zen).multiplyScalar(tag * 1.15), e); if (h) { C.set(0xcdd8ff); u.hor.value.lerp(C, h * 0.6); u.zen.value.lerp(C, h * 0.4); u.wolke.value.lerp(C, h * 0.7); }
  },
  glanz() { return this.hell > 0 ? this.hell * this.hell * (OPT.blitzschwach ? 0.18 : 1) : 0; },
  licht(H) {
    const A = this.ART[this.art], f = H.scene.fog, frei = !SEE.unter && !PORTAL.innen && !NETZ.bord && !NETZ.heute; if (!A || !this.k) { if (this.war) { this.war = false; H.lastEl = 9; this.envK = 0; if (frei) { f.near = 90; f.far = 640; } } return; }
    this.war = true; H.sonne.intensity *= lerp(1, A.sonne, this.k); H.hemi.intensity = H.hemi.intensity * lerp(1, 1.15, this.k) + this.glanz() * 1.9; if (Math.abs(this.k - this.envK) > 0.24) { this.envK = this.k; H.lastEl = 9; } if (frei) { const q = Math.pow(this.k, 0.7); f.near = lerp(90, A.nebel[0], q); f.far = lerp(640, A.nebel[1], q); }
  },
  /* Tropfen und Sand: ein einziges Objekt, das mit der Kamera wandert; die Teilchen bleiben trotzdem in der Welt stehen */
  baue() {
    const N = (this.N = TOUCH.an ? 1200 : 2400), P = new Float32Array(N * 12), E_ = new Float32Array(N * 8), I = new Uint32Array(N * 6), r = seeded(41); for (let i = 0; i < N; i++) { const x = r(), y = r(), z = r(); for (let j = 0; j < 4; j++) { P.set([x, y, z], i * 12 + j * 3); E_.set([j % 2 ? 1 : -1, j > 1 ? 1 : 0], i * 8 + j * 2); } I.set([0, 1, 2, 1, 3, 2].map(q => q + i * 4), i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ecke', new THREE.BufferAttribute(E_, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.U = { off: { value: V3() }, v: { value: V3(0, -1, 0) }, L: { value: this.L }, len: { value: 0.5 }, br: { value: 0.006 }, nah: { value: 0.5 }, a: { value: 0 }, farbe: { value: new THREE.Color() } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.U, vertexShader: 'attribute vec2 ecke; uniform vec3 off,v; uniform float L,len,br,nah; varying vec2 u; varying float s; void main(){ vec3 r=(fract(position+off)-.5)*L; float d=length(r); s=smoothstep(L*.5,L*.28,d)*smoothstep(nah,nah+.7,d); vec3 w=normalize(v),q=r+w*len*(ecke.y-.5),k=normalize(cross(w,q)+vec3(1e-5)); q+=k*br*(1.+d*.06)*ecke.x; u=vec2(ecke.x,ecke.y); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(q,1.); }', fragmentShader: 'varying vec2 u; varying float s; uniform vec3 farbe; uniform float a; void main(){ float h=(1.-u.x*u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y); gl_FragColor=vec4(farbe,h*a*s);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; W.scene.add(this.m); this.o = V3();
  },
  bild(dt, cam) {
    const A = this.ART[this.art], da = !!A && this.k > 0.02 && this.gilt(); this.ton(da ? A : null); if (this.bolt && (this.bolt.visible = da && this.hell > 0.55)) this.bolt.material.opacity = this.hell; if (!da || SEE.unter) { if (this.m) this.m.visible = false; return; } if (!this.m) this.baue();
    const sand = this.art === 'sturm', U = this.U, L = this.L, um = v => ((v % 1) + 1) % 1; this.m.visible = true; this.m.geometry.setDrawRange(0, Math.round(this.N * A.dicht * Math.min(1, this.k * 1.3)) * 6); U.v.value.set(...A.v); this.o.addScaledVector(U.v.value, dt); const c = cam.position; U.off.value.set(um((this.o.x - c.x) / L), um((this.o.y - c.y) / L), um((this.o.z - c.z) / L));
    U.len.value = sand ? 0.55 : 0.62; U.br.value = sand ? 0.008 : 0.006; U.nah.value = this.unter ? 6 : 0.5; U.a.value = (sand ? 0.55 : 0.42) * this.k; const hell = lerp(0.22, 1, 1 - Himmel.nacht); U.farbe.value.set(sand ? 0xd8ab72 : 0xb9c6d2).multiplyScalar(hell + this.glanz());
  },
  strahl(a) {
    const P = [], I = [], n = 13, q = V3(Math.cos(a), 0, Math.sin(a)), s = V3(-q.z, 0, q.x); let x = 0; for (let i = 0; i <= n; i++) { const y = 175 * (1 - i / n) - 12, b = lerp(1.1, 0.35, i / n); for (const e of [-1, 1]) P.push(s.x * (x + e * b), y, s.z * (x + e * b)); x += rand(-11, 11); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    if (!this.bolt) { this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe8eeff, transparent: true, fog: false, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); this.bolt.frustumCulled = false; W.scene.add(this.bolt); } const g = this.bolt.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.bolt.position.copy(MAIN.cam.position).addScaledVector(q, 280).setY(0);
  },
  ton(A) {
    const c = Ton.ctx; if (!c || c.state !== 'running') return; if (!this.g) { if (!A) return; const s = c.createBufferSource(); s.buffer = Ton.noise; s.loop = true; this.f = c.createBiquadFilter(); this.f.type = 'bandpass'; this.f.Q.value = 0.35; this.g = c.createGain(); this.g.gain.value = 0; s.connect(this.f); this.f.connect(this.g); this.g.connect(Ton.master); s.start(); }
    const ruht = G.modus !== 'spiel' && G.modus !== 'tot', v = A ? A.laut * this.k * (ruht ? 0.4 : this.unter ? 0.6 : 1) : 0; if (Math.abs(v - (this.v0 || 0)) > 0.004 || (!v && this.v0)) { this.v0 = v; this.g.gain.setTargetAtTime(v, c.currentTime, 0.4); if (A) this.f.frequency.setTargetAtTime(A.f, c.currentTime, 0.4); }
  }
};
