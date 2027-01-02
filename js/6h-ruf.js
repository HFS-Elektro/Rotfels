'use strict';
/* Ruf im Tal: vier Gruppen merken sich, was der Spieler tut (-100 bis 100). Gut: Missionen, Aufträge, Lager, Gesuchte, Bestellungen.
   Schlecht: Leute beschießen, Wachen töten, der Gegenseite helfen. Folgen: Preise, Grüße, Geschenke, Helfer, zornige Wachen.
   Gilt nur allein in der Geschichte (RUF.gilt). Alles steht als flache Zahlen in P1.stat.ruf: je Gruppe der Wert, dazu uhr = gespielte Stunden,
   g_ = letztes Geschenk, b_ = letzte Bestellung, n_ = Nummer der Bestellung, hp = ab wann es wieder Helfer gibt, hb = bis wann sie bleiben.
   Keine Mission verlangt einen Rang. Wer am Boden liegt, steht später wieder auf: Die Geschichte braucht alle. */

/* Werte zum Ändern */
const RUFTAT = { mission: 4, treff: 6, auftrag: 5, oft: 1, lager: 5, tot: 3, lebend: 9, liefern: 4, schuss: -8, nieder: -22, wache: -6, versehen: -3, versehenNieder: -8, gegen: -6, jeToter: -2, suehne: 20 };
const SUEHNEGELD = 50, ZORNWEIT = 110, AUFSTEHN = 90;
const RANG = [[-100, 'Feind'], [-50, 'Verdächtiger'], [-9, 'Fremder'], [25, 'Bekannter'], [50, 'Freund'], [80, 'Held']];
/* je Rang: Faktor für Preise, Zuschlag beim Ankauf */
const RANGPREIS = [1.5, 1.2, 1, 0.95, 0.9, 0.85], RANGKAUF = [0.7, 0.9, 1, 1, 1.1, 1.1];
const RUFORT = {
  stadt: { name: 'Rotfels', gegen: 'die Leute von Rotfels', info: 'Die Stadt am roten Fels. Händler, Wirt, Schmied und der Sheriff.', farbe: 0xa8341f, wache: 'w_stadt', will: [['metall', 3, 16], ['fleisch', 3, 16], ['hirsch', 2, 34], ['stoff', 3, 18]], helfer: [['buerger', 'gewehr'], ['buerger', 'gewehr']] },
  dorf: { name: 'Dorf am Adlerfels', gegen: 'die Leute vom Adlerfels', info: 'Alter Rabe und sein Volk. Sie wollen Frieden und ihr Land behalten.', farbe: 0xc89a34, wache: 'w_dorf', will: [['kraut', 4, 16], ['hase', 3, 20], ['holz', 3, 16], ['metall', 3, 16]], helfer: [['krieger0', 'gewehr'], ['krieger1', 'gewehr']] },
  siedler: { name: 'Weidenbruch', gegen: 'die Siedler von Weidenbruch', info: 'Drei Familien am Fluss. Sie handeln mit dem Adlerfels und streiten mit Dorns Leuten um das Land.', farbe: 0x4f7a3a, wache: 'w_siedler', will: [['holz', 4, 20], ['kraut', 3, 12], ['stoff', 3, 18], ['hirsch', 2, 34]], helfer: [['buerger', 'gewehr'], ['buerger', 'flinte']] },
  dorn: { name: 'Dornlager', gegen: 'Dorns Leute', info: 'Krieger, die dem Frieden nicht trauen. Einzelne lassen sich überzeugen.', farbe: 0x6a3a6a, wache: 'w_dorn', will: [['fleisch', 4, 20], ['pulver', 2, 20], ['wolf', 2, 40], ['kraut', 4, 16]], helfer: [['krieger2', 'gewehr'], ['krieger0', 'gewehr']] }
};
/* Neue Orte. flach = Halbmesser, der eben ist; r = Halbmesser für Pflanzen und Lagerplätze */
const RUFLAND = [
  { k: 'siedler', name: 'Weidenbruch', x: -100, z: 166, h: 7.6, flach: 19, r: 26, leute: [['buerger', 'Brandt', 2.5, 1.5, 0.4], ['buerger', 'Lindner', -6.5, 5.5, 2.2], ['buerger', 'Pfister', 7.5, -3.8, -0.8]] },
  { k: 'dorn', name: 'Dornlager', x: 296, z: -54, h: 3.8, flach: 15, r: 22, leute: [['krieger2', 'Kalter Wind', 2.2, 2, 0.5], ['krieger0', 'Zwei Wege', -5, 3.4, 1.9], ['krieger1', 'Junger Dachs', 4.6, -4.4, -1]] }
];
const GRUSS = {
  stadt: [['Du hast Nerven, dich hier blicken zu lassen.'], ['Ich behalte deine Hände im Auge.'], ['Neu in der Stadt? Halt dich an die Regeln.', 'Wir kennen uns noch nicht.'], ['Tag. Von dir hört man Gutes.'], ['Schön, dich zu sehen, mein Freund!'], ['Da kommt der Held von Rotfels!']],
  dorf: [['Geh. Hier ist kein Platz für dich.'], ['Deine Spuren bringen Unruhe.'], ['Wer bist du, und was suchst du?', 'Setz dich, wenn du in Frieden kommst.'], ['Dein Name ist am Feuer gefallen. Es war ein gutes Wort.'], ['Unser Feuer ist auch deins, Freund.'], ['Die Kinder erzählen schon Geschichten von dir.']],
  siedler: [['Runter von unserem Land!'], ['Wir wollen keinen Ärger. Du?'], ['Vorsicht mit dem Zaun, den haben wir gestern erst gesetzt.', 'Hier ist alles noch neu. Wir auch.'], ['Ah, du bist es. Komm näher.'], ['Für dich steht immer ein Teller bereit.'], ['Ohne dich gäbe es Weidenbruch nicht mehr.']],
  dorn: [['Noch ein Schritt, und du bereust es.'], ['Wir haben dich gesehen, lange bevor du uns gesehen hast.'], ['Worte kosten nichts. Zeig, was du tust.', 'Viele sagen Frieden. Wenige meinen ihn.'], ['Du hältst dein Wort. Das ist selten.'], ['Setz dich. Hier zielt keiner mehr auf dich.'], ['Wenn du rufst, kommen wir.']]
};
/* Wachen und Gegenseite. Sie sind keine Banditen, deshalb eigene Namen und Kleidung */
Object.assign(GTYP, {
  w_stadt: { hp: 100, w: 'gewehr', dmg: 9, pause: [1.3, 2.4], nah: 20, mag: 8, pal: 'buerger', name: 'Bürger von Rotfels' }, w_dorf: { hp: 100, w: 'gewehr', dmg: 9, pause: [1.3, 2.4], nah: 18, mag: 8, pal: ['krieger0', 'krieger1'], name: 'Krieger vom Adlerfels' },
  w_siedler: { hp: 90, w: 'gewehr', dmg: 8, pause: [1.5, 2.6], nah: 20, mag: 8, pal: 'buerger', name: 'Siedler' }, w_dorn: { hp: 105, w: 'gewehr', dmg: 10, pause: [1.2, 2.2], nah: 18, mag: 8, pal: ['krieger2', 'krieger0'], name: 'Dorns Krieger' }
});

