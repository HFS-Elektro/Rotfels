'use strict';
/* Handysteuerung: links Steuerrad zum Laufen, rechts Steuerrad zum Schauen und Zielen (oder wischen), Knöpfe für alles andere */
const TOUCH = {
  an: matchMedia('(pointer: coarse)').matches || location.hash.slice(1).split(',').includes('touch'), f: new Map(), vor: 0, seit: 0, lauf: false, feuer: false, zielT: 0, halt: 0,
  /* Name, Beschriftung, Mitte von rechts (negativ: von links), Mitte von unten (negativ: von oben), Größe, Zeichen; Einheit --k */
  B: [
    ['feuer2', 'Schießen mit links', -15, -14, 23, '<path d="M9 21h6v-9c0-4-1.5-7-3-9-1.5 2-3 5-3 9zM9 17h6"/>'], ['feuer', 'Schießen', 20, 25, 25, '<path d="M9 21h6v-9c0-4-1.5-7-3-9-1.5 2-3 5-3 9zM9 17h6"/>'], ['ziel', 'Zielen', 45, 20, 18, '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
    ['laden', 'Nachladen', 37, 42, 14.5, '<path d="M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5"/>'], ['sprung', 'Springen', 19, 50, 14.5, '<path d="M5 13l7-7 7 7M5 19l7-7 7 7"/>'], ['duck', 'Ducken', 62, 12, 14.5, '<path d="M5 5l7 7 7-7M5 12l7 7 7-7"/>'], ['messer', 'Messer', 55, 34, 13.5, '<path d="M4 20l5-5M8 13l3 3 9-12c-6 1-9 4-12 9z"/>'], ['fern', 'Fernglas halten', 79, 12, 13.5, '<circle cx="7" cy="15" r="4"/><circle cx="17" cy="15" r="4"/><path d="M5 11l2-6h2v6M19 11l-2-6h-2v6"/>'],
    ['heil', 'Verband anlegen', -36, -50, 14, '<path d="M12 4v16M4 12h16"/>'], ['wurf', 'Werfen, lang drücken wechselt', -36, -34, 14, '<path d="M8 21V9h8v12zM12 9V6c0-2 3-1 4-4"/>'], ['pferd', 'Pferd rufen oder absitzen', -52, -42, 14, '<path d="M7 20c-3-6-3-16 5-16s8 10 5 16M5 20h4M15 20h4"/>'],
    ['tier', 'Begleiter schicken', -52, -58, 14, '<path d="M12 12c-3 0-6 4-5 6.5 1 2 3 .5 5 .5s4 1.5 5-.5c1-2.5-2-6.5-5-6.5z"/><circle cx="5" cy="10.5" r="1.6"/><circle cx="9.5" cy="6.5" r="1.7"/><circle cx="14.5" cy="6.5" r="1.7"/><circle cx="19" cy="10.5" r="1.6"/>'],
    ['drohne', 'Drohne starten und zurückholen', -68, -50, 14, '<circle cx="6" cy="6" r="3.4"/><circle cx="18" cy="6" r="3.4"/><circle cx="6" cy="18" r="3.4"/><circle cx="18" cy="18" r="3.4"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>'],
    ['pause', 'Pause', 9, -8, 12, '<path d="M8 5v14M16 5v14"/>'], ['karte', 'Karte', 23, -8, 12, '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'], ['beutel', 'Handwerk und Beute', 37, -8, 12, '<path d="M5 9h14l1 11H4zM8 9c0-6 8-6 8 0"/>'], ['sicht', 'Sicht wechseln', 51, -8, 12, '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>'] ],
  /* Plätze der rechten Knöpfe, wenn das zweite Steuerrad an ist: im Bogen darum herum, mit Abstand zum Daumen */
  RAD: { feuer: [55, 16, 21], ziel: [47, 38, 17], laden: [29, 48, 13.5], sprung: [10, 46, 13.5], messer: [71, 24, 12.5], duck: [73, 10, 13], fern: [89, 10, 13] },
  /* Was außer den runden Knöpfen verschiebbar ist: [Beschriftung, x, y, Größe]; bei „aktion“ zählt x ab der Mitte */
  X: { rad: ['Zielrad', 25, 22, 30], status: ['Karte, Leben', -15, -44, 24], auftrag: ['Auftrag', -51, -12, 41], waffe: ['Waffe', 20, -24.5, 36], trupp: ['Mitspieler', 53, -29, 27], aktion: ['Aufsitzen, öffnen …', 0, 37, 44], welle: ['Welle starten', 0, -27, 38] },
  /* Kopien heißen wie ihr Knopf mit angehängtem ~Nummer. OPT.lage[k] ist [x, y, Größe] oder 0 = gelöscht (nur solange ein gleicher Knopf übrig ist) */
  art: k => k.split('~')[0], gruppe(k) { const a = this.art(k); return a === 'feuer2' ? 'feuer' : a; }, mittig(k) { return ['aktion', 'welle'].includes(this.art(k)); },
  doppelbar(k) { const a = this.art(k); return ['aktion', 'waffe', 'welle'].includes(a) || this.B.some(b => b[0] === a); },
  kopien(L = OPT.lage) { return Object.keys(L || {}).filter(k => k.includes('~') && Array.isArray(L[k]) && this.doppelbar(k)); },
  bild(k) { const a = this.art(k); return a === 'waffe' ? '<path d="M3 8h15v4h-7l-1 2H8l-2 5H3l2-7H3zM18 9h3"/>' : (this.B.find(b => b[0] === a) || [])[5]; },
  /* Breite und Höhe eines Teils */
  mass(k, g) { if (k.startsWith('waffe~')) return [g, g]; k = this.art(k); return k === 'welle' ? [g, 11] : k === 'status' ? [g, g + 9] : k === 'auftrag' ? [g, 16] : k === 'waffe' ? [g, 19] : k === 'trupp' ? [g, 27] : k === 'aktion' ? [g, 12] : [g, g]; },
  grund(k) { if (k.startsWith('waffe~')) return [30, -40, 15]; k = this.art(k); return k === 'laufen' ? [-25, 22, 28] : this.X[k] ? this.X[k].slice(1) : (OPT.rad && this.RAD[k]) || this.B.find(b => b[0] === k).slice(2, 5); },
  ort(k) { return (OPT.lage && OPT.lage[k]) || this.grund(k); },
  setz(e, k, [x, y, g], fest) {
    const [b, h] = this.mass(k, g), s = e.style, c = v => `calc(var(--k)*${v})`; s.left = s.right = s.top = s.bottom = 'auto';
    if (this.mittig(k)) s.left = `calc(50% + var(--k)*${x})`; else if (x < 0) s.left = c(-x - b / 2); else s.right = c(x - b / 2); if (y < 0) s.top = c(-y - h / 2); else s.bottom = c(y - h / 2);
    if (fest || !(this.mittig(k) || k === 'auftrag')) s.width = c(b); if (fest || !(this.mittig(k) || ['auftrag', 'status', 'trupp'].includes(k))) s.height = c(h);
  },
  platz() {
    for (const k in this.e) if (k.includes('~')) { this.e[k].remove(); delete this.e[k]; }
    for (const k of this.kopien()) { const b = document.createElement('button'), s = this.bild(k); b.dataset.t = k; b.setAttribute('aria-label', this.e[this.art(k)].getAttribute('aria-label') || ''); if (s) b.innerHTML = `<svg viewBox="0 0 24 24">${s}</svg><b></b>`; this.lage.append(b); this.e[k] = b; }
    this.n = {}; for (const k in this.e) { (this.n[this.art(k)] = this.n[this.art(k)] || []).push(this.e[k]); this.e[k].classList.toggle('fehlt', !!OPT.lage && OPT.lage[k] === 0); this.setz(this.e[k], k, this.ort(k)); } this.setz(this.k2, 'rad', this.ort('rad')); this.k2.style.display = OPT.rad ? '' : 'none';
    for (const [k, id] of [['status', 'status'], ['auftrag', 'auftragbox'], ['waffe', 'waffe'], ['trupp', 'trupp']]) { if (this.an) this.setz($(id), k, this.ort(k)); else $(id).style.cssText = ''; } this.los();
  },
  /* Tastenhinweise fürs Handy umschreiben */
  t(s) {
    if (!this.an) return s;
    for (const [a, b] of [[/Handwerk \(Tab\)/g, 'Handwerk (Knopf mit der Tasche)'], [/ \(Tab\)/g, ' (Knopf mit der Tasche)'], [/ \((E|C|F)\)/g, ''], [/ \(Y\)/g, ' (Knopf mit der Pfote)'], ['Ganz nah: E halten zum Füttern.', 'Ganz nah: Hinweis im Bild halten zum Füttern.'], ['Mit H pfeifst du es herbei.', 'Der Hufeisen-Knopf pfeift es herbei.'], ['Umschalt: Galopp', 'Knüppel ganz nach vorn: Galopp'], ['G wirft Dynamit', 'Knopf mit der Dynamitstange'], ['Rechte Maustaste zielt, E häutet', 'Der Kreis mit dem Kreuz zielt, zum Häuten den Hinweis im Bild halten'], [/Rechte Maustaste spannt den Bogen, links l\S+ los/, 'Der Kreis mit dem Kreuz spannt den Bogen, der große Knopf lässt los'], ['rechte Maustaste', 'Zielen'], [' (Taste Q)', ''], ['Taste B halten', 'Fernglas-Knopf halten'], [/ – Taste \d/, ''], [' Wechsel mit der Waffentaste.', ' Wechsel über die Waffenanzeige.'], [' – N startet sofort', '']]) s = s.replace(a, b);
    return s;
  },
  init() {
    const L = (this.lage = document.createElement('div')); L.id = 'touch'; L.innerHTML = '<div id="t-knueppel"><i></i></div><div id="t-rad"><i></i></div>' + this.B.map(([k, n, , , , s]) => `<button data-t="${k}" aria-label="${n}"><svg viewBox="0 0 24 24">${s}</svg><b></b></button>`).join('') + '<button data-t="waffe" aria-label="Waffe wechseln"></button><button data-t="aktion" id="t-aktion"></button><button data-t="welle" id="t-welle">Welle jetzt starten</button>';
    $('spielhud').after(L); this.k = $('t-knueppel'); this.k2 = $('t-rad'); this.e = {}; for (const b of L.querySelectorAll('[data-t]')) this.e[b.dataset.t] = b;
    L.addEventListener('pointerdown', e => this.runter(e)); L.addEventListener('pointermove', e => this.zieh(e)); for (const n of ['pointerup', 'pointercancel']) L.addEventListener(n, e => this.hoch(e));
    for (const n of ['touchstart', 'touchmove']) L.addEventListener(n, e => e.preventDefault(), { passive: false });
    addEventListener('touchstart', () => { if (!this.an) this.schalte(true); }, { passive: true, capture: true }); addEventListener('keydown', e => { if (this.an && /^Key[WASD]$/.test(e.code) && !(e.target.classList && e.target.classList.contains('feld'))) this.schalte(false); });
    const pause = () => { if (this.an && G.modus === 'spiel' && !TEST) MAIN.modus('pause'); }; document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); }); matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches) pause(); });
    this.knopf(); this.schalte(this.an); LAYOUT.init();
  },
  schalte(an) { this.an = an; document.body.classList.toggle('touch', an); $('zu').textContent = an ? 'Schließen' : 'Schließen (Tab)'; $('b-karteZu').textContent = an ? 'Schließen' : 'Schließen (M)'; $('l-maus').textContent = an ? 'Tempo beim Umsehen' : 'Mausempfindlichkeit'; this.platz(); if (MAIN.r) MAIN.option(); },
  /* Vollbild im Querformat; was der Browser nicht kann, wird übergangen */
  voll() { if (OPT.voll) this.rein(); try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* unwichtig */ } },
  rein() { try { const d = document.documentElement, p = !document.fullscreenElement && d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve(); p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* ohne Vollbild weiter */ } },
  /* Knopf im Menü und in der Pause; am Handy merkt sich das Spiel die Wahl */
  knopf() {
    const L = document.querySelectorAll('.b-voll'), geht = !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false, zeig = () => { for (const b of L) b.textContent = document.fullscreenElement ? 'Vollbild aus' : 'Vollbild'; };
    for (const b of L) b.addEventListener('click', () => { if (!geht) return alsApp(b); const an = !document.fullscreenElement; OPT.voll = an; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); an ? this.rein() : document.exitFullscreen().catch(() => {}); });
    const alsApp = b => { b.textContent = 'Teilen, dann „Zum Home-Bildschirm“'; setTimeout(zeig, 5000); }; document.addEventListener('fullscreenchange', zeig); zeig();
  },
  /* Laufknüppel in Ruhe: an seinem Platz; beim Laufen sitzt er unter dem Daumen */
  ruh() { const [x, y, g] = this.ort('laufen'), s = this.k.style, c = v => `calc(var(--k)*${v})`; this.k.className = ''; this.k.firstChild.style.transform = ''; s.width = s.height = c(g); s.margin = `${c(-g / 2)} 0 0 ${c(-g / 2)}`; s.left = x < 0 ? c(-x) : `calc(100% - var(--k)*${x})`; s.top = y < 0 ? c(-y) : `calc(100% - var(--k)*${y})`; },
  /* Feuerknöpfe auf der Seite des Laufknüppels drücken nur ab, auf der anderen zielt der Daumen beim Ziehen weiter */
  zielt(id) { return this.gruppe(id) === 'feuer' && this.ort(id)[0] < 0 !== this.ort('laufen')[0] < 0; },
  los() { this.f.clear(); this.vor = this.seit = 0; this.lauf = this.feuer = false; if (this.k) this.ruh(); if (this.k2) this.radLos(); },
  radLos() { this.k2.className = ''; this.k2.firstChild.style.transform = ''; },
  taste(c) { E.neu[c] = true; },
  runter(e) {
    if (G.modus === 'tot' && NETZ.heimTipp(e.clientX, e.clientY)) return e.preventDefault();
    const b = e.target.closest('[data-t]'), id = b && b.dataset.t; if (G.modus !== 'spiel' && !(G.modus === 'tot' && NETZ.drin && id && this.art(id) === 'pause')) return; e.preventDefault(); const k0 = id && this.art(id), k = k0 === 'feuer2' ? 'feuer' : k0, p = { k, el: b, zielt: !!id && this.zielt(id), x: e.clientX, y: e.clientY, t: performance.now() }; try { this.lage.setPointerCapture(e.pointerId); } catch (_) { /* künstliches Ereignis */ }
    if (!b) { const q = this.k2.getBoundingClientRect(), weit = r => Math.hypot(p.x - r.left - r.width / 2, p.y - r.top - r.height / 2) / (r.width || 1), kn = weit(this.k.getBoundingClientRect()), lx = this.ort('laufen'), da = kn < 0.56, amRad = OPT.rad && q.width && weit(q) < 0.64 && !(da && kn < weit(q)), links = !amRad && (da || (lx[0] < 0 ? e.clientX < innerWidth * 0.42 : e.clientX > innerWidth * 0.58)); if (links && ![...this.f.values()].some(q => q.k === 'knueppel')) { p.k = 'knueppel'; p.r = Math.min(innerHeight * 0.14, 70) * lx[2] / 28; const R = this.lage.getBoundingClientRect(); this.k.className = 'an'; this.k.style.left = p.x - R.left + 'px'; this.k.style.top = p.y - R.top + 'px'; } else { if (amRad && ![...this.f.values()].some(z => z.k === 'rad')) { p.k = 'rad'; this.k2.className = 'an'; } else p.k = 'blick'; } }
    if (p.k === 'rad' || (p.zielt && OPT.rad)) { p.dreh = true; p.dx = p.dy = 0; p.r = k ? Math.min(innerHeight * 0.12, 58) : this.k2.offsetWidth * 0.4; }
    this.f.set(e.pointerId, p); if (b) b.classList.add('druck');
    if (k === 'feuer') { E.linksNeu = E.links = this.feuer = true; } else if (k === 'ziel') E.rechts = !E.rechts; else if (k === 'laden') this.taste('KeyR'); else if (k === 'sprung') { this.taste('Space'); E.t.Space = true; } else if (k === 'duck') { this.taste('KeyC'); E.t.KeyC = true; } else if (k === 'messer') this.taste('KeyF'); else if (k === 'fern') E.t.KeyB = true; else if (k === 'heil') this.taste('KeyQ'); else if (k === 'pferd') this.taste(P1.pferd || P1.boot || P1.auto || P1.kutsche || P1.steuer ? 'KeyE' : 'KeyH'); else if (k === 'tier') this.taste('KeyZ'); else if (k === 'drohne') this.taste('KeyJ'); else if (k === 'sicht') this.taste('KeyV'); else if (k === 'aktion') { this.taste('KeyE'); E.t.KeyE = true; } else if (k === 'welle') this.taste('KeyN');
  },
  zieh(e) {
    const p = this.f.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.k === 'knueppel') { const l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / p.r), x = (dx / l) * m, y = (dy / l) * m; this.k.firstChild.style.transform = `translate(${x * p.r}px,${y * p.r}px)`; this.seit = m < 0.16 ? 0 : x; this.vor = m < 0.16 ? 0 : -y; if ((P1.pferd || P1.boot || P1.auto || P1.kutsche || P1.steuer) && Math.abs(this.vor) < 0.3) this.vor = 0; this.lauf = l > p.r * 1.25 && -y > 0.6; this.k.classList.toggle('lauf', this.lauf); }
    else if (p.dreh) { p.dx = dx; p.dy = dy; if (p.k === 'rad') { const l = Math.hypot(dx, dy) || 1, m = Math.min(l, p.r); this.k2.firstChild.style.transform = `translate(${(dx / l) * m}px,${(dy / l) * m}px)`; } }
    else if (p.k === 'blick' || p.zielt || p.k === 'ziel') { E.mx += dx * 2.9; E.my += dy * 2.5; p.x = e.clientX; p.y = e.clientY; }
  },
  hoch(e) {
    const p = this.f.get(e.pointerId); if (!p) return; this.f.delete(e.pointerId); if (p.el) p.el.classList.remove('druck'); const noch = [...this.f.values()].some(q => q.k === p.k); /* zweiter gleicher Knopf noch gehalten */
    if (p.k === 'knueppel') { this.vor = this.seit = 0; this.lauf = false; this.ruh(); } else if (p.k === 'rad') this.radLos(); else if (p.k === 'feuer') E.links = this.feuer = noch; else if (noch) { /* bleibt gedrückt */ } else if (p.k === 'aktion') E.t.KeyE = false; else if (p.k === 'sprung') E.t.Space = false; else if (p.k === 'duck') E.t.KeyC = false; else if (p.k === 'fern') E.t.KeyB = false;
    if (e.type === 'pointercancel' || (G.modus !== 'spiel' && !(p.k === 'pause' && G.modus === 'tot' && NETZ.drin))) return;
    if (p.k === 'wurf' && !p.lang) this.taste('KeyG'); else if (p.k === 'pause') MAIN.modus('pause'); else if (p.k === 'karte') { MAIN.modus('karte'); UI.karte(); } else if (p.k === 'beutel') UI.inventar('bau'); else if (p.k === 'waffe') WRAD.auf();
  },
  /* vor jedem Spielschritt */
  schritt(dt) {
    if (!this.an) return; for (const p of this.f.values()) if (p.k === 'wurf' && !p.lang && performance.now() - p.t > 450) { p.lang = true; this.taste('KeyT'); }
    if (this.feuer && P1.takt <= 0 && P1.ladenT <= 0 && P1.mag[P1.waffe] > 0) E.linksNeu = true;
    /* Steuerrad: je weiter der Daumen, desto schneller dreht der Blick; auch beim Ziehen vom Feuerknopf aus */
    for (const p of this.f.values()) if (p.dreh) { const l = Math.hypot(p.dx, p.dy), m = clamp((l / p.r - 0.12) / 0.88, 0, 1); if (m > 0) { const v = (0.12 * m + 0.88 * m ** 2.2) * 1500 * dt; E.mx += (p.dx / l) * v; E.my += (p.dy / l) * v * 0.6; } }
    if (OPT.hilfe) this.hilf(dt);
  },
  /* Zielhilfe: bremst den Blick am Gegner und zieht sanft zur Mitte */
  hilf(dt) {
    if (P1.drohne) return;
    const A = P1.auge(), im = P1.ziel > 0.5; let best = null, bd = 1; const pruef = (q, h) => { const x = q.x - A.x, y = q.y + h - A.y, z = q.z - A.z, e = Math.hypot(x, z), d = Math.hypot(e, y); if (d > 95 || d < 1.2) return; const w = wrapAngle(Math.atan2(-x, -z) - P1.yaw), n = Math.atan2(y, e) - P1.pitch, r = Math.hypot(w, n) / (clamp(1.3 / d, 0.028, 0.15) * (im ? 1.25 : 1)); if (r < bd) { bd = r; best = { w, n, P: V3(q.x, q.y + h, q.z) }; } };
    for (const g of G.gegner) if (!g.tot && !GEFECHT.meins(g)) { const a = g.auge(); a.y -= 0.35; pruef(a, 0); } if (im) for (const t of G.tiere) if (!t.tot) pruef(t.pos, { hirsch: 1, wolf: 0.5, baer: 0.8, kuh: 0.95, schwein: 0.45, schaf: 0.6, huhn: 0.25, alligator: 0.2, hai: 0, rabe: 0.14, geier: 0.2 }[t.art] || 0.14);
    if (!best || !W.sicht(A, best.P)) return; E.mx *= 0.6; E.my *= 0.6; const aktiv = this.feuer || im || [...this.f.values()].some(p => p.k === 'blick' || p.k === 'rad'); if (!aktiv) return; const k = 1 - Math.exp(-(im ? 5 : 2.2) * dt); P1.yaw += best.w * k; P1.pitch = clamp(P1.pitch + best.n * k, -1.45, 1.45);
  },
  /* Anzeige der Knöpfe */
  zeig() {
    if (!this.lage) return; const liegt = G.modus === 'tot' && NETZ.drin, an = this.an && (G.modus === 'spiel' || liegt); if (this.lage.classList.contains('liegt') !== liegt) this.lage.classList.toggle('liegt', liegt); if (an !== this.da) { this.da = an; this.lage.style.display = an ? 'block' : 'none'; } if (!an) return;
    const n = this.n, alle = (k, f) => { for (const b of n[k]) f(b); }, an2 = (k, v) => alle(k, b => b.classList.toggle('an', !!v)), z = (k, v) => { const s = v ? '' : 'none'; alle(k, b => { if (b.style.display !== s) b.style.display = s; }); }, tx = (el, s) => { if (el.textContent !== s) el.textContent = s; }, r = !!(P1.pferd || P1.boot || P1.auto || P1.kutsche || P1.steuer); z('duck', !r); z('messer', !r); z('fern', P1.up.fernglas); z('pferd', r || P1.eigen); z('tier', P1.mit); z('drohne', P1.up.drohne); an2('drohne', P1.drohne); alle('drohne', b => tx(b.lastChild, P1.akku < 0.99 ? String(Math.round(P1.akku * 100)) : '')); { const b = BEGL.da, w = b ? (b.tun === 'ruht' ? b.t : b.pause) : 0; alle('tier', q => tx(q.lastChild, w > 0 ? String(Math.ceil(w)) : '')); an2('tier', b && !['folgt', 'ruht'].includes(b.tun)); }
    const fo = Auftrag.akt && Auftrag.akt.id === 'fort' && Auftrag.akt.uhr > 0; const ren = TALA.fragt(); z('welle', fo || ren || ((G.art === 'wellen' || G.art === 'netz') && Wellen.t > 0)); alle('welle', b => tx(b, fo ? 'Angriff jetzt starten' : ren ? 'Mitreiten' : 'Welle jetzt starten'));
    an2('ziel', E.rechts); an2('duck', P1.duck); an2('pferd', r); alle('heil', b => tx(b.lastChild, String(P1.verband))); alle('wurf', b => tx(b.lastChild, String(KNIFF.zahl())));
    const a = G.aktion, m = a || (G.nah && !G.nah.still ? G.nah : null); z('aktion', m); if (m) alle('aktion', b => { tx(b, a ? a.text + ' …' : (m.dauer ? 'Halten: ' : '') + m.text); b.style.backgroundSize = (a ? (a.t / a.dauer) * 100 : 0) + '% 100%'; });
  }
};
/* Anordnung selbst einstellen: zeigt alle Teile als Platzhalter, Ziehen verschiebt; gespeichert in OPT.lage */
const LAYOUT = {
  init() {
    const L = (this.l = $('layout')); this.p = $('l-leiste'); L.addEventListener('pointerdown', e => this.runter(e)); L.addEventListener('pointermove', e => this.zieh(e)); for (const n of ['pointerup', 'pointercancel']) L.addEventListener(n, e => this.hoch(e));
    const an = (id, f) => $(id).addEventListener('click', f); an('b-layout', () => this.auf()); an('l-klein', () => this.gross(-1)); an('l-gross', () => this.gross(1)); an('l-doppel', () => this.doppeln()); an('l-loesch', () => this.loesche()); an('l-reset', () => { this.d = {}; this.bau(); }); an('l-ab', () => UI.zeige('optionen'));
    an('l-fertig', () => { OPT.lage = this.d; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); TOUCH.platz(); UI.zeige('optionen'); }); addEventListener('resize', () => { if (this.l.style.display === 'flex') this.pruef(); });
  },
  auf() { this.frei = true; this.p.style.left = ''; this.d = JSON.parse(JSON.stringify(OPT.lage || {})); this.w = null; UI.zeige('layout'); this.bau(); },
  o(k) { return this.d[k] || TOUCH.grund(k); },
  bau() {
    for (const e of this.l.querySelectorAll('.teil')) e.remove(); this.z = null; this.t = {};
    const neu = (k, n, i, rund) => { const e = document.createElement('div'); e.className = 'teil' + (rund ? ' rund' : ''); e.dataset.k = k; e.innerHTML = i; e.setAttribute('aria-label', n); this.l.append(e); this.t[k] = { e, n, rund }; TOUCH.setz(e, k, this.o(k), true); };
    neu('laufen', 'Laufen', 'Laufen', true);
    for (const k in TOUCH.X) if ((k !== 'rad' || OPT.rad) && this.d[k] !== 0) neu(k, TOUCH.X[k][0], TOUCH.X[k][0], k === 'rad'); for (const [k, n] of TOUCH.B) if (this.d[k] !== 0) neu(k, n, `<svg viewBox="0 0 24 24">${TOUCH.bild(k)}</svg>`, true);
    for (const k of TOUCH.kopien(this.d)) { const a = TOUCH.art(k), s = TOUCH.bild(k), n = a === 'waffe' ? 'Waffenrad' : TOUCH.X[a] ? TOUCH.X[a][0] : TOUCH.B.find(b => b[0] === a)[1]; neu(k, n + ' (Kopie)', s ? `<svg viewBox="0 0 24 24">${s}</svg>` : n, !!s); } this.wahl(this.t[this.w] ? this.w : null);
  },
  /* gleiche Knöpfe auf dem Bild; die beiden Schießen-Knöpfe zählen als gleich */
  gleich(k) { return Object.keys(this.t).filter(q => TOUCH.gruppe(q) === TOUCH.gruppe(k)); },
  doppeln() { const k = this.w; if (!k || !TOUCH.doppelbar(k)) return; const a = TOUCH.gruppe(k); let i = 2; while (this.d[a + '~' + i]) i++; const n = a + '~' + i, q = this.t[k].e.getBoundingClientRect(), o = this.o(k), s = a === 'waffe' && k === 'waffe' ? TOUCH.grund(n)[2] : o[2]; this.d[n] = [o[0], o[1], s]; this.bau(); /* daneben, zur Bildmitte hin */ const x = q.left + q.width / 2, y = q.top + q.height / 2, l = Math.hypot(innerWidth / 2 - x, innerHeight / 2 - y) || 1, w = TOUCH.mittig(k) ? 0 : (innerWidth / 2 - x) / l, h = TOUCH.mittig(k) ? 1 : (innerHeight / 2 - y) / l, m = Math.min(q.width, q.height) + 6; this.nach(n, x + w * m, y + h * m); this.wahl(n); },
  loesche() { const k = this.w; if (!k || !this.loeschbar(k)) return; if (k.includes('~')) delete this.d[k]; else this.d[k] = 0; this.w = null; this.bau(); },
  /* die Waffenanzeige selbst bleibt immer da, weil sie die Munition zeigt */
  loeschbar(k) { return !!k && k !== 'waffe' && TOUCH.doppelbar(k) && this.gleich(k).length > 1; },
  wahl(k) { this.w = k; for (const q in this.t) this.t[q].e.classList.toggle('an', q === k); $('l-name').textContent = k ? this.t[k].n : 'Ziehe die Teile dorthin, wo sie dir passen.'; $('l-doppel').disabled = !k || !TOUCH.doppelbar(k) || this.gleich(k).length > 4; $('l-loesch').disabled = !this.loeschbar(k); const fest = !k || TOUCH.mittig(k) || ['auftrag', 'waffe', 'trupp'].includes(k); $('l-klein').disabled = $('l-gross').disabled = fest; this.pruef(); },
  gross(r) { const k = this.w; if (!k) return; const [x, y, g] = this.o(k), s = TOUCH.grund(k)[2]; this.d[k] = [x, y, clamp(g + (r * s) / 10, s * 0.6, s * 1.8)]; TOUCH.setz(this.t[k].e, k, this.d[k], true); const q = this.t[k].e.getBoundingClientRect(); this.nach(k, q.left + q.width / 2, q.top + q.height / 2); this.pruef(); },
  /* Mitte in Bildpunkten setzen, vom näheren Rand aus gemerkt; bleibt immer ganz im Bild */
  nach(k, x, y) {
    const R = this.l.getBoundingClientRect(), e = this.t[k].e, b = e.offsetWidth / 2, h = e.offsetHeight / 2, u = Math.min(innerWidth / 100, innerHeight / 100, 5.2), r = v => Math.round(v * 10) / 10; x = clamp(x - R.left, b, R.width - b); y = clamp(y - R.top, h, R.height - h);
    this.d[k] = [TOUCH.mittig(k) ? r((x - R.width / 2) / u) : x < R.width / 2 ? r(-x / u) : r((R.width - x) / u), y < R.height / 2 ? r(-y / u) : r((R.height - y) / u), this.o(k)[2]]; TOUCH.setz(e, k, this.d[k], true);
  },
  runter(e) {
    if (this.z) return; if (e.target === this.p) { const q = this.p.getBoundingClientRect(); this.frei = false; this.z = { id: e.pointerId, leiste: true, x: e.clientX - q.left - q.width / 2, y: e.clientY - q.top - q.height / 2 }; try { this.l.setPointerCapture(e.pointerId); } catch (_) { /* künstliches Ereignis */ } return; }
    const t = e.target.closest('.teil'); if (!t) return; e.preventDefault(); const q = t.getBoundingClientRect(); this.z = { id: e.pointerId, k: t.dataset.k, x: e.clientX - q.left - q.width / 2, y: e.clientY - q.top - q.height / 2, sx: e.clientX, sy: e.clientY }; try { this.l.setPointerCapture(e.pointerId); } catch (_) { /* künstliches Ereignis */ } this.wahl(this.z.k);
  },
  zieh(e) { const z = this.z; if (!z || z.id !== e.pointerId) return; if (z.leiste) { const R = this.l.getBoundingClientRect(), b = this.p.offsetWidth / 2, h = this.p.offsetHeight / 2; this.p.style.left = clamp(e.clientX - z.x - R.left, b, R.width - b) + 'px'; this.p.style.top = clamp(e.clientY - z.y - R.top, h, R.height - h) + 'px'; return; } if (!z.los && Math.hypot(e.clientX - z.sx, e.clientY - z.sy) < 5) return; z.los = true; this.p.classList.add('weg'); this.nach(z.k, e.clientX - z.x, e.clientY - z.y); this.pruef(); },
  hoch(e) { if (!this.z || this.z.id !== e.pointerId) return; this.z = null; this.p.classList.remove('weg'); this.pruef(); },
  /* Überschneidungen rot zeigen; die Leiste weicht dorthin aus, wo sie am wenigsten verdeckt, bis man sie selbst verschiebt */
  pruef() {
    const T = Object.values(this.t).map(t => ({ ...t, q: t.e.getBoundingClientRect(), s: false })), quer = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    for (const a of T) for (const b of T) if (a !== b && (a.rund && b.rund ? Math.hypot(a.q.left + a.q.width / 2 - b.q.left - b.q.width / 2, a.q.top + a.q.height / 2 - b.q.top - b.q.height / 2) < (a.q.width + b.q.width) / 2 - 1 : quer(a.q, b.q) > 4)) a.s = true;
    for (const a of T) a.e.classList.toggle('stoss', a.s); if (this.z || !this.frei) return;
    let best = 1e9, wo = 0; for (const y of [45, 30, 15, 58, 72, 88]) { this.p.style.top = y + '%'; const q = this.p.getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight) continue; const f = T.reduce((s, t) => s + quer(q, t.q) / (t.q.width * t.q.height), 0); if (f < best - 0.01) { best = f; wo = y; } } this.p.style.top = (wo || 50) + '%';
  }
};
