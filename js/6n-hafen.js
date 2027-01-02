'use strict';
/* Hafengeschichte, Kapitel 2: je fünf Missionen für beide Seiten, nach Mission 15, nur an der Küste und nur allein.
   KAPITEL2[seite] steht absichtlich nicht in KAMPAGNE, damit Level, Portale und alte Stände gleich bleiben. Schritte wie dort: text, ziel, start, immer, fertig.
   Fortschritt: P1.stat.hafen = geschaffte Missionen (0 bis 5), P1.stat.hafens = Schritt der laufenden, beide mit | 0 lesen.
   start() eines Schritts läuft auch nach dem Laden, nach einem Tod und nach der Rückkehr aus dem Tal und muss alles selbst herstellen; HAFEN.weg() räumt vorher auf.
   Gegner der Geschichte haben gruppe 'hafen', Wachen zum Vorbeischleichen dazu g.still. */
WETTER.ART.nebel = { name: 'Nebel', text: 'Dichter Nebel zieht auf. Niemand sieht weiter als 26 Meter, auch du nicht', dicht: 0, grau: 0.9, sonne: 0.25, nebel: [2, 48], hor: 0x8d979c, zen: 0x6a747a, sicht: 1, weit: 26, ohr: 0.8, feuer: 0, laut: 0, f: 300, v: [0, -1, 0] };

