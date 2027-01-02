'use strict';
/* Grundlagen: Mathematik, Zufall, Rauschen, Texturen, Geometrie-Baukasten, Sound */

/* Speicher; wo der Browser keinen erlaubt (z. B. beim Öffnen einer Datei am Handy), bleibt der Stand nur bis zum Schließen */
const Ablage = (() => { try { localStorage.setItem('rotfels_test', '1'); localStorage.removeItem('rotfels_test'); return localStorage; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; } })();
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
const wrapAngle = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
const dampAngle = (a, b, l, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-l * dt));
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* Wertrauschen; mit periode > 0 nahtlos kachelbar */
function noise(x, y, s = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = period ? n => ((n % period) + period) % period : n => n;
  const a = hash2(w(xi), w(yi), s), b = hash2(w(xi + 1), w(yi), s);
  const c = hash2(w(xi), w(yi + 1), s), d = hash2(w(xi + 1), w(yi + 1), s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, oct = 4, s = 0, period = 0) {
  let sum = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise(x, y, s + i, period); tot += amp;
    x *= 2; y *= 2; period *= 2; amp *= 0.5;
  }
  return sum / tot;
}

/* ---------- Texturen (alles berechnet, keine Bilddateien) ---------- */
const TEX = {};
/* fn(u, v) liefert { h: Höhe 0..1, c: [r,g,b] 0..1 } */
function makeSurface(size, strength, fn) {
  const cv = document.createElement('canvas'), nv = document.createElement('canvas');
  cv.width = cv.height = nv.width = nv.height = size;
  const cg = cv.getContext('2d'), ng = nv.getContext('2d');
  const ci = cg.createImageData(size, size), ni = ng.createImageData(size, size);
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, r = fn(x / size, y / size);
    H[i] = r.h;
    ci.data[i * 4] = r.c[0] * 255; ci.data[i * 4 + 1] = r.c[1] * 255; ci.data[i * 4 + 2] = r.c[2] * 255; ci.data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const dx = (H[y * size + (x + 1) % size] - H[y * size + (x + size - 1) % size]) * strength;
    const dy = (H[((y + 1) % size) * size + x] - H[((y + size - 1) % size) * size + x]) * strength;
    const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    ni.data[i * 4] = (-dx * l * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 2] = (l * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(cv), normalMap = new THREE.CanvasTexture(nv);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, normalMap };
}
function makeCanvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function buildTextures() {
  TEX.sand = makeSurface(512, 5, (u, v) => {
    const a = fbm(u * 6, v * 6, 6, 1, 6), g = noise(u * 128, v * 128, 9, 128);
    const peb = Math.pow(noise(u * 40, v * 40, 5, 40), 8);
    const crack = Math.pow(1 - Math.abs(fbm(u * 5, v * 5, 4, 33, 5) * 2 - 1), 14);
    const h = a * 0.7 + g * 0.12 + peb * 0.6 - crack * 0.12;
    const b = clamp(0.66 + (a - 0.5) * 0.45 + (g - 0.5) * 0.14 + peb * 0.12 - crack * 0.1, 0, 1);
    return { h, c: [b, b * 0.985, b * 0.96] };
  });
  TEX.rock = makeSurface(512, 7, (u, v) => {
    const a = fbm(u * 4, v * 8, 6, 21, 4), r = 1 - Math.abs(fbm(u * 6, v * 6, 5, 77, 6) * 2 - 1);
    const h = a * 0.7 + r * r * 0.5, b = clamp(0.42 + a * 0.45 + r * 0.08, 0, 1);
    return { h, c: [b, b * 0.97, b * 0.94] };
  });
  TEX.wood = makeSurface(512, 5, (u, v) => {
    const n = 8, p = v * n, pi = Math.floor(p), f = p - pi;
    const gap = Math.min(f, 1 - f) < 0.035 ? 1 : 0;
    const grain = fbm(u * 4 + pi * 3, v * 96, 4, 40 + pi, 0), streak = noise(u * 3, v * 200, 60, 0);
    const edge = smooth(0, 0.04, Math.min(u, 1 - u));
    const wear = fbm(u * 8, v * 8, 4, 12, 8), tone = 0.82 + hash2(pi, 3) * 0.22;
    let b = (0.5 + grain * 0.35 + (streak - 0.5) * 0.12 + (wear - 0.5) * 0.25) * tone;
    b = lerp(0.65 * tone, b, edge);
    if (gap) b *= 0.25;
    b = clamp(b, 0, 1);
    return { h: gap ? 0 : 0.6 + grain * 0.25, c: [b, b * 0.96, b * 0.9] };
  });
  TEX.cloth = makeSurface(256, 2.4, (u, v) => {
    const w = (Math.sin(u * Math.PI * 128) * Math.sin(v * Math.PI * 128)) * 0.5 + 0.5;
    const f = fbm(u * 5, v * 5, 5, 91, 5), b = clamp(0.62 + f * 0.4 + w * 0.06, 0, 1);
    return { h: w * 0.16 + f * 1.3, c: [b, b, b * 0.98] };
  });
  TEX.fur = makeSurface(256, 3, (u, v) => {
    const s = fbm(u * 64, v * 6, 3, 17, 64 * 0 || 0), f = fbm(u * 4, v * 4, 4, 8, 4);
    const e = smooth(0, 0.08, Math.min(u, 1 - u, v, 1 - v)), b = clamp(0.62 + (s - 0.5) * 0.35 * e + f * 0.25, 0, 1);
    return { h: s * 0.35 * e + f * 0.3, c: [b, b, b] };
  });
  TEX.grass = makeCanvasTex(256, 256, (g, w, h) => {
    const r = seeded(5);
    for (let i = 0; i < 75; i++) {
      const x = w * (0.18 + r() * 0.64), len = h * (0.35 + r() * 0.62), bend = (r() - 0.5) * 110, l = 48 + r() * 34;
      g.strokeStyle = `hsl(${40 + r() * 16},${34 + r() * 22}%,${l}%)`; g.lineWidth = 1.5 + r() * 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h - len * 0.6, x + bend, h - len); g.stroke();
    }
  });
  const leafTex = (hue, sat, lig, n, len) => makeCanvasTex(256, 256, (g, w, h) => {
    const r = seeded(hue * 7 + n);
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.28; g.strokeStyle = '#4a3a2a'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(w / 2, h * 0.62); g.lineTo(w / 2 + Math.cos(a) * 95, h * 0.5 + Math.sin(a) * 90); g.stroke();
    }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 108, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
      g.strokeStyle = `hsl(${hue + r() * 18 - 9},${sat + r() * 12}%,${lig + r() * 22 - (y / h) * 12}%)`;
      g.lineWidth = 2.5 + r() * 3.5; const b = r() * 6.28;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * len, y + Math.sin(b) * len); g.stroke();
    }
  });
  TEX.leaf = leafTex(78, 24, 34, 720, 11);
  TEX.sage = leafTex(68, 15, 48, 560, 13);
  TEX.puff = makeCanvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    const id = g.getImageData(0, 0, w, w);
    for (let i = 0; i < w * w; i++) id.data[i * 4 + 3] *= 0.45 + 0.75 * fbm((i % w) / 20, Math.floor(i / w) / 20, 4, 3);
    g.putImageData(id, 0, 0);
  });
}

