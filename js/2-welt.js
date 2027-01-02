'use strict';
/* Welt: Gelände, Himmel, Pflanzen, Stadt, Lager, Kollision */

const HALF = 400, SEG = 256, CELL = (HALF * 2) / SEG, WASSER = -1;
const ORTE = {
  stadt: { name: 'Rotfels', x: 0, z: 0, r: 82, h: 4 },
  start: { name: 'Dein Lager', x: -100, z: 72, r: 15, h: 4 },
  ranch: { name: 'Sullivan-Ranch', x: -215, z: -40, r: 40, h: 6 },
  kojote: { name: 'Kojotenlager', x: 195, z: -90, r: 34, h: 7, camp: true },
  geier: { name: 'Geierfels', x: 110, z: -240, r: 30, h: 9, camp: true },
  fluss: { name: 'Flussräuber', x: 165, z: 228, r: 30, h: 5, camp: true },
  mine: { name: 'Silbermine', x: -130, z: -245, r: 36, h: 8 },
  dorf: { name: 'Dorf am Adlerfels', x: -190, z: 218, r: 37, h: 5 },
  bahnhof: { name: 'Verladebahnhof', x: 240, z: 42, r: 38, h: 6 }
};
const WEGE = [['stadt', 'ranch'], ['stadt', 'mine'], ['stadt', 'kojote'], ['stadt', 'geier'], ['stadt', 'fluss'], ['stadt', 'start'], ['start', 'dorf'], ['stadt', 'bahnhof']];
const flussZ = x => 136 + 25 * Math.sin(x * 0.014) + 9 * Math.sin(x * 0.037);
function wegDist(x, z) {
  x += (noise(x * 0.03, z * 0.03, 61) - 0.5) * 16; z += (noise(x * 0.03, z * 0.03, 62) - 0.5) * 16;
  let best = 1e9, h = 4;
  for (const [a, b] of WEGE) {
    const A = ORTE[a], B = ORTE[b], dx = B.x - A.x, dz = B.z - A.z;
    const t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - A.x - dx * t, z - A.z - dz * t);
    if (d < best) { best = d; h = lerp(A.h, B.h, t); }
  }
  return { d: best, h };
}

const M = {}; // Materialien
const W = {
  H: new Float32Array((SEG + 1) ** 2), gras: new Float32Array((SEG + 1) ** 2),
  grid: new Map(), stamp: 0, decks: [], /* Schiffe mit begehbarem Deck (6k-schiff.js), sie fragen boden, schieben und strahl am Ende selbst ab */ cover: [], feuer: [], truhen: [], laeden: [], schmiede: [], rast: [], schilder: [], zeit: 9.5, ebene: null, /* Höhe des Bodens in einer anderen Welt (6d-gegenwart.js), sonst null */

  hoehe(x, z) {
    if (this.ebene !== null) return this.ebene;
    const gx = clamp((x + HALF) / CELL, 0, SEG - 0.001), gz = clamp((z + HALF) / CELL, 0, SEG - 0.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, R = SEG + 1, H = this.H;
    const a = H[iz * R + ix], b = H[(iz + 1) * R + ix], c = H[(iz + 1) * R + ix + 1], d = H[iz * R + ix + 1];
    return fx + fz <= 1 ? a + fx * (d - a) + fz * (b - a) : c + (1 - fx) * (b - c) + (1 - fz) * (d - c);
  },
  normale(x, z, out = V3()) {
    const e = 1.2; return out.set(this.hoehe(x - e, z) - this.hoehe(x + e, z), 2 * e, this.hoehe(x, z - e) - this.hoehe(x, z + e)).normalize();
  },
  grasAn(x, z) {
    const ix = Math.round((x + HALF) / CELL), iz = Math.round((z + HALF) / CELL);
    return ix < 0 || iz < 0 || ix > SEG || iz > SEG ? 0 : this.gras[iz * (SEG + 1) + ix];
  },

  /* --- Kollision --- */
  addCol(c) {
    if (this.sammel) this.sammel.push(c); /* das Fort merkt sich, was es wieder abbauen muss */
    if (c.t === 'c') { c.x0 = c.x - c.r; c.x1 = c.x + c.r; c.z0 = c.z - c.r; c.z1 = c.z + c.r; }
    for (let i = Math.floor(c.x0 / 16); i <= Math.floor(c.x1 / 16); i++) for (let k = Math.floor(c.z0 / 16); k <= Math.floor(c.z1 / 16); k++) {
      const key = i * 1000 + k; if (!this.grid.has(key)) this.grid.set(key, []); this.grid.get(key).push(c);
    }
    return c;
  },
  cyl(x, z, r, h, y = this.hoehe(x, z), mat = 'holz') { return this.addCol({ t: 'c', x, z, r, y0: y - 1, y1: y + h, mat }); },
  near(x, z, r, fn) {
    const s = ++this.stamp;
    for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++) for (let k = Math.floor((z - r) / 16); k <= Math.floor((z + r) / 16); k++) {
      const L = this.grid.get(i * 1000 + k); if (L) for (const c of L) if (c.s !== s && !c.off) { c.s = s; fn(c); }
    }
  },
  boden(x, z, y) {
    let g = this.hoehe(x, z);
    this.near(x, z, 0.3, c => {
      if (c.y1 > g && c.y1 <= y + 0.6 && (c.t === 'b' ? x > c.x0 - 0.2 && x < c.x1 + 0.2 && z > c.z0 - 0.2 && z < c.z1 + 0.2 : dist2d(x, z, c.x, c.z) < c.r)) g = c.y1;
    });
    for (const S of this.decks) g = S.boden(x, z, y, g); return g;
  },
  /* schiebt einen Kreis aus Hindernissen; liefert true bei Berührung */
  schieben(p, r, h = 1.7) {
    let hit = false;
    this.near(p.x, p.z, r + 0.5, c => {
      if (c.y1 <= p.y + 0.6 || c.y0 >= p.y + h) return;
      if (c.t === 'c') {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 0.001, R = r + c.r;
        if (d < R) { p.x = c.x + (dx / d) * R; p.z = c.z + (dz / d) * R; hit = true; }
      } else {
        const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1); let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz);
        if (d >= r) return; hit = true;
        if (d > 0.0001) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
        else {
          const m = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = m.indexOf(Math.min(...m));
          if (k === 0) p.x = c.x0 - r; else if (k === 1) p.x = c.x1 + r; else if (k === 2) p.z = c.z0 - r; else p.z = c.z1 + r;
        }
      }
    });
    for (const S of this.decks) if (S.schieben(p, r, h)) hit = true; return hit;
  },
  /* Strahl gegen Gelände und Hindernisse */
  strahl(o, d, max) {
    let best = max, n = null, mat = null, wer = null;
    let t = 0, pt = 0;
    for (let i = 0; i < 220 && t < max; i++) {
      const x = o.x + d.x * t, z = o.z + d.z * t, c = o.y + d.y * t - this.hoehe(x, z);
      if (c < 0) {
        let a = pt, b = t; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; (o.y + d.y * m < this.hoehe(o.x + d.x * m, o.z + d.z * m)) ? b = m : a = m; }
        best = b; n = this.normale(o.x + d.x * b, o.z + d.z * b); mat = this.ebene === null ? 'erde' : 'stein'; break;
      }
      if (c > 60 && d.y >= 0) break;
      pt = t; t += Math.max(0.5, c * 0.55);
    }
    const s = ++this.stamp; let last = null;
    for (let q = 0; q <= best + 8; q += 7) {
      const qq = Math.min(q, best), ix = Math.floor((o.x + d.x * qq) / 16), iz = Math.floor((o.z + d.z * qq) / 16), key = ix * 1000 + iz;
      if (key === last) continue; last = key;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const L = this.grid.get((ix + a) * 1000 + iz + b); if (!L) continue;
        for (const c of L) {
          if (c.s === s || c.off || c.mat === 'luft') continue; c.s = s;
          if (c.t === 'b') {
            let t0 = 0, t1 = best, ax = 0, ok = true;
            for (const [k, lo, hi, m] of [['x', c.x0, c.x1, 1], ['y', c.y0, c.y1, 2], ['z', c.z0, c.z1, 3]]) {
              if (Math.abs(d[k]) < 1e-7) { if (o[k] < lo || o[k] > hi) { ok = false; break; } continue; }
              let u = (lo - o[k]) / d[k], v = (hi - o[k]) / d[k]; if (u > v) { const w = u; u = v; v = w; }
              if (u > t0) { t0 = u; ax = m; } if (v < t1) t1 = v; if (t0 > t1) { ok = false; break; }
            }
            if (ok && ax && t0 < best) { best = t0; wer = c; mat = c.mat || 'holz'; n = V3(ax === 1 ? -Math.sign(d.x) : 0, ax === 2 ? -Math.sign(d.y) : 0, ax === 3 ? -Math.sign(d.z) : 0); }
          } else {
            const ox = o.x - c.x, oz = o.z - c.z, A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - c.r * c.r, D = B * B - A * C;
            if (D < 0 || A < 1e-8 || C < 0) continue; const tt = (-B - Math.sqrt(D)) / A; if (tt < 0 || tt > best) continue;
            const y = o.y + d.y * tt; if (y < c.y0 || y > c.y1) continue;
            best = tt; wer = c; mat = c.mat || 'holz'; n = V3((ox + d.x * tt) / c.r, 0, (oz + d.z * tt) / c.r);
          }
        }
      }
    }
    for (const S of this.decks) { const q = S.strahl(o, d, best); if (q && q.t < best) { best = q.t; n = q.n; mat = q.mat; wer = q.col; } }
    return { t: best, n, mat, col: wer };
  },
  sicht(a, b) {
    const d = V3().subVectors(b, a), l = d.length(); d.multiplyScalar(1 / l); return this.strahl(a, d, l).t >= l - 0.3;
  }
};

function baueMaterialien() {
  const std = o => new THREE.MeshStandardMaterial(o), N = s => new THREE.Vector2(s, s);
  M.wood = std({ ...TEX.wood, vertexColors: true, roughness: 0.88, normalScale: N(0.9) });
  M.cloth = std({ ...TEX.cloth, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, normalScale: N(0.8) });
  M.rock = std({ ...TEX.rock, vertexColors: true, roughness: 0.95, normalScale: N(1.3) });
  M.metal = std({ ...TEX.rock, vertexColors: true, roughness: 0.55, metalness: 0.75, normalScale: N(0.25) });
  M.glass = std({ color: 0x1b2226, roughness: 0.12, metalness: 0.2, emissive: 0xffa040, emissiveIntensity: 0 });
  M.mensch = std({ ...TEX.cloth, vertexColors: true, roughness: 0.86, normalScale: N(0.55) });
  M.fell = std({ ...TEX.fur, vertexColors: true, roughness: 0.72, normalScale: N(0.35) });
  M.stahl = std({ color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.92 });
  M.schaft = std({ ...TEX.wood, vertexColors: true, roughness: 0.42, normalScale: N(0.25) });
  M.licht = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  M.schwarz = new THREE.MeshBasicMaterial({ color: 0x050403 });
}
const wind = { value: 0 };
function windMat(mat, stark) {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = wind;
    /* Blätter und Halme von beiden Seiten gleich beleuchten */
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float wv = sin(uT*1.7+ip.x*.35+ip.z*.22)+.5*sin(uT*3.9+ip.x*1.3);
        transformed.x += wv*${stark.toFixed(3)}*max(0.,position.y); transformed.z += wv*${(stark * 0.5).toFixed(3)}*max(0.,position.y);
      #endif`);
  };
  mat.customProgramCacheKey = () => 'wind' + stark; return mat;
}

