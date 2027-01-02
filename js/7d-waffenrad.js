'use strict';
/* Waffenrad: hält das Spiel an (Modus „rad“) und zeigt alle eigenen Waffen als Bild.
   PC: X oder mittlere Maustaste halten, Maus in Richtung der Waffe, loslassen. Kurz tippen lässt es offen. Handy: Waffenanzeige antippen. */
const WRAD = {
  KURZ: { lightning: 'Schnellfeuer', sharps: 'Sharps', sniper: 'Scharfschütze' }, /* passt sonst am Handy nicht */
  L: [], w: 0, x: 0, y: 0, t0: 0, neu: false,
  init() {
    const R = $('waffenrad'); R.addEventListener('click', e => {
      if (!TOUCH.an || G.modus !== 'rad') return; if (e.target.closest('#r-wurf')) return this.wurf(1); const b = e.target.closest('.r-feld'); if (b) this.w = +b.dataset.i; this.zu(!!b);
    });
  },
  auf() {
    if (G.modus !== 'spiel' || P1.hp <= 0 || P1.griff) return; this.L = Object.keys(WAFFEN).filter(k => P1.waffen[k]).flatMap(k => (!P1.pferd && P1.kannZwei(k) ? [[k, false], [k, true]] : [[k, P1.doppel]]));
    this.w = Math.max(0, this.L.findIndex(([k, z]) => k === P1.waffe && z === P1.doppel)); this.x = this.y = 0; this.t0 = performance.now(); this.neu = true;
    const n = this.L.length; for (const e of document.querySelectorAll('.r-feld')) e.remove();
    this.L.forEach(([k, z], i) => { const [x, y] = this.ort(i, n), b = document.createElement('button'), w = P1.werte(k); b.className = 'r-feld'; b.dataset.i = i; b.style.cssText = `--x:${x.toFixed(3)};--y:${y.toFixed(3)}${n > 11 ? `;transform:scale(${Math.max(0.7, 10.4 / n).toFixed(2)})` : ''}`; b.innerHTML = `<canvas></canvas><span>${k === 'entermesser' && this.zwei(k, z) ? 'Messer + Revolver' : (this.KURZ[k] || w.name) + (this.zwei(k, z) ? P1.zweiName(k) : '')}</span>`; $('waffenrad').append(b); });
    MAIN.modus('rad'); this.zeig();
  },
  zwei: (k, z) => !!(z && !P1.pferd && P1.kannZwei(k)),
  /* Platz auf dem Ring: der erste oben, dann im Uhrzeigersinn */
  ort(i, n) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a), Math.sin(a)]; },
  zu(nimm) { if (G.modus !== 'rad') return; const q = this.L[this.w]; MAIN.modus('spiel'); if (nimm && q) P1.nimm(q[0], q[1]); },
  los() { if (G.modus === 'rad' && performance.now() - this.t0 > 260) this.zu(true); },
  maus(e) {
    if (TOUCH.an) return; if (document.pointerLockElement) { this.x += e.movementX; this.y += e.movementY; const l = Math.hypot(this.x, this.y); if (l > 110) { this.x *= 110 / l; this.y *= 110 / l; } } else { this.x = (e.clientX - innerWidth / 2) * 0.6; this.y = (e.clientY - innerHeight / 2) * 0.6; }
    const l = Math.hypot(this.x, this.y); if (l < 32) return; let b = -2, w = this.w; this.L.forEach((_, i) => { const [x, y] = this.ort(i, this.L.length), c = (x * this.x + y * this.y) / l; if (c > b) { b = c; w = i; } }); if (w !== this.w) { this.w = w; Ton.play('klick'); this.zeig(); }
  },
  taste(c) { const i = this.L.findIndex(([k]) => 'Digit' + WAFFEN[k].taste === c); if (i >= 0) { this.w = i; this.zu(true); } },
  wurf(r) { const L = wurfListe(); P1.wurf = L[(L.indexOf(P1.wurf) + (r > 0 ? 1 : L.length - 1)) % L.length]; Ton.play('klick'); this.zeig(); },
  zeig() {
    document.querySelectorAll('.r-feld').forEach((b, i) => b.classList.toggle('an', i === this.w)); const [k, z] = this.L[this.w], w = P1.werte(k), l = w.nah && this.zwei(k, z) ? P1.zweite(k) : k, m = P1.mun[WAFFEN[l].munition] || 0;
    $('r-info').innerHTML = `<b>${w.name}${this.zwei(k, z) ? P1.zweiName(k) : ''}</b><span class="${w.nah || P1.mag[l] + m ? '' : 'fehlt'}">${WAFFEN[l].nah ? 'Braucht keine Munition' : `${P1.mag[l]} geladen, ${m} dabei`}</span>` + (TOUCH.an || w.taste === undefined ? '' : `<i>Taste ${w.taste}</i>`); $('r-wurf').innerHTML = `Werfen: ${WURF[P1.wurf].name} (${KNIFF.zahl()})<i>${TOUCH.an ? 'Antippen wechselt' : 'Mausrad wechselt'}</i>`;
  },
  /* Bilder einmal beim Öffnen zeichnen, unmittelbar vor dem Weltbild */
  bild() { if (!this.neu) return; this.neu = false; document.querySelectorAll('.r-feld canvas').forEach((c, i) => SCHAU.foto(c, this.L[i][0], this.zwei(...this.L[i]))); }
};