const HAFEN = {
  nr: 0, sch: 0, an: false, pause: 0, wahl: -1, innen: null, alarm: false, stellen: [], dinge: [], alt: [], wachen: [],
  get fertig() { return P1.stat.hafen | 0; }, get L() { return KAPITEL2[OPT.seite === 'indianer' ? 'indianer' : 'cowboy']; }, get m() { return this.L[this.nr]; },
  get s() { return this.an && this.pause <= 0 && this.m ? this.m.schritte[this.sch] : null; },
  gilt() { return G.art === 'story' && WELT.ort === 'kueste' && !PORTAL.innen; },

  /* ---------- Ablauf ---------- */
  /* alles vergessen: Hauptmenü, Abreise, neues Spiel */
  neu() { this.weg(); this.an = false; this.nr = this.sch = this.pause = 0; this.wahl = -1; },
  /* aufräumen zwischen zwei Schritten; Gegner bleiben liegen, nur lebende der Geschichte gehen */
  weg(alle = true) {
    for (const [n, f] of this.alt) n.reden = f; this.alt = []; for (const d of this.dinge) W.scene.remove(d); this.dinge = []; this.stellen = []; this.wachen = []; this.alarm = false;
    if (!alle) return; if (this.innen) this.raus(); entferne(g => g.gruppe === 'hafen' && !g.tot); BEGL.wildWeg(); freundeWeg(); if (WETTER.art === 'nebel') WETTER.t = 0; const F = SEGLER.feind; if (F && F.tun === 'hafen') { if (P1.deck === F) SEGLER.anLand(); SEGLER.feindNeu(); }
  },
  beginne() { const s = this.m.schritte[this.sch]; if (this.m.mit && !G.freunde.some(f => !f.fort && !f.helfer)) freundeDa(partner(), P1.pos.x, P1.pos.z, true); if (!P1.deck && !P1.schwimmt && !this.innen) WELT.cp = { x: P1.pos.x, z: P1.pos.z, yaw: P1.yaw }; if (s.start) s.start(); Mission.speichern(false); },
  los() { this.weg(); this.nr = this.wahl >= 0 ? this.wahl : this.fertig; this.sch = this.wahl >= 0 || !this.m ? 0 : clamp(P1.stat.hafens | 0, 0, this.m.schritte.length - 1); if (!this.m) return; UI.gross('Hafen, Mission ' + (this.nr + 1), this.m.titel); if (this.sch === 0 && this.m.treff && this.drueben()) { P1.verband++; P1.gibMun('rev', 12); UI.meldung(this.m.treff + ' kennt diesen Tag schon: ein Verband und Munition für dich'); } this.beginne(); },
  drueben() { const s = OPT.seite === 'indianer' ? 'cowboy' : 'indianer'; try { const d = JSON.parse(Ablage.getItem(STAND.schluessel(s))); return (d.p.stat.hafen | 0) > this.nr; } catch (e) { return false; } },
  update(dt) {
    if (!this.gilt()) return; if (!this.an) { this.an = true; this.pause = 4; return; } if (!this.m && this.wahl < 0) return;
    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.los(); return; }
    const s = this.s; if (!s) return; this.wache(dt); this.drin(dt); this.funken(dt); if (s.immer) s.immer(dt); if (P1.hp <= 0 || !s.fertig()) return; Ton.play('erfolg'); if (s.hilfe && !this.alarm) { P1.geld += 40; UI.gross('Ungesehen', '+40 $'); }
    if (++this.sch < this.m.schritte.length) { if (this.wahl < 0) P1.stat.hafens = this.sch; const b = s.bleibt; if (!b) this.weg(false); return this.beginne(); }
    const m = this.m; if (m.ende) m.ende(); if (this.wahl < 0) { P1.stat.hafen = this.nr + 1; P1.stat.hafens = 0; } this.wahl = -1; this.weg(); P1.geld += 60; P1.punkt(); this.nr = this.fertig; this.sch = 0; this.pause = 9; UI.gross(this.m ? 'Mission geschafft' : 'Hafengeschichte geschafft', m.titel + ' · +60 $'); Mission.speichern(false);
  },
  /* nach einem Tod: derselbe Schritt noch einmal */
  nochmal() { if (!this.an || !this.m || this.pause > 0) return; const p = P1.pos.clone(), y = P1.yaw; this.weg(); P1.pos.copy(p); P1.yaw = y; this.beginne(); },
  /* aus „Mission wählen“ */
  waehle(i) {
    MAIN.los('weiter'); if (!WELT.frei() || i > this.fertig) return; Mission.aktiv = false; Mission.pause = Mission.rueck = 0; Mission.nr = MISSIONEN.length; gastWeg(); freundeWeg();
    if (!WELT.fern) { const H = HALTE.stadt; WELT.halt = 'stadt'; WELT.vor = [H.mitte + 2, GLEIS.z + 3, Math.PI]; WELT.wechsle('kueste'); } this.weg(); this.wahl = i < this.fertig ? i : -1; if (i === this.fertig) P1.stat.hafens = 0; this.an = true; this.pause = 0.5; Mission.speichern(false);
  },
  knoepfe(offen) { const f = (((Mission.stand() || {}).p || {}).stat || {}).hafen | 0; return `<div class="breit whinweis"><span>Kapitel 2: Salzhafen${offen ? '' : ' (öffnet nach Mission ' + MISSIONEN.length + ')'}</span></div>` + this.L.map((m, i) => `<button data-hafen="${i}" ${offen && i <= f ? '' : 'disabled'}><b>Hafen ${i + 1}. ${m.titel}</b><span>${offen && i <= f ? m.kurz + (m.treff ? ` Gemeinsam mit: ${m.treff}.` : '') : 'Noch gesperrt'}</span></button>`).join(''); },

  /* ---------- Anzeige ---------- */
  /* auf See und auf der Insel zählt deren Text, außer der Schritt spielt auf einem Schiff */
  woanders() { const s = this.s; return !this.innen && ((P1.deck && !(s && s.schiff)) || P1.steuer || INSEL.hier()); },
  text() { if (!this.gilt() || this.woanders()) return ''; if (this.an && this.pause > 0 && this.m) return 'Gleich geht es weiter …'; const s = this.s; return !s ? '' : typeof s.text === 'function' ? s.text() : s.text; },
  ziel() { if (!this.gilt() || this.woanders()) return null; const s = this.s; if (!s) return null; if (s.raum && !this.innen) { const R = RAEUME[s.raum]; return V3(R.tuer[0], KUEH, R.tuer[1]); } return (s.ziel && s.ziel()) || null; },

  /* ---------- Helfer der Schritte ---------- */
  npc: name => G.npcs.find(n => n.name === name),
  sprich(name, fn) { const n = this.npc(name); this.alt.push([n, n.reden]); n.reden = fn; },
  ding(m) { W.scene.add(m); this.dinge.push(m); return m; },
  lebt: () => lebt('hafen'),
  sucht: () => G.gegner.some(g => !g.tot && g.zust === 'kampf'),
  offen() { return this.stellen.filter(q => !q.da); },
  nacht() { const t = W.zeit % 24; if (t < 21.5 && t > 4) UI.blende(() => { if (G.modus !== 'menu') W.zeit = 22; }); },
  tag() { const t = W.zeit % 24; if (t > 19 || t < 6) UI.blende(() => { if (G.modus !== 'menu') W.zeit = 8; }); },
  /* Banditen der Krähe: L = [[art, x, z], …] */
  leute(L, o = {}) { return L.map(([t, x, z, y], n) => { const p = V3(x, 0, z); if (y === undefined) W.schieben(p, 0.5); return new Gegner(STUFE.typ(t, o), p.x, p.z, { gruppe: 'hafen', ...(y === undefined ? {} : { y }), ...o, ...kraehenLook(n * 3 + this.nr) }); }); },
  /* Wachen mit Weg: [art, [[x, z], [x, z]]] */
  posten(L) { this.alarm = false; this.wachen = L.map(([t, pf], n) => { const g = new Gegner(t, pf[0][0], pf[0][1], { gruppe: 'hafen', y: W.boden(pf[0][0], pf[0][1], KUEH + 0.8), ...kraehenLook(n + 2) }); g.still = true; g.pf = pf; g.pi = n % pf.length; g.pt = n * 1.7; return g; }); },
  wache(dt) {
    for (const g of this.wachen) if (!g.tot && g.zust === 'wache' && g.pf) { const q = g.pf[g.pi % g.pf.length], d = dist2d(g.pos.x, g.pos.z, q[0], q[1]); g.heim.set(q[0], g.pos.y, q[1]); g.t = 9; if (d < 1.3) { g.zl = null; if ((g.pt -= dt) < 0) { g.pi++; g.pt = 3.5; } } else g.zl = V3(q[0], 0, q[1]); }
    if (!this.alarm && this.wachen.some(g => !g.tot && g.zust === 'kampf' && !(g.ruf > 0))) { this.alarm = true; Ton.play('glocke', P1.pos); const s = this.s; UI.gross('Entdeckt!', 'Schalte die Wachen aus, dann geht es weiter'); if (s.hilfe) this.leute(s.hilfe, { jagd: 1 }); }
  },
  /* Glitzern an allem, was man ansehen soll */
  funken(dt) { if ((this.fT = (this.fT || 0) - dt) > 0) return; this.fT = 0.35; for (const q of this.stellen) if (!q.da && q.pos.distanceTo(P1.pos) < 45) { if (q.feuer) { for (let i = 0; i < 2; i++) FX.p(q.pos.clone().add(V3(rand(-0.6, 0.6), 1.2, rand(-0.6, 0.6))), V3(0.4, 1.8, 0), 0x3a3634, rand(0.5, 1), 2.4, { w: 0.8, a: 0.5, z: 0.4 }); } else FX.p(q.pos.clone().add(V3(rand(-0.5, 0.5), rand(0.5, 1.2), rand(-0.5, 0.5))), V3(0, 0.25, 0), 0xffe08a, 0.045, 1.2, { a: 0.85, z: 0.4 }); } },
  aktion(add) {
    const s = this.s; if (!this.gilt() || !s) return; if (s.raum && !this.innen) { const R = RAEUME[s.raum]; add(V3(R.tuer[0], KUEH, R.tuer[1]), 2.4, R.rein, () => (this.sucht() ? UI.meldung('Erst die Wachen abschütteln') : this.rein(s.raum)), 1.2); } if (this.innen) { const R = RAEUME[this.innen]; add(V3(R.innen[0], 100, R.innen[1]), 2.1, 'Nach draußen', () => this.raus(), 0.4); }
    for (const [n] of this.alt) if (s.ok === false) add(n.pos, 3, 'Mit ' + n.name + ' sprechen', n.reden); /* vor Laden und Werkbank am selben Platz */
    for (const q of this.stellen) if (!q.da && (!s.reihe || q === this.offen()[0])) add(q.pos, q.r || 2.6, q.text, () => { if (!q.egal && this.sucht()) return UI.meldung('Erst die Angreifer ausschalten'); q.da = true; if (q.mesh) q.mesh.visible = false; Ton.play(q.ton || 'haut'); if (q.sag) UI.meldung(q.sag); if (q.rede) UI.dialog(q.rede); if (q.tu) q.tu(); }, q.dauer === undefined ? 0.8 : q.dauer);
  },

  /* ---------- Innenräume: liegen 100 m über dem Haus und sind nur zu sehen, wenn man darin steht ---------- */
  baue(scene) { this.raeume = {}; for (const k in RAEUME) { const R = RAEUME[k], o = new Ort(R.x, R.z), B = R.b / 2, T = R.t / 2, H = 3.5, n = scene.children.length, deck = W.cover.length; o.o.y = 100; o.at(0, 0, 0); const f = { solid: true }; o.box('wood', R.b + 0.6, 0.3, R.t + 0.6, 0x6a5038, 0, -0.15, 0, f).box('wood', R.b + 0.6, 0.3, R.t + 0.6, 0x4a3626, 0, H + 0.15, 0, f); for (const q of [-1, 1]) o.box('wood', 0.3, H, R.t + 0.6, R.wand, q * (B + 0.15), H / 2, 0, f).box('wood', R.b, H, 0.3, R.wand, 0, H / 2, q * (T + 0.15), f); for (let i = -1; i <= 1; i++) o.box('wood', R.b, 0.22, 0.2, 0x3e2c1e, 0, H - 0.11, i * T * 0.6); R.bau(o); const tx = R.innen[0] - R.x, tz = R.innen[1] - R.z, quer = Math.abs(Math.abs(tx) - B) < 2; quer ? o.box('wood', 0.1, 2.3, 1.2, 0x2e2018, Math.sign(tx) * (B - 0.04), 1.15, tz) : o.box('wood', 1.2, 2.3, 0.1, 0x2e2018, tx, 1.15, Math.sign(tz) * (T - 0.04)); o.fertig(); W.cover.length = deck; /* drinnen ist keine Deckung für die draußen */ this.raeume[k] = scene.children.slice(n); this.zeigRaum(k, false); } },
  zeigRaum(k, an) { for (const m of this.raeume[k]) m.visible = an; },
  rein(k) { const R = RAEUME[k], p = P1; if (p.pferd) return; this.innen = k; this.zeigRaum(k, true); p.pos.set(R.innen[0], 100, R.innen[1]); p.yaw = R.innen[2]; p.pitch = 0; p.vel.set(0, 0, 0); p.vy = 0; p.luft = false; Ton.play('bau'); const s = this.s; if (s && s.drin) s.drin(); },
  raus() { const R = RAEUME[this.innen], p = P1; this.zeigRaum(this.innen, false); this.innen = null; p.pos.set(R.tuer[0], KUEH, R.tuer[1]); p.yaw = R.tuer[2]; p.pitch = 0; p.vel.set(0, 0, 0); p.vy = 0; p.luft = false; Ton.play('bau'); if (BEGL.da && BEGL.da.pos.y > 60) BEGL.da.pos.set(p.pos.x + 1, KUEH, p.pos.z + 1); entferne(g => g.pos.y > 60); },
  /* durch Decke und Wände führt auch mit dem Jetpack kein Weg */
  drin(dt) { if (!this.innen) return; const R = RAEUME[this.innen], p = P1.pos; p.x = clamp(p.x, R.x - R.b / 2 + 0.3, R.x + R.b / 2 - 0.3); p.z = clamp(p.z, R.z - R.t / 2 + 0.3, R.z + R.t / 2 - 0.3); if (p.y > 101.5) { p.y = 101.5; P1.vy = Math.min(0, P1.vy); } if (p.y < 99.5) { p.y = 100; P1.vy = 0; } },
  /* aus Himmel.update, nach dem Wetter */
  licht(H) { if (!this.innen) { if (this.env_) { this.env_ = false; H.lastEl = 9; if (H.rt) { MAIN.scene.environment = H.rt.texture; H.envNeu = true; } } return; } H.sonne.intensity = 0; H.hemi.intensity = 2; H.hemi.color.set(0xffdcb0); if (MAIN.scene.environment !== MINE.env) { this.env_ = true; MINE.envBau(); MAIN.scene.environment = MAIN.vmScene.environment = MINE.env; } }
};

