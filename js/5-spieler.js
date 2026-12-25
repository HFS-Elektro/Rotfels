'use strict';
/* Spieler, Steuerung, Kamera, Handwerk, Laden */

const E = { t: {}, neu: {}, mx: 0, my: 0, links: false, linksNeu: false, rechts: false, rad: 0 };
const OPT = Object.assign({ maus: 1, vol: 0.7, musik: true, schwer: 'normal', grafik: 'hoch', punkt: false, hilfe: true, visier: 0.6, rad: true, voll: true, seite: 'cowboy' }, matchMedia('(pointer: coarse)').matches ? { grafik: 'mittel' } : {}, JSON.parse(Ablage.getItem('rotfels_opt') || '{}'));

const DING = {
  hase: ['Hasenfell', '🐇'], hirsch: ['Hirschleder', '🦌'], wolf: ['Kojotenpelz', '🐺'], fleisch: ['Fleisch', '🥩'], kraut: ['Heilkraut', '🌿'],
  pulver: ['Schwarzpulver', '🧨'], stoff: ['Stoff', '🧵'], metall: ['Altmetall', '🔩'], schnaps: ['Schnaps', '🥃']
};
const REZEPTE = [
  { id: 'verband', name: 'Verband', text: 'Heilt 50 Gesundheit (Taste Q).', kosten: { kraut: 1, stoff: 1 }, gibt: () => P1.verband++, voll: () => P1.verband >= (P1.up.tasche ? 10 : 5) },
  { id: 'braten', name: 'Trockenfleisch', text: 'Kräftigt: füllt sofort die ganze Gesundheit.', kosten: { fleisch: 2 }, gibt: () => { P1.hp = P1.maxHp; Ton.play('heil'); }, voll: () => P1.hp >= P1.maxHp },
  { id: 'dynamit', name: 'Dynamit', text: 'Große Explosion nach 2,6 Sekunden. Sprengt auch Tore.', kosten: { pulver: 2, stoff: 1 }, wurf: 'dynamit' },
  { id: 'brand', name: 'Brandflasche', text: 'Setzt eine Fläche 9 Sekunden in Brand.', kosten: { schnaps: 1, stoff: 1 }, wurf: 'brand' },
  { id: 'pfeile', name: '6 Pfeile', text: 'Lautlos und mit etwas Glück wieder einzusammeln.', kosten: { metall: 1, kraut: 1 }, gibt: () => P1.gibMun('pfeil', 6), voll: () => !P1.waffen.bogen || P1.mun.pfeil >= P1.maxMun('pfeil') },
  { id: 'messer', name: 'Wurfmesser', text: 'Lautlos. Kann wieder aufgehoben werden.', kosten: { metall: 1 }, wurf: 'messer' },
  { id: 'koeder', name: 'Köder', text: 'Lockt Kojoten an. Nahe am Lager fallen sie über die Banditen her.', kosten: { fleisch: 1, kraut: 1 }, wurf: 'koeder' },
  { id: 'guertel', name: 'Patronengurt', text: 'Du trägst 50 % mehr Munition.', kosten: { hase: 2 }, up: 1 },
  { id: 'holster', name: 'Schnellzieh-Holster', text: 'Waffenwechsel und Nachladen 35 % schneller.', kosten: { hirsch: 1, hase: 1 }, up: 1 },
  { id: 'fernglas', name: 'Fernglas', text: 'Taste B halten: heranzoomen und Gegner dauerhaft markieren.', kosten: { metall: 2, hase: 1 }, up: 1 },
  { id: 'stiefel', name: 'Mokassins', text: 'Gegner und Wild bemerken dich 30 % schlechter.', kosten: { hase: 2, hirsch: 1 }, up: 1 },
  { id: 'tasche', name: 'Medizintasche', text: 'Platz für 10 Verbände, Heilen geht schneller.', kosten: { hirsch: 2, stoff: 2 }, up: 1 },
  { id: 'rohr', name: 'Zielfernrohr', text: 'Für das Sharps-Büffelgewehr: rechte Maustaste zoomt weit heran.', kosten: { metall: 4, hirsch: 1 }, up: 1 },
  { id: 'sattel', name: 'Rennsattel', text: 'Dein Pferd ist schneller und ausdauernder.', kosten: { hirsch: 2, wolf: 1 }, up: 1 },
  { id: 'mantel', name: 'Kojotenmantel', text: 'Du steckst 25 % weniger Schaden ein.', kosten: { wolf: 3, stoff: 1 }, up: 1 },
  { id: 'pfote', name: 'Hasenpfote', text: 'Glücksbringer: Jeder siebte Treffer geht daneben.', kosten: { hase: 3, metall: 1 }, up: 1 }
];
const LADEN = [
  { name: '12 Revolverpatronen', preis: 6, tu: () => P1.gibMun('rev', 12) }, { name: '12 Gewehrpatronen', preis: 9, tu: () => P1.gibMun('gew', 12), wenn: () => P1.waffen.gewehr }, { name: '8 Schrotpatronen', preis: 9, tu: () => P1.gibMun('schrot', 8), wenn: () => P1.waffen.flinte }, { name: '10 Pfeile', preis: 6, tu: () => P1.gibMun('pfeil', 10), wenn: () => P1.waffen.bogen }, { name: '5 Sharps-Patronen', preis: 12, tu: () => P1.gibMun('sharps', 5), wenn: () => P1.waffen.sharps },
  { name: 'Verband', preis: 10, tu: () => P1.verband++ }, { name: 'Schwarzpulver', preis: 8, tu: () => P1.gib('pulver', 1) }, { name: 'Stoff', preis: 4, tu: () => P1.gib('stoff', 1) }, { name: 'Altmetall', preis: 6, tu: () => P1.gib('metall', 1) },
  { name: 'Repetiergewehr', preis: 60, tu: () => P1.gibWaffe('gewehr'), wenn: () => !P1.waffen.gewehr }, { name: 'Doppelflinte', preis: 90, tu: () => P1.gibWaffe('flinte'), wenn: () => !P1.waffen.flinte }, { name: 'Sharps-Büffelgewehr', preis: 160, tu: () => P1.gibWaffe('sharps'), wenn: () => !P1.waffen.sharps }
];
const VERKAUF = { hase: 4, hirsch: 12, wolf: 14, fleisch: 3 };