const RUF = {
  t: 0, bei: null, zorn: '', zornT: 0, still: 0, gruss: {},
  gilt: () => G.art === 'story' && !PORTAL.innen && !WELT.fern,
  /* ---------- Gelände und Bauten ---------- */
  form(x, z, h) { for (const S of RUFLAND) { const d = dist2d(x, z, S.x, S.z); if (d < S.flach + 14) h = lerp(S.h, h, smooth(S.flach, S.flach + 14, d)); } return h; },
  /* in den Orten nur vereinzelt Gras */
  gras(x, z) { if (WELT.fern) return 1; for (const S of RUFLAND) { const d = dist2d(x, z, S.x, S.z); if (d < S.flach + 6) return smooth(S.flach - 4, S.flach + 6, d) * 0.95 + 0.05; } return 1; },
  nah(x, z, r) { return RUFLAND.some(S => dist2d(x, z, S.x, S.z) < S.r + r); },
  baue() {
    const [A, B] = RUFLAND; let o = new Ort(A.x, A.z);
    /* Weidenbruch: drei Hütten um einen Platz, Brunnen, Garten, Planwagen */
    o.at(-11, -9, 0).haus('', 8, 6, 3, 0xa8875c, { ohneFront: 1 }); o.at(3, -13, 0).haus('VORRAT', 7, 6, 3.2, 0x8c7250); o.at(14, 4, -Math.PI / 2).haus('', 8, 6, 3, 0x9c7a58, { ohneFront: 1 }); o.at(0, 0, 0);
    o.feuer(0, 4.5); o.wagen(-12, 7); o.kiste(5.8, -6.4, 0.9); o.kiste(6.8, -6.2, 0.7); o.fass(0.2, -6.6); o.balken(-3, 11); o.zaun(-17, 12, -7, 12); o.zaun(-17, 12, -17, 18); o.zaun(-7, 12, -7, 18); o.zaun(-17, 18, -7, 18);
    for (let i = 0; i < 4; i++) { o.box('wood', 8.6, 0.14, 0.7, 0x5a4030, -12, 0.05, 13 + i * 1.3, { vert: false }); for (let k = 0; k < 9; k++) o.geo('cloth', new THREE.ConeGeometry(0.16, 0.42, 6), pick([0x6a8a3a, 0x7a9a44, 0x5a7a34]), -15.8 + k * 0.95, 0.3, 13 + i * 1.3); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; o.geo('rock', steinGeo(i % 4, 1), 0x9a8878, 4.8 + Math.cos(a) * 0.95, 0.4, 7 + Math.sin(a) * 0.95, 0, a, 0, 0.42); } for (const s of [-1, 1]) o.box('wood', 0.14, 2.3, 0.14, 0x7a5c40, 4.8 + s * 1.05, 1.15, 7); o.box('wood', 2.6, 0.12, 1.3, 0x6a4e36, 4.8, 2.35, 7); { const p = o.welt(4.8, 0, 7); W.cyl(p.x, p.z, 1.1, 0.9, p.y, 'stein'); W.cover.push({ x: p.x, z: p.z, r: 1.1 }); }
    o.fertig(); { const p = o.welt(3, 0, -6.5); W.laeden.push(Object.assign(V3(p.x, 0, p.z), { name: 'Bei den Siedlern handeln' })); }
    /* Dornlager: Tipis, Feuer, Felsen */
    o = new Ort(B.x, B.z); const r = seeded(313); for (const [x, z, s, c] of [[-9, -7, 1, 0x6a3a6a], [1, -11, 1.1, 0x3a4a3a], [10, -5, 0.95, 0x7a4a30], [-11, 4, 0.95, 0x3a4a3a]]) tipiBau(o, r, x, z, s, c, 0xa8341f);
    o.feuer(0, 0); for (const [x, z, s] of [[9, 7, 1.3], [-5, 12, 1.4], [13, 2, 1.1]]) { o.geo('rock', steinGeo(Math.abs(x) % 5, 2), pick([0xb07a58, 0xa5664a]), x, 0.2, z, 0, x, 0, s); const p = o.welt(x, 0, z); W.cyl(p.x, p.z, s * 0.85, s * 0.8, p.y, 'stein'); W.cover.push({ x: p.x, z: p.z, r: s * 0.9 }); }
    o.kiste(5.5, 4.6, 0.7); o.fertig(); { const p = o.welt(5.5, 0, 3.4); W.laeden.push(Object.assign(V3(p.x, 0, p.z), { name: 'Mit Dorns Leuten tauschen' })); }
  },
  /* Leute der neuen Orte aufstellen und allen ihre Gruppe geben. npc kommt aus MAIN.init */
  init(npc) { for (const S of RUFLAND) for (const [pal, name, x, z, yaw] of S.leute) npc(pal, name, S.x + x, S.z + z, yaw, null).ort = S.k; for (const n of G.npcs) { if (!n.ort) n.ort = dist2d(n.pos.x, n.pos.z, ORTE.dorf.x, ORTE.dorf.z) < 60 ? 'dorf' : 'stadt'; n.hp = 60; n.tot = false; n.auge = () => V3(n.pos.x, n.pos.y + 1.6, n.pos.z); n.schaden = (d, dir, o) => this.trifft(n, d, dir, o || {}); } },

  /* ---------- Werte ---------- */
  s() { const S = P1.stat; return S.ruf || (S.ruf = this.alt(S)); },
  /* Stände von vor dem Ruf und neue Spiele: aus dem Geschafften nachrechnen, Held wird man so nicht */
  alt(S) {
    const ind = OPT.seite === 'indianer', b = n => STUFE.bits(n); let eigen = 20, fremd = 0; MISSIONEN.forEach((m, i) => { if ((S.mis | 0) & (1 << i)) { eigen += m.treff ? RUFTAT.treff : RUFTAT.mission; if (m.treff) fremd += RUFTAT.treff; } });
    const n = b(S.lag) * RUFTAT.lager + b(S.gefasst) * RUFTAT.tot + Object.values(S.auf || {}).reduce((a, v) => a + Math.min(3, v || 0) * RUFTAT.auftrag / 2, 0), k = v => Math.round(Math.min(79, v)), E_ = k(eigen + n), F_ = k(fremd + n); return { stadt: ind ? F_ : E_, dorf: ind ? E_ : F_, siedler: 0, dorn: 0, uhr: 0 };
  },
  wert(k) { return this.s()[k] || 0; }, rang(k) { const v = this.wert(k); let r = 0; RANG.forEach(([ab], i) => { if (v >= ab) r = i; }); return r; },
  plus(k, n, leise) {
    if (!n || !RUFORT[k]) return; if (k === 'dorf' && n > 0 && P1.up.schmuck3) n *= 1.5; /* Federhaube, 6p-voegel.js */ const S = this.s(), a = this.rang(k), v = S[k] || 0; S[k] = clamp(Math.round(v + n), -100, 100); const d = S[k] - v, b = this.rang(k); if (!d) return; if (!leise) UI.meldung(`Ruf in ${RUFORT[k].name}: ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
    if (b !== a) { UI.meldung(`${RUFORT[k].name}: Du giltst jetzt als ${RANG[b][1]}`); if (b > a) Ton.play('heil'); }
  },
  /* fremder Stand: nur bekannte Felder, nur Zahlen */
  pruefe(o, z) { if (!o || typeof o !== 'object') return undefined; const r = {}; for (const k in RUFORT) { r[k] = Math.round(z(o[k], -100, 100, 0)); for (const f of ['g_', 'b_', 'n_']) if (Object.hasOwn(o, f + k)) r[f + k] = z(o[f + k], 0, 1e6); } for (const f of ['uhr', 'hp', 'hb']) r[f] = z(o[f], 0, 1e6); return r; },

  /* ---------- Gute Taten ---------- */
  eigen: () => (OPT.seite === 'indianer' ? 'dorf' : 'stadt'),
  /* beide vor STUFE.mission und STUFE.lager rufen: Wiederholen bringt nichts */
  mission(nr, m) { this.s(); if ((P1.stat.mis | 0) & (1 << nr)) return; if (m.treff) { this.plus('stadt', RUFTAT.treff); this.plus('dorf', RUFTAT.treff); } else this.plus(this.eigen(), RUFTAT.mission); if (nr === MISSIONEN.length - 1) this.plus('dorn', 15); },
  lager(i) { this.s(); if ((P1.stat.lag | 0) & (1 << i)) return; for (const k of ['stadt', 'dorf']) this.plus(k, RUFTAT.lager); },
  auftrag(a, sieg) { if (!this.gilt() || !sieg) return; const N = NEBEN[a.id]; if (N.portal || N.fort) return; if (N.ruf) return N.ruhm(a); if (a.brett && a.brett.ort) this.plus(a.brett.ort, Auftrag.siege(a.id) > 3 ? RUFTAT.oft : RUFTAT.auftrag); },
  gesucht(D) { if (!this.gilt()) return; if (D.lebend) { const b = BRETTER.slice().sort((p, q) => dist2d(p.x, p.z, P1.pos.x, P1.pos.z) - dist2d(q.x, q.z, P1.pos.x, P1.pos.z))[0]; this.plus(b.ort, RUFTAT.lebend); } else for (const k of ['stadt', 'dorf']) this.plus(k, RUFTAT.tot); },

  /* ---------- Preise ---------- */
  /* Gruppe, bei der man gerade steht */
  hier(r = 60) { let b = null, d = r; for (const n of G.npcs) if (n.ort) { const e = dist2d(n.pos.x, n.pos.z, P1.pos.x, P1.pos.z); if (e < d) { d = e; b = n.ort; } } return b; },
  preis(p) { const k = this.gilt() && this.hier(); return k ? Math.max(1, Math.round(p * RANGPREIS[this.rang(k)])) : p; },
  kauf(p) { const k = this.gilt() && this.hier(); return k ? Math.max(1, Math.round(p * RANGKAUF[this.rang(k)])) : p; },
  ladenText() { const k = this.gilt() && this.hier(); if (!k) return ''; const r = this.rang(k), f = RANGPREIS[r]; return `<div class="breit whinweis"><b>${RUFORT[k].name}</b><span>Du giltst hier als ${RANG[r][1]}. ${f === 1 ? 'Es gelten die üblichen Preise.' : f < 1 ? `Du zahlst ${Math.round((1 - f) * 100)} % weniger.` : `Du zahlst ${Math.round((f - 1) * 100)} % mehr.`}</span></div>`; },

  /* ---------- Schlechte Taten ---------- */
  leute() { return this.gilt() ? G.npcs.filter(n => n.ort) : []; },
  /* sichtbar und zu treffen: Krieger des Dorfs sind fort, solange sie mitkämpfen */
  da(n) { return n.m.root.visible; },
  strahl(o, d, max, z) { for (const n of this.leute()) { if (n.tot || !this.da(n) || n.pos.distanceToSquared(o) > (max + 4) ** 2) continue; const m = n.m, k = m.kopfPos(), h = m.huefte.getWorldPosition(V3()), r = m.rumpf.localToWorld(V3(0, 0.4, 0)), f = V3(n.pos.x, n.pos.y + 0.1, n.pos.z); z(strahlKapsel(o, d, k, k.clone().add(V3(0, 0.05, 0)), 0.155), 'gegner', n, { kopf: true }); z(strahlKapsel(o, d, h, r, 0.25), 'gegner', n); z(strahlKapsel(o, d, f, h, 0.19), 'gegner', n, { bein: true }); } },
  trifft(n, d, dir, o) {
    if (!this.gilt() || n.tot || !this.da(n) || o.wer === 'freund') return; n.hp -= d; Ton.play(n.hp > 0 ? 'treffer' : 'schrei', n.pos); const unten = n.hp <= 0; if (unten) { n.tot = true; n.liegT = 0; n.vorn = dir.dot(V3(-Math.sin(n.m.root.rotation.y), 0, -Math.cos(n.m.root.rotation.y))) > 0; }
    for (const q of this.leute()) if (q.ort === n.ort && q.pos.distanceTo(n.pos) < 60) q.angst = 14;
    /* im Gefecht mit Banditen zählt ein Treffer als Versehen: weniger Verlust, keine Wachen */
    const versehen = G.gegner.some(g => !g.tot && g.zust === 'kampf' && g.gruppe !== 'ruf' && g.pos.distanceTo(n.pos) < 45);
    if (unten) this.plus(n.ort, versehen ? RUFTAT.versehenNieder : RUFTAT.nieder); else if (!(n.schonT > G.t)) this.plus(n.ort, versehen ? RUFTAT.versehen : RUFTAT.schuss); n.schonT = G.t + 1.5;
    if (!versehen) this.wachen(n); if (Mission.aktiv || Mission.pause > 0 || !Auftrag.akt) this.sichern = 2;
  },
  /* Wachen des Ortes kommen und kämpfen, bis man flieht oder fällt */
  wachen(n) {
    if (this.zorn && this.zorn !== n.ort) return; const da = G.gegner.filter(g => g.gruppe === 'ruf' && !g.tot).length; if (da >= 2 || this.still > G.t) return; if (!this.zorn) { UI.gross('Wachen!', 'Flieh, oder kämpf gegen ' + RUFORT[n.ort].gegen); Ton.play('alarm'); } this.zorn = n.ort; this.zornPos = n.pos.clone(); this.still = G.t + 20;
    for (let i = da; i < 3; i++) { const w = Math.atan2(n.pos.z - P1.pos.z, n.pos.x - P1.pos.x) + (i - 1) * 0.5, p = freiePos(n.pos.x + Math.cos(w) * 20, n.pos.z + Math.sin(w) * 20, 6); new Gegner(RUFORT[n.ort].wache, p.x, p.z, { gruppe: 'ruf', jagd: 1 }); }
  },
  wachenWeg() { entferne(g => g.gruppe === 'ruf' && !g.tot); for (const g of G.gegner) if (g.gruppe === 'ruf') g.gez = true; this.zorn = ''; },
  haltung(n) { return n.tot ? { tot: true, vorn: n.vorn } : n.angst > 0 ? { duck: true } : {}; },
  steh(n) { n.tot = false; n.hp = 60; n.angst = 0; const m = n.m; m.fall = 0; m.tr = null; m.leib.rotation.set(0, 0, 0); m.leib.position.set(0, 0, 0); m.kopf.rotation.set(0, 0, 0); },
  neu() { for (const n of G.npcs) if (n.ort) this.steh(n); this.zorn = ''; this.still = 0; this.gruss = {}; this.sichern = 0; this.zeit = null; this.warHp = 1; },

  update(dt) {
    if (!this.gilt()) return; const S = this.s();
    if (this.zeit !== null && this.zeit !== undefined) { const d = (W.zeit - this.zeit + 24) % 24; if (d < 16) S.uhr = (S.uhr || 0) + d; } this.zeit = W.zeit;
    for (const n of G.npcs) if (n.ort) { if (n.angst > 0) n.angst -= dt; if (n.tot && (n.liegT += dt) > (n.reden ? 15 : AUFSTEHN) && (n.pos.distanceTo(P1.pos) > 30 || n.reden || n.liegT > AUFSTEHN * 2)) this.steh(n); else if (!n.tot && n.hp < 60 && !(n.angst > 0)) n.hp = Math.min(60, n.hp + dt * 3); }
    if (this.zorn) {
      for (const g of G.gegner) if (g.gruppe === 'ruf' && g.tot && !g.gez) { g.gez = true; this.plus(this.zorn, RUFTAT.wache); }
      if (P1.hp <= 0) this.zorn = ''; else if (P1.pos.distanceTo(this.zornPos) > ZORNWEIT) { this.wachenWeg(); UI.meldung('Die Wachen geben auf. Wiedergutmachen kannst du es im Gespräch'); } else if (!lebt('ruf')) this.zorn = '';
    }
    if (this.sichern > 0 && (this.sichern -= dt) <= 0 && P1.hp > 0 && !Auftrag.akt) Mission.speichern();
    this.helferUpdate();
    if ((this.t -= dt) > 0) return; this.t = 0.5;
    if (FORT.fahne) { const k = Object.keys(RUFORT).filter(k => this.rang(k) === 5).sort((a, b) => this.wert(b) - this.wert(a))[0]; if (k) FORT.fahne.material.color.set(RUFORT[k].farbe); }
    /* Grüßen im Vorbeigehen, jede Figur höchstens alle vier Minuten, nie mitten im Gespräch oder Kampf */
    if (P1.pferd || UI.dT > 0 || UI.dq.length || G.gegner.some(g => !g.tot && g.zust === 'kampf')) return;
    for (const n of this.leute()) if (!n.tot && !(n.angst > 0) && !n.reden && this.da(n) && n.pos.distanceTo(P1.pos) < 4.5 && !(this.gruss[n.name] > G.t)) { this.gruss[n.name] = G.t + 240; UI.meldung(`${n.name}: „${pick(GRUSS[n.ort][this.rang(n.ort)])}“`); break; }
  },

  /* ---------- Gespräch: Karten im Inventar ---------- */
  person(r = 6) { let b = null, d = r; for (const n of this.leute()) if (!n.tot && this.da(n)) { const e = n.pos.distanceTo(P1.pos); if (e < d) { d = e; b = n; } } return b; },
  aktion(add) { if (!this.gilt() || Auftrag.akt && Auftrag.akt.fest) return; for (const n of this.leute()) if (!n.tot && !n.reden && this.da(n) && !(n.angst > 0)) add(n.pos, 2.6, 'Mit ' + n.name + ' reden', () => { this.gruss[n.name] = G.t + 240; UI.inventar('ruf'); }); },
  bestellung(k) { const S = this.s(), L = RUFORT[k].will; return L[(S['n_' + k] || 0) % L.length]; },
  wartet(f) { const S = this.s(), t = S[f]; return t === undefined ? 0 : Math.max(0, t + 24 - (S.uhr || 0)); },
  sperre() { return this.zorn ? 'Erst müssen sich die Wachen beruhigen' : Auftrag.sperre(); },
  helfer: () => G.freunde.filter(f => f.helfer),
  karten() {
    if (!this.gilt()) return '<div class="breit whinweis">Der Ruf zählt nur in der Geschichte im Tal.</div>'; const S = this.s(), n = this.person(), knopf = (t, d, ok) => `<button data-ruf="${d}" ${ok ? '' : 'disabled'}>${t}</button>`, karte = (h, p, b, ok) => `<div class="karte ${ok ? 'geht' : ''}"><h3>${h}</h3><p>${p}</p>${b}</div>`, std = h => `in ${Math.ceil(h)} ${Math.ceil(h) === 1 ? 'Stunde' : 'Stunden'}`; let t = '';
    if (n) {
      const k = n.ort, O = RUFORT[k], r = this.rang(k), v = this.wert(k); t += `<div class="breit whinweis"><b>${n.name}</b><span>„${GRUSS[k][r][0]}“</span></div>`;
      if (v < 0) t += karte('Wiedergutmachen', `Zahl Sühnegeld an ${O.name}. Das bringt ${RUFTAT.suehne} Punkte, aber höchstens zurück auf 0.`, knopf(SUEHNEGELD + ' $ zahlen', 'suehne', P1.geld >= SUEHNEGELD && !this.zorn), P1.geld >= SUEHNEGELD);
      if (r > 1) { const [d, z, $] = this.bestellung(k), w = this.wartet('b_' + k), hat = P1.inv[d] || 0, ok = !w && hat >= z; t += karte('Bestellung', w ? `Danke, fürs Erste ist alles da. Die nächste gibt es ${std(w)}.` : `Gesucht: ${z}× ${DING[d][1]} ${DING[d][0]} (du hast ${hat}). Dafür gibt es ${$} $ und Ruf.`, knopf('Abgeben', 'liefern', ok), ok); }
      if (r > 3) { const w = this.wartet('g_' + k); t += karte('Geschenk', w ? `Das nächste gibt es ${std(w)}.` : 'Eine Kleinigkeit für einen Freund.', knopf('Annehmen', 'geschenk', !w), !w); }
      if (r > 4) { const w = Math.max(0, (S.hp || 0) - (S.uhr || 0)), L = this.helfer(), ok = !w && !L.length && !this.helferNein(); t += karte('Zwei Helfer', L.length ? 'Deine Helfer sind bei dir.' : w ? `Sie ruhen sich aus. Wieder ${std(w)}.` : 'Sie begleiten dich zu Fuß einen Tag lang. Bei Aufträgen, in Minen und gegen große Gesuchte bleiben sie zurück.', L.length ? knopf('Nach Hause schicken', 'heim', true) : knopf('Mitnehmen', 'helfer', ok), ok); }
      if (r > 1) for (const [id, N] of Object.entries(NEBEN)) if (N.ruf && N.ruf.includes(k)) { const s = this.sperre() || (N.braucht ? N.braucht() : ''), z = Auftrag.siege(id); t += karte(N.name + (z ? ` <small>${z}× geschafft</small>` : ''), N.info() + (s ? ` <small>${s}.</small>` : ''), knopf('Annehmen', 'auf:' + id, !s), !s); }
    }
    t += `<div class="breit whinweis">${n ? 'So stehst du im Tal:' : 'So stehst du im Tal. Sprich mit den Leuten vor Ort: Dort gibt es Bestellungen, Aufträge und mehr.'}</div>`;
    for (const k in RUFORT) { const v = this.wert(k), r = this.rang(k), nx = RANG[r + 1]; t += `<div class="karte"><h3>${RUFORT[k].name} <small>${RANG[r][1]}</small></h3><p>${RUFORT[k].info}</p><div class="rufb"><i style="left:${v < 0 ? 50 + v / 2 : 50}%;width:${Math.abs(v) / 2}%;background:${v < 0 ? '#b3261a' : '#6fae6a'}"></i></div><div class="kosten"><span>Ruf ${v < 0 ? '−' : ''}${Math.abs(v)}${nx ? `, ab ${nx[0] < 0 ? '−' : ''}${Math.abs(nx[0])} ${nx[1]}` : ''}</span></div></div>`; } return t;
  },
  klick(d) {
    const n = this.person(); if (!n || !this.gilt()) return UI.inventar(); const k = n.ort, S = this.s(), r = this.rang(k);
    if (d === 'suehne' && this.wert(k) < 0 && P1.geld >= SUEHNEGELD && !this.zorn) { P1.geld -= SUEHNEGELD; this.plus(k, Math.min(RUFTAT.suehne, -this.wert(k))); Ton.play('geld'); }
    else if (d === 'liefern' && r > 1 && !this.wartet('b_' + k)) { const [w, z, $] = this.bestellung(k); if ((P1.inv[w] || 0) < z) return; P1.inv[w] -= z; P1.geld += $; S['b_' + k] = S.uhr || 0; S['n_' + k] = ((S['n_' + k] || 0) + 1) % 1000; Ton.play('geld'); this.plus(k, RUFTAT.liefern); }
    else if (d === 'geschenk' && r > 3 && !this.wartet('g_' + k)) { S['g_' + k] = S.uhr || 0; const L = [['ein Verband', () => P1.verband++], ['12 Revolverpatronen', () => P1.gibMun('rev', 12)], ['3 Heilkraut', () => P1.gib('kraut', 3)]], [t, tu] = pick(L); tu(); Ton.play('heil'); UI.meldung('Geschenk: ' + t); }
    else if (d === 'helfer' && r > 4 && (S.hp || 0) <= (S.uhr || 0) && !this.helfer().length && !this.helferNein()) { S.hb = (S.uhr || 0) + 24; S.hp = S.hb + 24; MAIN.modus('spiel'); for (const [pal, w] of RUFORT[k].helfer) { const p = freiePos(P1.pos.x, P1.pos.z, 6), f = new Freund(pal, w, p.x, p.z, true); f.helfer = true; } UI.meldung('Zwei Helfer begleiten dich'); return Mission.speichern(); }
    else if (d === 'heim') this.helferWeg('Deine Helfer gehen nach Hause');
    else if (d.startsWith('auf:')) return this.annehmen(d.slice(4), n); else return;
    Mission.speichern(); UI.inventar('ruf');
  },

  /* ---------- Helfer ---------- */
  /* wann sie nicht mitkommen: bei Aufträgen, mit anderen Verbündeten, bei großen Gesuchten */
  helferNein: () => !!Auftrag.akt || G.freunde.some(f => !f.fort && !f.helfer) || G.gegner.some(g => g.steckbrief && !g.tot && g.pos.distanceTo(P1.pos) < 120),
  helferWeg(t) { const L = this.helfer(); if (!L.length) return; for (const f of L) W.scene.remove(f.mensch.root); G.freunde = G.freunde.filter(f => !f.helfer); if (t) UI.meldung(t); },
  helferUpdate() { if (!this.helfer().length) return; const S = this.s(); if ((S.uhr || 0) > (S.hb || 0)) this.helferWeg('Der Tag ist um, deine Helfer gehen nach Hause'); else if (this.zorn) this.helferWeg('Damit wollen deine Helfer nichts zu tun haben'); else if (this.helferNein()) this.helferWeg('Deine Helfer bleiben hier zurück'); },

  /* ---------- Aufträge der Gruppen ---------- */
  annehmen(id, n) { const N = NEBEN[id]; if (!N || !N.ruf || !N.ruf.includes(n.ort) || this.rang(n.ort) < 2 || this.sperre() || (N.braucht && N.braucht())) return; MAIN.modus('spiel'); const a = { id, t: 0, brett: { ort: n.ort, x: n.pos.x, z: n.pos.z, pos: n.pos, name: n.name } }; Auftrag.akt = a; N.start(a); }
};

/* Streit zwischen zwei Gruppen: n Dinge von einem bewachten Platz holen und zum Auftraggeber bringen.
   Wer keinen Wächter tötet, verliert bei der Gegenseite nichts. gegen = Gegenseite, ding = [Einzahl, Mehrzahl, Modell] */
function streit(o) {
  return {
    name: o.name, sieg: o.sieg, einsatz: 0, ruf: [o.von], gegen: o.gegen, lohn: () => o.lohn + Math.min(4, Auftrag.siege(o.id)) * 5,
    info() { return `${o.info} Stirbt dabei jemand, sinkt dein Ruf: ${RUFORT[o.gegen].name}. Belohnung ${this.lohn()} $.`; },
    start(a) {
      const p = (a.pos = lagerPlatz(a.brett)), n = 3 + Math.min(2, Auftrag.siege(o.id)); a.ph = 'holen'; a.lohn = this.lohn(); a.g = new THREE.Group(); a.L = [];
      for (let i = 0; i < o.n; i++) { const w = i / o.n * 6.283 + rand(0.5), q = this.platz(p.x + Math.cos(w) * 5, p.z + Math.sin(w) * 5); const B = new Batch(); o.bau(B); const m = B.mesh(M.wood); m.position.copy(q); m.rotation.y = w; a.g.add(m); a.L.push({ pos: q, m }); } W.scene.add(a.g);
      for (let i = 0; i < n; i++) { const q = freiePos(p.x, p.z, 9); new Gegner(RUFORT[o.gegen].wache, q.x, q.z, { gruppe: 'streit' }); } UI.gross(o.name, 'Am besten, ohne dass jemand stirbt');
    },
    /* freie Stelle, an die man von allen Seiten herankommt */
    platz(x, z) { let q; for (let i = 0; i < 30; i++) { q = freiePos(x, z, 2 + i * 0.2); if (!W.schieben(q.clone(), 1.6)) break; } return q; },
    rest: a => a.L.filter(q => !q.weg),
    aktion(a, add) { if (a.ph === 'holen') for (const q of this.rest(a)) add(q.pos, 2.2, o.ding[0] + ' ' + o.tun, () => { q.weg = true; a.g.remove(q.m); Ton.play('haut'); if (!this.rest(a).length) { a.ph = 'heim'; UI.meldung('Alles beisammen. Zurück zu ' + a.brett.name); } }, 1.2); },
    update(a) { for (const g of G.gegner) if (g.gruppe === 'streit' && g.tot && !g.gefesselt && !g.gez) { g.gez = true; a.tote = (a.tote || 0) + 1; } if (a.ph === 'heim' && dist2d(P1.pos.x, P1.pos.z, a.brett.x, a.brett.z) < 6) Auftrag.ende(true, a.tote ? 'Die Gegenseite wird es nicht vergessen' : 'Niemand kam zu Schaden', a.lohn); },
    ruhm(a) { RUF.plus(o.von, Auftrag.siege(o.id) > 3 ? 3 : 10); if (a.tote) RUF.plus(o.gegen, RUFTAT.gegen + RUFTAT.jeToter * a.tote); },
    text(a) { const n = a.ph === 'holen' && this.rest(a).length; return a.ph === 'heim' ? `Kehr zurück zu ${a.brett.name}` : P1.pos.distanceTo(a.pos) > 45 ? `Such den Platz der Wächter` : `Hol ${o.ding[1]} (noch ${n}). Töte möglichst niemanden`; },
    ziel(a) { if (a.ph === 'heim') return a.brett.pos; if (P1.pos.distanceTo(a.pos) > 45) return a.pos; return this.rest(a).sort((p, q) => p.pos.distanceTo(P1.pos) - q.pos.distanceTo(P1.pos))[0].pos; },
    weg() { entferne(g => g.gruppe === 'streit' && !g.tot); for (const g of G.gegner) if (g.gruppe === 'streit') g.gruppe = 'streit0'; }
  };
}
const _kiste2 = B => { B.box(0.8, 0.6, 0.6, 0xa37848, 0, 0.3, 0); B.box(0.84, 0.08, 0.64, 0x77522f, 0, 0.58, 0); }, _pfahl = B => { B.box(0.12, 1.5, 0.12, 0xb08a5a, 0, 0.7, 0); B.box(0.5, 0.26, 0.05, 0xe8dcc0, 0, 1.25, 0.08); }, _holz = B => { for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(0.1, 0.11, 1.4, 8), i % 2 ? 0x7a5c40 : 0x8a6a48, 0, 0.11 + Math.floor(i / 3) * 0.19, (i % 3) * 0.22 - 0.22, 0, 0, Math.PI / 2); }, _felle = B => { for (let i = 0; i < 4; i++) B.box(0.9 - i * 0.06, 0.11, 0.62, [0x8a5c38, 0xa87850, 0x6a4a30, 0xb08a5c][i], 0, 0.06 + i * 0.11, 0); B.box(0.06, 0.48, 0.66, 0x3a2618, 0, 0.23, 0); };
Object.assign(NEBEN, {
  st_vorrat: streit({ id: 'st_vorrat', von: 'siedler', gegen: 'dorn', name: 'Die Wintervorräte', sieg: 'Vorräte zurückgebracht', n: 3, lohn: 45, ding: ['Vorratskiste', 'die Vorratskisten'], tun: 'nehmen', bau: _kiste2, info: 'Dorns Leute haben drei Kisten mit Vorräten mitgenommen. Sie sagen, das Land sei ihres und damit auch die Ernte.' }),
  st_pfahl: streit({ id: 'st_pfahl', von: 'dorn', gegen: 'siedler', name: 'Die Grenzpfähle', sieg: 'Pfähle gezogen', n: 4, lohn: 45, ding: ['Grenzpfahl', 'die Grenzpfähle'], tun: 'ziehen', bau: _pfahl, info: 'Die Siedler haben Pfähle in ein Jagdgebiet geschlagen, das ihnen nie jemand gegeben hat. Zieh vier davon und bring sie her.' }),
  st_holz: streit({ id: 'st_holz', von: 'stadt', gegen: 'siedler', name: 'Das unbezahlte Holz', sieg: 'Holz zurückgeholt', n: 3, lohn: 50, ding: ['Holzbündel', 'die Holzbündel'], tun: 'nehmen', bau: _holz, info: 'Der Händler sagt, die Siedler hätten drei Bündel Bauholz nie bezahlt. Die Siedler sehen das anders.' }),
  st_felle: streit({ id: 'st_felle', von: 'dorf', gegen: 'dorn', name: 'Die Felle des Dorfs', sieg: 'Felle zurückgebracht', n: 3, lohn: 50, ding: ['Fellbündel', 'die Fellbündel'], tun: 'nehmen', bau: _felle, info: 'Junge Krieger sind im Zorn gegangen und haben drei Bündel Felle mitgenommen. Alter Rabe will keinen Kampf unter Verwandten.' }),
  /* Frieden stiften: Brief von Weidenbruch ins Dornlager und die Antwort zurück, Banditen wollen es verhindern */
  st_frieden: {
    name: 'Worte statt Kugeln', sieg: 'Ein Anfang ist gemacht', einsatz: 0, ruf: ['stadt', 'dorf', 'siedler'], braucht: () => (RUF.rang('siedler') < 3 || RUF.rang('dorn') < 3 ? 'Dafür musst du in Weidenbruch und im Dornlager mindestens Bekannter sein' : ''),
    info() { return 'Bring einen Brief der Siedler ins Dornlager und die Antwort zurück nach Weidenbruch. Harlans alte Banden verdienen am Streit und werden dich abfangen. Hilft deinem Ruf bei beiden. Belohnung 90 $.'; },
    wer: k => G.npcs.find(n => n.ort === k), start(a) { a.ph = 'brief'; UI.gross('Worte statt Kugeln', 'Hol den Brief in Weidenbruch'); },
    naechste: { brief: ['siedler', 'Brief holen', 'hin'], hin: ['dorn', 'Brief übergeben', 'heim'], heim: ['siedler', 'Antwort übergeben', 'aus'] },
    aktion(a, add) { const S = this.naechste[a.ph], n = S && this.wer(S[0]); if (n && !n.tot) add(n.pos, 3.2, S[1], () => { a.ph = S[2]; a.falle = false; a.ab = P1.pos.clone(); Ton.play('klick'); if (a.ph === 'hin') UI.dialog([['Brandt', 'Schreiben kann ich besser als reden. Sag ihnen, wir teilen das Wasser.']]); if (a.ph === 'heim') UI.dialog([['Kalter Wind', 'Teilen. Das Wort habe ich lange nicht gehört. Bring ihm unsere Antwort.']]); if (a.ph === 'aus') Auftrag.ende(true, 'Weidenbruch und Dornlager reden miteinander', 90); }); },
    update(a) { const S = this.naechste[a.ph]; if (!a.ab || a.falle || !S) return; const n = this.wer(S[0]); if (P1.pos.distanceTo(a.ab) > 110 && P1.pos.distanceTo(n.pos) > 110) { a.falle = true; const w = Math.atan2(n.pos.z - P1.pos.z, n.pos.x - P1.pos.x); trupp(['r:revolver', 'r:gewehr', 'revolver', 'revolver'].slice(0, a.ph === 'hin' ? 3 : 4), P1.pos.x + Math.cos(w) * 70, P1.pos.z + Math.sin(w) * 70, { jagd: 1, gruppe: 'streit' }); UI.meldung('Banditen! Sie wollen den Brief'); } },
    ruhm(a) { const o = Auftrag.siege('st_frieden') > 3, z = o ? 2 : 10; RUF.plus('siedler', z); RUF.plus('dorn', z); if (a.brett.ort !== 'siedler') RUF.plus(a.brett.ort, o ? 1 : 5); },
    text(a) { return { brief: 'Hol den Brief bei Brandt in Weidenbruch', hin: 'Bring den Brief zu Kalter Wind im Dornlager', heim: 'Bring die Antwort zurück zu Brandt' }[a.ph] || ''; }, ziel(a) { const S = this.naechste[a.ph]; return S ? this.wer(S[0]).pos : null; },
    weg() { entferne(g => g.gruppe === 'streit' && !g.tot); }
  }
});