/* tuer = Platz und Blick draußen, innen = Platz und Blick drinnen, b = Breite (x), t = Tiefe (z) */
const _kisten = (o, L) => { for (const [x, z, s, y] of L) o.kiste(x, z, s, y || 0); };
const RAEUME = {
  lager: { x: -150, z: -42, b: 10.4, t: 15, wand: 0x6a4836, tuer: [-157.2, -42, Math.PI / 2], innen: [-154.2, -42, -Math.PI / 2], rein: 'Durch die Hintertür schleichen', bau(o) {
    _kisten(o, [[-3.9, -6, 1.3], [-2.4, -6.3, 1.1], [-3.9, -6, 1, 1.3], [0.6, -6.2, 1.2], [3.8, -5.6, 1.3], [3.8, -4.1, 1.1], [-3.9, 5.9, 1.2], [-2.5, 6.2, 1], [0.8, 6, 1.3], [0.8, 6, 0.9, 1.3], [3.7, 1.2, 1.2], [3.9, 2.6, 1], [-0.6, -1.6, 1.1], [0.6, -1.5, 0.9]]); for (const [x, z] of [[4.3, 5.8], [3.5, 6.4], [-4.4, 3.4]]) o.fass(x, z); for (let i = 0; i < 6; i++) o.box('wood', 0.5, 0.35, 0.9, 0x9a8a68, 1.6 + (i % 2) * 0.55, 0.18 + (i >> 1) * 0.35, 2.9, { ry: 0.1 * i, solid: i < 2 }); o.laterne(0, 2.6, -3); o.laterne(0, 2.9, 3.4);
  } },
  zoll: { x: -161, z: -16.1, b: 13.4, t: 10.4, wand: 0xa8a088, tuer: [-161, -23, 0], innen: [-161, -20.3, Math.PI], rein: 'Durch das hintere Fenster steigen', bau(o) {
    o.box('wood', 7.4, 1.05, 0.7, 0x5a3c28, -0.8, 0.53, 1.6, { solid: true }).box('wood', 7.7, 0.08, 0.9, 0x7a5638, -0.8, 1.09, 1.6); /* Tresen */ for (const x of [-5.8, -4.1]) { o.box('wood', 1.5, 2.5, 0.45, 0x4e3626, x, 1.25, -4.9, { solid: true }); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) o.box('cloth', 0.16, 0.34, 0.28, [0x7a3a2a, 0x3a5a4a, 0x8a7a4a][(i + k) % 3], x - 0.56 + k * 0.22, 0.38 + i * 0.58, -4.72); }
    o.box('wood', 2, 0.08, 1.1, 0x6a4a30, 4.3, 0.84, -2.4).box('wood', 0.5, 0.8, 1, 0x5a3c28, 3.6, 0.4, -2.4, { solid: true }).box('wood', 0.5, 0.8, 1, 0x5a3c28, 5, 0.4, -2.4, { solid: true }).box('cloth', 0.9, 0.02, 0.6, 0xe0d2a8, 4.2, 0.9, -2.4, { ry: 0.2 }); /* Karte an der Wand */ o.box('wood', 3.2, 1.9, 0.06, 0x3e2c1e, 1.4, 1.9, 5.12).box('cloth', 3, 1.7, 0.05, 0xd8c8a0, 1.4, 1.9, 5.08).box('cloth', 1.1, 0.8, 0.03, 0x8aa0a0, 1.9, 2, 5.05, { rz: 0.3 }); o.box('metal', 0.9, 1.2, 0.8, 0x3a3c40, 6, 0.6, -4.5, { solid: true }); _kisten(o, [[-5.9, 4.1, 1.1], [-5.9, 2.9, 0.8], [5.8, 4.2, 1.2]]); o.laterne(4.3, 2.9, -2.4); o.laterne(-3, 2.9, 2.6);
  } }
};