/* Umbauten beim Waffenschmied: tu() verändert eine Kopie der Grundwerte */
const PISTOLEN = ['revolver', 'lightning'], FEUERWAFFEN = [...PISTOLEN, 'gewehr', 'flinte', 'sharps'];
const UMBAU = {
  lauf: { name: 'Gezogener Lauf', text: 'Trifft genauer und weiter.', fuer: FEUERWAFFEN, preis: 35, metall: 1, tu: w => { w.streu *= 0.65; w.reichw *= 1.25; } },
  ladung: { name: 'Schwere Ladung', text: '25 % mehr Schaden, etwas mehr Rückstoß.', fuer: FEUERWAFFEN, preis: 60, metall: 2, tu: w => { w.dmg *= 1.25; w.ruck *= 1.15; } },
  abzug: { name: 'Leichter Abzug', text: 'Schießt ein Viertel schneller.', fuer: [...PISTOLEN, 'gewehr', 'flinte'], preis: 45, metall: 1, tu: w => { w.takt *= 0.8; } },
  griff: { name: 'Beschwerter Griff', text: 'Fast halber Rückstoß.', fuer: FEUERWAFFEN, preis: 25, metall: 1, tu: w => { w.ruck *= 0.55; } },
  lader: { name: 'Schnelllader', text: 'Nachladen geht 35 % schneller.', fuer: FEUERWAFFEN, preis: 40, metall: 1, tu: w => { w.laden *= 0.65; } },
  magazin: { name: 'Großes Magazin', text: 'Mehr Schuss, bevor du nachladen musst.', fuer: [...PISTOLEN, 'gewehr'], preis: 50, metall: 2, tu: w => { w.mag = w.mag === 12 ? 18 : 8; } },
  daempfer: { name: 'Dämpfer', text: 'Gegner hören den Schuss nur noch ganz nah. 10 % weniger Schaden.', fuer: [...PISTOLEN, 'gewehr'], preis: 80, metall: 3, tu: w => { w.leise = true; w.dmg *= 0.9; } },
  akimbo: { name: 'Zweiter Revolver', text: 'In jeder Hand einer: fast doppelt so schnell und doppelt so viel Schuss, aber ungenauer. Nur zu Fuß. Wechsel mit der Waffentaste.', fuer: PISTOLEN, preis: 90, metall: 2, tu: () => {} },
  rohr: { name: 'Zielfernrohr', text: 'Zoomt beim Zielen weit heran.', fuer: ['gewehr'], preis: 90, metall: 3, tu: () => {} },
  drachen: { name: 'Drachenschrot', text: 'Setzt in Brand, was getroffen wird.', fuer: ['flinte'], preis: 110, metall: 3, tu: w => { w.brand = true; } },
  spreng: { name: 'Sprenggeschosse', text: 'Explodieren beim Aufprall. Abstand halten!', fuer: ['sharps'], preis: 150, metall: 4, tu: w => { w.spreng = true; } },
  sehne: { name: 'Büffelsehne', text: '25 % mehr Schaden, der Pfeil fliegt flacher.', fuer: ['bogen'], preis: 40, metall: 0, tu: w => { w.dmg *= 1.25; w.reichw *= 1.25; w.flug = 1.2; } },
  handschuh: { name: 'Fingerschutz', text: 'Legt den nächsten Pfeil 35 % schneller ein.', fuer: ['bogen'], preis: 30, metall: 0, tu: w => { w.laden *= 0.65; } },
  brandpfeil: { name: 'Brandpfeile', text: 'Jeder Pfeil entzündet eine kleine Flamme.', fuer: ['bogen'], preis: 90, metall: 1, tu: w => { w.brand = true; } }
};
const FARBPREIS = 10, _werte = {};

