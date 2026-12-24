'use strict';
/* Handysteuerung: links Steuerknüppel, rechts wischen zum Umsehen, Knöpfe für alles andere */
const TOUCH = {
  an: matchMedia('(pointer: coarse)').matches || location.hash.includes('touch'), f: new Map(), vor: 0, seit: 0, lauf: false, feuer: false, zielT: 0, halt: 0,
  B: [ /* Name, Beschriftung, Mitte von rechts/links, Mitte von unten, Größe, Zeichen */
    ['feuer', 'Schießen', 20, 25, 25, '<path d="M9 21h6v-9c0-4-1.5-7-3-9-1.5 2-3 5-3 9zM9 17h6"/>'], ['ziel', 'Zielen', 45, 20, 18, '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
    ['laden', 'Nachladen', 37, 42, 14.5, '<path d="M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5"/>'], ['sprung', 'Springen', 19, 50, 14.5, '<path d="M5 13l7-7 7 7M5 19l7-7 7 7"/>'], ['duck', 'Ducken', 62, 12, 14.5, '<path d="M5 5l7 7 7-7M5 12l7 7 7-7"/>'], ['messer', 'Messer', 55, 34, 13.5, '<path d="M4 20l5-5M8 13l3 3 9-12c-6 1-9 4-12 9z"/>'], ['fern', 'Fernglas halten', 79, 12, 13.5, '<circle cx="7" cy="15" r="4"/><circle cx="17" cy="15" r="4"/><path d="M5 11l2-6h2v6M19 11l-2-6h-2v6"/>'],
    ['heil', 'Verband anlegen', -11, 50, 14, '<path d="M12 4v16M4 12h16"/>'], ['wurf', 'Werfen, lang drücken wechselt', -28, 50, 14, '<path d="M8 21V9h8v12zM12 9V6c0-2 3-1 4-4"/>'], ['pferd', 'Pferd rufen oder absitzen', -45, 50, 14, '<path d="M7 20c-3-6-3-16 5-16s8 10 5 16M5 20h4M15 20h4"/>'],
    ['pause', 'Pause', 9, 92, 12, '<path d="M8 5v14M16 5v14"/>'], ['karte', 'Karte', 23, 92, 12, '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'], ['beutel', 'Handwerk und Beute', 37, 92, 12, '<path d="M5 9h14l1 11H4zM8 9c0-6 8-6 8 0"/>'], ['sicht', 'Sicht wechseln', 51, 92, 12, '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="3"/>'] ],
  /* Tastenhinweise fürs Handy umschreiben */
  t(s) {
    if (!this.an) return s;
    for (const [a, b] of [[/Handwerk \(Tab\)/g, 'Handwerk (Tasche oben rechts)'], [/ \(Tab\)/g, ' (Tasche oben rechts)'], [/ \((E|C|F)\)/g, ''], ['Mit H pfeifst du es herbei.', 'Der Hufeisen-Knopf pfeift es herbei.'], ['Umschalt: Galopp', 'Knüppel ganz nach vorn: Galopp'], ['G wirft Dynamit', 'Knopf mit der Dynamitstange'], ['Rechte Maustaste zielt, E häutet', 'Der Kreis mit dem Kreuz zielt, zum Häuten den Hinweis im Bild halten'], [/Rechte Maustaste spannt den Bogen, links l\S+ los/, 'Der Kreis mit dem Kreuz spannt den Bogen, der große Knopf lässt los'], ['rechte Maustaste', 'Zielen'], [' (Taste Q)', ''], ['Taste B halten', 'Fernglas-Knopf halten'], [/ – Taste \d/, ''], [' – N startet sofort', '']]) s = s.replace(a, b);
    return s;
  },
  init() {
    const L = (this.lage = document.createElement('div')); L.id = 'touch'; L.innerHTML = '<div id="t-knueppel"><i></i></div>' + this.B.map(([k, n, x, y, g, s]) => `<button data-t="${k}" aria-label="${n}" style="${x < 0 ? 'left' : 'right'}:calc(var(--k)*${Math.abs(x) - g / 2});bottom:calc(var(--k)*${y - g / 2});width:calc(var(--k)*${g});height:calc(var(--k)*${g})"><svg viewBox="0 0 24 24">${s}</svg><b></b></button>`).join('') + '<button data-t="waffe" aria-label="Waffe wechseln"></button><button data-t="aktion" id="t-aktion"></button><button data-t="welle" id="t-welle">Welle jetzt starten</button>';
    $('spielhud').after(L); this.k = $('t-knueppel'); this.e = {}; for (const b of L.querySelectorAll('[data-t]')) this.e[b.dataset.t] = b;
    L.addEventListener('pointerdown', e => this.runter(e)); L.addEventListener('pointermove', e => this.zieh(e)); for (const n of ['pointerup', 'pointercancel']) L.addEventListener(n, e => this.hoch(e));
    for (const n of ['touchstart', 'touchmove']) L.addEventListener(n, e => e.preventDefault(), { passive: false });
    addEventListener('touchstart', () => { if (!this.an) this.schalte(true); }, { passive: true, capture: true }); addEventListener('keydown', e => { if (this.an && /^Key[WASD]$/.test(e.code)) this.schalte(false); });
    const pause = () => { if (this.an && G.modus === 'spiel' && !TEST) MAIN.modus('pause'); }; document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); }); matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches) pause(); });
    this.knopf(); this.schalte(this.an);
  },
  schalte(an) { this.an = an; document.body.classList.toggle('touch', an); $('zu').textContent = an ? 'Schließen' : 'Schließen (Tab)'; $('b-karteZu').textContent = an ? 'Schließen' : 'Schließen (M)'; $('l-maus').textContent = an ? 'Tempo beim Umsehen' : 'Mausempfindlichkeit'; this.los(); if (MAIN.r) MAIN.option(); },
  /* Vollbild im Querformat; was der Browser nicht kann, wird übergangen */
  voll() { if (OPT.voll) this.rein(); try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* unwichtig */ } },
  rein() { try { const d = document.documentElement, p = !document.fullscreenElement && d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve(); p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* ohne Vollbild weiter */ } },
  /* Knopf im Menü und in der Pause; am Handy merkt sich das Spiel die Wahl */
  knopf() {
    const L = document.querySelectorAll('.b-voll'), geht = !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false, zeig = () => { for (const b of L) b.textContent = document.fullscreenElement ? 'Vollbild aus' : 'Vollbild'; };
    for (const b of L) b.addEventListener('click', () => { if (!geht) return alsApp(b); const an = !document.fullscreenElement; OPT.voll = an; Ablage.setItem('rotfels_opt', JSON.stringify(OPT)); an ? this.rein() : document.exitFullscreen().catch(() => {}); });
    const alsApp = b => { b.textContent = 'Teilen, dann „Zum Home-Bildschirm“'; setTimeout(zeig, 5000); }; document.addEventListener('fullscreenchange', zeig); zeig();
  },
  los() { this.f.clear(); this.vor = this.seit = 0; this.lauf = this.feuer = false; if (this.k) { this.k.className = ''; this.k.style.cssText = ''; this.k.firstChild.style.transform = ''; } },
  taste(c) { E.neu[c] = true; },
  runter(e) {
    if (G.modus !== 'spiel') return; e.preventDefault(); const b = e.target.closest('[data-t]'), k = b && b.dataset.t, p = { k, x: e.clientX, y: e.clientY, t: performance.now() }; try { this.lage.setPointerCapture(e.pointerId); } catch (_) { /* künstliches Ereignis */ }
    if (!b) { const links = e.clientX < innerWidth * 0.42; if (links && ![...this.f.values()].some(q => q.k === 'knueppel')) { p.k = 'knueppel'; p.r = Math.min(innerHeight * 0.14, 70); this.k.className = 'an'; this.k.style.left = p.x + 'px'; this.k.style.top = p.y + 'px'; } else p.k = 'blick'; }
    this.f.set(e.pointerId, p); if (b) b.classList.add('druck');
    if (k === 'feuer') { E.linksNeu = E.links = this.feuer = true; } else if (k === 'ziel') E.rechts = !E.rechts; else if (k === 'laden') this.taste('KeyR'); else if (k === 'sprung') this.taste('Space'); else if (k === 'duck') this.taste('KeyC'); else if (k === 'messer') this.taste('KeyF'); else if (k === 'fern') E.t.KeyB = true; else if (k === 'heil') this.taste('KeyQ'); else if (k === 'pferd') this.taste(P1.pferd ? 'KeyE' : 'KeyH'); else if (k === 'sicht') this.taste('KeyV'); else if (k === 'waffe') E.rad = 1; else if (k === 'aktion') { this.taste('KeyE'); E.t.KeyE = true; } else if (k === 'welle') this.taste('KeyN');
  },
  zieh(e) {
    const p = this.f.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.k === 'knueppel') { const l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / p.r), x = (dx / l) * m, y = (dy / l) * m; this.k.firstChild.style.transform = `translate(${x * p.r}px,${y * p.r}px)`; this.seit = m < 0.16 ? 0 : x; this.vor = m < 0.16 ? 0 : -y; if (P1.pferd && Math.abs(this.vor) < 0.3) this.vor = 0; this.lauf = l > p.r * 1.25 && -y > 0.6; this.k.classList.toggle('lauf', this.lauf); }
    else if (p.k === 'blick' || p.k === 'feuer' || p.k === 'ziel') { E.mx += dx * 2.9; E.my += dy * 2.5; p.x = e.clientX; p.y = e.clientY; }
  },
  hoch(e) {
    const p = this.f.get(e.pointerId); if (!p) return; this.f.delete(e.pointerId); if (this.e[p.k]) this.e[p.k].classList.remove('druck');
    if (p.k === 'knueppel') { this.vor = this.seit = 0; this.lauf = false; this.k.className = ''; this.k.style.cssText = ''; this.k.firstChild.style.transform = ''; } else if (p.k === 'feuer') E.links = this.feuer = false; else if (p.k === 'aktion') E.t.KeyE = false; else if (p.k === 'fern') E.t.KeyB = false;
    if (e.type === 'pointercancel' || G.modus !== 'spiel') return;
    if (p.k === 'wurf' && !p.lang) this.taste('KeyG'); else if (p.k === 'pause') MAIN.modus('pause'); else if (p.k === 'karte') { MAIN.modus('karte'); UI.karte(); } else if (p.k === 'beutel') UI.inventar('bau');
  },
  /* vor jedem Spielschritt */
  schritt(dt) {
    if (!this.an) return; for (const p of this.f.values()) if (p.k === 'wurf' && !p.lang && performance.now() - p.t > 450) { p.lang = true; this.taste('KeyT'); }
    if (this.feuer && P1.takt <= 0 && P1.ladenT <= 0 && P1.mag[P1.waffe] > 0) E.linksNeu = true;
    if (OPT.hilfe) this.hilf(dt);
  },
  /* Zielhilfe: bremst den Blick am Gegner und zieht sanft zur Mitte */
  hilf(dt) {
    const A = P1.auge(), im = P1.ziel > 0.5; let best = null, bd = 1; const pruef = (q, h) => { const x = q.x - A.x, y = q.y + h - A.y, z = q.z - A.z, e = Math.hypot(x, z), d = Math.hypot(e, y); if (d > 95 || d < 1.2) return; const w = wrapAngle(Math.atan2(-x, -z) - P1.yaw), n = Math.atan2(y, e) - P1.pitch, r = Math.hypot(w, n) / (clamp(1.3 / d, 0.028, 0.15) * (im ? 1.25 : 1)); if (r < bd) { bd = r; best = { w, n, P: V3(q.x, q.y + h, q.z) }; } };
    for (const g of G.gegner) if (!g.tot) { const a = g.auge(); a.y -= 0.35; pruef(a, 0); } if (im) for (const t of G.tiere) if (!t.tot) pruef(t.pos, { hirsch: 1, wolf: 0.5 }[t.art] || 0.14);
    if (!best || !W.sicht(A, best.P)) return; E.mx *= 0.6; E.my *= 0.6; const aktiv = this.feuer || im || [...this.f.values()].some(p => p.k === 'blick'); if (!aktiv) return; const k = 1 - Math.exp(-(im ? 5 : 2.2) * dt); P1.yaw += best.w * k; P1.pitch = clamp(P1.pitch + best.n * k, -1.45, 1.45);
  },
  /* Anzeige der Knöpfe */
  zeig() {
    if (!this.lage) return; const an = this.an && G.modus === 'spiel'; if (an !== this.da) { this.da = an; this.lage.style.display = an ? 'block' : 'none'; } if (!an) return;
    const e = this.e, z = (k, v) => { const s = v ? '' : 'none'; if (e[k].style.display !== s) e[k].style.display = s; }, tx = (el, s) => { if (el.textContent !== s) el.textContent = s; }, r = !!P1.pferd; z('duck', !r); z('messer', !r); z('fern', P1.up.fernglas); z('pferd', r || P1.eigen); z('welle', G.art === 'wellen' && Wellen.t > 0);
    e.ziel.classList.toggle('an', E.rechts); e.duck.classList.toggle('an', P1.duck); e.pferd.classList.toggle('an', r); tx(e.heil.lastChild, String(P1.verband)); tx(e.wurf.lastChild, String(P1.inv[P1.wurf] || 0));
    const a = G.aktion, n = a || (!r && G.nah); z('aktion', n); if (n) { tx(e.aktion, a ? a.text + ' …' : (n.dauer ? 'Halten: ' : '') + n.text); e.aktion.style.backgroundSize = (a ? (a.t / a.dauer) * 100 : 0) + '% 100%'; }
  }
};