/* ---------- Bausteine ---------- */
const hRede = (name, text, L, nach) => ({ text, ziel: () => HAFEN.npc(name).pos, start() { this.ok = false; HAFEN.sprich(name, () => { if (this.ok) return; this.ok = true; UI.dialog(L.map(t => (Array.isArray(t) ? t : [name, t]))); if (nach) nach(); }); }, fertig() { return this.ok; } });
/* P = [[x, z, Hinweistext, Meldung, mehr]], mehr kann mesh, rede, tu, dauer, y enthalten */
const hSuch = (text, P, mehr = {}) => ({ ...mehr, text: () => `${text} (${HAFEN.stellen.filter(q => q.da).length}/${P.length})`, ziel: () => { const L = HAFEN.offen().sort((a, b) => a.pos.distanceTo(P1.pos) - b.pos.distanceTo(P1.pos))[0]; return L && L.pos; }, start() { HAFEN.stellen = P.map(([x, z, t, sag, o = {}]) => { const pos = V3(x, o.y !== undefined ? o.y : W.boden(x, z, KUEH + 1), z); return { pos, text: t, sag, ...o, mesh: o.netz ? HAFEN.ding(o.netz(pos)) : null, da: false }; }); if (mehr.start) mehr.start.call(this); }, fertig: () => HAFEN.stellen.length === P.length && !HAFEN.offen().length });
const hKampf = (text, L, o = {}) => ({ text: () => `${text} (noch ${HAFEN.lebt()})`, ziel: () => { const g = G.gegner.find(g => g.gruppe === 'hafen' && !g.tot); return g && g.pos; }, start() { if (o.rede) UI.dialog(o.rede); if (!HAFEN.lebt()) HAFEN.leute(L, { jagd: 1 }); }, fertig: () => !HAFEN.lebt() });
const hHin = (text, x, z, r, o = {}) => ({ ...o, text, ziel: () => V3(x, W.boden(x, z, KUEH + 1), z), fertig: () => !HAFEN.innen && dist2d(P1.pos.x, P1.pos.z, x, z) < r && Math.abs(P1.pos.y - KUEH) < 4 });