const P1 = {
  pos: V3(), vel: V3(), yaw: 0, pitch: 0, maxHp: 100, sicht: 'ego', stat: { kills: 0, haeute: 0 }, up: {}, inv: {}, waffen: {}, mag: {}, mun: {}, wurf: 'dynamit', umbau: {}, farbe: {},
  /* Werte der eigenen Waffe samt Umbauten; Gegner rechnen weiter mit WAFFEN */
  werte(k) { const U = Object.keys(this.umbau[k] || {}).sort(); if (!U.length) return WAFFEN[k]; const zwei = this.akimbo(k), id = k + ':' + U + (zwei ? ':2' : ''); if (!_werte[id]) { const w = { ...WAFFEN[k] }; for (const u of U) if (UMBAU[u]) UMBAU[u].tu(w); if (zwei) { w.mag *= 2; w.takt *= 0.55; w.streu *= 2.2; w.laden *= 1.6; w.ruck *= 0.7; w.zoom = 1.25; } _werte[id] = w; } return _werte[id]; },
  /* Akimbo: zwei gleiche Revolver, nur zu Fuß; doppel = der Spieler will beide ziehen */
  akimbo(k = this.waffe) { return !!(this.doppel && !this.pferd && (this.umbau[k] || {}).akimbo); },
  /* Was nicht mehr in eine einzelne Trommel passt, geht zurück in den Vorrat */
  trommelRest() { for (const k of PISTOLEN) { const m = this.werte(k).mag; if (this.mag[k] > m) { this.gibMun('rev', this.mag[k] - m); this.mag[k] = m; } } },
  hatRohr(k) { return !!((k === 'sharps' && this.up.rohr) || (this.umbau[k] || {}).rohr); },
  zier(g) { waffeZier(g, this.farbe[g.art], this.umbau[g.art], this.hatRohr(g.art)); },
  zierAlle() { if (!this.vmW) return; for (const k in this.vmW) { this.zier(this.vmW[k]); this.vmW[k].traverse(q => (q.frustumCulled = false)); } for (const k in this.vmW2) { this.zier(this.vmW2[k]); this.vmW2[k].traverse(q => (q.frustumCulled = false)); } for (const k in this.figuren) for (const w of [this.figuren[k].m.waffe, this.figuren[k].m.waffe2]) if (w) this.zier(w); },
  neu() { Object.assign(this, { umbau: {}, farbe: {}, doppel: false, hp: 100, geld: 15, verband: 2, up: {}, inv: { stoff: 1 }, waffen: { revolver: 1, lightning: 1, ...(OPT.seite === 'indianer' ? { bogen: 1 } : {}) }, mag: { revolver: 6, lightning: 6, gewehr: 12, flinte: 2, sharps: 1, bogen: 1 }, mun: { rev: 36, gew: 0, schrot: 0, sharps: 0, pfeil: OPT.seite === 'indianer' ? 24 : 0 }, waffe: OPT.seite === 'indianer' ? 'bogen' : 'revolver', pferd: null, wurf: 'dynamit', stat: { kills: 0, haeute: 0 } }); this.reset(); },
  /* Gespeicherten Stand übernehmen; was es damals noch nicht gab, bleibt auf dem Anfangswert */
  uebernimm(p) { const w = this.waffen, m = this.mag, n = this.mun; Object.assign(this, p); this.waffen = { ...w, ...p.waffen }; this.mag = { ...m, ...p.mag }; this.mun = { ...n, ...p.mun }; },
  reset() { Object.assign(this, { vy: 0, duck: false, ziel: 0, ladenT: 0, takt: 0, ruhe: 9, wechsel: 0, tempo: 0, hieb: 0, heilT: 0, schussT: 9, kopfRoll: 0, ruckP: 0, wegT: 0, bob: 0 }); this.vel.set(0, 0, 0); if (this.pferd) { this.pferd.reiter = null; this.pferd = null; } this.zierAlle(); },
  bau(scene, vm) {
    this.figuren = {}; this.figur(scene, vm); this.vm = new THREE.Group(); vm.add(this.vm); const T = menschTeile('spieler'), a = k => { const m = new THREE.Mesh(T[k], M.mensch); m.frustumCulled = false; return m; };
    this.arme = [0, 1].map(i => { const o = a('oberarm'), u = a('unterarm'); u.position.y = -0.29; u.scale.x = i ? -1 : 1; o.add(u); o.position.set(i ? -0.2 : 0.22, i ? -0.3 : -0.33, 0.16); _unsichtbar(o); _unsichtbar(u); vm.add(o); return { o, u }; }); this.vmW = {}; for (const k in WAFFEN) { const m = waffenModell(k); m.visible = false; m.traverse(q => (q.frustumCulled = false)); this.vm.add(m); this.vmW[k] = m; } this.vm2 = new THREE.Group(); vm.add(this.vm2); this.vmW2 = {}; for (const k of PISTOLEN) { const m = waffenModell(k); m.visible = false; m.traverse(q => (q.frustumCulled = false)); this.vm2.add(m); this.vmW2[k] = m; }
    const k = new Batch(); k.add(new THREE.BoxGeometry(0.004, 0.032, 0.19), 0xc8ccd0, 0, 0, -0.14).add(new THREE.BoxGeometry(0.018, 0.028, 0.11), 0x4a2a18, 0, 0, 0.01); this.vmMesser = new THREE.Mesh(k.geometry(), M.stahl); vm.add(this.vmMesser);
  },
  /* Cowboy oder Indianer: eigenes Modell, eigene Arme in der Ego-Sicht */
  figur(scene = MAIN.scene, vm = MAIN.vmScene) { const pal = OPT.seite === 'indianer' ? 'falke' : 'spieler'; if (!this.figuren[pal]) { const m = new Mensch(pal, 'revolver'), e = new EgoArme(vm, pal); m.setWaffe = a => { Mensch.prototype.setWaffe.call(m, a); if (m.waffe) this.zier(m.waffe); }; scene.add(m.root); this.figuren[pal] = { m, e }; } for (const k in this.figuren) { const f = this.figuren[k]; f.m.root.visible = false; for (const n of f.e.H.netze) n.visible = k === pal; } const f = this.figuren[pal]; this.modell = f.m; this.egoArme = f.e; if (this.waffe) f.m.setWaffe(this.waffe); },
  fuss() { return this.pos.clone(); },
  augH() { return this.pferd ? 2.5 : this.hoeheA === undefined ? 1.64 : this.hoeheA; },
  auge() { return V3(this.pos.x, this.pos.y + this.augH(), this.pos.z); },
  blick() { const c = Math.cos(this.pitch); return V3(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); },
  gib(k, n) { this.inv[k] = (this.inv[k] || 0) + n; }, maxMun(k) { const w = Object.values(WAFFEN).find(w => w.munition === k); return Math.round(w.max * (this.up.guertel ? 1.5 : 1)); }, gibMun(k, n) { this.mun[k] = Math.min(this.maxMun(k), (this.mun[k] || 0) + n); },
  gibWaffe(k) { this.waffen[k] = 1; const w = WAFFEN[k]; this.mag[k] = w.mag; this.gibMun(w.munition, w.mag * (k === 'sharps' ? 10 : k === 'flinte' ? 7 : k === 'bogen' ? 18 : 3)); this.nimm(k); UI.gross('Neue Waffe', w.name + ' – Taste ' + w.taste); },
  nimm(k, zwei = this.doppel) { if (!this.waffen[k] || (k === this.waffe && zwei === this.doppel && this.wechsel <= 0)) return; if (zwei !== this.doppel) { this.doppel = zwei; this.trommelRest(); } this.waffe = k; this.wechsel = this.up.holster ? 0.28 : 0.45; this.ladenT = 0; this.modell.setWaffe(k); Ton.play('klick'); },
  schaden(d, von) {
    if (this.hp <= 0 || G.modus !== 'spiel' || G.gott) return; if (this.up.pfote && Math.random() < 1 / 7) return; if (this.up.mantel) d *= 0.75; this.hp -= d; this.ruhe = 0; Ton.play('aua'); G.wackel = Math.min(0.5, G.wackel + 0.16); if (von) UI.richtung(Math.atan2(-(von.x - this.pos.x), -(von.z - this.pos.z))); UI.blut(clamp(d / 30, 0.25, 0.9));
    if (this.hp <= 0) { this.hp = 0; G.modus = 'tot'; G.totT = 0; Ton.play('schrei'); if (this.pferd) this.absitzen(); }
  },
  aufsitzen(h) { if (this.duck) this.duck = false; this.pferd = h; h.reiter = 'spieler'; h.ruf = false; h.scheu = 0; this.eigen = h; this.vel.set(0, 0, 0); this.yaw = h.yaw; this.trommelRest(); Ton.play('schritt'); },
  absitzen() { const h = this.pferd; if (!h) return; this.pferd = null; h.reiter = null; this.pos.set(h.pos.x - Math.cos(h.yaw) * 1.1, h.pos.y, h.pos.z + Math.sin(h.yaw) * 1.1); W.schieben(this.pos, 0.35); this.pos.y = W.boden(this.pos.x, this.pos.z, this.pos.y + 0.5); this.vy = 0; },
  schiessen() {
    const w = this.werte(this.waffe); if (this.mag[this.waffe] <= 0) { Ton.play('klick'); this.takt = 0.25; this.nachladen(); return; } this.ladenT = 0; this.mag[this.waffe]--; this.takt = w.takt; this.schussT = 0; if (this.waffe === 'bogen') return this.pfeilAb(w); let erst = null;
    const zwei = this.akimbo(), links = zwei && (this.linkeHand = !this.linkeHand), cam = MAIN.cam, o = cam.position.clone(), d0 = cam.getWorldDirection(V3()), s = w.streu * (this.ziel > 0.6 ? (w.kugeln ? 0.75 : zwei ? 0.4 : 0.12) : 1 + this.tempo * 0.18 + (this.pferd ? 0.9 : 0)) * (this.duck ? 0.75 : 1); let start = o, d = d0;
    if (this.sicht === 'schulter') { const r = treffer(o.clone().addScaledVector(d0, 1.2), d0, w.reichw), p = o.clone().addScaledVector(d0, r.t + 1.2); start = this.auge(); d = p.sub(start).normalize(); if (d.dot(d0) < 0.5) d = d0; }
    const mu = this.sicht === 'schulter' ? this.modell.mund(links) : o.clone().addScaledVector(d0, 0.75).add(V3(zwei ? (links ? -0.16 : 0.16) : 0.16 * (1 - this.ziel), -0.1, 0).applyQuaternion(cam.quaternion)); let g = () => (Math.random() + Math.random() - 1) * 1.6;
    for (let i = 0; i < (w.kugeln || 1); i++) { const q = d.clone().add(V3(g(), g(), g()).multiplyScalar(s)).normalize(), r = schuss(start, q, w, null, mu); if (!erst) erst = { q, r }; } if (w.brand && erst.r.art && erst.r.t < 40) feuerflaeche(start.clone().addScaledVector(erst.q, erst.r.t - 0.1), 0.42);
    FX.muendung(mu, d0, w.kugeln ? 1.6 : w.leise ? 0.35 : 1); Ton.play(w.leise ? 'sehne' : w.sound); laerm(this.pos, w.leise ? 14 : 90);
    this.ruckP += w.ruck * (this.duck ? 0.7 : 1); this.yaw += rand(-0.3, 0.3) * w.ruck; this[links ? 'kick2' : 'kick'] = 1; this.modell[links ? 'kick2' : 'kick'] = 1; G.wackel = Math.max(G.wackel, w.ruck * 1.6); if (w.hebel) setTimeout(() => Ton.play('hebel'), 230);
  },
  /* Pfeil auf 25 m eingeschossen: davor etwas hoch, dahinter fällt er */
  pfeilAb(w) {
    const cam = MAIN.cam, d = cam.getWorldDirection(V3()), o = this.sicht === 'schulter' ? this.auge() : cam.position.clone(), v = lerp(34, 66, clamp(this.ziel, 0, 1)) * (w.flug || 1); if (this.sicht === 'schulter') { const r = treffer(cam.position.clone().addScaledVector(d, 1.2), d, 90), p = cam.position.clone().addScaledVector(d, r.t + 1.2); d.copy(p.sub(o).normalize()); }
    const s = w.streu * (this.ziel > 0.8 ? 0.15 : 3), g = () => (Math.random() - 0.5) * 2 * s; d.add(V3(g(), g() + 0.5 * 7 * Math.min(25, 25) / (v * v), g())).normalize(); pfeil(o.addScaledVector(d, 0.35).add(V3(0, -0.03, 0)), d, v, w.dmg, 'spieler', w.brand); Ton.play('sehne'); laerm(this.pos, 7); this.kick = 0.6; this.modell.kick = 0.4; this.ruckP += w.ruck; if (this.mun.pfeil > 0) { this.ladenT = this.ladenD = w.laden * (this.up.holster ? 0.65 : 1); this.ladeK = 9; }
  },
  nachladen() { const w = this.werte(this.waffe); if (this.ladenT > 0 || this.mag[this.waffe] >= w.mag) return; if (!(this.mun[w.munition] > 0)) { UI.meldung('Keine Munition mehr'); return; } this.ladenT = this.ladenD = w.laden * (this.up.holster ? 0.65 : 1); this.ladeK = 0; },
  messer() {
    this.hieb = 0.5; Ton.play('messer'); const o = this.auge(), d = this.blick(); let best = null, bd = 2.5; for (const g of [...G.gegner, ...G.tiere]) if (!g.tot && !g.pferd) { const v = V3().subVectors(g.pos, this.pos), l = v.length(); v.y = 0; v.normalize(); if (l < bd && v.dot(V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))) > 0.5) { bd = l; best = g; } }
    if (best) setTimeout(() => { const still = best instanceof Gegner && best.zust !== 'kampf'; best.schaden(still && !best.boss ? 999 : 62, d, { leise: true }); FX.blut(best.pos.clone().add(V3(0, 1.1, 0)), d); Ton.play('treffer'); UI.treffer(false, best.tot); if (still && best.tot) UI.meldung('Lautlos ausgeschaltet'); }, 130);
  },
  update(dt) {
    const t = E.t, w = this.werte(this.waffe); this.ruhe += dt; this.schussT += dt; this.takt -= dt; this.wechsel -= dt; this.hieb -= dt; if (this.ruhe > 6 && this.hp > 0) { const z = Math.min(this.maxHp, Math.ceil(this.hp / 25) * 25); this.hp = Math.min(z, this.hp + dt * 6); }
    /* Blick */
    const zoomF = this.fernT ? 0.22 : this.hatRohr(this.waffe) && this.ziel > 0.5 ? (this.waffe === 'sharps' ? 0.2 : 0.3) : lerp(1, 0.92 / w.zoom, clamp(this.ziel, 0, 1)), zielF = this.fernT ? 1 : lerp(1, OPT.visier, clamp(this.ziel, 0, 1)); this.yaw -= E.mx * 0.0021 * OPT.maus * zoomF * zielF; this.pitch = clamp(this.pitch - E.my * 0.0021 * OPT.maus * zoomF * zielF, -1.45, 1.45); const rk = this.ruckP * (1 - Math.exp(-22 * dt)); this.pitch = Math.min(1.45, this.pitch + rk * 0.8); this.ruckP -= rk;
    const vor = TOUCH.vor + (t.KeyW || t.ArrowUp ? 1 : 0) - (t.KeyS || t.ArrowDown ? 1 : 0), seit = TOUCH.seit + (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0), lauf = TOUCH.lauf || t.ShiftLeft || t.ShiftRight; this.fernT = !!(t.KeyB && this.up.fernglas && this.ladenT <= 0); const will = E.rechts && !this.fernT && this.ladenT <= 0 && this.wechsel <= 0 && this.hieb <= 0; this.ziel = damp(this.ziel, will ? 1 : 0, 13, dt);
    let sprint = false;
    if (this.pferd) {
      const h = this.pferd; let v = 0; const S = this.up.sattel ? 1 : 0, gal = lauf && vor > 0 && h.kraft > 0; if (vor > 0) v = gal ? 13 + S * 2.5 : 6.8; else if (vor < 0) v = h.v > 1 ? 0 : -1.4; else v = h.v > 7.5 ? h.v * 0.985 : h.v > 1 ? h.v * 0.9 : 0;
      h.kraft = clamp(h.kraft + (gal ? -(S ? 4 : 7) : 11) * dt, 0, 100); const y0 = h.yaw, l = -seit * lerp(2.1, 1.35, clamp(h.v / 13, 0, 1)); if (E.neu.Space && h.pos.y <= W.boden(h.pos.x, h.pos.z, h.pos.y) + 0.1) { h.vy = 6.4; h.pos.y += 0.06; } h.laufe(dt, v, l); this.yaw += h.yaw - y0; this.pos.copy(h.pos); this.tempo = Math.abs(h.v); this.duck = false; if (E.neu.KeyE && !G.aktion) { this.absitzen(); E.neu.KeyE = false; }
    } else {
      if (E.neu.KeyC) this.duck = !this.duck; sprint = lauf && vor > 0 && !this.duck && !will; const im = W.hoehe(this.pos.x, this.pos.z) < WASSER - 0.35 ? 0.5 : 1, v = (this.duck ? 1.9 : sprint ? 6.4 : will ? 2.3 : 3.7) * im, l = Math.max(1, Math.hypot(vor, seit)), s = Math.sin(this.yaw), c = Math.cos(this.yaw), wx = (-s * vor + c * seit) / l * v, wz = (-c * vor - s * seit) / l * v, k = this.luft ? 1.5 : 11; this.vel.x = damp(this.vel.x, vor || seit ? wx : 0, k, dt); this.vel.z = damp(this.vel.z, vor || seit ? wz : 0, k, dt);
      bewege(this.pos, this.vel.x * dt, this.vel.z * dt, 0.35, 1.7); const g = W.boden(this.pos.x, this.pos.z, this.pos.y); if (E.neu.Space && !this.luft) { this.vy = 5.4; this.luft = true; this.duck = false; } if (this.pos.y > g + 0.35 || this.vy > 0) this.luft = true;
      if (this.luft) { this.vy -= 15 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= g) { if (this.vy < -13) this.schaden((-this.vy - 12) * 8); this.pos.y = g; this.vy = 0; this.luft = false; Ton.play('schritt'); } } else this.pos.y = damp(this.pos.y, g, 20, dt);
      this.tempo = Math.hypot(this.vel.x, this.vel.z); this.wegT += this.tempo * dt; if (this.wegT > (sprint ? 2.1 : 1.5) && !this.luft) { this.wegT = 0; Ton.play('schritt'); if (sprint) laerm(this.pos, 9); if (im < 1) FX.staub(this.pos.clone().setY(WASSER), V3(0, 1, 0), 5, 0xc8d4d0, 0.8); }
    } this.sprint = sprint; this.bob += this.tempo * dt * (this.pferd ? 0.75 : 1.75); this.hoeheA = damp(this.hoeheA || 1.64, this.duck ? 1.02 : 1.64, 11, dt);
    /* Waffen */
    for (const k in WAFFEN) if (E.neu['Digit' + WAFFEN[k].taste]) k === this.waffe && !this.pferd && (this.umbau[k] || {}).akimbo ? this.nimm(k, !this.doppel) : this.nimm(k); if (E.rad) { const L = Object.keys(WAFFEN).filter(k => this.waffen[k]).flatMap(k => (!this.pferd && (this.umbau[k] || {}).akimbo ? [[k, false], [k, true]] : [[k, this.doppel]])), i = Math.max(0, L.findIndex(([k, z]) => k === this.waffe && z === this.doppel)); if (L.length > 1) this.nimm(...L[(i + (E.rad > 0 ? 1 : L.length - 1)) % L.length]); } if (E.neu.KeyR) this.nachladen();
    if (this.ladenT > 0) { this.ladenT -= dt; const n = Math.min(6, w.mag - this.mag[this.waffe]), f = 1 - this.ladenT / this.ladenD; if (f * n > this.ladeK) { this.ladeK++; Ton.play('laden'); } if (this.ladenT <= 0) { const q = Math.min(w.mag - this.mag[this.waffe], this.mun[w.munition]); this.mag[this.waffe] += q; this.mun[w.munition] -= q; Ton.play(w.hebel ? 'hebel' : 'klick'); } }
    if (E.linksNeu && this.takt <= 0 && this.wechsel <= 0 && this.hieb <= 0 && !this.fernT && !G.aktion && !(this.ladenT > 0 && this.mag[this.waffe] <= 0)) this.schiessen();
    if (E.neu.KeyF && this.hieb <= 0 && !this.pferd) this.messer(); if (E.neu.KeyV) { this.sicht = this.sicht === 'ego' ? 'schulter' : 'ego'; }
    if (E.neu.KeyQ && this.heilT <= 0) { if (this.verband > 0 && this.hp < this.maxHp) { this.heilT = this.up.tasche ? 0.6 : 1.2; Ton.play('heil'); } else UI.meldung(this.verband > 0 ? 'Du bist unverletzt' : 'Kein Verband – aus Heilkraut und Stoff herstellen (Tab)'); } if (this.heilT > 0) { this.heilT -= dt; if (this.heilT <= 0) { this.verband--; this.hp = Math.min(this.maxHp, this.hp + 50); } }
    if (E.neu.KeyT) { const L = Object.keys(WURF); this.wurf = L[(L.indexOf(this.wurf) + 1) % L.length]; UI.meldung('Ausgewählt: ' + WURF[this.wurf].name + ' (' + (this.inv[this.wurf] || 0) + ')'); }
    if (E.neu.KeyG) { if (this.inv[this.wurf] > 0) { this.inv[this.wurf]--; this.hieb = 0.45; const o = this.auge(), d = this.sicht === 'schulter' ? MAIN.cam.getWorldDirection(V3()) : this.blick(); werfen(this.wurf, o.addScaledVector(d, 0.5), d); Ton.play('messer'); } else UI.meldung('Kein(e) ' + WURF[this.wurf].name + ' – im Handwerk (Tab) herstellen'); }
    if (E.neu.KeyH && this.eigen && !this.pferd) { Ton.play('pfiff'); const h = this.eigen; if (h.tot || h.weg || h.pos.distanceTo(this.pos) > 160) { const a = this.yaw + Math.PI + rand(-0.5, 0.5); h.pos.set(this.pos.x - Math.sin(a) * 45, 0, this.pos.z - Math.cos(a) * 45); h.pos.y = W.boden(h.pos.x, h.pos.z, 99); W.schieben(h.pos, 0.8); } h.ruf = true; h.scheu = 0; }
    if (this.fernT) for (const g of G.gegner) if (!g.tot && !g.markiert) { const v = V3().subVectors(g.auge(), this.auge()), l = v.length(); if (l < 260 && v.normalize().dot(this.blick()) > 0.9988 && W.sicht(this.auge(), g.auge())) { g.markiert = true; Ton.play('klick'); } }
    this.zeig(dt, vor, seit);
  },
  zeig(dt, vor, seit) {
    const m = this.modell; const z2 = this.akimbo() ? this.waffe : null; if ((m.waffe2 ? m.waffe2.art : null) !== z2) { m.setZweite(z2); if (m.waffe2) this.zier(m.waffe2); } const tp = this.sicht === 'schulter' || this.hp <= 0; m.root.visible = tp; const ak = this.ziel > 0.3 || this.schussT < 1.6, h = this.pferd; m.root.position.copy(this.pos); if (h) m.root.position.y += 0.63 + h.modell.leib.position.y; const dreh = h ? clamp(wrapAngle(this.yaw - h.yaw), -2.3, 2.3) : 0;
    if (h) m.root.rotation.y = h.yaw; else m.root.rotation.y = dampAngle(m.root.rotation.y, this.yaw, 16, dt); const s = Math.sin(this.yaw), c = Math.cos(this.yaw); m.pose(dt, { vor: -(this.vel.x * s + this.vel.z * c), seit: this.vel.x * c - this.vel.z * s, duck: this.duck, aim: ak && this.ladenT <= 0 ? 1 : 0, pitch: this.pitch, sitz: !!h, drehung: ak ? dreh : dreh * 0.3, galopp: h ? h.v / 13 : 0, lade: this.ladenT > 0 ? 1 : 0, tot: this.hp <= 0 });
  },
  kamera(dt) {
    const cam = MAIN.cam, h = this.pferd, e = this.auge(), w = this.werte(this.waffe); G.wackel *= Math.exp(-5 * dt); const wk = G.wackel, b = this.bob, amp = h ? 0.035 + clamp(h.v / 13, 0, 1) * 0.05 : clamp(this.tempo / 6, 0, 1) * 0.035 * (1 - this.ziel * 0.8);
    const scope = this.hatRohr(this.waffe) && this.ziel > 0.75; UI.optik(this.fernT ? 'fern' : scope ? 'rohr' : ''); let fov = 72 + (this.sprint ? 5 : 0) + (h ? clamp((h.v - 7) / 6, 0, 1) * 9 : 0); fov = lerp(fov, 72 / w.zoom, this.ziel); if (scope) fov = this.waffe === 'sharps' ? 11 : 18; if (this.fernT) fov = 13; cam.fov = damp(cam.fov, fov, 15, dt); cam.updateProjectionMatrix();
    cam.rotation.set(this.pitch + rand(-1, 1) * wk * 0.03, this.yaw + rand(-1, 1) * wk * 0.03, (this.hp <= 0 ? 0 : Math.sin(b) * amp * 0.12) + rand(-1, 1) * wk * 0.03, 'YXZ');
    if (this.sicht === 'ego' && this.hp > 0) { if (h) { const f = h.richtung(); e.y += h.modell.leib.position.y; e.addScaledVector(f, 0.08); } cam.position.copy(e); cam.position.y += Math.abs(Math.sin(b)) * amp; cam.position.add(V3(Math.sin(b) * amp * 0.6, 0, 0).applyQuaternion(cam.quaternion)); }
    else { const r = V3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), d = cam.getWorldDirection(V3()).negate(), piv = e.clone().add(V3(0, h ? 0.35 : 0.12, 0)), s = W.strahl(piv, r, 0.8).t; piv.addScaledVector(r, Math.min(s - 0.15, lerp(0.55, 0.62, this.ziel))); let l = lerp(h ? 4.6 : 2.9, h ? 2.4 : 1.35, this.ziel); if (this.hp <= 0) { l = 4.5; d.y = 0.7; d.normalize(); } l = Math.max(0.25, Math.min(l, W.strahl(piv, d, l + 0.3).t - 0.25)); this.tpL = Math.min(l, damp(this.tpL || l, l, 6, dt)); cam.position.copy(piv).addScaledVector(d, this.tpL); cam.position.y = Math.max(cam.position.y, W.hoehe(cam.position.x, cam.position.z) + 0.25); if (this.hp <= 0) cam.lookAt(this.pos.clone().add(V3(0, 0.5, 0))); }
    /* Waffe in der Hand (Ego-Sicht) */
    const zeig = this.sicht === 'ego' && this.hp > 0 && !scope && !this.fernT; MAIN.vmAn = zeig; if (!zeig) return; const zwei = this.akimbo(), z = zwei ? 0 : this.ziel, V = this.vm, lang = !!w.lang, lt = this.ladenT > 0 ? Math.sin(Math.min(1, (1 - this.ladenT / this.ladenD) * 6, (this.ladenT / this.ladenD) * 6) * Math.PI / 2) : 0; this.kick = damp(this.kick || 0, 0, w.kugeln || this.waffe === 'sharps' ? 9 : 13, dt); const k = this.kick, we = clamp(this.wechsel / 0.45, 0, 1), sp = (this.spr = damp(this.spr || 0, this.sprint && this.takt < -0.3 ? 1 : 0, 8, dt)) * (1 - lt), hi = Math.max(0, this.hieb), heil = this.heilT > 0 ? 1 : 0;
    this.swx = damp(this.swx || 0, clamp(E.mx * 0.0009, -0.05, 0.05), 9, dt); this.swy = damp(this.swy || 0, clamp(E.my * 0.0009, -0.05, 0.05), 9, dt); const bogen = this.waffe === 'bogen', visY = -w.visier, B = amp * (1 - z * 0.85);
    V.position.set(lerp(0.17, 0, z) + Math.sin(b) * B * 0.45 - this.swx - sp * 0.05, lerp(lang ? -0.18 : -0.17, visY, z) + Math.abs(Math.cos(b)) * B * 0.45 + this.swy - we * 0.3 - lt * 0.05 - sp * 0.05 - heil * 0.3 - (hi > 0 ? 0.16 : 0), lerp(bogen ? -0.12 : lang ? -0.33 : -0.47, bogen ? -0.16 : lang ? -0.34 : -0.62, z) + k * (lang ? 0.09 : 0.06) + lt * 0.06); V.rotation.set(k * (lang ? 0.09 : 0.32) + lt * (lang ? 0.35 : 0.65) - sp * 0.35 - we * 0.6, (1 - z) * 0.035 + sp * 0.6, (bogen ? lerp(-0.95, -0.72, z) : lt * (lang ? -0.55 : -0.5)) + this.swx * 1.4 * (1 - z)); if (bogen) { V.rotation.x = k * 0.05 - we * 0.4; V.position.x += lerp(-0.1, 0.012, z); this.vmW.bogen.spann(z * (1 - lt) * (1 - clamp(k * 3, 0, 1)), this.mag.bogen > 0 || lt > 0.7); } if (zwei) { V.position.y += this.ziel * 0.035; V.position.x -= this.ziel * 0.03; }  V.updateMatrix();
    const V2 = this.vm2; V2.visible = zwei; for (const q in this.vmW2) this.vmW2[q].visible = q === this.waffe; if (zwei) { const k2 = (this.kick2 = damp(this.kick2 || 0, 0, 13, dt)), weg = (this.weg2 = damp(this.weg2 || 0, hi > 0 || heil ? 1 : 0, 14, dt)); V2.position.set(-0.17 + this.ziel * 0.03 + Math.sin(b) * B * 0.45 - this.swx + sp * 0.05, -0.17 + this.ziel * 0.035 + Math.abs(Math.sin(b)) * B * 0.45 + this.swy - we * 0.3 - lt * 0.05 - sp * 0.05 - weg * 0.45, -0.47 + k2 * 0.06 + lt * 0.06); V2.rotation.set(k2 * 0.32 + lt * 0.65 - sp * 0.35 - we * 0.6, -0.035 - sp * 0.6, lt * 0.5 + this.swx * 1.4); V2.updateMatrix(); }
    for (const q in this.vmW) this.vmW[q].visible = q === this.waffe; const g = this.vmW[this.waffe]; if (g.teil) { if (w.hebel) { const q = clamp(w.takt - this.takt, 0, 1), f = this.takt > 0 ? Math.sin(clamp((q - 0.2) / 0.4, 0, 1) * Math.PI) : 0; g.teil.rotation.x = f * 0.85; g.teil.position.y = -f * 0.015; } else { this.trom = damp(this.trom || 0, (6 - this.mag[this.waffe]) * 1.047 + lt * 5, 14, dt); g.teil.rotation.z = this.trom; if (zwei) this.vmW2[this.waffe].teil.rotation.z = -this.trom; } } if (g.rohr) g.rohr.visible = this.hatRohr(this.waffe);
    const A = this.arme; A[1].o.position.set(lang ? -0.13 : -0.2, lang ? -0.4 : -0.3, lang ? -0.2 : 0.02); A[0].o.position.z = 0.16 - (lang ? 0.03 : 0.17) * z; A[1].o.position.z -= (lang ? 0.08 : 0.12) * z; const EA = this.egoArme; EA.setze(0, A[0].o.position, g.griffR.clone().applyMatrix4(V.matrix), V.quaternion.clone().multiply(lang ? griffDreh.lang : griffDreh.pistole), V3(0.8, -1, 0.3)); let hL = lang ? 'stuetz' : 'frei'; let L = lang ? g.griffL.clone().applyMatrix4(V.matrix) : V3(-0.32, -0.55, -0.1); if (!lang && z > 0.02) L = L.lerp(V3(-0.025, -0.045, 0.02).applyMatrix4(V.matrix), z); if (lt > 0.05 && !bogen && !zwei) L = V3(-0.03 + Math.sin(G.t * 9) * 0.02, -0.03 + Math.cos(G.t * 9) * 0.03, lang ? -0.06 : -0.03).applyMatrix4(V.matrix); this.vmMesser.visible = hi > 0; if (hi > 0) { const f = Math.sin((1 - hi / 0.5) * Math.PI); L = V3(lerp(-0.32, 0.06, f), lerp(-0.25, -0.1, f), -0.26 - f * 0.22); this.vmMesser.position.copy(L).add(V3(0, 0.02, -0.03)); this.vmMesser.rotation.set(0.2, -0.5 * f, 0.4); } if (heil) L = V3(-0.02, -0.2 + Math.sin(G.t * 12) * 0.03, -0.32); if ((lt > 0.05 && !bogen) || hi > 0 || heil) hL = 'frei'; if (zwei && !(hi > 0) && !heil) EA.setze(1, V3(-0.22, -0.33, 0.16), V3(-g.griffR.x, g.griffR.y, g.griffR.z).applyMatrix4(this.vm2.matrix), this.vm2.quaternion.clone().multiply(griffDreh.pistoleL || (griffDreh.pistoleL = spiegelQ(griffDreh.pistole))), V3(-0.8, -1, 0.3)); else EA.setze(1, A[1].o.position, L, V.quaternion.clone().multiply(griffDreh[hL]), V3(-0.8, -1, 0.2)); EA.fertig();
  }
};