/* In Kacheln zerlegt: gezeichnet wird nur, was im Bild oder im Schattenbereich liegt (auch für die Küste, 6j-kueste.js) */
function bodenKacheln(scene, g, mat) {
  const P = g.attributes.position;
  { const mesh = (W.boden3d = new THREE.Group()), I = g.index.array, F = new Map(), K = 110; scene.add(mesh);
    for (let i = 0; i < I.length; i += 3) { const k = Math.floor(P.getX(I[i]) / K) + ',' + Math.floor(P.getZ(I[i]) / K); let L = F.get(k); if (!L) F.set(k, (L = [])); L.push(I[i], I[i + 1], I[i + 2]); }
    for (const L of F.values()) { const q = new THREE.BufferGeometry(), b = new THREE.Box3(), v = V3(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(L), 1)); for (const i of L) b.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(q, mat); m.receiveShadow = m.castShadow = true; mesh.add(m); } }
}
function baueGelaende(scene) {
  const R = SEG + 1, H = W.H, H0 = (W.H0 = new Float32Array(R * R)); /* H0: Stand vor dem Bahnbau, damit Pflanzen ihre Plätze behalten */
  for (let iz = 0; iz < R; iz++) for (let ix = 0; ix < R; ix++) {
    const x = ix * CELL - HALF, z = iz * CELL - HALF, d = Math.hypot(x, z);
    let h = 5 + (fbm(x * 0.008 + 50, z * 0.008 + 50, 4, 3) - 0.5) * 18 + (fbm(x * 0.045, z * 0.045, 3, 9) - 0.5) * 2.2;
    const m = fbm(x * 0.0085 + 11, z * 0.0085 + 7, 4, 31), rough = (fbm(x * 0.07, z * 0.07, 3, 5) - 0.5);
    h += smooth(0.575, 0.625, m + rough * 0.04) * (17 + rough * 9) + smooth(0.655, 0.685, m + rough * 0.03) * 15;
    const b = d + (fbm(x * 0.02, z * 0.02, 3, 4) - 0.5) * 60;
    h += smooth(335, 368, b) * (30 + rough * 16) + smooth(372, 395, b) * (24 + rough * 20);
    h = Math.max(h, 1.1);
    const w = wegDist(x, z); h = lerp(w.h + rough * 0.5, h, smooth(5, 24, w.d));
    for (const k in ORTE) { const o = ORTE[k]; h = lerp(o.h, h, smooth(o.r, o.r * 1.6 + 6, dist2d(x, z, o.x, o.z))); }
    h = lerp(-2.4, h, smooth(4, 25, Math.abs(z - flussZ(x))));
    H0[iz * R + ix] = h; H[iz * R + ix] = BERG.form(x, z, RUF.form(x, z, FORT.form(x, z, SEE.form(x, z, GLEIS.form(x, z, h, rough)))));
  }
  const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, SEG, SEG); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position, col = new Float32Array(P.count * 3), C = h => new THREE.Color(h);
  for (let i = 0; i < P.count; i++) P.setY(i, H[i]);
  g.computeVertexNormals();
  const sand = C(0xd2a877), gelb = C(0xb79c62), rot = C(0xb9683f), rot2 = C(0x8f4a30), hell = C(0xdcab7b), gruen = C(0x7d8347), staub = C(0xd9b88c), nass = C(0x6f5a41), c = C(0);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), h = H[i], ny = g.attributes.normal.getY(i), n1 = fbm(x * 0.02, z * 0.02, 4, 71), w = wegDist(x, z), fd = Math.min(Math.abs(z - flussZ(x)), Math.max(0, SEE.d(x, z) - 27), SEE.bach(x, z) + 4);
    c.copy(sand).lerp(gelb, smooth(0.42, 0.62, n1)).lerp(rot, smooth(0.5, 0.75, fbm(x * 0.013, z * 0.013, 3, 72)) * 0.6);
    c.lerp(gruen, (1 - smooth(14, 44, fd)) * 0.75);
    const fels = smooth(0.9, 0.74, ny), band = Math.sin(h * 1.15 + n1 * 5) * 0.5 + 0.5;
    if (fels > 0) c.lerp(C(0).copy(rot).lerp(band > 0.5 ? hell : rot2, Math.abs(band - 0.5) * 1.5), fels);
    let ort = x < GLEIS.ost ? 1.2 * (1 - smooth(2.4, 5, Math.abs(z - GLEIS.z))) * smooth(GLEIS.west - 8, GLEIS.west, x) : 0; for (const k in ORTE) { const o = ORTE[k]; ort = Math.max(ort, 1 - smooth(o.r * 0.7, o.r * 1.15, dist2d(x, z, o.x, o.z))); } ort = Math.max(ort, BERG.pfad(x, z) * 1.2);
    const pfad = Math.max(1 - smooth(1.8, 5.5, w.d), ort * 0.8); c.lerp(staub, pfad * 0.75 * (1 - fels));
    c.lerp(nass, smooth(0.6, -0.8, h));
    col.set([c.r, c.g, c.b], i * 3);
    W.gras[i] = clamp((0.25 + smooth(0.38, 0.6, n1) * 0.75 + (1 - smooth(12, 40, fd)) * 0.5) * (1 - pfad * 1.3) * (1 - fels * 1.6) * smooth(-0.6, 0.4, h), 0, 1);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, P.getX(i) / 5, -P.getZ(i) / 5);
  const mat = new THREE.MeshStandardMaterial({ ...TEX.sand, vertexColors: true, roughness: 0.97, normalScale: new THREE.Vector2(1, 1) });
  mat.onBeforeCompile = s => {
    s.uniforms.uT = wind; s.vertexShader = 'varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position.y;');
    s.fragmentShader = 'varying float vH; uniform float uT;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 ta = texture2D(map, vMapUv).rgb, tb = texture2D(map, vMapUv*0.137+.3).rgb, tc = texture2D(map, vMapUv*0.021).rgb;
      diffuseColor.rgb *= ta * (tb*1.5) * (0.45+tc*1.25) * 1.75;
      /* Lichtnetze auf dem Grund */
      if (vH < -1.) { vec2 q = vMapUv*5.; float k = sin(q.x*1.3+uT*1.1+sin(q.y*.9+uT*.7)*1.6)+sin(q.y*1.5-uT*.9+sin(q.x*1.1-uT*.6)*1.6); k = pow(1.-abs(k)*.5, 6.); diffuseColor.rgb *= 1.+k*1.5*smoothstep(-1.,-2.2,vH)*smoothstep(-15.,-4.,vH); }`);
  };
  W.bodenMat = mat; bodenKacheln(scene, g, mat);
  /* Fluss */
  const wt = TEX.sand.normalMap.clone(); wt.repeat.set(110, 110); wt.needsUpdate = true;
  M.wasser = new THREE.MeshStandardMaterial({ color: 0x55604a, roughness: 0.06, transparent: true, opacity: 0.8, normalMap: wt, normalScale: new THREE.Vector2(0.28, 0.28) });
  const wa = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 130), M.wasser); wa.rotation.x = -Math.PI / 2; wa.position.set(0, WASSER, 136); wa.receiveShadow = true; scene.add(wa);
}

/* ---------- Himmel und Licht ---------- */
const Himmel = {
  init(scene, renderer) {
    this.scene = scene;
    this.u = { sun: { value: V3(0, 1, 0) }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, t: { value: 0 }, disc: { value: 1 }, nacht: { value: 0 }, wolke: { value: new THREE.Color() } };
    const nd = new Uint8Array(65536 * 4), nr = seeded(99); for (let i = 0; i < nd.length; i++) nd[i] = nr() * 255; const nt = new THREE.DataTexture(nd, 256, 256); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.needsUpdate = true; this.u.nt = { value: nt };
    const mk = disc => new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...this.u, disc: { value: disc } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 sun,zen,hor,glow,wolke; uniform float t,disc,nacht; uniform sampler2D nt;
        float h(vec2 p){ return texture2D(nt,(p+.5)/256.).r; }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.); float sd=max(dot(v,sun),0.);
          vec3 c=mix(hor,zen,pow(clamp(y*1.35,0.,1.),.55)); c+=glow*(pow(sd,6.)*.35+pow(sd,60.)*.5)*(1.-y*.5);
          if(v.y>0.02){ vec2 p=v.xz/(v.y+.12); float q=fb(p*1.1+t*.006); float m=smoothstep(.5,.82,q+.06*fb(p*7.))*smoothstep(.02,.22,v.y);
            float l=fb(p*1.1+t*.006+sun.xz*.12); c=mix(c,wolke*(1.05+.9*(q-l))+glow*pow(sd,5.)*.4,m*.82);
            vec2 g=floor(v.xz/(1.+v.y)*320.); float st=step(.996,h(g))*step(.5,h(g+17.)); c+=nacht*st*(1.-m)*h(g+3.)*.9*smoothstep(.03,.25,v.y); }
          c+=disc*glow*smoothstep(.99955,.9998,dot(v,sun))*9.;
          if(v.y<0.) c=mix(hor,hor*vec3(.62,.5,.38),smoothstep(0.,-.25,v.y));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const geo = new THREE.SphereGeometry(10, 32, 20);
    this.dom = new THREE.Mesh(geo, mk(1)); this.dom.frustumCulled = false; this.dom.renderOrder = 4; /* zuletzt: nur sichtbare Himmelspixel rechnen */ scene.add(this.dom);
    this.envScene = new THREE.Scene(); const e = new THREE.Mesh(geo, mk(0)); e.frustumCulled = false; this.envScene.add(e);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    scene.fog = new THREE.Fog(0xffffff, 90, 640);
    const s = this.sonne = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    const c = s.shadow.camera; c.left = c.bottom = -58; c.right = c.top = 58; c.near = 10; c.far = 420; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05;
    scene.add(s, s.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x9a6a40, 0.3); scene.add(this.hemi);
    this.envT = 0; this.lastEl = 9;
  },
  update(dt, fokus, extra) {
    const h = W.zeit, a = ((h - 6) / 12) * Math.PI, el = Math.sin(a), tag = smooth(-0.12, 0.22, el), gold = smooth(-0.15, 0.05, el) * (1 - smooth(0.12, 0.55, el));
    const C = x => new THREE.Color(x), u = this.u;
    const dir = V3(Math.cos(a) * 0.9, el, 0.42).normalize(); u.sun.value.copy(dir);
    u.zen.value.copy(C(0x070b18)).lerp(C(0x2f6fb4), tag).lerp(C(0x4a5f8e), gold * 0.6);
    u.hor.value.copy(C(0x131a2c)).lerp(C(0xcfd3c6), tag).lerp(C(0xe89a5c), gold * 0.85);
    u.glow.value.copy(C(0xfff0cf)).lerp(C(0xff8a3a), gold).multiplyScalar(smooth(-0.2, 0.05, el));
    u.wolke.value.copy(C(0x1a2030)).lerp(C(0xffffff), tag).lerp(C(0xf3b488), gold * 0.8);
    u.nacht.value = 1 - tag; u.t.value += dt;
    this.nacht = 1 - tag; WETTER.himmel(u);
    const mond = el < 0.02, L = mond ? V3(-dir.x, Math.max(0.45, -dir.y), 0.5).normalize() : V3(dir.x, Math.max(dir.y, 0.1), dir.z).normalize();
    this.sonne.color.copy(mond ? C(0x8fa9e0) : C(0xfff1dc).lerp(C(0xff9a50), gold));
    this.sonne.intensity = mond ? 1.7 * smooth(0.02, -0.15, el) : 3.6 * smooth(0.0, 0.25, el);
    this.hemi.intensity = lerp(0.95, 0.35, tag); this.hemi.color.copy(u.hor.value).lerp(C(0x8fa9e0), 1 - tag);
    this.scene.fog.color.copy(u.hor.value).lerp(u.zen.value, 0.12); WETTER.licht(this); HAFEN.licht(this);
    const r = 116 / this.sonne.shadow.mapSize.x, fx = Math.round(fokus.x / r) * r, fz = Math.round(fokus.z / r) * r;
    this.sonne.target.position.set(fx, fokus.y, fz); this.sonne.position.set(fx, fokus.y, fz).addScaledVector(L, 200);
    if (extra) { extra.color.copy(this.sonne.color); extra.intensity = this.sonne.intensity; extra.position.copy(L); }
    M.glass.emissiveIntensity = this.nacht * 1.6;
    if (Math.abs(el - this.lastEl) > 0.03) {
      this.lastEl = el; const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100);
      if (this.rt) this.rt.dispose(); this.rt = rt; this.scene.environment = rt.texture; this.envNeu = true;
    }
  }
};

/* ---------- Pflanzen und Felsen ---------- */
function steinGeo(seed, det = 2) {
  const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, v = V3(), map = new Map();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const n = fbm(v.x * 1.6 + seed * 9 + 20, v.y * 1.6 + v.z * 1.3 + 20, 3, seed), k = 0.62 + n * 0.75;
    P.setXYZ(i, v.x * k, Math.max(-0.4, v.y * k * 0.82), v.z * k);
  }
  g.computeVertexNormals(); const N = g.attributes.normal, key = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i); if (!map.has(k)) map.set(k, V3()); map.get(k).add(v.fromBufferAttribute(N, i)); }
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(N, i).multiplyScalar(0.7).add(map.get(key(i)).clone().normalize()).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
function weiss(g) { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }
function karten(n, R, size, seed, flach = 0.8) {
  const b = new Batch(), r = seeded(seed), q = new THREE.PlaneGeometry(size, size);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, e = (r() - 0.35) * 1.9, d = R * (0.45 + r() * 0.55), x = Math.cos(a) * Math.cos(e) * d, y = Math.sin(e) * d * flach, z = Math.sin(a) * Math.cos(e) * d;
    b.add(q, 0xffffff, x, y, z, (r() - 0.5) * 1.6, r() * 6.28, r() * 6.28, 0.75 + r() * 0.5);
  }
  for (let i = 0; i < b.p.length; i += 3) { const v = V3(b.p[i], b.p[i + 1] + R * 0.4, b.p[i + 2]).normalize(); b.n[i] = v.x; b.n[i + 1] = v.y; b.n[i + 2] = v.z; }
  return b;
}
/* Pflanzen in Kartenabschnitten, damit Unsichtbares gar nicht erst gezeichnet wird */
function inst(scene, geo, mat, list, cast = true, fern, K = 130) {
  const T = new Map(); for (const p of list) { const k = Math.floor(p.x / K) + ',' + Math.floor(p.z / K); if (!T.has(k)) T.set(k, []); T.get(k).push(p); }
  for (const L of T.values()) { const m = instGanz(scene, geo, mat, L, cast); m.frustumCulled = true; m.computeBoundingSphere(); if (fern) (W.stufen = W.stufen || []).push({ m, geo, fern, s: m.boundingSphere }); }
}
/* Abschnitte weiter weg bekommen die einfache Form */
function stufenUpdate(px, pz) { for (const q of W.stufen) q.m.geometry = Math.hypot(px - q.s.center.x, pz - q.s.center.z) - q.s.radius > 22 ? q.fern : q.geo; }
function instGanz(scene, geo, mat, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx || 0, p.r || 0, p.rz || 0); o.scale.set(p.s, p.sy || p.s, p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(p.c || 0xffffff)); });
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
function bauePflanzen(scene) {
  const r = seeded(4711), frei = (x, z, pad = 0) => {
    if (Math.hypot(x, z) > 385 || wegDist(x, z).d < 6 + pad) return false;
    for (const k in ORTE) { const o = ORTE[k]; if (dist2d(x, z, o.x, o.z) < o.r + 3 + pad) return false; } return true;
  };
  const streu = (n, ok, fn) => { const L = [], neu = W.H; let g = 0; W.H = W.H0; while (L.length < n && g++ < n * 40) { const x = (r() - 0.5) * 780, z = (r() - 0.5) * 780; if (!frei(x, z)) continue; const y = W.hoehe(x, z), ny = W.normale(x, z).y; if (ok(x, y, z, ny)) L.push(fn(x, y, z)); } for (const p of L) p.y -= W.hoehe(p.x, p.z); W.H = neu; for (const p of L) p.y += W.hoehe(p.x, p.z); return L.filter(p => !GLEIS.nah(p.x, p.z, p.s * 1.3) && !SEE.nah(p.x, p.z) && !FORT.nah(p.x, p.z, p.s) && !BERG.nah(p.x, p.z, p.s) && !RUF.nah(p.x, p.z, p.s)); };
  /* Felsen */
  for (let k = 0; k < 3; k++) {
    const L = streu(150, (x, y, z, n) => y > -1.6, (x, y, z) => ({ x, y: y - 0.1, z, s: r() < 0.22 ? 1.6 + r() * 2.6 : 0.25 + r() * 0.8, r: r() * 6.28, c: pick([0xb07a58, 0xa5664a, 0xc09372, 0x94705a]) }));
    inst(scene, weiss(steinGeo(k + 1)), M.rock, L, true, null, 260);
    for (const p of L) if (p.s > 0.6) { W.cyl(p.x, p.z, p.s * 0.82, p.s * 0.68, p.y, 'stein'); if (p.s < 2.6 && p.s > 0.9) W.cover.push({ x: p.x, z: p.z, r: p.s * 0.85 }); }
  }
  /* Saguaro-Kakteen */
  const kc = 0x6d7d4a, kaktus = (n1, n2, up) => { const kak = new Batch(); kak.add(loft([[0, -0.2, 0, 0.2, 0.2], [0, 1, 0, 0.25, 0.25], [0, 2.6, 0, 0.27, 0.27], [0, 3.9, 0, 0.23, 0.23], [0, 4.25, 0, 0.13, 0.13], [0, 4.33, 0, 0.02, 0.02]], n1, up), kc);
  for (const [s, y, l] of [[1, 1.6, 1.4], [-1, 2.1, 1.1]]) kak.add(loft([[0, y, 0, 0.12, 0.12], [s * 0.45, y + 0.02, 0, 0.15, 0.15], [s * 0.74, y + 0.25, 0, 0.16, 0.16], [s * 0.8, y + 0.7, 0, 0.17, 0.17], [s * 0.8, y + l, 0, 0.15, 0.15], [s * 0.8, y + l + 0.2, 0, 0.03, 0.03]], n2, up), kc); return kak.geometry(); };
  const K = streu(230, (x, y, z, n) => n > 0.86 && y > 2 && Math.abs(z - flussZ(x)) > 45, (x, y, z) => ({ x, y, z, s: 0.65 + r() * 0.6, r: r() * 6.28, c: pick([0xffffff, 0xe8f0c8, 0xd8d8b0]) }));
  inst(scene, kaktus(20, 16, { up: V3(0, 0, 1), ribs: 0.17 }), M.fell, K, true, kaktus(7, 5, { up: V3(0, 0, 1) })); for (const p of K) W.cyl(p.x, p.z, 0.3 * p.s, 4.2 * p.s, p.y, 'pflanze');
  /* Salbeibüsche */
  const buschMat = M.busch = windMat(new THREE.MeshStandardMaterial({ map: TEX.sage, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, vertexColors: true }), 0.03);
  inst(scene, karten(11, 0.5, 0.95, 3).geometry(), buschMat, streu(1100, (x, y, z, n) => n > 0.8 && y > 0, (x, y, z) => ({ x, y: y + 0.28, z, s: 0.6 + r() * 1.1, r: r() * 6.28, c: pick([0xffffff, 0xd8d4a8, 0xc9b98a, 0xb8c090]) })), true, null, 195);
  /* Bäume */
  const holz = n => { const stamm = new Batch(), hol = 0x6b5442, ast = (a, b, r0, r1) => stamm.add(loft([[a[0], a[1], a[2], r0, r0], [(a[0] + b[0]) / 2 + 0.12, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.1, (r0 + r1) / 2, (r0 + r1) / 2], [b[0], b[1], b[2], r1, r1]], n, { up: V3(0.1, 0, 1) }), hol);
  ast([0, -0.3, 0], [0.2, 2.2, 0.1], 0.26, 0.17); ast([0.2, 2.1, 0.1], [1.1, 3.7, 0.5], 0.13, 0.04); ast([0.2, 2, 0.1], [-0.8, 3.6, -0.5], 0.12, 0.04); ast([0.15, 1.8, 0.1], [0.1, 3.9, 1], 0.1, 0.03); ast([0.15, 1.5, 0], [0.8, 2.6, -1], 0.08, 0.03); return stamm.geometry(); };
  const nah = (x, z) => Math.abs(z - flussZ(x)) < 48;
  const B = streu(330, (x, y, z, n) => n > 0.86 && y > 0.3 && (nah(x, z) || r() < 0.22), (x, y, z) => ({ x, y, z, s: 0.8 + r() * 0.75, r: r() * 6.28, tot: !nah(x, z) && r() < 0.35, c: pick([0xf0dca0, 0xe0cc88, 0xd0c890]) }));
  inst(scene, holz(8), M.wood, B.map(b => ({ ...b, c: b.tot ? 0xffffff : 0xb8a890 })), true, holz(4)); for (const p of B) W.cyl(p.x, p.z, 0.26 * p.s, 3 * p.s, p.y);
  const laub = windMat(new THREE.MeshStandardMaterial({ map: TEX.leaf, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95, vertexColors: true }), 0.012);
  inst(scene, karten(46, 1.65, 1.5, 9, 0.75).geometry(), laub, B.filter(b => !b.tot).map(b => ({ ...b, y: b.y + 3.5 * b.s })), true, null, 195);
  /* Heilkräuter zum Sammeln */
  W.kraeuter = streu(70, (x, y, z, n) => n > 0.88 && y > 0.2, (x, y, z) => ({ x, y, z, s: 1, da: true, t: 0 }));
  const kb = karten(5, 0.18, 0.4, 14); for (let i = 0; i < 7; i++) kb.add(new THREE.SphereGeometry(0.035, 6, 5), 0xe04a3a, Math.cos(i * 2.4) * 0.2, 0.3 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.2);
  W.krautMesh = instGanz(scene, kb.geometry(), new THREE.MeshStandardMaterial({ map: TEX.sage, alphaTest: 0.3, side: THREE.DoubleSide, vertexColors: true, emissive: 0x331008 }), W.kraeuter.map(k => ({ ...k, y: k.y + 0.12 })));
  /* Gras rund um den Spieler */
  const gb = new Batch(), q = new THREE.PlaneGeometry(1.1, 0.75); q.translate(0, 0.35, 0); gb.add(q, 0xffffff).add(q, 0xffffff, 0, 0, 0, 0, 1.05).add(q, 0xffffff, 0, 0, 0, 0, 2.1);
  for (let i = 0; i < gb.n.length; i += 3) { gb.n[i] = 0; gb.n[i + 1] = 1; gb.n[i + 2] = 0; }
  const gm = W.grasMesh = new THREE.InstancedMesh(gb.geometry(), windMat(new THREE.MeshStandardMaterial({ map: TEX.grass, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 1, vertexColors: true }), 0.09), 6400);
  gm.frustumCulled = false; gm.receiveShadow = true; gm.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(gm); W.grasX = 1e9;
}
function grasUpdate(px, pz) {
  if (W.ebene !== null) return;
  if (dist2d(px, pz, W.grasX, W.grasZ) < 7) return; const FS = FORT.g && FORT.S; W.grasX = px; W.grasZ = pz; stufenUpdate(px, pz);
  const S = 1.45, N = TOUCH.an ? 24 : 40, m = W.grasMesh, ox = Math.round(px / S), oz = Math.round(pz / S), o = new THREE.Object3D(), c = new THREE.Color(), insel = WELT.fern && INSEL.seite({ x: px }), /* auf der Pirateninsel ist es grün */ c1 = new THREE.Color(insel ? 0x6f9a3c : 0xc9b27a), c2 = new THREE.Color(insel ? 0x47782c : 0x9aa060); let n = 0;
  for (let i = -N; i <= N; i++) for (let k = -N; k <= N; k++) {
    if (i * i + k * k > N * N || n >= 6400) continue; const a = ox + i, b = oz + k, h1 = hash2(a, b, 1), x = (a + h1) * S, z = (b + hash2(a, b, 2)) * S;
    if (hash2(a, b, 3) > W.grasAn(x, z) * RUF.gras(x, z) || (FS && dist2d(x, z, FS.x, FS.z) < 24 && FORT.drin(x, z))) continue; const s = (0.55 + hash2(a, b, 4) * 0.8) * (1 - smooth(N * 0.8, N, Math.hypot(i, k)) * 0.8);
    o.position.set(x, W.hoehe(x, z) - 0.04, z); o.rotation.y = h1 * 6.28; o.scale.set(s, s, s); o.updateMatrix(); m.setMatrixAt(n, o.matrix);
    m.setColorAt(n, c.copy(c1).lerp(c2, WELT.fern ? 0.75 : 1 - smooth(10, 42, Math.min(Math.abs(z - flussZ(x)), Math.max(0, dist2d(x, z, SEE.x, SEE.z) - 32)))).multiplyScalar(0.8 + h1 * 0.35)); n++;
  }
  m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
}

/* ---------- Bauwerke ---------- */
class Ort {
  constructor(x, z, rot = 0) { this.o = V3(x, W.hoehe(x, z), z); this.b = {}; this.at(0, 0, 0); this.basis = rot; }
  /* lokales Koordinatensystem setzen; rot in Vielfachen von 90°, wenn Kollision nötig */
  at(x, z, rot = 0) { this.lx = x; this.lz = z; this.rot = rot; this.m = new THREE.Matrix4().makeRotationY(rot).setPosition(this.o.x + x, this.o.y, this.o.z + z); return this; }
  welt(x, y, z) { return V3(x, y, z).applyMatrix4(this.m); }
  B(mat) { return this.b[mat] || (this.b[mat] = new Batch()); }
  geo(mat, g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, s, s)); this.B(mat).addGeo(g, m.premultiply(this.m), color, 0.1); return this;
  }
  box(mat, w, h, d, color, x, y, z, o = {}) {
    const t = new Batch(); t.box(w, h, d, color, 0, 0, 0, mat === 'rock' ? { scale: 0.13, vert: false, ...o } : o);
    const B = this.B(mat), v = V3(), m = new THREE.Matrix4().makeTranslation(x, y, z).premultiply(this.m), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); B.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm); B.n.push(v.x, v.y, v.z); }
    for (const q of t.u) B.u.push(q); for (const q of t.c) B.c.push(q);
    if (o.solid) this.col(w, h, d, x, y, z, o.cm); return this;
  }
  col(w, h, d, x, y, z, mat = 'holz') {
    const a = this.welt(x - w / 2, y - h / 2, z - d / 2), b = this.welt(x + w / 2, y + h / 2, z + d / 2);
    return W.addCol({ t: 'b', x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: a.y, y1: b.y, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), mat });
  }
  deckung(x, z, r) { const p = this.welt(x, 0, z); W.cover.push({ x: p.x, z: p.z, r }); }
  schild(text, w, h, x, y, z, bg = '#3a2618', fg = '#e9d3a0') {
    const t = makeCanvasTex(1024, Math.round(1024 * h / w), (g, a, b) => {
      g.fillStyle = bg; g.fillRect(0, 0, a, b); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * a, Math.random() * b, 60 + Math.random() * 200, 2); }
      g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(14, 14, a - 28, b - 28); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = b * 0.62; do { g.font = `bold ${s}px "Rockwell","Playbill","Georgia",serif`; s -= 4; } while (g.measureText(text).width > a * 0.88); g.fillText(text, a / 2, b * 0.54);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.copy(this.welt(x, y, z)); m.rotation.y = this.rot; m.receiveShadow = true; W.scene.add(m);
  }
  fass(x, z, y = 0) {
    const g = lathe([[0, 0], [0.27, 0], [0.34, 0.3], [0.36, 0.48], [0.34, 0.66], [0.27, 0.95], [0.25, 0.95], [0.25, 0.9], [0, 0.9]], 14); this.geo('wood', g, 0x8a6038, x, y, z);
    for (const k of [0.16, 0.8]) this.geo('metal', new THREE.CylinderGeometry(0.33, 0.33, 0.05, 16, 1, true), 0x5a5048, x, y + k, z);
    const p = this.welt(x, y, z); W.cyl(p.x, p.z, 0.36, 0.95, p.y); W.cover.push({ x: p.x, z: p.z, r: 0.4 });
  }
  kiste(x, z, s = 0.9, y = 0) {
    this.box('wood', s, s, s, 0xa37848, x, y + s / 2, z, { solid: true });
    for (const q of [-1, 1]) { this.box('wood', s + 0.05, 0.09, 0.03, 0x77522f, x, y + s / 2 + q * s * 0.44, z + s / 2 + 0.01); this.box('wood', s + 0.05, 0.09, 0.03, 0x77522f, x, y + s / 2 + q * s * 0.44, z - s / 2 - 0.01); }
    if (y === 0) this.deckung(x, z, s * 0.6);
  }
  zelt(x, z, farbe = 0xc9b48e) {
    const w = 1.5, h = 2.1, l = 3.2, g = new THREE.BufferGeometry(), P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    q([-w, 0, l / 2], [0, h, l / 2], [0, h, -l / 2], [-w, 0, -l / 2]); q([0, h, l / 2], [w, 0, l / 2], [w, 0, -l / 2], [0, h, -l / 2]); P.push(-w, 0, -l / 2, 0, h, -l / 2, w, 0, -l / 2, -w, 0, l / 2, -0.4, 0, l / 2, 0, h, l / 2, w, 0, l / 2, 0, h, l / 2, 0.4, 0, l / 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 0).map(v => v * 0.8), 2)); g.computeVertexNormals();
    this.geo('cloth', g, farbe, x, 0, z); this.geo('wood', new THREE.CylinderGeometry(0.04, 0.05, 2.3, 7), 0x7a5a3a, x, 1.15, z + l / 2).geo('wood', new THREE.CylinderGeometry(0.04, 0.05, 2.3, 7), 0x7a5a3a, x, 1.15, z - l / 2);
    this.box('cloth', 0.9, 0.12, 2, 0x7a4a38, x, 0.08, z); const p = this.welt(x, 0, z); W.addCol({ t: 'b', x0: p.x - 1.1, x1: p.x + 1.1, z0: p.z - 1.3, z1: p.z + 1.3, y0: p.y - 1, y1: p.y + 1.7, mat: 'stoff' });
  }
  feuer(x, z) {
    for (let i = 0; i < 9; i++) this.geo('rock', steinGeo(1, 0), 0x6a5a50, x + Math.cos(i * 0.7) * 0.62, 0.05, z + Math.sin(i * 0.7) * 0.62, 0, i, 0, 0.2);
    for (let i = 0; i < 5; i++) this.geo('wood', new THREE.CylinderGeometry(0.06, 0.07, 0.95, 7), 0x3a2a20, x + Math.cos(i * 1.256) * 0.16, 0.22, z + Math.sin(i * 1.256) * 0.16, Math.sin(i * 1.256) * -1, 0, Math.cos(i * 1.256) * 1);
    W.feuer.push(this.welt(x, 0.35, z)); const p = this.welt(x, 0, z); W.rast.push(p);
  }
  zaun(x0, z0, x1, z1) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.6)), a = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i <= n; i++) this.geo('wood', new THREE.CylinderGeometry(0.07, 0.09, 1.35, 7), 0x8a7258, lerp(x0, x1, i / n), 0.6, lerp(z0, z1, i / n));
    for (const y of [0.55, 1.05]) this.box('wood', l, 0.12, 0.06, 0x94795a, (x0 + x1) / 2, y, (z0 + z1) / 2, { ry: a });
    const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); this.col(ax ? l : 0.2, 1.1, ax ? 0.2 : l, (x0 + x1) / 2, 0.55, (z0 + z1) / 2, 'luft');
  }
  wagen(x, z) {
    const w = 0x8a5f38; this.box('wood', 1.5, 0.12, 3.2, w, x, 0.85, z); for (const s of [-1, 1]) { this.box('wood', 0.07, 0.5, 3.2, w, x + s * 0.75, 1.12, z); this.box('wood', 1.5, 0.5, 0.07, w, x, 1.12, z + s * 1.6); }
    for (const s of [-1, 1]) for (const [k, r] of [[-1.05, 0.62], [1.05, 0.5]]) {
      this.geo('metal', new THREE.TorusGeometry(r, 0.045, 6, 22), 0x5a4a40, x + s * 0.92, r, z + k, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) this.geo('wood', new THREE.CylinderGeometry(0.025, 0.025, r * 2, 5), 0x7a5230, x + s * 0.92, r, z + k, (i * Math.PI) / 6);
    }
    this.box('wood', 0.1, 0.1, 2.4, w, x, 0.65, z + 2.6, { rx: 0.18 }); this.col(1.9, 1.35, 3.4, x, 0.68, z); this.deckung(x, z, 1.7);
  }
  laterne(x, y, z) { this.geo('metal', new THREE.CylinderGeometry(0.07, 0.09, 0.05, 8), 0x3a3530, x, y + 0.17, z).geo('glass', new THREE.CylinderGeometry(0.06, 0.07, 0.24, 8), 0xffffff, x, y, z).geo('metal', new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), 0x3a3530, x, y - 0.14, z); }
  fenster(x, y, z, w = 1.1, h = 1.5) {
    this.box('glass', w, h, 0.04, 0xffffff, x, y, z + 0.02); const c = 0xd8c8a8;
    this.box('wood', w + 0.24, 0.13, 0.12, c, x, y + h / 2, z + 0.05).box('wood', w + 0.34, 0.12, 0.2, c, x, y - h / 2, z + 0.06).box('wood', 0.12, h, 0.12, c, x - w / 2, y, z + 0.05).box('wood', 0.12, h, 0.12, c, x + w / 2, y, z + 0.05).box('wood', w, 0.05, 0.07, c, x, y, z + 0.05).box('wood', 0.05, h, 0.07, c, x, y, z + 0.05);
  }
  tuer(x, z, w = 1.2, col = 0x5a3822) { this.box('wood', w, 2.2, 0.08, col, x, 1.35, z + 0.04, { vert: true }); for (const s of [-1, 1]) this.box('wood', 0.14, 2.35, 0.14, 0xd0bc98, x + s * (w / 2 + 0.06), 1.4, z + 0.06); this.box('wood', w + 0.36, 0.16, 0.16, 0xd0bc98, x, 2.55, z + 0.06); this.geo('metal', new THREE.SphereGeometry(0.045, 8, 6), 0xb09050, x + w * 0.38, 1.3, z + 0.11); }
  /* Westernhaus mit Scheinfassade und Veranda, Front zeigt nach +z */
  haus(name, w, d, h, col, o = {}) {
    const zf = d / 2; this.box('wood', w, h + 0.4, d, col, 0, h / 2 - 0.05, 0, { solid: true, vert: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box('wood', 0.2, h + 0.3, 0.2, 0xcdb993, sx * w / 2, h / 2, sz * d / 2);
    const rh = 1.6, l = Math.hypot(w / 2 + 0.35, rh), a = Math.atan2(rh, w / 2 + 0.35);
    for (const s of [-1, 1]) this.box('wood', l, 0.12, d + 0.7, 0x6a5a50, s * (w / 4 + 0.1), h + rh / 2, -0.15, { rz: -s * a, vert: true });
    const gi = new THREE.BufferGeometry(); gi.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, h, -d / 2, 0, h + rh, -d / 2, w / 2, h, -d / 2, -w / 2, h, d / 2, w / 2, h, d / 2, 0, h + rh, d / 2], 3)); gi.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w * 0.3, 1, w * 0.6, 0, 0, 0, w * 0.6, 0, w * 0.3, 1], 2)); gi.computeVertexNormals(); this.geo('wood', gi, col);
    if (!o.ohneFront) { this.box('wood', w + 0.3, 2.3, 0.22, col, 0, h + 1.0, zf + 0.08); this.box('wood', w + 0.7, 0.2, 0.5, 0xd8c6a0, 0, h + 2.2, zf + 0.12); if (o.krone) this.box('wood', w * 0.45, 0.9, 0.2, col, 0, h + 2.7, zf + 0.08).box('wood', w * 0.5, 0.16, 0.42, 0xd8c6a0, 0, h + 3.2, zf + 0.12); if (name) this.schild(name, Math.min(w * 0.82, 7.5), 1.15, 0, h + 1.15, zf + 0.21); }
    /* Veranda */
    const pd = 2.6, ph = 0.28, dh = Math.min(3.3, h - 0.3); this.box('wood', w, ph, pd, 0x9a7c58, 0, ph / 2, zf + pd / 2, { solid: true, vert: true });
    this.box('wood', w + 0.4, 0.1, pd + 0.35, 0x75604c, 0, dh + 0.1, zf + pd / 2, { rx: 0.1, vert: true });
    const n = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i <= n; i++) { const x = lerp(-w / 2 + 0.15, w / 2 - 0.15, i / n); this.box('wood', 0.16, dh, 0.16, 0xb79a70, x, dh / 2, zf + pd - 0.15); const p = this.welt(x, 0, zf + pd - 0.15); W.cyl(p.x, p.z, 0.1, dh, p.y); }
    if (o.etage) { for (let i = 0; i < n; i++) this.fenster(lerp(-w / 2, w / 2, (i + 0.5) / n), 5.4, zf); this.box('wood', w + 0.3, 0.09, 0.09, 0xc9ae80, 0, dh + 1.05, zf + pd); for (let i = 0; i <= w * 2.2; i++) this.box('wood', 0.05, 0.9, 0.05, 0xc9ae80, -w / 2 + i / 2.2, dh + 0.58, zf + pd); }
    this.tuer(0, zf, o.tuerB || 1.25, o.tuer); for (const s of [-1, 1]) if (w > 8) this.fenster(s * w * 0.3, 1.75, zf); this.laterne(-1.2, 2.5, zf + 0.2);
    /* Seitenfenster */ for (const s of [-1, 1]) { this.box('glass', 0.04, 1.3, 1, 0xffffff, s * (w / 2 + 0.02), 1.8, 0); this.box('wood', 0.1, 0.12, 1.2, 0xd0bc98, s * (w / 2 + 0.03), 2.5, 0).box('wood', 0.14, 0.12, 1.3, 0xd0bc98, s * (w / 2 + 0.03), 1.1, 0); }
    return this;
  }
  /* Anbindebalken mit Wassertrog */
  balken(x, z) { for (const s of [-1, 1]) this.box('wood', 0.13, 1.1, 0.13, 0x7a6046, x + s * 1.3, 0.55, z); this.box('wood', 3, 0.12, 0.12, 0x8a6c4c, x, 1.02, z); this.col(2.8, 1.1, 0.2, x, 0.55, z, 'luft'); }
  fertig() { const g = new THREE.Group(); for (const k in this.b) { const m = this.b[k].mesh(M[k]); g.add(m); } W.scene.add(g); return g; }
}

function baueStadt() {
  const o = new Ort(0, 0), nord = (x, d) => o.at(x, -(10.6 + d / 2), 0), sued = (x, d) => o.at(x, 10.6 + d / 2, Math.PI);
  nord(-43, 9).haus('BARBIER', 9, 9, 4.2, 0x8f9c94); nord(-24, 14).haus('SALOON', 17, 14, 7.4, 0xa8583c, { etage: 1, krone: 1, tuerB: 1.9 }); nord(-3, 9).haus('SHERIFF', 10, 9, 4.4, 0xb8a27c, { krone: 1 });
  nord(14, 10).haus('BANK', 11, 10, 5.4, 0x9a8a78, { krone: 1 }); nord(34, 13).haus('HOTEL', 15, 13, 7.4, 0x7e8f86, { etage: 1 });
  sued(-40, 9).haus('TELEGRAF', 10, 9, 4.2, 0x97845f); sued(-20, 11).haus('GEMISCHTWAREN', 13, 11, 5, 0x6f8a76, { krone: 1 }); sued(20, 10).haus('DOKTOR', 10, 10, 4.6, 0xcabfa6); sued(41, 14).haus('MIETSTALL', 16, 14, 6, 0x8c4a34, { tuerB: 3.2 });
  W.laeden.push(V3(-20, 0, 9.2)); W.sheriff = V3(-3, 4.3, -8.8); W.sheriffZelle = 1;
  /* Schmiede: offener Schuppen */
  sued(1, 9); for (const x of [-4, 0, 4]) for (const z of [-3.6, 3.6]) { o.box('wood', 0.24, 3.4, 0.24, 0x7a5c40, x, 1.7, z); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.15, 3.4, p.y); }
  o.box('wood', 9.2, 0.14, 8.6, 0x6a5a50, 0, 3.6, 0, { rx: 0.12, vert: true }).box('wood', 8.4, 3.2, 0.14, 0x86684a, 0, 1.6, -3.7, { solid: true }); o.box('rock', 1.7, 1.1, 1.3, 0x8a7a70, -2.4, 0.55, -2.4, { solid: true, cm: 'stein' }).box('rock', 0.8, 3.4, 0.7, 0x8a7a70, -2.4, 2.6, -2.9);
  o.box('metal', 0.7, 0.24, 0.26, 0x4a4644, 0.6, 0.86, -0.4).box('metal', 0.34, 0.3, 0.2, 0x4a4644, 0.6, 0.62, -0.4).box('wood', 0.5, 0.5, 0.5, 0x5a4230, 0.6, 0.25, -0.4, { solid: true }); W.feuer.push(o.welt(-2.4, 1.15, -2.2)); o.schild('SCHMIED', 3.6, 0.7, 0, 3.05, 3.85); o.box('wood', 2.4, 0.1, 0.9, 0x9a744c, 2.6, 0.95, -2.8, { solid: true });
  /* Kirche */
  o.at(70, -24, -Math.PI / 2).haus('', 9, 15, 5.4, 0xe6dfd0, { ohneFront: 1 }); o.box('wood', 2.8, 10, 2.8, 0xe6dfd0, 0, 5, 7.4 - 1.5).geo('wood', new THREE.ConeGeometry(2.3, 4.6, 4), 0x5f554e, 0, 12.2, 5.9, 0, Math.PI / 4).box('wood', 0.12, 1.5, 0.12, 0xd8c8a0, 0, 15.1, 5.9).box('wood', 0.8, 0.12, 0.12, 0xd8c8a0, 0, 15.2, 5.9);
  /* Wohnhäuser */
  o.at(-52, -34, 0).haus('', 8, 7, 3.4, 0x9a8460, { ohneFront: 1 }); o.at(-22, -42, 0).haus('', 9, 7, 3.4, 0x86755c, { ohneFront: 1 }); o.at(16, -42, 0).haus('', 8, 8, 3.6, 0x93705a, { ohneFront: 1 }); o.at(-10, 42, Math.PI).haus('', 9, 7, 3.4, 0x8d8a76, { ohneFront: 1 }); o.at(30, 44, Math.PI).haus('', 8, 7, 3.4, 0xa08a62, { ohneFront: 1 });
  /* Wasserturm */
  o.at(-64, 14, 0); for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) { o.box('wood', 0.26, 7, 0.26, 0x7d6046, x, 3.5, z); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.18, 7, p.y); }
  for (const y of [2.2, 4.8]) for (const s of [-1.6, 1.6]) o.box('wood', 3.4, 0.14, 0.1, 0x7d6046, 0, y, s, { rz: 0.55 }).box('wood', 0.1, 0.14, 3.4, 0x7d6046, s, y, 0, { rx: 0.55 });
  /* Plattform mit Umlauf und Geländer, dazu die Leiter */ { const p = o.welt(0, 0, 0); W.cyl(p.x, p.z, 2.2, 12, p.y + 8.1); for (const s of [-3.2, 3.2]) for (const y of [7.55, 8]) { if (s < 0) o.box('wood', 6.5, 0.08, 0.08, 0x8a6a48, 0, y, s); else for (const k of [-1, 1]) o.box('wood', 2.85, 0.08, 0.08, 0x8a6a48, k * 1.82, y, s); o.box('wood', 0.08, 0.08, 6.5, 0x8a6a48, s, y, 0); } for (const x of [-3.2, 3.2]) for (const z of [-3.2, 3.2]) o.box('wood', 0.14, 1.1, 0.14, 0x7d6046, x, 7.6, z); LEITER.bau(o, 0, 3.34, 0, 1, 7.1); }
  o.box('wood', 6.6, 0.2, 6.6, 0x7d6046, 0, 7, 0, { solid: true }).geo('wood', new THREE.CylinderGeometry(2.1, 2.25, 3.4, 22), 0x9a7650, 0, 8.8, 0).geo('wood', new THREE.ConeGeometry(2.5, 1.5, 22), 0x5f554e, 0, 11.2, 0); for (const y of [7.5, 8.8, 10.1]) o.geo('metal', new THREE.TorusGeometry(2.2, 0.04, 5, 30), 0x5a5048, 0, y, 0, Math.PI / 2);
  /* Straße beleben */
  o.at(0, 0, 0); for (const [x, z] of [[-28, -6.9], [-8, -6.9], [12, -6.9], [-24, 6.9], [38, 6.9]]) o.balken(x, z);
  for (const [x, z] of [[-31, -7.1], [-30.2, -7.4], [-14.5, -7.5], [4, -7.3], [21, -7.2], [29, -7.1], [-32, 7.4], [-12.5, 7.2], [-11.8, 7.7], [9, 7.3], [13.8, 7.4], [27, 7.2], [52, -4], [-54, 3]]) o.fass(x, z);
  for (const [x, z, s] of [[-13, 7.8, 1], [-34, -7, 0.9], [5.2, -7, 0.9], [26, 7, 1], [-48, -4, 1.1], [54, 4, 1.1], [55, 3, 0.8], [-6, 3.6, 0.9]]) o.kiste(x, z, s); o.wagen(24, -4.6); o.wagen(-46, 4.5); o.wagen(8, 4.4);
  o.zaun(34, 26, 50, 26); o.zaun(50, 26, 50, 40); o.zaun(34, 40, 50, 40);
  /* Ortsschild */ for (const [x, r] of [[-68, -Math.PI / 2], [74, Math.PI / 2]]) { o.at(x, 9, r); for (const s of [-1.5, 1.5]) o.box('wood', 0.18, 3.2, 0.18, 0x7a5c40, s, 1.6, 0); o.schild('ROTFELS', 3.2, 0.9, 0, 2.6, 0.12); o.box('wood', 3.3, 1, 0.08, 0x3a2618, 0, 2.6, 0.04); }
  o.fertig();
}
/* Schutzwall: Stamm an Stamm, innen und außen mit Querbalken verbunden; an den Öffnungen ein Balkentor.
   Jeder Stamm hat seine eigene Kollision in echter Dicke, damit Einschusslöcher auf dem Holz sitzen. */
function palisade(o, R, r, tore) {
  const n = Math.round((Math.PI * 2 * R) / 0.4), start = tore[0][0], ort = (a, q = R) => { const x = Math.cos(a) * q, z = Math.sin(a) * q; return { x, z, y: W.hoehe(o.o.x + x, o.o.z + z) - o.o.y }; };
  const balken = (a, b, q, y, d, farbe) => { const p = ort(a, q), s = ort(b, q), l = Math.hypot(s.x - p.x, s.z - p.z); o.box('wood', l + 0.12, d, d * 0.8, farbe, (p.x + s.x) / 2, (p.y + s.y) / 2 + y, (p.z + s.z) / 2, { ry: Math.atan2(-(s.z - p.z), s.x - p.x), rz: Math.atan2(s.y - p.y, l) }); };
  const pfahl = (a, q, h, d, farbe) => { const p = ort(a, q); o.geo('wood', new THREE.CylinderGeometry(d * 0.92, d, h + 0.3, 7, 1, true), farbe, p.x, p.y + h / 2 - 0.15, p.z, 0, r() * 6, 0); o.geo('wood', new THREE.ConeGeometry(d * 0.92, d * 2, 7, 1, true), 0xa88a64, p.x, p.y + h + d, p.z, 0, r() * 6, 0); return p; };
  let zug = []; const feld = () => {
    if (zug.length > 1) { const a = zug[0], b = zug[zug.length - 1]; for (const y of [0.75, 1.85]) balken(a, b, R - 0.27, y, 0.17, 0x8a6a48); balken(a, b, R + 0.27, 1.35, 0.17, 0x8a6a48); pfahl(a, R - 0.42, 2.05, 0.11, 0x6a4e36); }
    zug = zug.length > 1 ? [zug[zug.length - 1]] : [];
  };
  for (let i = 0; i <= n; i++) {
    const a = start + (i / n) * Math.PI * 2; if (tore.some(([m, b]) => Math.abs(wrapAngle(a - m)) < b)) { feld(); zug = []; continue; }
    const h = 2.35 + r() * 0.45, p = pfahl(a, R, h, 0.21, pick([0x7d6248, 0x74583f, 0x866a4e])); W.cyl(o.o.x + p.x, o.o.z + p.z, 0.2, h); zug.push(a); if (zug.length > 5) feld();
  }
  for (const [m, b] of tore) { for (const s of [-1, 1]) { const p = pfahl(m + s * b, R, 4.5, 0.27, 0x6a4e36); W.cyl(o.o.x + p.x, o.o.z + p.z, 0.26, 4.5); } balken(m - b, m + b, R, 4.1, 0.3, 0x74583f); }
}
function baueLager(k, seed) {
  const L = ORTE[k], o = new Ort(L.x, L.z), r = seeded(seed), tor = Math.atan2(-L.z, -L.x); o.feuer(0, 0); L.spawn = [];
  const n = 5; for (let i = 0; i < n; i++) { const a = tor + 0.8 + (i / n) * 4.9, R = 11 + r() * 5; o.zelt(Math.cos(a) * R, Math.sin(a) * R, pick([0xc9b48e, 0xb8a27e, 0xa89878])); }
  palisade(o, L.r * 0.8, r, [[tor, 0.24], [tor + 2.6, 0.14]]);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, R = 4.5 + r() * 15, x = Math.cos(a) * R, z = Math.sin(a) * R; r() < 0.5 ? o.kiste(x, z, 0.8 + r() * 0.35) : o.fass(x, z); }
  o.wagen(Math.cos(tor) * 15 + 3, Math.sin(tor) * 15 + 3);
  /* Wachturm */
  const ta = tor + 0.55, tx = Math.cos(ta) * L.r * 0.62, tz = Math.sin(ta) * L.r * 0.62; for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) { o.box('wood', 0.2, 6.2, 0.2, 0x7a5c40, tx + x, 3.1, tz + z); const p = o.welt(tx + x, 0, tz + z); W.cyl(p.x, p.z, 0.14, 4, p.y); }
  o.box('wood', 2.6, 0.2, 2.6, 0x8a6a48, tx, 4.1, tz, { solid: true }).box('wood', 3, 0.12, 3, 0x6a5a50, tx, 6.3, tz); for (const s of [-1.25, 1.25]) o.box('wood', 2.6, 0.12, 0.08, 0x8a6a48, tx, 5, tz + s).box('wood', 0.08, 0.12, 2.6, 0x8a6a48, tx + s, 5, tz);
  { const [nx, nz] = LEITER.seite(o, tx, tz, 1.34); LEITER.bau(o, tx + nx * 1.34, tz + nz * 1.34, nx, nz, 4.2); }
  L.turm = o.welt(tx, 4.22, tz); L.truhe = truhe(o, Math.cos(tor + Math.PI) * 8.5, Math.sin(tor + Math.PI) * 8.5, k); L.tor = tor;
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, R = 4 + r() * 14; L.spawn.push(V3(L.x + Math.cos(a) * R, 0, L.z + Math.sin(a) * R)); }
  /* Fahne: rot = Banditen, blau = befreit */
  o.box('wood', 0.12, 7, 0.12, 0x7a5c40, 2.6, 3.5, 2.6); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1, 8, 1), new THREE.MeshStandardMaterial({ color: 0x9a1f18, side: THREE.DoubleSide, roughness: 1, normalMap: TEX.cloth.normalMap })); f.position.copy(o.welt(3.6, 6.4, 2.6)); f.castShadow = true; W.scene.add(f); L.fahne = f; o.fertig();
}
function truhe(o, x, z, id) {
  const p = o.welt(x, 0, z), g = new THREE.Group(), b = new Batch(); b.box(1, 0.45, 0.6, 0x7a4c2a, 0, 0.23, 0); const m = new Batch(); for (const s of [-0.38, 0.38]) m.box(0.07, 0.47, 0.63, 0xa08850, s, 0.235, 0); g.add(b.mesh(M.wood), m.mesh(M.metal));
  const d = new THREE.Group(), db = new Batch(); db.add(new THREE.CylinderGeometry(0.3, 0.3, 1, 14, 1, false, 0, Math.PI), 0x7a4c2a, 0, 0, 0.3, 0, 0, Math.PI / 2, 1, 1, 1); d.add(db.mesh(M.wood)); d.position.set(0, 0.45, -0.3); g.add(d); g.position.copy(p); g.rotation.y = rand(-0.4, 0.4); W.scene.add(g); W.cyl(p.x, p.z, 0.5, 0.6, p.y);
  const t = { id, pos: p, deckel: d, offen: false }; W.truhen.push(t); return t;
}
function baueRest() {
  /* Startlager */
  let L = ORTE.start, o = new Ort(L.x, L.z); o.feuer(0, 0); o.zelt(-4, -3, 0xd8c8a4); o.wagen(4.5, -3.5); o.kiste(3, 2.6, 0.8); o.fass(3.9, 3); o.box('wood', 2, 0.1, 0.8, 0x9a744c, -3.6, 0.85, 3.2, { solid: true }); for (const s of [-0.9, 0.9]) o.box('wood', 0.1, 0.85, 0.7, 0x7a5c40, -3.6 + s, 0.42, 3.2); o.balken(0, 6.5); o.fertig();
  /* Ranch */
  L = ORTE.ranch; o = new Ort(L.x, L.z); o.at(-14, -14, 0).haus('', 13, 9, 4, 0xa58c68, { ohneFront: 1 }); o.at(14, -14, 0).haus('SCHEUNE', 14, 12, 6, 0x8c4030, { tuerB: 3.4 }); o.at(0, 0, 0);
  o.zaun(-22, 6, -5, 6); o.zaun(5, 6, 22, 6); o.zaun(-22, 6, -22, 24); o.zaun(22, 6, 22, 24); o.zaun(-22, 24, 22, 24); o.fass(-6, -7); o.fass(-5.2, -7.3); o.kiste(3, -3, 1); o.kiste(-3, 1, 0.9); o.wagen(8, -1); o.wagen(-14, 0); o.feuer(1, -10);
  for (const [x, z] of [[-10, 14], [4, 18], [12, 12], [20, -4]]) { o.geo('cloth', new THREE.CylinderGeometry(0.8, 0.8, 1.3, 16), 0xc9a850, x, 0.75, z, Math.PI / 2, 0, 0.6); o.deckung(x, z, 0.95); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, 0.85, 1.4, p.y); }
  /* Windrad */
  o.at(-26, -26, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) o.box('wood', 0.16, 9.4, 0.16, 0x8a7258, x * 0.65, 4.6, z * 0.65, { rz: x * 0.08, rx: -z * 0.08 }); for (const y of [2, 4, 6]) o.box('wood', 2 - y * 0.12, 0.1, 0.08, 0x8a7258, 0, y, 0.8 - y * 0.05); o.col(1.8, 5, 1.8, 0, 2.5, 0);
  const rb = new Batch(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, B = new THREE.BoxGeometry(0.36, 1.3, 0.03); B.rotateY(0.5); B.translate(0, 1.05, 0); rb.add(B, 0xb0a898, 0, 0, 0, 0, 0, a); } W.windrad = rb.mesh(M.metal); W.windrad.position.copy(o.welt(0, 9.5, 1)); W.scene.add(W.windrad); o.fertig();
  /* Mine: Felsstollen mit sprengbarem Tor */
  L = ORTE.mine; o = new Ort(L.x, L.z); const mz = -22; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) o.geo('rock', steinGeo(i + 3, 2), pick([0xa5664a, 0xb07a58, 0x94604a]), s * (4.7 + (i % 2) * 1.8), 1 + (i % 3), mz - i * 2.6, i, i * 2, 0, 3.3 + (i % 2)); o.box('rock', 6, 9, 15, 0x8f5a42, s * 5.1, 3, mz - 6.8, { solid: true, cm: 'stein' }); }
  for (let i = 0; i < 6; i++) o.geo('rock', steinGeo(i, 2), pick([0xa5664a, 0xb07a58]), (i % 3 - 1) * 3.2, 5.8 + (i % 2), mz - 1.6 - i * 2.3, i, i, 0, 3.4); o.box('rock', 6, 4, 14.4, 0x7a4c3a, 0, 5.3, mz - 7, { solid: true, cm: 'stein' }).box('rock', 6, 8, 1, 0x5a382c, 0, 2, mz - 14, { solid: true, cm: 'stein' });
  for (let i = 0; i < 4; i++) { const z = mz + 0.4 - i * 4; for (const s of [-1.75, 1.75]) o.box('wood', 0.32, 3.2, 0.32, 0x7a5c40, s, 1.6, z); o.box('wood', 4, 0.36, 0.36, 0x7a5c40, 0, 3.3, z); }
  for (const s of [-0.5, 0.5]) o.box('metal', 0.07, 0.09, 26, 0x6a5a50, s, 0.08, mz + 2); for (let i = 0; i < 20; i++) o.box('wood', 1.6, 0.08, 0.2, 0x6a5038, 0, 0.03, mz - 10 + i * 1.3);
  o.box('metal', 1.1, 0.7, 1.5, 0x6a5a50, 0, 0.75, mz + 11, { solid: true }); o.deckung(0, mz + 11, 0.9); W.feuer.push(o.welt(1.4, 2.2, mz - 8)); L.gold = truhe(o, 0, mz - 11.5, 'gold');
  o.at(-15, -4, Math.PI / 2).haus('KONTOR', 9, 7, 3.8, 0x8a765c); o.at(16, -8, 0); for (let i = 0; i < 4; i++) o.box('wood', 4, 0.4, 0.4, 0x8a6a48, 0, 0.2 + (i > 1 ? 0.4 : 0), (i % 2) * 0.45, { solid: true }); o.at(0, 0, 0); for (const [x, z] of [[7, -6], [-6, -10], [10, 6], [-8, 8], [3, 4]]) o.kiste(x, z, 1); for (const [x, z] of [[8, -7], [-7, -10], [-3, 6]]) o.fass(x, z); o.wagen(8, 12); o.feuer(-4, 0); o.schild('SILBERMINE', 3.4, 0.7, 0, 3.95, mz + 0.65);
  o.fertig(); const tor = new Batch(); for (let i = 0; i < 6; i++) tor.box(3.6, 0.42, 0.16, 0x6a4a30, 0, 0.3 + i * 0.5, 0); tor.box(0.3, 3.3, 0.1, 0x55402c, -1, 1.6, 0.12, { rz: 0.5 }).box(0.3, 3.3, 0.1, 0x55402c, 1, 1.6, 0.12, { rz: -0.5 });
  L.torMesh = tor.mesh(M.wood); L.torMesh.position.copy(o.welt(0, 0, mz)); W.scene.add(L.torMesh); L.torCol = o.col(3.6, 3.2, 0.4, 0, 1.6, mz); L.torPos = o.welt(0, 1.2, mz); L.torZu = z => { L.torMesh.visible = z; L.torCol.off = !z; }; L.spawn = [[8, -14], [-8, -14], [5, -4], [-10, 3], [4, 9], [-3, -16], [13, 0], [2, -18]].map(p => V3(L.x + p[0], 0, L.z + p[1]));
}
/* Stange zwischen zwei Punkten */
const stangeBau = o => (x0, y0, z0, x1, y1, z1, d = 0.035, c = 0x8a7050) => { const a = V3(x0, y0, z0), b = V3(x1, y1, z1), v = V3().subVectors(b, a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.clone().normalize())); o.geo('wood', new THREE.CylinderGeometry(d * 0.75, d, v.length(), 7), c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, e.x, e.y, e.z); };
/* Ein Tipi; tw = Richtung des Eingangs */
function tipiBau(o, r, x, z, gr, f1, f2, tw = Math.atan2(-x, -z)) {
  const stange = stangeBau(o);
  const R = 2.35 * gr, h = 4.7 * gr, rad = y => lerp(R, 0.2 * gr, Math.pow(y / h, 0.93)), ring = (y0, y1, col, plus = 0) => { const P = []; for (let i = 0; i <= 4; i++) { const y = lerp(y0, y1, i / 4); P.push([rad(y) + plus, y]); } o.geo('cloth', lathe(P, 26), col, x, 0, z, 0, tw); };
  ring(0, 0.75 * gr, f1); ring(0.75 * gr, 0.88 * gr, 0xe8dcc0); ring(0.88 * gr, 1.0 * gr, f2); ring(1.0 * gr, 3.5 * gr, pick([0xd8c6a0, 0xcdb88e, 0xe0d0ae])); ring(3.5 * gr, 3.62 * gr, 0xe8dcc0); ring(3.62 * gr, h, 0x6a5038);
  for (let i = 0; i < 11; i++) { const a = tw + (i / 11) * 6.283 + 0.28, b = a + Math.PI + 0.25; stange(x + Math.sin(a) * rad(h * 0.86), h * 0.86, z + Math.cos(a) * rad(h * 0.86), x + Math.sin(b) * 0.42 * gr, h + (0.75 + r() * 0.5) * gr, z + Math.cos(b) * 0.42 * gr, 0.032); }
  /* Eingang zur Dorfmitte, Rauchklappen, gemalte Zeichen */
  const s = Math.sin(tw), c = Math.cos(tw), pl = (y, w2, h2, col, da = 0, dr = 0.02) => { const a = tw + da, q = new THREE.PlaneGeometry(w2, h2), nei = Math.atan2(rad(y - 0.2) - rad(y + 0.2), 0.4); o.geo('cloth', q, col, x + Math.sin(a) * (rad(y) * Math.cos(0.12) + dr), y, z + Math.cos(a) * (rad(y) * Math.cos(0.12) + dr), 0, 0, 0); const B = o.b.cloth, n = 18, m = new THREE.Matrix4().makeRotationY(a + o.rot).multiply(new THREE.Matrix4().makeRotationX(-nei)).multiply(new THREE.Matrix4().makeRotationY(-o.rot)), px = o.welt(x + Math.sin(a) * (rad(y) * Math.cos(0.12) + dr), y, z + Math.cos(a) * (rad(y) * Math.cos(0.12) + dr)), v = V3(); for (let i = B.p.length - n; i < B.p.length; i += 3) { v.set(B.p[i], B.p[i + 1], B.p[i + 2]).sub(px).applyMatrix4(m).add(px); B.p[i] = v.x; B.p[i + 1] = v.y; B.p[i + 2] = v.z; v.set(B.n[i], B.n[i + 1], B.n[i + 2]).applyMatrix4(m); B.n[i] = v.x; B.n[i + 1] = v.y; B.n[i + 2] = v.z; } };
  pl(0.85 * gr, 0.85 * gr, 1.5 * gr, 0x2a1a10, 0, 0.06); pl(0.85 * gr, 0.2 * gr, 1.5 * gr, 0xc8b088, 0.23, 0.07); for (const k of [-1, 1]) { pl(2.3 * gr, 0.42 * gr, 0.42 * gr, k > 0 ? 0xa8341f : 0x2a5f78, k * 1.15); pl(2.3 * gr, 0.2 * gr, 0.2 * gr, 0xe8dcc0, k * 1.15, 0.03); }
  const p = o.welt(x, 0, z); W.cyl(p.x, p.z, R * 0.93, 1.9, p.y, 'stoff'); W.cover.push({ x: p.x, z: p.z, r: R });
}
/* Dorf: Tipis im Kreis, Feuerstelle, Trockengestelle, Deckung */
function baueDorf() {
  const L = ORTE.dorf, o = new Ort(L.x, L.z), r = seeded(77), holz = 0x8a7050, stange = stangeBau(o);
  const tipi = (...a) => tipiBau(o, r, ...a);
  const F = [[0x9a3a26, 0x2a5f78], [0x2a5f78, 0xc89a34], [0x7a4a30, 0xa8341f], [0x3a4a3a, 0xc89a34]]; for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 9) * 6.283 * 0.96, R = 17 + (i % 2) * 5.5; tipi(Math.cos(a) * R, Math.sin(a) * R, 0.95 + r() * 0.2, ...F[i % 4]); }
  o.feuer(0, 0); for (const [x, z, a] of [[2.6, 0.8, 0.3], [-1.2, 2.6, 1.7], [-2.4, -1.4, -0.6]]) { o.geo('wood', new THREE.CylinderGeometry(0.22, 0.24, 1.9, 10), 0x6a4e34, x, 0.2, z, Math.PI / 2, 0, a); }
  /* Gestelle mit gespannten Häuten */
  for (const [x, z] of [[9, 6], [-8, 9], [6, -10], [-11, -4], [12, -4]]) { const w = 1.0; for (const k of [-w, w]) stange(x + k, 0, z, x + k, 2.1, z, 0.045); for (const y of [0.35, 1.95]) stange(x - w - 0.15, y, z, x + w + 0.15, y, z, 0.035); const t = new THREE.PlaneGeometry(1.55, 1.3, 6, 5), P = t.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i); P.setX(i, u * (1 - 0.16 * Math.cos(v * 4.4))); P.setZ(i, 0.05 * Math.cos(u * 2)); } t.computeVertexNormals(); const c = pick([0xb08a5c, 0x9a7448, 0xc8a478]); o.geo('cloth', t, c, x, 1.15, z).geo('cloth', t, c, x, 1.15, z - 0.005, 0, Math.PI); for (const k of [-1, 1]) for (const y of [0.6, 1.15, 1.7]) stange(x + k * 0.68, y, z, x + k * w, y + 0.08, z, 0.006, 0xd8c8a0); o.col(2.1, 1.9, 0.16, x, 1, z, 'stoff'); o.deckung(x, z, 0.9); }
  /* Felsen und Holzstapel als Deckung */
  for (const [x, z, s] of [[-26, 3, 1.5], [27, -6, 1.6], [4, 28, 1.4], [-5, -28, 1.6], [22, 20, 1.3], [-22, -19, 1.4], [-20, 22, 1.2], [20, -22, 1.4]]) { o.geo('rock', steinGeo(Math.abs(x) % 5, 2), pick([0xb07a58, 0xa5664a]), x, 0.2, z, 0, x, 0, s); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, s * 0.85, s * 0.8, p.y, 'stein'); W.cover.push({ x: p.x, z: p.z, r: s * 0.9 }); }
  for (const [x, z] of [[-4.5, -9], [10.5, 12]]) { for (let i = 0; i < 9; i++) o.geo('wood', new THREE.CylinderGeometry(0.12, 0.13, 1.7, 8), pick([0x7a5c40, 0x8a6a48]), x, 0.13 + Math.floor(i / 3) * 0.23, z + (i % 3) * 0.26 + (Math.floor(i / 3) % 2) * 0.12, 0, 0, Math.PI / 2); o.col(1.7, 0.8, 0.8, x, 0.4, z + 0.3); o.deckung(x, z, 0.8); }
  /* Tauschplatz */
  for (let i = 0; i < 4; i++) o.box('cloth', 1.7, 0.08, 1.2, [0xa8341f, 0x2a5f78, 0xc89a34, 0xd8c6a0][i], -9.5, 0.06 + i * 0.08, 1.5 + (i % 2) * 0.1, { ry: i * 0.15 }); o.kiste(-10.9, 2.6, 0.6); o.geo('cloth', lathe([[0, 0], [0.3, 0.02], [0.36, 0.2], [0.26, 0.42], [0.28, 0.46]], 16), 0xb08a5c, -8.2, 0, 2.7); { const p = o.welt(-9.5, 0, 1.5); W.laeden.push(Object.assign(V3(p.x, 0, p.z), { name: 'Tauschen und handeln' })); }
  o.balken(5, 11); o.fertig(); L.spawn = [];
}
/* Verladebahnhof: Schuppen, Laderampe, Lok mit drei Wagen, Tunnel */
function baueBahnhof() {
  const L = ORTE.bahnhof, o = new Ort(L.x, L.z), zy = (rO, rU, l, n = 20) => new THREE.CylinderGeometry(rO, rU, l, n), q = Math.PI / 2, gz = 7, schw = 0x2a2826, rot = 0x7a2418, ms = 0xb8924a;
  for (const s of [-0.72, 0.72]) o.box('metal', 74, 0.12, 0.08, 0x6a6058, 1, 0.2, gz + s); for (let i = 0; i < 74; i++) o.box('wood', 0.24, 0.12, 2.4, 0x55402e, -35.5 + i, 0.08, gz); o.box('wood', 0.4, 1.3, 2.4, 0x6a4a30, -36.4, 0.75, gz, { solid: true });
  o.at(-6, -11, 0).haus('ROTFELS BAHN', 14, 8, 4.2, 0x8a5a40); o.at(17, -13, 0).haus('LAGER', 11, 9, 4.6, 0x7a7a68); o.at(0, 0, 0);
  o.box('wood', 26, 0.95, 3.2, 0x94744e, 2, 0.47, gz - 3.6, { solid: true, vert: true }); for (let i = 0; i < 3; i++) o.box('wood', 2.4, 0.3 * (3 - i), 0.45, 0x7a5c40, -4 + 8 * i, 0.15 * (3 - i), gz - 5.4 - i * 0.42, { solid: true });
  /* Lok fährt nach Westen (−x) */
  lokBau(o, -22, gz); W.schlot = o.welt(-24.8, 4.8, gz);
  tenderBau(o, -14.6, gz);
  wagenBau(o, -7.4, gz, 0x8a3a26); wagenBau(o, 0.6, gz, 0x7a4a2c); wagenBau(o, 8.6, gz, 0, 1); for (const [x, y] of [[6.6, 1.22], [8.2, 1.22], [10.4, 1.22]]) o.box('wood', 1.3, 0.75, 1.1, 0x9a7244, x, y + 0.37, gz, { solid: true });
  /* Tunnelmund im Osten */
  for (const s of [-1, 1]) { o.box('rock', 11, 8, 6, 0x8f5a42, 35, 2.6, gz + s * 5.0, { solid: true, cm: 'stein' }); for (let i = 0; i < 4; i++) o.geo('rock', steinGeo(i + 2, 2), pick([0xa5664a, 0xb07a58]), 30.5 + i * 2.6, 1.6 + (i % 2) * 2, gz + s * (4.6 + (i % 2)), i, i, 0, 3); } o.box('rock', 11, 3.4, 6, 0x7a4c3a, 35, 6.6, gz, { solid: true, cm: 'stein' }).box('rock', 1, 6, 5, 0x120d0a, 37.5, 3, gz, { solid: true, cm: 'stein' }); for (let i = 0; i < 4; i++) o.geo('rock', steinGeo(i, 2), pick([0xa5664a, 0xb07a58]), 31 + i * 2.6, 7.8, gz + (i % 2 ? 1.4 : -1.4), i, i, 0, 2.8); for (const s of [-1.75, 1.75]) o.box('wood', 0.4, 5, 0.4, 0x6a4a30, 29.4, 2.5, gz + s); o.box('wood', 0.45, 0.45, 4.4, 0x6a4a30, 29.4, 5.1, gz);
  /* Güter, Laternen, Deckung auf dem Platz */
  for (const [x, z, s] of [[-14, -3, 1], [-13, -2.2, 0.8], [9, -5, 1.1], [10.2, -4.4, 0.9], [22, -3, 1], [-24, -1, 1.1], [3, -4.6, 0.9], [-2, 14, 1], [12, 15, 1.1], [-16, 13, 0.9], [25, 12, 1]]) o.kiste(x, z, s); for (const [x, z] of [[-15.4, -2.4], [8, -5.6], [23.2, -2.6], [-1, 14.6], [13.2, 15.6]]) o.fass(x, z); o.wagen(-22, -7); o.wagen(24, -19); o.feuer(14, -2); for (const x of [-9, 1, 11]) { o.box('wood', 0.14, 2.8, 0.14, 0x5a4230, x, 2.35, gz - 5); o.laterne(x, 3.5, gz - 4.8); }
  o.fertig(); L.wagen = o.welt(0.6, 1, gz - 2.4); L.spawn = [];
}
/* Flammen als Kreuzflächen mit Shader */
function baueFeuer(scene) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: wind }, vertexShader: 'varying vec2 u; varying float s; void main(){ u=uv; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); s=modelMatrix[3].x; c.xy+=position.xy; gl_Position=projectionMatrix*c; }', fragmentShader: `varying vec2 u; varying float s; uniform float t; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
    void main(){ vec2 p=u; p.x+=(n(vec2(p.x*3.+s,p.y*3.-t*3.))-.5)*.35*p.y; float w=(1.-p.y)*.36*(.6+p.y*1.6); float f=smoothstep(w,0.,abs(p.x-.5)); f*=n(vec2(p.x*6.+s,p.y*4.-t*4.))*.9+.35; f*=smoothstep(1.,.55,p.y)*smoothstep(0.,.08,p.y); vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.85,.4),f); gl_FragColor=vec4(c*f*2.2,f); }` });
  const g = new THREE.PlaneGeometry(1.2, 1.5); g.translate(0, 0.55, 0); for (const f of W.feuer) { const q = new THREE.Mesh(g, m); q.position.copy(f); scene.add(q); } M.flamme = m; W.flammeGeo = g;
}
function baueWelt(scene, renderer) {
  W.scene = scene; buildTextures(); baueMaterialien(); baueGelaende(scene); Himmel.init(scene, renderer); baueStadt(); baueLager('kojote', 11); baueLager('geier', 23); baueLager('fluss', 37); baueRest(); baueDorf(); baueBahnhof(); baueStrecke(); BERG.baue(); RUF.baue(); bauePflanzen(scene); SEE.baue(scene); BOOT.baue(scene); baueFeuer(scene);
  for (const c of W.cover) c.y = W.hoehe(c.x, c.z);
  karteZeichnen(streckeKarte);
}
/* Karte zeichnen: Gelände und große Bauten der gerade eingesetzten Welt, extra malt Strecke und Stege */
function karteZeichnen(extra) {
  const c = W.karte = document.createElement('canvas'); c.width = c.height = SEG + 1; const g = c.getContext('2d'), im = g.createImageData(SEG + 1, SEG + 1), C = W.boden3d.children[0].geometry.attributes.color, N = W.boden3d.children[0].geometry.attributes.normal;
  for (let i = 0; i < C.count; i++) { const s = 0.55 + 0.75 * clamp(N.getX(i) * -0.6 + N.getY(i) * 0.7 + N.getZ(i) * -0.3, 0, 1), f = v => Math.pow(v, 0.45) * 235 * s; let q = [f(C.getX(i)), f(C.getY(i)), f(C.getZ(i))]; if (W.H[i] < WASSER) q = [92, 124, 128]; im.data.set([...q, 255], i * 4); } g.putImageData(im, 0, 0);
  g.fillStyle = '#4a2c1c'; const seen = new Set(); for (const L of W.grid.values()) for (const k of L) if (k.t === 'b' && k.x1 - k.x0 > 4 && k.z1 - k.z0 > 4 && k.y1 - k.y0 > 2 && !seen.has(k)) { seen.add(k); g.fillRect((k.x0 + HALF) / CELL, (k.z0 + HALF) / CELL, (k.x1 - k.x0) / CELL, (k.z1 - k.z0) / CELL); } extra(g);
}