/* Löschen: Flammen an Kisten und Fässern */
const _flamme = pos => { const g = new THREE.Group(); for (const [x, z, s] of [[0, 0, 1.5], [0.6, 0.3, 1], [-0.6, -0.2, 1.1]]) { const m = new THREE.Mesh(W.flammeGeo, M.flamme); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = x * 2; g.add(m); } g.position.copy(pos); return g; };
const hFeuer = P => hSuch('Lösch die Brände am Hafen', P.map(([x, z]) => [x, z, 'Feuer löschen', 'Das Feuer ist aus', { netz: _flamme, feuer: 1, egal: 1, dauer: 1.1, ton: 'bau', r: 3.2, tu: () => FX.staub(V3(x, KUEH + 0.5, z), V3(0, 1, 0), 14, 0xd8d8d4, 1.6) }]));
/* drei Lunten, zusammen ZEIT Sekunden */
const hLunte = (P, ZEIT) => { const s = hSuch('Tritt die Lunten aus', P.map(([x, z]) => [x, z, 'Lunte austreten', 'Diese Lunte brennt nicht mehr', { egal: 1, dauer: 0.5, ton: 'schritt', r: 2.4, netz: pos => { const b = new Batch(), g = new THREE.Group(); b.add(new THREE.CylinderGeometry(0.36, 0.32, 0.95, 14), 0x6a2e20, 0, 0.48, 0); for (const y of [0.16, 0.8]) b.add(new THREE.CylinderGeometry(0.375, 0.375, 0.07, 14), 0x2c2c2e, 0, y, 0); b.add(loft([[0, 0.95, 0, 0.025, 0.025], [0.1, 1.12, 0, 0.02, 0.02], [0.3, 1.1, 0, 0.018, 0.018]], 6), 0xc8b88a); g.add(b.mesh(M.cloth)); g.position.copy(pos); return g; } }])), text = s.text, start = s.start; s.text = () => text() + `, noch ${Math.max(0, Math.ceil(s.t))} s`; s.start = function () { start.call(this); s.t = ZEIT; UI.dialog([['Du', 'Pulverfässer! Und die Lunten brennen schon!']]); };
  s.immer = dt => { for (const q of HAFEN.offen()) if (Math.random() < dt * 20) FX.p(q.pos.clone().add(V3(0.3, 1.1, 0)), V3(rand(-1, 1), rand(0.5, 2), rand(-1, 1)), 0xffc060, 0.05, 0.4, { g: 4 }); const a = Math.ceil(s.t); s.t -= dt; if (s.t < 10 && Math.ceil(s.t) !== a) Ton.play('klick'); if (s.t > 0) return; for (const q of HAFEN.offen()) explosion(q.pos.clone().add(V3(0, 0.6, 0)), 7, 90, null, { feind: true }); HAFEN.weg(false); if (P1.hp > 0) { UI.gross('Zu spät', 'Sie legen neue Lunten. Noch einmal!'); s.start(); } else s.t = 99; }; return s; };

/* Netze zum Aufschneiden, hängen im Wasser */
const _netzUW = pos => { const b = new Batch(), g = new THREE.Group(), s = new THREE.CylinderGeometry(0.016, 0.016, 1, 4), B = 4.4, H = 2.6; for (let i = 0; i <= 11; i++) b.add(s, 0x9a8a62, -B / 2 + (i * B) / 11, H / 2, Math.sin(i * 0.9) * 0.22, 0, 0, 0, 1, H, 1); for (let k = 0; k <= 7; k++) for (let i = 0; i < 11; i++) b.add(s, 0x9a8a62, -B / 2 + ((i + 0.5) * B) / 11, (k * H) / 7, (Math.sin(i * 0.9) + Math.sin((i + 1) * 0.9)) * 0.11, 0, 0, Math.PI / 2, 1, B / 11, 1); for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.12, 9, 7), 0xb85a38, -B / 2 + (i * B) / 5, H + 0.05, Math.sin(i * 2) * 0.2); g.add(b.mesh(M.cloth)); g.position.copy(pos); g.rotation.y = pos.x * 0.7; return g; };
const _netzP = (x, z, sag) => [x, z, 'Netz losschneiden', sag, { get y() { return W.hoehe(x, z); }, netz: _netzUW, dauer: 1.4, r: 3, egal: 1, ton: 'messer' }];

/* Der Bär: für beide Seiten gleich, nur die Gespräche sind andere */
const _baerSpur = (L, x, z) => ({ text: () => `Folge der Bärenspur (${BEGL.spuren.filter(s => s.da).length}/${L.length})`, ziel: () => { const s = BEGL.naechsteSpur(); return s && s.pos; }, start() { BEGL.faehrte('baer', x, z, L); }, fertig: () => BEGL.spuren.length > 0 && !BEGL.naechsteSpur() });
const _baerBefehl = L => BEGL.schrittBefehl('baer', 'Ziele auf einen Angreifer und schick den Bären los (Y)', 'biss', 'hafen', () => { UI.dialog(L); HAFEN.leute([['revolver', -226, 84], ['gewehr', -224, 92], ['flinte', -228, 100]], { jagd: 1 }); });
const _baer = (spur, zahm, wilderer) => [_baerSpur(spur, -160, 76), BEGL.hinOrt('Geh tiefer in den Küstenwald', 'baer', 24), BEGL.schrittZaehmen('baer', 3, zahm), _baerBefehl(wilderer)];

/* Feuer am Kai: gemeinsam, darum auf beiden Seiten dieselben Schritte */
const _feuer = (rede, schluss) => [
  Object.assign(hFeuer([[-139, -49.5], [-126, -20], [-120, 2], [-138.6, 51], [-126, 72]]), { bleibt: false }), hKampf('Schlag die Brandstifter zurück', [['revolver', -121, -42], ['flinte', -122, -46], ['revolver', -124, -38], ['gewehr', -119, -50], ['revolver', -128, -52], ['gewehr', -130, -44]], { rede }),
  hLunte([[-119.5, -30], [-142.5, 40], [-119.5, 30]], 75), hKampf('Jag die Leute der Krähe vom Kai', [['doppel', -120, 26], ['gewehr', -118.5, 33], ['flinte', -124, 30], ['revolver', -130, 60], ['gewehr', -128, 66], ['revolver', -122, 52], ['werfer', -126, 78]]), schluss
];

/* Das Schiff im Nebel: die Krähe liegt am Südsteg, geentert wird zu Fuß oder aus dem Wasser */
const _schiffDa = () => { const F = SEGLER.feind; SEGLER.feindNeu(); Object.assign(F, { tun: 'hafen', mann: [], leer: true, anker: true }); F.setz(-79.9, 30, 0); F.planke(0); };
const _anBord = (x, z) => SEGLER.feind.welt(x, z > SHZ ? SD + SH : SD, z);

