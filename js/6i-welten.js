'use strict';
/* Wechsel zwischen den Welten: das Tal und die Küste (Kapitel 2). Beide liegen an denselben Koordinaten und haben je einen eigenen Satz
   Gelände, Kollision, Läden, Leute und Netze. Gewechselt wird alles auf einmal: die Felder in W (FELD), die Listen in G (LISTE), die Beutekisten
   und die Kinder der Szene. W.hoehe, W.boden und W.schieben merken davon nichts. Eine Welt wird erst beim ersten Besuch gebaut.
   WELT.ort sagt, wo man ist; WELT.fern = nicht im Tal. Dort ruht alles Ortsfeste des Tals (Zug, Kutschen, Fort, Lager, Ruf, Gesuchte, Portale).
   Neue Welt: Eintrag in WELTEN mit baue, ankunft, grenze und so weiter (Vorbild KUESTE in 6j-kueste.js). */
const WELTEN = { tal: { k: 'tal', name: 'Rotes Tal' } };
const FAHRPREIS = 5; /* hin und zurück */
const WELT = {
  ort: 'tal', /* Platz im Tal, an dem man wieder ankommt: [x, z, yaw], so steht er auch im Spielstand */ vor: null, /* Kontrollpunkt in der fernen Welt */ cp: null, halt: 'stadt', satz: {}, sagT: 0,
  FELD: ['H', 'H0', 'gras', 'grid', 'decks', 'cover', 'feuer', 'truhen', 'laeden', 'schmiede', 'rast', 'schilder', 'kraeuter', 'krautMesh', 'stufen', 'schlot', 'windrad', 'karte', 'boden3d', 'sheriff', 'sheriffZelle'],
  LISTE: ['gegner', 'freunde', 'tiere', 'pferde', 'wuerfe', 'scheiben', 'braende', 'pulver', 'npcs'],
  get fern() { return this.ort !== 'tal'; }, get da() { return WELTEN[this.ort]; },

  /* ---------- Höhe, auf der man steht: an der Küste auch Stege und Kai, im Tal nur das Gelände (dort soll sich nichts ändern) ---------- */
  h(x, z, y) { return this.fern ? Math.max(W.hoehe(x, z), W.boden(x, z, y + 0.3)) : W.hoehe(x, z); },
  /* auf einem Steg: das Wasser darunter zählt nicht */
  trocken(p) { return this.fern && p.y > WASSER + 0.3; },

  /* ---------- Was in jeder Welt dieselben Netze sind ---------- */
  gemein() {
    const L = [Himmel.dom, Himmel.sonne, Himmel.sonne.target, Himmel.hemi, W.grasMesh, SEE.huelle, SEE.teilchen, WETTER.m, WETTER.bolt, Griff.sm, ...FX.netze]; for (const k in P1.figuren) L.push(P1.figuren[k].m.root); return new Set(L.filter(Boolean));
  },
  leer() { const R = SEG + 1, S = { k: {}, g: {}, kisten: [], netze: [] }; for (const f of this.FELD) S.k[f] = null; Object.assign(S.k, { H: new Float32Array(R * R), H0: null, gras: new Float32Array(R * R), grid: new Map(), decks: [], cover: [], feuer: [], truhen: [], laeden: [], schmiede: [], rast: [], schilder: [], kraeuter: [], stufen: [] }); for (const l of this.LISTE) S.g[l] = []; return S; },
  /* der eigentliche Tausch, ohne jemanden zu versetzen */
  tausche(k) {
    if (k === this.ort) return; const s = W.scene, gem = this.gemein(), alt = (this.satz[this.ort] = { k: {}, g: {}, kisten: KISTEN.splice(0), netze: [] }); for (const f of this.FELD) alt.k[f] = W[f]; for (const l of this.LISTE) alt.g[l] = G[l];
    const bleibt = []; for (const m of s.children) (gem.has(m) ? bleibt : alt.netze).push(m);
    const neu = this.satz[k] || this.leer(), bau = !this.satz[k]; for (const f of this.FELD) W[f] = neu.k[f]; for (const l of this.LISTE) G[l] = neu.g[l]; KISTEN.push(...neu.kisten); s.children = bleibt.concat(neu.netze); delete this.satz[k]; this.ort = k; G.aktion = G.nah = null;
    if (bau) WELTEN[k].baue(s);
    FX.loch.count = FX.li = 0; for (const d of FX.d) d.l = 0; for (const q of FX.spur) { q.l = 0; q.m.visible = false; } W.grasX = 1e9; Himmel.lastEl = 9;
  },
  /* mit Pferd und Begleiter hinüber. pos = [x, z, yaw] oder null für die Ankunft am Bahnhof */
  wechsle(k, pos) {
    const h = P1.eigen && !P1.eigen.tot && !P1.eigen.weg ? P1.eigen : null, b = BEGL.da, p = P1; if (p.pferd) p.absitzen(); if (p.drohne) p.drohne = null; p.leiter = p.griff = p.streich = p.steuer = p.deck = null; p.mg = p.zug = p.schwimmt = p.getaucht = false; KNIFF.weg(); BOOT.weg(); WETTER.neu(); if (!this.fern) { FORT.wechsel(null); STECK.neu(); RUF.neu(); } BEGL.wildWeg(); if (this.fern) HAFEN.neu();
    const weg = m => { W.scene.remove(m); }; if (h) { weg(h.modell.root); G.pferde = G.pferde.filter(q => q !== h); } if (b) weg(b.m.root); this.tausche(k);
    const A = WELTEN[k].ankunft ? WELTEN[k].ankunft(pos) : this.ankunftTal(pos); p.pos.set(A.x, A.y, A.z); p.yaw = A.yaw; p.pitch = 0; p.vel.set(0, 0, 0); p.vy = 0; p.luft = false;
    if (h) { W.scene.add(h.modell.root); G.pferde.push(h); h.pos.copy(A.pferd); h.v = 0; h.vy = 0; h.ruf = false; h.scheu = 0; h.reiter = null; h.nass = false; } if (b) { W.scene.add(b.m.root); b.pos.copy(A.tier); if (TIERART[b.art].fliegt) b.pos.y += 9; b.v = 0; b.z = null; b.last = []; b.liste = null; if (b.tun !== 'ruht') { if (b.tun === 'liegt') { BEGL.steh(b); b.hp = 20; b.pause = 30; } b.tun = 'folgt'; b.t = 0; } }
    this.cp = this.fern ? { x: A.x, z: A.z, yaw: A.yaw } : null;
  },
  ankunftTal(pos) {
    if (pos) { const q = V3(pos[0], W.boden(pos[0], pos[1], W.hoehe(pos[0], pos[1]) + 1.2), pos[1]); return { x: q.x, y: q.y, z: q.z, yaw: pos[2], pferd: freiePos(q.x, q.z, 6), tier: freiePos(q.x, q.z, 5) }; }
    const H = HALTE[this.halt], x = H.mitte + 2, z = GLEIS.z + 3, neben = dx => { const q = V3(H.mitte + dx, 0, GLEIS.z + 7); W.schieben(q, 0.7); q.y = W.boden(q.x, q.z, W.hoehe(q.x, q.z) + 0.4); return q; }; return { x, y: W.boden(x, z, GLEIS.y(x) + 1.2), z, yaw: Math.PI, pferd: neben(-16), tier: neben(-14.5) };
  },
  /* still zurück ins Tal: vor dem Aufräumen für Hauptmenü, neues Spiel und gemeinsame Runde */
  heim() { if (!this.fern) return; if (P1.pferd) P1.absitzen(); HAFEN.neu(); entferne(() => true); kistenWeg(); SEGLER.neu(); INSEL.neu(); for (const w of G.wuerfe) W.scene.remove(w.m); G.wuerfe = []; for (const b of G.braende) for (const m of b.m) W.scene.remove(m); G.braende = []; for (const q of G.pferde) W.scene.remove(q.modell.root); G.pferde = []; P1.eigen = P1.pferd = null; BEGL.weg(); KNIFF.weg(); this.tausche('tal'); this.cp = this.vor = null; },

  /* ---------- Fahrkarte ---------- */
  /* Kapitel 2: erst wenn die Geschichte auf dieser Seite zu Ende ist */
  frei() { return Mission.nr >= MISSIONEN.length || !!((P1.stat.mis | 0) & (1 << (MISSIONEN.length - 1))); },
  sperre() {
    return !this.frei() ? 'Die Strecke zur Küste ist noch gesperrt. Sie öffnet nach Mission ' + MISSIONEN.length : Mission.aktiv || Mission.pause > 0 ? 'Erst die laufende Mission beenden' : RUF.zorn ? 'Die Wachen suchen dich: Warte, bis sich die Lage beruhigt' : Object.values(STECK.da).some(D => D.g.some(g => g.gefesselt || g.auf)) ? 'Erst den Gefangenen abliefern' : Zug.reiseSperre('kueste') || (P1.geld < FAHRPREIS ? `Die Fahrkarte kostet ${FAHRPREIS} $, hin und zurück` : '');
  },
  /* Taste E an den Tafeln, die nächstgelegene gewinnt */
  karte() {
    const p = P1.pos, r = P1.pferd ? 5.5 : 2.8; if (this.fern) { const T = this.da.tafel, d = dist2d(p.x, p.z, T.x, T.z); return d < r && Math.abs(p.y - T.y) < 3 ? { d, text: 'Mit dem Zug zurück ins Tal reisen', dauer: 0.5, fn: () => this.reise('tal') } : null; }
    const z = Zug.fahrkarte(); if (G.art !== 'story') return z; let b = z; for (const k of ['stadt', 'bahnhof']) { const d = dist2d(p.x, p.z, HALTE[k].mitte + 5, GLEIS.z + 3); if (d < r && Math.abs(p.y - GLEIS.y(HALTE[k].mitte)) < 3 && (!b || d < b.d)) b = { d, text: `Mit dem Zug zur Küste reisen (${FAHRPREIS} $, hin und zurück)`, dauer: 0.5, fn: () => { const s = this.sperre(); if (s) return UI.meldung(s); this.halt = k; this.reise('kueste'); } }; } return b;
  },
  reise(k) {
    if (Auftrag.warte) return; if (this.fern && G.gegner.some(g => !g.tot && g.zust === 'kampf')) return UI.meldung('Erst die Verfolger abschütteln'); Auftrag.warte = true; Ton.play('pfeife'); UI.blende(() => {
      Auftrag.warte = false; if (P1.hp <= 0 || G.modus === 'menu' || this.ort === k) return; if (k !== 'tal') { P1.geld -= FAHRPREIS; const H = HALTE[this.halt]; this.vor = [H.mitte + 2, GLEIS.z + 3, Math.PI]; Mission.cp = { x: this.vor[0], z: this.vor[1], yaw: this.vor[2] }; }
      this.wechsle(k); if (k === 'tal') { Object.assign(Zug, { x: HALTE[this.halt].x, v: 0, faehrt: false, halt: 25, plan: this.halt === 'stadt' ? 2 : 3 }); Zug.stelle(); this.vor = null; }
      W.zeit = (W.zeit + 2) % 24; Ton.play('bremse'); UI.gross(k === 'tal' ? HALTE[this.halt].name : this.da.name, k === 'tal' ? 'Zurück im Tal' : this.da.unter); Mission.speichern(false); if (k !== 'tal') this.da.gruss();
    });
  },

  /* ---------- jedes Bild, nur in der Ferne ---------- */
  update(dt) {
    if (!this.fern) return; const D = this.da, p = P1; D.update(dt); const q = (p.pferd || p).pos, x = q.x, z = q.z; D.grenze(q); if (q.x !== x || q.z !== z) { p.vel.x = p.vel.z = 0; if (p.pferd) p.pos.copy(q); if (!(this.sagT > G.t)) { this.sagT = G.t + 5; UI.meldung(D.stopp); } }
  },
  /* nach einem Tod in der Ferne: am Kontrollpunkt dort, das Tal bleibt, wie es ist */
  nochmal() {
    SEGLER.tod(); INSEL.neu(); entferne(() => true); kistenWeg(); KNIFF.weg(); for (const w of G.wuerfe) W.scene.remove(w.m); G.wuerfe = []; const c = this.cp, m = P1.modell; P1.reset(); P1.hp = 100; m.fall = 0; m.tr = null; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.kopf.rotation.set(0, 0, 0);
    P1.pos.set(c.x, W.boden(c.x, c.z, this.da.hoch(c.x, c.z)), c.z); P1.vel.set(0, 0, 0); P1.vy = 0; P1.yaw = c.yaw; P1.verband = Math.max(2, P1.verband); P1.gibMun('rev', Math.max(0, 24 - P1.mun.rev)); if (P1.waffen.gewehr) P1.gibMun('gew', Math.max(0, 24 - P1.mun.gew)); pferdHer(); HAFEN.nochmal();
  },

  /* ---------- Spielstand: pos bleibt ein Platz im Tal, k2 sagt, wo man wirklich ist ---------- */
  speicher() { if (!this.fern) return undefined; if (HAFEN.innen) { const R = RAEUME[HAFEN.innen]; return { ort: this.ort, halt: this.halt, pos: [...R.tuer] }; } if (PORTAL.innen) return { ort: this.ort, halt: this.halt, pos: [...PORTAL.vor] }; /* Höhle: vor dem Eingang */ const p = P1.pos, schiff = SEGLER.speicher(), ok = !P1.schwimmt && !P1.deck && this.h(p.x, p.z, p.y) > WASSER, c = this.cp; if (ok) this.cp = { x: p.x, z: p.z, yaw: P1.yaw }; return { ort: this.ort, halt: this.halt, pos: P1.deck ? Object.values(SEGLER.kai()) : ok || !c ? [p.x, p.z, P1.yaw] : [c.x, c.z, c.yaw], ...(schiff ? { schiff } : {}) }; },
  pruefe(k, z) { return k && typeof k.ort === 'string' && k.ort !== 'tal' && Object.hasOwn(WELTEN, k.ort) && Array.isArray(k.pos) ? { ort: k.ort, halt: k.halt === 'bahnhof' ? 'bahnhof' : 'stadt', pos: [z(k.pos[0], -360, 360, 0), z(k.pos[1], -360, 360, 0), z(k.pos[2], -1e4, 1e4, 0)], ...(Array.isArray(k.schiff) ? { schiff: [z(k.schiff[0], -340, 340, 0), z(k.schiff[1], -340, 340, 0), z(k.schiff[2], -1e4, 1e4, 0), z(k.schiff[3], 1, 120, 120)] } : {}) } : undefined; },
  laden(k) { const o = this.pruefe(k, (v, a, b, s) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : s)); if (!o || !this.frei()) return false; this.halt = o.halt; this.vor = [P1.pos.x, P1.pos.z, P1.yaw]; this.wechsle(o.ort, o.pos); SEGLER.neu(); SEGLER.laden(o.schiff); return true; },

  /* ---------- kleine Helfer für fremde Stellen ---------- */
  /* Platz hinter dem Spieler für einen Begleiter, auch auf einem Steg */
  hinter(d) { const p = P1.pos; if (P1.deck) d = Math.min(d, 4); for (let i = 0; i < 16; i++) { const a = P1.yaw + Math.PI + rand(-0.3, 0.3) * i, r = d * (1 - i * 0.045), q = V3(p.x - Math.sin(a) * r, 0, p.z - Math.cos(a) * r); q.y = this.h(q.x, q.z, p.y + 0.3); if (q.y > WASSER + 0.1 && Math.abs(q.y - p.y) < 4 && !W.schieben(q, 0.5)) return q; } return null; },
  /* Platz fürs Pferd neben dem Spieler, sonst am festen Platz der Welt */
  pferdPlatz() { const p = P1.pos; if (W.hoehe(p.x, p.z) > 0.2 && !(this.da.ohnePferd && this.da.ohnePferd(p))) { const q = freiePos(p.x + Math.cos(P1.yaw) * 5, p.z - Math.sin(P1.yaw) * 5, 5); if (W.hoehe(q.x, q.z) > 0 && !W.schieben(q.clone(), 0.7)) return q; } return this.da.pferd(); }
};