/* Beute von Toten: Geld, Munition passend zur Waffe des Toten (sonst zu einer eigenen) und etwas Material */
function beute(liste) {
  const S = {}, gib = (n, k) => { S[k] = (S[k] || 0) + n; }; let geld = 0; for (const T of liste) {
    const n$ = Math.floor(rand(3, 13)) * (T.boss ? 20 : 1); P1.geld += n$; geld += n$; const eigen = Object.keys(WAFFEN).filter(k => P1.waffen[k]), k = eigen.find(q => WAFFEN[q].munition === WAFFEN[T.w].munition) || pick(eigen), a = WAFFEN[k].munition, n = { rev: 9, gew: 9, schrot: 5, sharps: 3, pfeil: 4 }[a]; const vor = P1.mun[a] || 0; P1.gibMun(a, n); if (P1.mun[a] > vor) gib(P1.mun[a] - vor, WAFFEN[k].name + '-Munition');
    for (const [q, c] of [['pulver', 0.38], ['stoff', 0.5], ['metall', 0.45], ['schnaps', 0.3]]) if (Math.random() < c) { P1.gib(q, 1); gib(1, DING[q][0]); }
  } Ton.play('geld'); UI.meldung('+ ' + [geld + ' $', ...Object.entries(S).map(([k, n]) => (n > 1 ? n + '× ' : '') + k)].join(', '));
}