/* ---------- Geometrie-Baukasten ---------- */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _c = new THREE.Color();
class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  addGeo(geo, m, color, vary = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = V3();
    _c.set(color); const f = 1 + (Math.random() - 0.5) * vary, r = _c.r * f, gg = _c.g * f, b = _c.b * f;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      this.c.push(r, gg, b);
    }
    return this;
  }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, vary = 0) {
    const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
    return this.addGeo(geo, m, color, vary);
  }
  /* Quader mit Texturmaßstab in Metern; vert = Maserung senkrecht */
  box(w, h, d, color, x = 0, y = 0, z = 0, opt = {}) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, s = opt.scale || 0.6;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], off = Math.random();
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const k = f * 4 + i; let a = U.getX(k) * dims[f][0] * s, b = U.getY(k) * dims[f][1] * s;
      const vert = opt.vert !== undefined ? opt.vert : dims[f][1] > dims[f][0] * 2;
      if (vert) { const t = a; a = b; b = t; }
      U.setXY(k, a + off, b + off * 3);
    }
    return this.add(g, color, x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, 1, 1, 1, opt.vary === undefined ? 0.12 : opt.vary);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat, cast = true) {
    const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
/* Organische Form: Ringe entlang eines Pfades. secs: [x,y,z, rx, ry] */
function loft(secs, seg = 12, opt = {}) {
  const smoothN = opt.sub === undefined ? 3 : opt.sub, S = [];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < smoothN; k++) {
    const a = secs[Math.max(0, i - 1)], b = secs[i], c = secs[i + 1], d = secs[Math.min(secs.length - 1, i + 2)];
    S.push(b.map((_, j) => { const v = cr(a[j], b[j], c[j], d[j], k / smoothN); return j > 2 ? Math.max(0.002, v) : v; }));
  }
  S.push(secs[secs.length - 1]);
  const pos = [], uv = [], idx = [], up0 = opt.up || V3(0, 1, 0);
  let len = 0;
  S.forEach((s, i) => {
    const p = V3(s[0], s[1], s[2]), a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
    const t = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    let side = V3().crossVectors(up0, t); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const up = V3().crossVectors(t, side).normalize();
    if (i) len += p.distanceTo(V3(S[i - 1][0], S[i - 1][1], S[i - 1][2]));
    for (let j = 0; j <= seg; j++) {
      const an = (j / seg) * Math.PI * 2, rb = opt.ribs && j % 2 ? 1 - opt.ribs : 1, q = p.clone().addScaledVector(side, Math.cos(an) * s[3] * rb).addScaledVector(up, Math.sin(an) * s[4] * rb);
      pos.push(q.x, q.y, q.z); uv.push((j / seg) * 2, len * 2);
    }
  });
  const R = seg + 1;
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, b, c, b, d, c);
  }
  for (const [ring, flip] of [[0, true], [S.length - 1, false]]) {
    const ci = pos.length / 3, s = S[ring]; pos.push(s[0], s[1], s[2]); uv.push(0.5, 0);
    for (let j = 0; j < seg; j++) { const a = ring * R + j; flip ? idx.push(ci, a + 1, a) : idx.push(ci, a, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  /* Naht schließen */
  const N = g.attributes.normal;
  for (let i = 0; i < S.length; i++) {
    const a = i * R, b = a + seg, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

/* ---------- Sound (komplett synthetisch) ---------- */
const Ton = {
  ctx: null, vol: 0.7, musicOn: true, combat: 0, nextNote: 0, hoof: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.master = c.createGain(); this.master.gain.value = this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.filt = c.createBiquadFilter(); this.filt.type = 'lowpass'; this.filt.frequency.value = 20000; this.master.connect(this.filt); this.filt.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate * 2; this.noise = c.createBuffer(1, n, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    /* Canyon-Echo */
    const L = c.sampleRate * 2.6, ir = c.createBuffer(2, L, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const b = ir.getChannelData(ch);
      for (let i = 0; i < L; i++) {
        const t = i / c.sampleRate; let e = Math.exp(-t * 3.2) * 0.35;
        for (const k of [0.28, 0.55, 0.95]) { const q = t - k - ch * 0.02; if (q > 0) e += Math.exp(-q * 14) * (1 - k) * 0.8; }
        b[i] = (Math.random() * 2 - 1) * e;
      }
    }
    this.verb = c.createConvolver(); this.verb.buffer = ir;
    const vg = c.createGain(); vg.gain.value = 0.5; this.verb.connect(vg); vg.connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0.32; this.music.connect(this.master); this.music.connect(this.verb);
    /* Wind */
    const w = c.createBufferSource(); w.buffer = this.noise; w.loop = true;
    const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 320; wf.Q.value = 0.7;
    this.wind = c.createGain(); this.wind.gain.value = 0.035; w.connect(wf); wf.connect(this.wind); this.wind.connect(this.master); w.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 160; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
  },
  /* unter Wasser klingt alles dumpf */
  dumpf(an) { if (this.filt) this.filt.frequency.setTargetAtTime(an ? 520 : 20000, this.ctx.currentTime, 0.08); },
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
  /* Lautstärke und Richtung aus der Position */
  out(pos, ref = 18, wet = 0) {
    const c = this.ctx, g = c.createGain(); let v = 1;
    if (pos && this.listener) {
      const L = this.listener, dx = pos.x - L.x, dz = pos.z - L.z, d = Math.hypot(dx, dz);
      v = ref / (ref + Math.max(0, d - 2)); if (d > 260) return null;
      const p = c.createStereoPanner(); p.pan.value = clamp((dx * Math.cos(L.yaw) - dz * Math.sin(L.yaw)) / (d + 3), -1, 1) * 0.8;
      g.connect(p); p.connect(this.master); if (wet) { const s = c.createGain(); s.gain.value = wet; p.connect(s); s.connect(this.verb); }
    } else { g.connect(this.master); if (wet) { const s = c.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.verb); } }
    g.gain.value = v; return g;
  },
  rausch(o, dur, type, f0, f1, vol, delay = 0, q = 0.7) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(o); s.start(t, Math.random()); s.stop(t + dur);
  },
  ton(o, type, f0, f1, dur, vol, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createOscillator(), g = c.createGain();
    s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(g); g.connect(o); s.start(t); s.stop(t + dur + 0.02);
  },
  /* ein Ton der Mundharmonika (5i-lagerleben.js) */
  harm(pos, f, dur) {
    if (!this.ctx || this.ctx.state !== 'running') return; const o = this.out(pos, 15, 0.35); if (!o) return; const c = this.ctx, t = c.currentTime, g = c.createGain(), l = c.createBiquadFilter(), z = c.createOscillator(), zg = c.createGain(), e = t + Math.max(0.12, dur); l.type = 'lowpass'; l.frequency.value = 2600;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075, t + 0.05); g.gain.setValueAtTime(0.075, e - 0.05); g.gain.linearRampToValueAtTime(0.0001, e + 0.05); z.frequency.value = 5.2; zg.gain.value = 0.018; z.connect(zg); zg.connect(g.gain); z.start(t); z.stop(e + 0.05); g.connect(l); l.connect(o);
    for (const [a, q] of [['square', 1], ['sawtooth', 1.004], ['square', 0.5]]) { const s = c.createOscillator(), v = c.createGain(); s.type = a; s.frequency.value = f * q; v.gain.value = q === 0.5 ? 0.25 : 0.6; s.connect(v); v.connect(g); s.start(t); s.stop(e + 0.06); }
  },
  play(name, pos) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const far = { kanone: 170, duese: 40, surr: 20, piep: 60, drohne: 25, glocke: 90, uzi: 48, sniper: 90, hupe: 45, sirene: 60, crash: 35, reifen: 22, blaster: 45, abwehr: 25, robo: 30, robotod: 35, schwung: 12, tor: 20, schuss: 55, leicht: 50, sehne: 12, gewehr: 65, flinte: 65, sharps: 80, bumm: 90, heulen: 120, wiehern: 50, pfeife: 120, dampf: 20, bremse: 25, platsch: 22, brandung: 30, moewe: 40, falke: 45, knurr: 14, schnarch: 5, wuerfel: 7, lasso: 12, zurr: 12, muh: 32, maeh: 26, grunz: 14, gack: 16, kraechz: 48, brumm: 34, schnapp: 22, zisch: 26, kiesel: 16, donner: 400 }[name] || 9;
    const wet = { uzi: 0.35, sniper: 0.9, sirene: 0.4, blaster: 0.3, portal: 0.8, robotod: 0.3, schuss: 0.5, leicht: 0.45, gewehr: 0.6, flinte: 0.6, sharps: 0.8, bumm: 0.9, heulen: 0.9, falke: 0.6, wiehern: 0.4, pfiff: 0.4, pfeife: 0.7 }[name] || 0;
    const o = this.out(pos, far, wet); if (!o) return;
    switch (name) {
      case 'schuss': this.rausch(o, 0.05, 'highpass', 1800, 900, 0.9); this.rausch(o, 0.22, 'lowpass', 3200, 180, 1.1); this.ton(o, 'sine', 170, 42, 0.16, 0.9); break;
      case 'leicht': this.rausch(o, 0.04, 'highpass', 2200, 1100, 0.85); this.rausch(o, 0.15, 'lowpass', 3800, 260, 0.9); this.ton(o, 'sine', 210, 60, 0.11, 0.7); break;
      case 'sehne': this.ton(o, 'triangle', 190, 95, 0.12, 0.35); this.rausch(o, 0.09, 'bandpass', 1500, 500, 0.4, 0, 2); this.rausch(o, 0.22, 'bandpass', 3400, 1200, 0.18, 0.03, 3); break;
      case 'gewehr': this.rausch(o, 0.06, 'highpass', 1500, 700, 1); this.rausch(o, 0.32, 'lowpass', 2600, 120, 1.3); this.ton(o, 'sine', 140, 34, 0.22, 1.1); break;
      case 'flinte': this.rausch(o, 0.08, 'highpass', 900, 500, 1); this.rausch(o, 0.42, 'lowpass', 2000, 90, 1.6); this.ton(o, 'sine', 110, 28, 0.28, 1.4); break;
      case 'sharps': this.rausch(o, 0.07, 'highpass', 1400, 600, 1.1); this.rausch(o, 0.55, 'lowpass', 2400, 70, 1.7); this.ton(o, 'sine', 120, 26, 0.35, 1.5); break;
      case 'kanone': this.rausch(o, 0.9, 'lowpass', 900, 50, 2); this.ton(o, 'sine', 105, 26, 0.55, 1.6); this.rausch(o, 0.12, 'highpass', 900, 300, 0.5); break;
      case 'bumm': this.rausch(o, 1.5, 'lowpass', 1500, 40, 2.4); this.ton(o, 'sine', 90, 20, 0.9, 2); this.rausch(o, 0.2, 'highpass', 800, 300, 0.7); break;
      case 'blaster': { const f = rand(0.92, 1.08); this.ton(o, 'sawtooth', 1900 * f, 190, 0.17, 0.3); this.ton(o, 'square', 1250 * f, 130, 0.12, 0.14); this.rausch(o, 0.05, 'highpass', 3000, 1500, 0.35); break; }
      case 'uzi': { const f = rand(0.94, 1.07); this.rausch(o, 0.035, 'highpass', 2600, 1300, 0.8); this.rausch(o, 0.1, 'lowpass', 3600 * f, 380, 0.85); this.ton(o, 'sine', 230 * f, 75, 0.07, 0.6); break; }
      case 'sniper': this.rausch(o, 0.05, 'highpass', 2400, 800, 1.3); this.rausch(o, 0.7, 'lowpass', 3000, 80, 1.6); this.ton(o, 'sine', 150, 26, 0.32, 1.4); break;
      case 'hupe': for (const f of [392, 494]) this.ton(o, 'sawtooth', f, f, 0.5, 0.16); break;
      case 'sirene': for (let i = 0; i < 4; i++) this.ton(o, 'square', i % 2 ? 580 : 435, i % 2 ? 580 : 435, 0.42, 0.12, i * 0.4); break;
      case 'crash': this.rausch(o, 0.3, 'lowpass', 2200, 160, 1.3); this.rausch(o, 0.35, 'bandpass', 3400, 1500, 0.5, 0.04, 2); this.ton(o, 'triangle', 320, 90, 0.2, 0.4); break;
      case 'reifen': this.rausch(o, 0.32, 'bandpass', 1500, 1150, 0.35, 0, 9); break;
      case 'schwung': { const f = rand(0.9, 1.12); this.ton(o, 'sawtooth', 95 * f, 210 * f, 0.16, 0.26); this.ton(o, 'sawtooth', 205 * f, 88 * f, 0.24, 0.24, 0.13); this.rausch(o, 0.3, 'bandpass', 500, 1300, 0.3, 0, 1.5); break; }
      case 'schwertan': this.ton(o, 'sawtooth', 60, 125, 0.4, 0.3); this.ton(o, 'sine', 300, 1400, 0.22, 0.12); this.rausch(o, 0.35, 'bandpass', 900, 3200, 0.3, 0, 1.4); break;
      case 'abwehr': this.rausch(o, 0.14, 'bandpass', 3400, 1300, 0.8, 0, 1.5); this.ton(o, 'square', 420, 120, 0.12, 0.2); this.ton(o, 'sine', 2300, 1500, 0.18, 0.1); break;
      case 'robo': for (let i = 0; i < 3; i++) this.ton(o, 'square', pick([620, 780, 930, 1240]), pick([620, 780, 930]), 0.07, 0.09, i * 0.09); break;
      case 'robotod': this.ton(o, 'square', 700, 60, 0.6, 0.18); this.rausch(o, 0.5, 'bandpass', 2600, 300, 0.6, 0, 1.2); break;
      case 'portal': this.ton(o, 'sine', 60, 420, 1.4, 0.5); this.ton(o, 'triangle', 240, 1300, 1.3, 0.16, 0.1); this.rausch(o, 1.5, 'bandpass', 300, 3600, 0.6, 0, 1); break;
      case 'tor': this.rausch(o, 0.5, 'bandpass', 500, 1500, 0.6, 0, 1); this.ton(o, 'sine', 90, 60, 0.4, 0.4); this.rausch(o, 0.08, 'lowpass', 900, 200, 0.7, 0.42); break;
      case 'summ': this.ton(o, 'sine', 82, 80, 1.3, 0.3); this.ton(o, 'triangle', 164, 167, 1.3, 0.09); break;
      case 'lasso': for (const t of [0, 0.13]) this.rausch(o, 0.18, 'bandpass', 500, 1500, 0.35, t, 2); break;
      case 'zurr': this.rausch(o, 0.16, 'bandpass', 1900, 500, 0.5, 0, 3); this.ton(o, 'triangle', 190, 90, 0.12, 0.25); break;
      case 'zisch': this.rausch(o, 1.5, 'highpass', 2600, 900, 0.35); this.rausch(o, 0.25, 'lowpass', 500, 120, 0.7); break;
      case 'kiesel': for (const t of [0, 0.11, 0.18]) this.rausch(o, 0.04, 'bandpass', rand(2000, 3000), 1400, 0.7 - t * 2, t, 5); break;
      case 'zieh': this.rausch(o, 0.1, 'bandpass', 900, 3600, 0.3, 0, 2); this.ton(o, 'sine', 520, 260, 0.5, 0.1); break;
      case 'donner': this.rausch(o, 0.5, 'lowpass', 900, 200, 0.8); this.rausch(o, 3.2, 'lowpass', 240, 50, 1, 0.12); this.ton(o, 'sine', 52, 26, 2.2, 0.5, 0.1); break;
      case 'klick': this.rausch(o, 0.03, 'bandpass', 3800, 2500, 0.5, 0, 3); break;
      case 'laden': this.rausch(o, 0.04, 'bandpass', 2600, 1800, 0.5, 0, 4); this.ton(o, 'triangle', 1900, 1200, 0.05, 0.12, 0.03); break;
      case 'hebel': this.rausch(o, 0.05, 'bandpass', 1900, 1400, 0.6, 0, 3); this.rausch(o, 0.05, 'bandpass', 2700, 2000, 0.7, 0.14, 3); break;
      case 'schritt': this.rausch(o, 0.09, 'lowpass', 700, 240, 0.16); this.rausch(o, 0.07, 'bandpass', 2600, 1400, 0.03, 0.02); break;
      case 'huf': this.ton(o, 'sine', 120, 55, 0.07, 0.4); this.rausch(o, 0.07, 'lowpass', 900, 260, 0.35); break;
      case 'treffer': this.rausch(o, 0.05, 'bandpass', 1500, 700, 0.6); this.ton(o, 'sine', 240, 90, 0.07, 0.35); break;
      case 'kopf': this.ton(o, 'triangle', 1500, 620, 0.12, 0.3); this.rausch(o, 0.07, 'bandpass', 1800, 700, 0.7); break;
      case 'aua': this.ton(o, 'sine', 130, 60, 0.14, 0.7); this.rausch(o, 0.1, 'lowpass', 600, 200, 0.5); break;
      case 'schrei': { const f = rand(150, 210); this.ton(o, 'sawtooth', f, f * 0.55, 0.32, 0.2); this.rausch(o, 0.3, 'bandpass', 900, 500, 0.3, 0, 2); break; }
      case 'einschlag': this.rausch(o, 0.1, 'bandpass', 1300, 400, 0.6); if (Math.random() < 0.3) this.ton(o, 'sine', 2900, 900, 0.32, 0.09); break;
      case 'zisch': this.rausch(o, 0.12, 'bandpass', 3200, 900, 0.35, 0, 5); break;
      case 'messer': this.rausch(o, 0.14, 'bandpass', 1800, 5200, 0.35, 0, 2); break;
      case 'haut': this.rausch(o, 0.25, 'bandpass', 900, 1900, 0.4, 0, 1.5); this.rausch(o, 0.25, 'bandpass', 1500, 700, 0.35, 0.3, 1.5); break;
      case 'bau': for (let i = 0; i < 3; i++) this.rausch(o, 0.06, 'bandpass', 1300 + i * 250, 700, 0.6, i * 0.14, 3); break;
      case 'geld': this.ton(o, 'triangle', 1900, 1850, 0.16, 0.14); this.ton(o, 'triangle', 2500, 2450, 0.22, 0.12, 0.07); break;
      case 'heil': this.rausch(o, 0.35, 'bandpass', 2200, 1000, 0.25, 0, 1); break;
      case 'pfiff': this.ton(o, 'sine', 1500, 2300, 0.18, 0.2); this.ton(o, 'sine', 2300, 1700, 0.3, 0.2, 0.2); break;
      case 'wiehern': for (let i = 0; i < 7; i++) this.ton(o, 'sawtooth', 900 - i * 70 + (i % 2) * 130, 760 - i * 70, 0.11, 0.09, i * 0.09); break;
      case 'heulen': this.ton(o, 'sine', 380, 640, 0.5, 0.18); this.ton(o, 'sine', 640, 420, 1.3, 0.18, 0.48); break;
      case 'falke': for (let i = 0; i < 3; i++) { this.ton(o, 'sawtooth', 2900 - i * 180, 2100 - i * 160, 0.2, 0.05, i * 0.17); this.ton(o, 'sine', 3300 - i * 200, 2300 - i * 150, 0.2, 0.08, i * 0.17); } break;
      case 'muh': this.ton(o, 'sawtooth', 118, 150, 0.5, 0.1); this.ton(o, 'sawtooth', 150, 96, 1.1, 0.12, 0.45); this.ton(o, 'sine', 236, 190, 1.5, 0.12, 0.1); break;
      case 'maeh': for (let i = 0; i < 7; i++) this.ton(o, 'sawtooth', i % 2 ? 395 : 430, i % 2 ? 430 : 385, 0.085, 0.085, i * 0.08); break;
      case 'grunz': for (let i = 0; i < 3; i++) { this.ton(o, 'sawtooth', 105, 72, 0.11, 0.16, i * 0.17); this.rausch(o, 0.11, 'lowpass', 900, 300, 0.2, i * 0.17); } break;
      case 'kraechz': for (let i = 0; i < 3; i++) { this.ton(o, 'sawtooth', 560 - i * 30, 360 - i * 20, 0.19, 0.07, i * 0.3); this.rausch(o, 0.2, 'bandpass', 1500, 900, 0.16, i * 0.3, 3); } break;
      case 'gack': for (let i = 0; i < 4; i++) this.ton(o, 'triangle', i === 3 ? 620 : 480, i === 3 ? 980 : 390, i === 3 ? 0.2 : 0.06, 0.13, i * 0.13); break;
      case 'brumm': this.ton(o, 'sawtooth', 62, 48, 1.1, 0.3); this.ton(o, 'sawtooth', 93, 60, 0.9, 0.16, 0.08); this.rausch(o, 1.1, 'lowpass', 620, 180, 0.4); break;
      case 'schnapp': this.rausch(o, 0.07, 'bandpass', 900, 500, 0.7); this.ton(o, 'square', 170, 70, 0.07, 0.25); this.rausch(o, 0.5, 'lowpass', 1400, 400, 0.3, 0.06); break;
      case 'knurr': this.ton(o, 'sawtooth', 95, 70, 0.4, 0.25); this.rausch(o, 0.4, 'lowpass', 500, 200, 0.3); break;
      case 'schnarch': this.rausch(o, 1.1, 'bandpass', 240, 420, 0.5, 0, 3); this.ton(o, 'sawtooth', 62, 78, 1, 0.07); this.rausch(o, 1.3, 'bandpass', 900, 500, 0.12, 1.4, 1); break;
      case 'wuerfel': for (let i = 0; i < 5; i++) this.rausch(o, 0.03, 'bandpass', rand(2200, 3400), 1500, 0.6, i * 0.075 + rand(0.02), 5); break;
      case 'hechel': for (let i = 0; i < 4; i++) this.rausch(o, 0.13, 'bandpass', i % 2 ? 1300 : 1900, i % 2 ? 900 : 1500, 0.2, i * 0.17, 1.2); break;
      case 'gurr': for (let i = 0; i < 3; i++) this.ton(o, 'sine', 1250 + i * 90, 1050 + i * 60, 0.09, 0.06, i * 0.12); break;
      case 'glocke': for (let i = 0; i < 4; i++) for (const [f, l] of [[620, 0.22], [1240, 0.1], [1690, 0.07]]) this.ton(o, 'sine', f, f * 0.995, 0.6, l, i * 0.42); break;
      case 'alarm': this.ton(o, 'triangle', 420, 640, 0.18, 0.2); break;
      case 'erfolg': [0, 4, 7, 12].forEach((k, i) => this.zupf(220 * 2 ** (k / 12), 0.9, i * 0.13)); break;
      case 'pfeife': for (const [d, l] of [[0, 0.35], [0.5, 1.3]]) for (const f of [311, 370, 466, 554]) this.ton(o, 'triangle', f * 0.97, f, l * 1.6, 0.13, d); this.rausch(o, 1.9, 'bandpass', 1400, 900, 0.18, 0, 1); break;
      case 'duese': this.rausch(o, 0.2, 'lowpass', 1500, 700, 0.55, 0, 0.8); this.ton(o, 'sawtooth', 62, 55, 0.2, 0.12); break;
      case 'surr': this.ton(o, 'sawtooth', 236, 242, 0.3, 0.025); this.ton(o, 'sawtooth', 311, 304, 0.3, 0.02); break;
      case 'drohne': this.ton(o, 'sawtooth', 90, 250, 0.5, 0.07); for (const i of [0, 1]) this.ton(o, 'sine', i ? 1320 : 880, i ? 1320 : 880, 0.09, 0.1, i * 0.12); break;
      case 'piep': for (let i = 0; i < 4; i++) this.ton(o, 'square', i % 2 ? 1900 : 1500, i % 2 ? 1900 : 1500, 0.09, 0.07, i * 0.13); break;
      case 'dampf': this.rausch(o, 0.17, 'bandpass', 520, 210, 0.8, 0, 0.8); this.ton(o, 'sine', 72, 40, 0.12, 0.3); break;
      case 'bremse': this.rausch(o, 1.1, 'highpass', 2600, 1500, 0.22); this.ton(o, 'sine', 1450, 1180, 0.7, 0.03); break;
      case 'brandung': this.rausch(o, 2.6, 'lowpass', 420, 160, 0.34); this.rausch(o, 2.2, 'bandpass', 700, 1500, 0.1, 0.5, 0.6); break;
      case 'moewe': { const f = rand(0.92, 1.1); for (let i = 0; i < 3; i++) { this.ton(o, 'triangle', 1250 * f, 860 * f, 0.26, 0.1, i * 0.34); this.ton(o, 'sine', 1900 * f, 1500 * f, 0.18, 0.04, i * 0.34 + 0.02); } break; }
      case 'platsch': this.rausch(o, 0.5, 'lowpass', 2400, 300, 0.8); this.rausch(o, 0.3, 'bandpass', 900, 350, 0.5, 0.06, 1.5); break;
      case 'zug': this.rausch(o, 0.45, 'bandpass', 500, 1100, 0.22, 0, 1.2); this.rausch(o, 0.3, 'lowpass', 900, 300, 0.14, 0.25); break;
      case 'japs': this.rausch(o, 0.45, 'bandpass', 900, 2300, 0.5, 0, 1.6); this.rausch(o, 0.35, 'bandpass', 1700, 800, 0.3, 0.55, 1.6); break;
      case 'lunte': this.rausch(o, 0.5, 'highpass', 4500, 6500, 0.12); break;
    }
  },
  /* Gezupfte Saite (Karplus-Strong) */
  zupf(freq, vol, delay = 0, dur = 2.4) {
    const c = this.ctx, key = Math.round(freq * 4), cache = this.saiten || (this.saiten = {});
    if (!cache[key]) {
      const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), N = Math.round(c.sampleRate / freq);
      let y = 0; for (let i = 0; i < N; i++) { y = y * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = y; }
      for (let i = N; i < n; i++) d[i] = (d[i - N] * 0.5 + d[Math.max(0, i - N - 1)] * 0.5) * 0.9965;
      cache[key] = b;
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = cache[key]; g.gain.value = vol; s.connect(g); g.connect(this.music); s.start(c.currentTime + delay);
  },
  /* Sparsame Westerngitarre; im Kampf treibender Rhythmus */
  tick() {
    if (!this.ctx || !this.musicOn || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime; if (t < this.nextNote) return;
    const A = 110, moll = [0, 3, 5, 7, 10, 12, 15, 17], hz = k => A * 2 ** (k / 12);
    if (PORTAL.innen && PORTAL.innen.k === 'gegenwart') { /* Stadt: Schlagzeug und Bass statt Gitarre */ const st = this.step = ((this.step || 0) + 1) % 16, bar = (this.bar = (this.bar || 0) + (st === 0 ? 1 : 0)), h = this.combat > 0.3, B = [0, 0, 3, -2][bar % 4]; if ([0, 7, 10].includes(st) || (h && st % 4 === 0)) this.ton(this.music, 'sine', 120, 40, 0.18, 0.9); if (st % 8 === 4) this.rausch(this.music, 0.14, 'bandpass', 1900, 1100, 0.5); if (st % 2 === 0 || h) this.rausch(this.music, 0.03, 'highpass', 7000, 6000, 0.12); if ([0, 3, 6, 10, 12].includes(st)) this.ton(this.music, 'triangle', hz(B - 12), hz(B - 12), 0.24, 0.5); if (st === 0 && bar % 2 === 0) for (const k of [0, 3, 7]) this.ton(this.music, 'sine', hz(B + k + 12), hz(B + k + 12), 2.2, 0.09); this.nextNote = t + (h ? 0.12 : 0.158); return; }
    if (PORTAL.innen && this.combat <= 0.3) { const k = pick([0, 3, 7, 10, 14]); this.ton(this.music, 'sine', hz(k + 12), hz(k + 12), 2.6, 0.3); this.ton(this.music, 'triangle', hz(k - 12) * 1.004, hz(k - 12), 3.4, 0.22); this.nextNote = t + rand(1.4, 3); return; }
    if (this.combat > 0.3) {
      const step = this.step = ((this.step || 0) + 1) % 16, bass = [0, 0, -2, -4][Math.floor((this.bar || 0) / 2) % 4];
      if (step === 0) this.bar = (this.bar || 0) + 1;
      if (step % 4 === 0) { this.zupf(hz(bass - 12), 0.9); this.ton(this.music, 'sine', 95, 42, 0.16, 0.8); }
      if (step % 4 === 2 || step % 4 === 3) this.zupf(hz(bass + 12), 0.28);
      if (step % 2 === 0 && Math.random() < 0.4) this.zupf(hz(pick(moll) + 12), 0.45);
      this.nextNote = t + 0.125;
    } else {
      const run = pick([[0, 7, 12, 15], [12, 10, 7, 5], [0, 3, 7], [5, 12, 17], [-5, 2, 7, 10], [-4, 3, 8, 12]]);
      run.forEach((k, i) => this.zupf(hz(k), 0.55 - i * 0.06, i * rand(0.24, 0.34)));
      this.nextNote = t + rand(3.5, 9);
    }
  }
};
