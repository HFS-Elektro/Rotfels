'use strict';
/* Level des Spielers in der Geschichte. Es zählt nur, was man geschafft hat: jede Mission, jedes befreite Lager und der erste Sieg
   in jedem Nebenauftrag (auch Fort und Portale). Wiederholen bringt nichts. Gemerkt wird in P1.stat.mis und P1.stat.lag (Bitmasken)
   und P1.stat.auf. Mit dem Level erscheinen die Portale (PORTALE[k].stufe), Banditen halten mehr aus, Lager werden voller,
   und neue Gegnerarten tauchen auf. In der gemeinsamen Runde und im Überlebenskampf gilt nichts davon. */
const STUFE = {
  /* so viele Erfolge braucht Level 1, 2, 3 … */
  AB: [0, 1, 3, 5, 7, 9, 12, 15, 17, 19], bisher: 0, warte: 0, t: 0,
  gilt: () => G.art === 'story' && !PORTAL.innen,
  bits(n) { let k = 0; for (n = n | 0; n; n &= n - 1) k++; return k; },
  /* einzeln: Missionen, Lager, Nebenaufträge, große Gesuchte */
  teile() { const s = P1.stat; return [this.bits(s.mis), this.bits(s.lag), Object.entries(s.auf || {}).filter(([k, n]) => n > 0 && !(NEBEN[k] || {}).ruf).length, this.bits(s.gefasst)]; },
  erfolge() { return this.teile().reduce((a, b) => a + b, 0); },
  wert(n = this.erfolge()) { let l = 1; while (l < this.AB.length && n >= this.AB[l]) l++; return l; },
  /* Stände von vor den Leveln: aus Mission und Lagern nachrechnen */
  alt(stat, d) { const M = MISSIONEN.length, n = d.nr >= M ? M : Math.max(0, (d.frei || 1) - 1); if (stat.mis === undefined) stat.mis = (1 << n) - 1; if (stat.lag === undefined) stat.lag = (d.lager || []).reduce((a, l, i) => a | (l && l[0] ? 1 << i : 0), 0); },
  mission(nr) { P1.stat.mis = (P1.stat.mis | 0) | (1 << nr); }, lager(i) { P1.stat.lag = (P1.stat.lag | 0) | (1 << i); },

  /* ---------- Was das Level ändert ---------- */
  /* Gesundheit der Banditen: je Level 6 % mehr */
  zaeh() { return this.gilt() ? 1 + 0.06 * (this.wert() - 1) : 1; },
  /* zusätzliche Leute in einem Lager */
  mehr() { if (!this.gilt()) return []; const l = this.wert(); return [[3, 'revolver'], [4, 'schlaeger'], [5, 'werfer'], [6, 'doppel'], [7, 'gewehr'], [8, 'schlaeger'], [9, 'werfer']].filter(q => l >= q[0]).map(q => q[1]).slice(0, TOUCH.an ? 3 : 6); },
  /* in Trupps der Missionen kommt ab Level 4 ab und zu einer der Neuen anstelle eines Einfachen */
  typ(t, o) { if (!this.gilt() || ['kopf', 'fort', 'welle', 'test'].includes(o.gruppe) || !['revolver', 'flinte'].includes(t)) return t; const l = this.wert(); if (l >= 3 && Math.random() < Math.min(0.16, (l - 1) * 0.03)) return 'doppel'; return l < 4 || Math.random() > Math.min(0.3, (l - 3) * 0.06) ? t : l >= 5 && Math.random() < 0.45 ? 'werfer' : 'schlaeger'; },

  /* ---------- Aufstieg melden ---------- */
  update(dt) {
    if (!this.gilt() || (this.t -= dt) > 0) return; this.t = 0.5; const l = this.wert(); if (!this.bisher) { this.bisher = l; return; } if (l <= this.bisher || UI.gT > 0) return;
    const neu = Object.values(PORTALE).some(P => P.stufe > this.bisher && P.stufe <= l && !P.frei()); this.bisher = l; Ton.play('erfolg'); UI.gross('Level ' + l, neu ? 'Irgendwo im Tal summt seit heute die Luft …' : l === 3 ? 'Im Tal reiten jetzt Revolverhelden: in jeder Hand eine Waffe' : l === 4 ? 'Die Banden rüsten auf: Achte auf Männer mit Eisenplatte' : l === 5 ? 'Die Banden werfen jetzt mit Dynamit' : 'Die Banditen nehmen dich ernster'); if (neu) Ton.play('portal');
  },
  /* Karte über den Fähigkeiten */
  karte() { if (G.art !== 'story') return ''; const n = this.erfolge(), l = this.wert(n), ziel = this.AB[l], [m, g, a, s] = this.teile(); return `<div class="breit whinweis"><b>Level ${l}</b><span>${ziel === undefined ? 'Höher geht es nicht. ' : `Noch ${ziel - n} ${ziel - n === 1 ? 'Erfolg' : 'Erfolge'} bis Level ${l + 1}. `}Bisher: ${m} ${m === 1 ? 'Mission' : 'Missionen'}, ${g} befreite Lager, ${a} verschiedene Aufträge${s ? `, ${s} von 6 großen Gesuchten` : ''}. Jeder Erfolg zählt einmal. Mit dem Level werden die Banden stärker, und im Tal tauchen Dinge auf, die vorher nicht da waren.</span></div>`; }
};