/* ---------- Umgebung benutzen (Taste E) ---------- */
function findeAktion() {
  const p = P1.pos, K = []; const add = (pos, r, text, fn, dauer = 0) => { const d = dist2d(pos.x, pos.z, p.x, p.z); if (d < r && Math.abs(pos.y - p.y) < 3) K.push({ d, text, fn, dauer }); };
  if (P1.pferd || (Auftrag.akt && Auftrag.akt.fest)) return null;
  for (const b of BRETTER) add(b.pos, 2.8, 'Anschlagbrett lesen', () => UI.inventar('brett'));
  for (const t of G.tiere) if (t.tot && !t.leer) add(t.pos, 2.4, t.d.name + ' häuten', () => { t.leer = true; t.tZeit = 0; P1.stat.haeute++; P1.stat[t.art] = (P1.stat[t.art] || 0) + 1; UI.meldung(Object.entries(t.d.beute).map(([k, n]) => { P1.gib(k, n); return '+' + n + ' ' + DING[k][0]; }).join(', ')); }, 1.1);
  for (const g of G.gegner) if (g.tot && !g.leer) add(g.pos, 2.1, 'Durchsuchen', () => { g.leer = true; g.tZeit = Math.max(g.tZeit, TOTZEIT - 60); beute([g.T]); }, 0.35);
  for (const k of KISTEN) add(k.pos, 2.1, 'Beutekiste öffnen', () => { kisteWeg(k); FX.staub(k.pos, V3(0, 1, 0), 6); beute(k.T); }, 0.35);
  for (const h of G.pferde) if (!h.tot && !h.reiter) { const n = K.length; add(h.pos, 2.7, 'Aufsitzen', () => P1.aufsitzen(h)); if (h.geraubt && K.length > n) K[n].d -= 2; } W.kraeuter.forEach((k, i) => { if (k.da) add(k, 1.9, 'Heilkraut pflücken', () => { k.da = false; k.t = 180; W.krautMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); W.krautMesh.instanceMatrix.needsUpdate = true; P1.gib('kraut', 2); UI.meldung('+2 Heilkraut'); Ton.play('haut'); }, 0.4); });
  for (const t of W.truhen) if (!t.offen) add(t.pos, 2.2, 'Truhe öffnen', () => { if (G.gegner.some(g => !g.tot && g.camp === t.id)) { UI.meldung('Erst alle Banditen im Lager ausschalten'); return; } t.offen = true; t.deckel.rotation.x = -1.7; Ton.play('geld'); if (t.id === 'gold') { P1.geld += 150; UI.meldung('Das gestohlene Gold! +150 $'); } else { P1.geld += 45; P1.gib('pulver', 2); P1.gib('metall', 2); P1.gib('stoff', 2); UI.meldung('+45 $, 2 Schwarzpulver, 2 Altmetall, 2 Stoff'); } Mission.speichern(); }, 0.8);
  for (const l of W.laeden) add(V3(l.x, W.hoehe(l.x, l.z), l.z), 4, l.name || 'Laden betreten', () => UI.inventar('laden')); for (const s of W.schmiede) add(V3(s.x, W.hoehe(s.x, s.z), s.z), 3.4, 'Waffenschmied', () => UI.inventar('waffen')); for (const n of G.npcs) if (n.reden) add(n.pos, 3, 'Mit ' + n.name + ' sprechen', n.reden);
  if (!G.gegner.some(g => !g.tot && g.zust === 'kampf')) for (const r of W.rast) add(r, 2.4, 'Am Feuer rasten (6 Stunden, heilt)', () => { UI.blende(() => { W.zeit = (W.zeit + 6) % 24; P1.hp = P1.maxHp; Mission.speichern(); }); });
  K.sort((a, b) => a.d - b.d); return K[0] || null;
}
function aktionUpdate(dt) {
  const a = G.aktion; if (a) { if (!E.t.KeyE || P1.tempo > 2.5) { G.aktion = null; return; } a.t += dt; if (a.t >= a.dauer) { G.aktion = null; a.fn(); } return; }
  G.nah = findeAktion(); if (G.nah && E.neu.KeyE) { E.neu.KeyE = false; if (G.nah.dauer) { G.aktion = { ...G.nah, t: 0 }; Ton.play('haut'); } else G.nah.fn(); }
}