const KAPITEL2 = {
  cowboy: [
    { titel: 'Endstation Meer', kurz: 'Ezras Gewehre kamen über diesen Hafen. Finde heraus, wer sie gebracht hat.', schritte: [
      hRede('Hafenmeister', 'Frag den Hafenmeister nach Harlans Kisten', [['Du', 'Colonel Harlan hat Gewehre bekommen, kistenweise. Die kamen hier an Land.'], 'Ich lese nur die Papiere, und die waren in Ordnung. Aber ein paar von den Kisten stehen noch hier.', 'Sieh sie dir an, wenn du willst. Ich habe nichts gesagt.']),
      hSuch('Untersuche die Frachtkisten am Hafen', [[-139, -50, 'Kisten untersuchen', 'Leer. Im Stroh liegt Waffenfett'], [-126, -20, 'Kiste untersuchen', 'Am Deckel klebt ein Zettel: „Ware für den Colonel, bezahlt“'], [-139, 38, 'Kiste untersuchen', 'In das Holz ist ein schwarzer Vogel gebrannt']]),
      hKampf('Wehr dich gegen die Hafenschläger', [['revolver', -124, -6], ['revolver', -126, 4], ['flinte', -122, 10], ['revolver', -130, 20]], { rede: [['Schläger', 'Der schnüffelt an unseren Kisten!'], ['Du', 'Eure Kisten? Das wollte ich nur hören.']] }),
      hRede('Fischer', 'Frag den Fischer am Nordsteg nach dem schwarzen Vogel', [['Du', 'Ein schwarzer Vogel, in Holz gebrannt. Kennst du den?'], 'Sprich leiser. Das ist die Krähe, der Segler da draußen. Ihre Leute kommen nachts und laden ab.', 'Immer in Lagerhaus 1. Und immer ohne Namen auf den Kisten.'])
    ] },
    { titel: 'Kisten ohne Namen', kurz: 'Nachts lädt die Krähe ab. Sieh dir Lagerhaus 1 von innen an.', schritte: [
      hRede('Wirt', 'Warte beim Wirt vom Trüben Anker auf die Nacht', ['Die Männer der Krähe trinken bei mir, bis es dunkel ist. Dann gehen sie zum Lagerhaus.', 'Setz dich nach hinten und warte. Und falls dich einer fragt: Ich kenne dich nicht.'], () => HAFEN.nacht()),
      { ...hSuch('Durchsuche die Kisten ohne Namen', [[-153.9, -48, 'Kiste aufbrechen', 'Gewehre, in Öltuch gewickelt', { y: 100, dauer: 1.4 }], [-146.2, -46.9, 'Kiste aufbrechen', 'Patronen. Genug für eine kleine Armee', { y: 100, dauer: 1.4 }], [-149.2, -36, 'Kiste aufbrechen', '', { y: 100, dauer: 1.4, rede: [['Du', 'Ein Brief. „Der Rest geht auf die Insel. Die Seekarte liegt beim Zoll, dort sucht sie keiner.“'], ['Du', 'Welche Insel? Auf keiner Karte ist da draußen eine.']] }]]), raum: 'lager', hilfe: [['revolver', -140, -24], ['flinte', -143, -60], ['gewehr', -166, -58]] },
      hRede('Hafenmeister', 'Bring den Brief zum Hafenmeister', ['Gewehre? In meinem Hafen? Und der Zoll steckt mit drin?', 'Ich wusste es nicht, das schwöre ich. Aber jetzt weiß ich es, und das wird ihnen nicht gefallen.', ['Du', 'Dann lass uns beide gut auf den Hafen aufpassen.']], () => HAFEN.tag())
    ] },
    { titel: 'Der Bär vom Leuchtturm', kurz: 'Etwas Großes plündert die Räucherei. Folge der Spur in den Küstenwald.', zahm: 'baer', schritte: [
      hRede('Turmwärter', 'Hör dir an, was der Turmwärter gesehen hat', ['Ein Bär! Erst stand er unten an meinem Turm, dann hat er die Fische hinter der Werft geholt.', 'Er hat niemandem etwas getan. Aber die Leute der Krähe wollen sein Fell, sie haben schon Fallen gekauft.', ['Du', 'Dann finde ich ihn besser vor ihnen.']]),
      ..._baer(['Tatzen, so breit wie ein Hut. Er geht nach Westen', 'Fischgräten. Es hat ihm geschmeckt', 'Kratzspuren an der Rinde, weit über deinem Kopf', 'Frisch. Er ist ganz in der Nähe'], [['Du', 'Da ist er. Ganz ruhig, Großer. Ich habe etwas für dich.'], ['Du', 'Geduckt, langsam, und immer so, dass er mich sieht.']], [['Wilderer', 'Da ist das Fell! Und einer, der daneben steht.'], ['Du', 'Er ist schneller, als ihr denkt. Zeig es ihnen, Großer!']])
    ] },
    { titel: 'Feuer am Kai', kurz: 'Die Krähe will den Hafen brennen sehen. Grauer Falke steht dir bei.', treff: 'Grauer Falke', mit: true, schritte: _feuer([['Grauer Falke', 'Mein Dorf hat hier etwas verloren, und du suchst jemanden. Es sind dieselben Männer.'], ['Du', 'Dann wieder zusammen. Da vorn kommen sie.']], hRede('Hafenmeister', 'Geh zum Hafenmeister', ['Das war die Rache für den Brief. Ohne euch beide stünde hier kein Haus mehr.', 'Der Zöllner ist bei Nacht und Nebel verschwunden. Aber seine Papiere liegen noch im Zollhaus.', ['Du', 'Auch eine Seekarte?'], 'Wenn es eine gibt, dann dort. Nur lassen sie dort keinen hinein.'])) },
    { titel: 'Nachts im Zollhaus', kurz: 'Hol die Seekarte aus dem Zollhaus, am besten, ohne dass dich jemand sieht.', schritte: [
      hRede('Krämer', 'Der Krämer wohnt gegenüber vom Zollhaus. Frag ihn', ['Vorne steht die Wache, da kommst du nicht hinein. Aber das hintere Fenster klemmt seit dem Sommer.', 'Drei Mann gehen dort nachts ihre Runde. Einer schläft drinnen, angeblich im Dienst.', 'Ich mache jetzt den Laden zu und habe nichts gesehen.'], () => HAFEN.nacht()),
      { ...hSuch('Nimm die Seekarte vom Schreibtisch', [[-156.8, -18.5, 'Seekarte nehmen', '', { y: 100, dauer: 1.6, r: 2.2, rede: [['Du', 'Da ist sie. Und mittendrin eine Insel, mit Tinte nachgetragen. Kielwasser.'], ['Du', 'Daneben steht nur ein Wort: „Rotbart“.']] }]]), raum: 'zoll', innenwache: [-163.5, -12.6], hilfe: [['revolver', -176, -30], ['gewehr', -144, -28], ['flinte', -172, -34]] },
      hRede('Fischer', 'Bring die Seekarte zum Fischer am Nordsteg', ['Kielwasser. Also gibt es die Insel wirklich. Mein Großvater hat davon erzählt, wenn er getrunken hatte.', ['Du', 'Und der Name daneben? Rotbart?'], 'Den sagt man hier nicht laut. Aber die Sturmschwalbe liegt bereit, und jetzt kennst du den Kurs: nach Osten.'], () => HAFEN.tag())
    ] }
  ],
  indianer: [
    { titel: 'Das große Wasser', kurz: 'Die gestohlenen Zeichen deines Dorfes wurden hier verkauft. Finde die Spur.', schritte: [
      hRede('Schaffner', 'Frag den Schaffner nach den Männern mit den Bündeln', [['Du', 'Männer mit Bündeln aus Leder. Darin sind die alten Zeichen meines Dorfes.'], 'Die habe ich gesehen. Ausgestiegen, und dann von Laden zu Laden. Die wollten verkaufen.', 'Sieh dich an der Straße um. So etwas vergisst hier keiner.']),
      hSuch('Such an der Straße nach Spuren der Zeichen', [[-202, -8.4, 'Auslage ansehen', 'Ein Stück bemaltes Leder. Es ist aus deinem Dorf'], [-203, 8.6, 'Abfall durchsehen', 'Zerschnittene Riemen. Hier wurde ein Bündel geöffnet'], [-181, 8.4, 'Brett an der Tür lesen', 'Ein schwarzer Vogel in Kreide, daneben: „heute Nacht, Steg“']]),
      hRede('Krämer', 'Stell den Krämer zur Rede', ['Das Leder? Gekauft, ehrlich gekauft! Ich wusste nicht, dass es gestohlen war.', 'Nimm es, nimm es mit. Das andere wollten sie nicht verkaufen. Das sei für den Kapitän.', ['Du', 'Für welchen Kapitän?'], 'Den da fragen gerade seine Leute dasselbe über dich. Dreh dich lieber um.']),
      hKampf('Wehr dich gegen die Leute der Krähe', [['revolver', -186, -3], ['flinte', -182, 3], ['revolver', -218, 2], ['revolver', -178, 0]]),
      hRede('Turmwärter', 'Der Turmwärter sieht jedes Schiff. Frag ihn', ['Der schwarze Vogel, das ist die Krähe. Liegt draußen vor Anker und kommt nur bei Nacht.', ['Du', 'Auf ihr sind die Zeichen meiner Großväter.'], 'Dann brauchst du Geduld. Und Freunde hier im Hafen. Fang bei den Fischern an, denen geht es schlecht.'])
    ] },
    { titel: 'Die Netze der Fischer', kurz: 'Jemand hat die Netze am Riff verkeilt. Tauch hinunter, und achte auf die Haie.', schritte: [
      hRede('Fischer', 'Sprich mit dem Fischer am Nordsteg', ['Meine Netze hängen am Riff fest, im Süden vor dem Muschelstrand. Das waren die von der Krähe.', 'Keiner von uns taucht dort. Zu viele Flossen.', ['Du', 'Ich tauche. Was tut man gegen die Flossen?'], 'Warten, bis er kommt, und dann mit dem Messer zustechen (F). Danach lässt er dich eine Weile in Ruhe.']),
      hSuch('Tauch am Riff und schneide die Netze los', [_netzP(-76, 138, 'Das erste Netz ist frei'), _netzP(-58, 142, 'Ein Knoten wie dieser ist kein Zufall'), _netzP(-64, 166, 'Auch dieses Netz treibt wieder')]),
      { text: 'Ein Hai! Vertreib ihn mit dem Messer (F)', ziel: () => { const t = G.tiere.filter(t => t.art === 'hai' && !t.tot).sort((a, b) => a.pos.distanceTo(P1.pos) - b.pos.distanceTo(P1.pos))[0]; return t ? t.pos : V3(-52, WASSER, 158); }, start() { this.n = TIERLEBEN.abgewehrt | 0; for (const t of G.tiere) if (t.art === 'hai') { t.scheu = 0; t.kreis = 0; } }, fertig() { return (TIERLEBEN.abgewehrt | 0) > this.n; } },
      hRede('Fischer', 'Bring dem Fischer die gute Nachricht', ['Alle drei Netze? Und der Hai? Mein Junge wird dir das nie glauben.', 'Heute Nacht habe ich die Krähe gesehen. Ihre Leute tragen Bündel an Bord, keine von Bord.', 'Wenn du Hilfe brauchst, die Fischer stehen auf deiner Seite.'])
    ] },
    { titel: 'Der Bär im Küstenwald', kurz: 'Die Großmutter deines Dorfes hat von einem Bären am Wasser erzählt. Finde ihn.', zahm: 'baer', schritte: [
      hRede('Schmied', 'Der Schmied hat Fallen verkauft. Frag ihn, wofür', ['Bärenfallen, vier Stück. Bezahlt mit dem Geld der Krähe. Ich war nicht stolz darauf.', ['Du', 'In den Geschichten meiner Großmutter wartet am großen Wasser ein Bär auf den, der leise genug ist.'], 'Dann beeil dich. Hinter der Werft beginnt seine Spur.']),
      ..._baer(['Ein alter Bär. Er tritt mit links schwächer auf', 'Beeren und Fisch. Er hat keinen Hunger auf Menschen', 'Eine Falle, zugeschnappt und leer. Er ist klug', 'Das Gras richtet sich gerade erst wieder auf'], [['Du', 'Großer Bruder. Ich komme ohne Gewehr und ohne Eile.'], ['Du', 'Geduckt, mit dem Wind. So hat sie es erzählt.']], [['Wilderer', 'Da steht das Fell, und einer redet mit ihm!'], ['Du', 'Großer Bruder, sie meinen dich. Antworte ihnen.']])
    ] },
    { titel: 'Feuer am Kai', kurz: 'Die Krähe will den Hafen brennen sehen. Der Fremde steht dir bei.', treff: 'Der Fremde', mit: true, schritte: _feuer([['Der Fremde', 'Ich habe in ihrem Lagerhaus etwas gefunden, das ihnen nicht gefallen hat.'], ['Du', 'Und ich suche etwas, das auf ihrem Schiff liegt. Kämpfen wir zusammen.']], hRede('Hafenmeister', 'Geh zum Hafenmeister', ['Ohne euch beide stünde hier kein Haus mehr.', 'Ihr Schiff muss Wasser nehmen. Wenn der Nebel kommt, legt es am Südsteg an, glauben sie, dass keiner es merkt.', ['Du', 'Ich werde es merken.']])) },
    { titel: 'Das Schiff im Nebel', kurz: 'Die Krähe liegt am Südsteg. Geh leise an Bord und hol die Zeichen zurück.', schritte: [
      hRede('Wachmann', 'Warte beim Wachmann auf den Nebel', ['Nebel zieht auf. In so einer Nacht sieht man die Hand vor Augen nicht.', 'Da, am Südsteg. Kein Licht, keine Glocke. Das ist sie.', 'Über den Steg ist es kürzer. Durchs Wasser ist es leiser, an der Bordwand kommst du hoch.'], () => HAFEN.nacht()),
      { ...hSuch('Hol die Zeichen vom Achterdeck der Krähe', [[0, 0, 'Bündel nehmen', '', { netz: pos => { const q = _anBord(0, 9.6), b = new Batch(), g = new THREE.Group(); pos.copy(q); for (let i = 0; i < 3; i++) b.add(new THREE.CapsuleGeometry(0.16, 0.7, 5, 12), [0x8a5a34, 0xa87048, 0x74482c][i], (i - 1) * 0.3, i === 1 ? 0.4 : 0.16, 0, Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(0.165, 0.02, 6, 14), 0xc8412c, (i - 1) * 0.3, i === 1 ? 0.4 : 0.16, 0.2).add(new THREE.TorusGeometry(0.165, 0.02, 6, 14), 0x2e7a8a, (i - 1) * 0.3, i === 1 ? 0.4 : 0.16, -0.2); g.add(b.mesh(M.cloth)); g.position.copy(q); return g; }, dauer: 1.6, r: 2.2, rede: [['Du', 'Die Zeichen. Alle. Ich bringe euch nach Hause.'], ['Du', 'Darunter liegt ein Brief, mit einem Namen in Rot: „Rotbart“. Der Kapitän hat also auch einen Kapitän.']] }]]), schiff: true, bord: true, hilfe: [['revolver', -118, 24], ['gewehr', -120, 36], ['flinte', -124, 30]], bleibt: true },
      { ...hHin('Verschwinde im Nebel: zurück an Land', -128, 20, 14, { schiff: true, bleibt: false }), start() { if (SEGLER.feind.tun !== 'hafen') { _schiffDa(); WETTER.an_('nebel', 9999); WETTER.k = 1; } } },
      hRede('Fischer', 'Verabschiede dich vom Fischer', ['Du warst an Bord der Krähe? Und bist wieder heruntergekommen?', ['Du', 'Die Zeichen kehren heim. Aber hinter der Krähe steht einer, den sie Rotbart nennen.'], 'Dann weißt du mehr, als gut ist. Die Sturmschwalbe liegt am Nordsteg. Falls du einmal nach Osten willst.'], () => HAFEN.tag())
    ] }
  ]
};
/* Wachen stehen nicht im Schritt selbst, damit start() sie nach jedem Neuanfang frisch aufstellt */
{ const mit = (s, tu) => { const alt = s.start; s.start = function () { alt.call(this); tu.call(this); }; };
  mit(KAPITEL2.cowboy[1].schritte[1], () => { HAFEN.nacht(); HAFEN.posten([['revolver', [[-142, -46], [-142, -30]]], ['gewehr', [[-158, -33], [-144, -32]]], ['revolver', [[-159, -52], [-146, -53]]]]); });
  mit(KAPITEL2.cowboy[4].schritte[1], () => { HAFEN.nacht(); HAFEN.posten([['revolver', [[-170, -22], [-153, -24]]], ['gewehr', [[-151, -12], [-151, -27]]], ['revolver', [[-172, -34], [-150, -34]]]]); });
  KAPITEL2.cowboy[4].schritte[1].drin = function () { const [x, z] = this.innenwache; if (this.war && this.war.tot) return; const g = new Gegner('revolver', x, z, { gruppe: 'hafen', fest: true, y: 100.2, ...kraehenLook(4) }); g.yaw = g.bl = Math.PI / 2; g.t = 25; g.wach = 0; g.still = true; this.war = g; HAFEN.wachen.push(g); };
  mit(KAPITEL2.cowboy[4].schritte[1], function () { this.war = null; });
  { const s = KAPITEL2.indianer[4].schritte[1], alt = s.start; s.start = function () { _schiffDa(); alt.call(this); }; }
  mit(KAPITEL2.indianer[4].schritte[1], () => { HAFEN.nacht(); WETTER.an_('nebel', 9999); WETTER.k = Math.max(WETTER.k, 0.7); HAFEN.posten([['revolver', [[-90, 30], [-112, 30]]]]); const F = SEGLER.feind; for (const [t, x, z] of [['gewehr', 1.2, -4.5], ['revolver', -1.2, 2.6], ['revolver', 1.2, 7.8]]) { const p = _anBord(x, z), g = new Gegner(t, p.x, p.z, { gruppe: 'hafen', fest: true, y: p.y + 0.2, ...kraehenLook(z) }); g.yaw = g.bl = F.yaw + (x > 0 ? -1.57 : 1.57); g.t = rand(2, 6); g.still = true; HAFEN.wachen.push(g); } });
}
