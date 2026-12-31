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
  leise: { art: 'Sinne', name: 'Leiser Schritt', text: 'Geduckt bist du schneller und Gegner bemerken dich ein Drittel schlechter.', preis: 1 },
  spuren: { art: 'Sinne', name: 'Fährtenleser', text: 'Geduckt markierst du alle Gegner im Umkreis von 30 Metern.', preis: 1 },
  lupe: { art: 'Sinne', name: 'Klarer Blick', text: 'Nach jedem Griff läuft die Zeit 3 Sekunden lang langsamer.', preis: 2 },
  ruhig: { art: 'Überleben', name: 'Ruhige Hand', text: 'Alle Waffen treffen 30 % genauer.', preis: 1 },
  zaeh: { art: 'Überleben', name: 'Zähe Haut', text: 'Du steckst 15 % weniger Schaden ein.', preis: 2 },
  wund: { art: 'Überleben', name: 'Wundkunde', text: 'Ein Verband heilt 80 statt 50 Gesundheit.', preis: 1 },
  lunge: { art: 'Überleben', name: 'Perlentaucher', text: 'Deine Luft reicht 50 statt 30 Sekunden, und du schwimmst schneller.', preis: 1 }
};

const Griff = {
  kette: 0, zahl: 0,
  TEXT: { griff: 'Lautlos ausschalten', hinten: 'Von hinten packen', sturz: 'Von oben zuschlagen', matt: 'Schachmatt: nächster Griff', reiter: 'Aus dem Sattel reißen', baer: 'Niederringen', tiefe: 'Aus dem Wasser packen' },
  /* Wer ist gerade greifbar? Liefert { g, art } oder null */
  ziel() {
    const p = P1, K = p.koennen; if (NETZ.drin || p.hp <= 0 || p.pferd || p.boot || p.kutsche || p.griff || p.hieb > 0 || (Auftrag.akt && Auftrag.akt.fest)) return null; const s = Math.sin(p.yaw), c = Math.cos(p.yaw); let best = null, bd = 9; const nass = K.tiefe && SEE.nass(p);
    for (const g of G.gegner) {
      if (g.tot || g.boss) continue; const dx = g.pos.x - p.pos.x, dz = g.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 5.5 || d >= bd) continue; const dy = p.pos.y - g.pos.y, ahnt = g.zust === 'kampf'; if (d > 0.7 && (-s * dx - c * dz) / d < 0.5) continue; let art = null;
      if (nass && !ahnt && !g.pferd && d < 4 && Math.abs(dy) < 2.9) art = 'tiefe';
      else if (g.pferd) { if (K.reiter && d < 2.7 && Math.abs(dy) < 1.6) art = 'reiter'; }
      else if (dy > 1.6) { if (K.sturz && !ahnt && dy < 9 && d < 4.5) art = 'sturz'; }
      else if (Math.abs(dy) < 1.3) { if (this.kette > 0 && K.matt) art = 'matt'; else if (d < 2.6) art = !ahnt ? 'griff' : g.wirr > 0 || g.ruecken(p) ? 'hinten' : K.baer && g.hp < g.maxHp * 0.5 ? 'baer' : null; }
      if (art && W.sicht(p.auge(), g.auge())) { best = { g, art }; bd = d; }
    } return best;
  },
  aktion() { const z = this.ziel(); return z && { d: 0, text: this.TEXT[z.art], dauer: 0, fn: () => this.los(z) }; },
  los({ g, art }) {
    if (art !== 'matt') this.zahl = 0; this.zahl++; this.kette = 0; if (g.pferd) { const y = g.pos.y; g.absteigen(); g.pos.y = Math.max(g.pos.y, y - 1); }
    const v = V3().subVectors(P1.pos, g.pos), n = V3(v.x, 0, v.z); if (n.lengthSq() < 0.01) n.set(Math.sin(P1.yaw), 0, Math.cos(P1.yaw)); n.normalize();
    P1.griff = { g, art, t: 0, dauer: art === 'matt' ? 0.75 : art === 'sturz' || art === 'tiefe' ? 0.95 : 0.9, von: v, nach: n.multiplyScalar(0.72), still: g.zust !== 'kampf' }; g.imGriff = true; P1.ladenT = 0; P1.heilT = 0; P1.vel.set(0, 0, 0); P1.duck = false; if (P1.schwimmt || art === 'tiefe') SEE.platsch(P1.pos, 0.8); P1.schwimmt = false; Ton.play('schritt');
  },
  /* ersetzt während des Griffs die Bewegung des Spielers; alles relativ zum Gegner, damit es auch auf dem Zug passt */
  schritt(dt) {
    const p = P1, a = p.griff, g = a.g, f0 = a.t / a.dauer; a.t += dt; const f = a.t / a.dauer, e = smooth(0, a.art === 'sturz' ? 0.5 : 0.4, f); p.hieb = Math.max(0, p.hieb - dt); p.tempo = 0; p.sprint = false; p.vel.set(0, 0, 0); p.vy = 0; p.luft = false; p.ruhe = 0; p.takt = Math.max(p.takt, 0.15); p.ziel = damp(p.ziel, 0, 13, dt); p.hoeheA = damp(p.hoeheA || 1.64, 1.56, 11, dt);
    p.pos.set(g.pos.x + lerp(a.von.x, a.nach.x, e), g.pos.y + lerp(a.von.y, 0, e) + (a.art === 'sturz' ? Math.sin(Math.min(1, f * 2) * Math.PI) * 0.5 : 0), g.pos.z + lerp(a.von.z, a.nach.z, e)); p.yaw = dampAngle(p.yaw, Math.atan2(a.nach.x, a.nach.z), 14, dt); p.pitch = damp(p.pitch, -0.12, 10, dt);
    if (f0 < 0.3 && f >= 0.3) { p.hieb = 0.5; Ton.play('messer'); }
    if (f0 < 0.62 && f >= 0.62 && !g.tot) { const d = V3().copy(a.nach).negate().normalize(); FX.blut(g.pos.clone().add(V3(0, g.leben ? (g.leben.art === 'schlaf' ? 0.35 : 0.9) : 1.25, 0)), d); Ton.play('treffer'); g.schaden(99999, d, { leise: true }); UI.treffer(false, true); if (p.koennen.beute && !g.leer) { g.leer = true; beute([g.T]); } }
    if (f >= 1) this.ende();
  },
  ende() {
    const a = P1.griff; P1.griff = null; if (!a) return; a.g.imGriff = false; P1.hieb = 0; P1.pos.y = W.boden(P1.pos.x, P1.pos.z, P1.pos.y); W.schieben(P1.pos, 0.35); if (a.still) UI.meldung(this.zahl > 1 ? `Schachmatt, ${this.zahl} hintereinander` : 'Lautlos ausgeschaltet');
    if (P1.koennen.matt && this.zahl < 3) this.kette = 2; if (P1.koennen.lupe) G.lupe = 3;
  },
  /* läuft immer mit: Zeitfenster für den nächsten Griff, Markieren beim Schleichen */
  update(dt) {
    this.kette = Math.max(0, this.kette - dt); if ((this.mt = (this.mt || 0) - dt) > 0) return; this.mt = 0.4;
    if (P1.duck && P1.koennen.spuren) for (const g of G.gegner) if (!g.tot && !g.markiert && g.pos.distanceTo(P1.pos) < 30) { g.markiert = true; Ton.play('klick'); }
  },
  /* Karten im Inventarfenster */
  karten() {
    let art = ''; return STUFE.karte() + `<div class="breit whinweis"><b>${P1.punkte} ${P1.punkte === 1 ? 'Punkt' : 'Punkte'} frei</b><span>${NETZ.tal ? 'Punkte gibt es für befreite Lager.' : NETZ.schiff ? 'Punkte gibt es für jeden gewonnenen Kampf an Bord.' : NETZ.stadt ? 'Einen Punkt gibt es für jede zweite besiegte Bande.' : NETZ.gegen ? 'Einen Punkt gibt es, wenn du fünfmal jemanden erwischt hast' + (NETZ.wellen ? ', und nach jeder zweiten Welle.' : '.') : NETZ.drin ? 'Punkte gibt es nach jeder zweiten Welle.' : `Punkte gibt es für Missionen, befreite Lager und Nebenaufträge. Ahnungslose Gegner kannst du von Anfang an lautlos ausschalten: nah heran und ${TOUCH.an ? 'den Hinweis im Bild antippen' : 'E drücken'}. Auch im Kampf klappt es von hinten und bei jedem, den dein Begleiter gerade ablenkt. Wer dich entdeckt, ruft erst nach einem Augenblick Hilfe (gelbes Ausrufezeichen): Schalte ihn vorher leise aus, dann merken die anderen nichts.`}</span></div>` +
      Object.entries(KOENNEN).filter(([id, k]) => !NETZ.drin || (k.art !== 'Griffe' && id !== 'lupe')).map(([id, k]) => { const hat = P1.koennen[id], ok = !hat && P1.punkte >= k.preis, t = k.art !== art ? `<h3 class="breit">${(art = k.art)}</h3>` : ''; return t + `<div class="karte ${hat ? 'hat' : ok ? 'geht' : ''}"><h3>${k.name}</h3><p>${k.text}</p><div class="kosten"><span class="${hat || ok ? 'da' : 'fehlt'}">${k.preis} ${k.preis === 1 ? 'Punkt' : 'Punkte'}</span></div><button data-lern="${id}" ${ok ? '' : 'disabled'}>${hat ? 'Gelernt' : 'Lernen'}</button></div>`; }).join('');
  },
  lerne(id) { const k = Object.hasOwn(KOENNEN, id) && KOENNEN[id]; if (!k || P1.koennen[id] || P1.punkte < k.preis) return; P1.punkte -= k.preis; P1.koennen[id] = 1; Ton.play('erfolg'); Mission.speichern(Mission.pause > 0); }
};
