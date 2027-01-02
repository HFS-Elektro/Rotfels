'use strict';
/* Spielstand als Datei sichern oder als Link weitergeben. Der ganze Stand steckt gepackt im Link hinter #stand=,
   es braucht also keinen Server. Fremde Stände laufen immer durch pruefe(): nur bekannte Felder, Zahlen in Grenzen. */
const STAND = {
  seite: 'https://hfs-elektro.github.io/Rotfels/', neu: null,
  init() {
    const an = (id, f) => $(id).addEventListener('click', f); an('b-stand', () => this.zeig()); an('t-link', () => this.teilen()); an('t-datei', () => this.sichern()); an('t-laden', () => $('t-wahl').click()); an('t-alt', () => this.zurueck()); an('t-ja', () => this.nimm()); an('t-nein', () => { this.neu = null; this.zeig(); });
    $('t-wahl').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 200000) return this.sag('Das ist kein Spielstand von Red Rock.'); this.frage(await f.text()); });
    addEventListener('hashchange', () => this.ausLink()); this.ausLink();
  },
  schluessel: s => (s === 'indianer' ? 'rotfels_spiel_indianer' : 'rotfels_spiel'),
  lies(k) { try { return JSON.parse(Ablage.getItem(k)); } catch (e) { return null; } },
  wer: s => (s === 'indianer' ? 'Indianer' : 'Cowboy'),
  kurz(s, d) { const M = KAMPAGNE[s]; return `${this.wer(s)}, ${d.nr < M.length ? `Mission ${d.nr + 1}: ${M[d.nr].titel}` : 'freies Spiel'}, ${Math.round(d.p.geld)} $`; },
  sag(t) { $('t-info').textContent = t; },
  zeig(t) {
    const d = Mission.stand(), alt = this.lies(this.schluessel(OPT.seite) + '_alt'), n = this.neu; UI.zeige('teilen');
    this.sag(t || (n ? `Übernehmen? ${this.kurz(n.seite, n.stand)}.` + (this.lies(this.schluessel(n.seite)) ? ` Das ersetzt deinen eigenen Stand als ${this.wer(n.seite)}. Du kannst ihn danach hier wieder zurückholen.` : '') : d ? this.kurz(OPT.seite, d) : `Als ${this.wer(OPT.seite)} hast du noch keinen Spielstand.`));
    for (const id of ['t-ja', 't-nein']) $(id).style.display = n ? '' : 'none'; for (const id of ['t-link', 't-datei', 't-laden', 't-zu']) $(id).style.display = n ? 'none' : ''; for (const id of ['t-link', 't-datei']) $(id).disabled = !d; $('t-alt').style.display = !n && alt ? '' : 'none'; $('t-feld').style.display = 'none';
  },
  paket() { const d = Mission.stand(); return d && JSON.stringify({ spiel: 'rotfels', v: 1, seite: OPT.seite === 'indianer' ? 'indianer' : 'cowboy', stand: d }); },
  /* --- Link: d = gepackt, j = ungepackt für alte Browser --- */
  async packe(t) { let b = new TextEncoder().encode(t), a = 'j'; if (window.CompressionStream) { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); a = 'd'; } let s = ''; for (const c of b) s += String.fromCharCode(c); return a + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  async entpacke(t) {
    const b = Uint8Array.from(atob(t.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (t[0] === 'j') return new TextDecoder().decode(b);
    /* Obergrenze, damit ein präparierter Link nicht den Speicher füllt */
    const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), D = new TextDecoder(); let s = ''; for (;;) { const { done, value } = await r.read(); if (done) return s + D.decode(); s += D.decode(value, { stream: true }); if (s.length > 200000) { r.cancel(); throw Error('zu groß'); } }
  },
  async link() { const web = location.protocol === 'https:' ? location.origin + location.pathname : this.seite; return web + '#stand=' + (await this.packe(this.paket())); },
  async teilen() {
    const url = await this.link(); if (TOUCH.an && navigator.share) { try { await navigator.share({ title: 'Red Rock', text: 'Spiel ab meinem Spielstand weiter:', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); this.sag('Link kopiert. Schick ihn deinen Freunden: Wer ihn öffnet, spielt ab deinem Stand weiter.'); } catch (e) { const f = $('t-feld'); f.style.display = ''; f.value = url; f.select(); this.sag('Kopiere diesen Link und schick ihn deinen Freunden:'); }
  },
  sichern() { const d = Mission.stand(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.paket()], { type: 'application/json' })); a.download = `Red-Rock-${this.wer(OPT.seite)}-${d.nr < MISSIONEN.length ? 'Mission-' + (d.nr + 1) : 'Freies-Spiel'}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); this.sag('Die Datei liegt bei deinen Downloads.'); },
  async ausLink() {
    const m = location.hash.match(/^#stand=([dj][\w-]+)$/); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} let t = ''; try { t = await this.entpacke(m[1]); } catch (e) {}
    if (G.modus !== 'menu') return UI.meldung('Einen Spielstand kannst du nur im Hauptmenü laden'); this.frage(t);
  },
  frage(t) { let n = null; try { n = this.pruefe(JSON.parse(t)); } catch (e) {} this.neu = n; this.zeig(n ? '' : 'Das ist kein Spielstand von Red Rock, oder er ist beschädigt.'); },
  nimm() { const n = this.neu, k = this.schluessel(n.seite), alt = Ablage.getItem(k); if (alt) Ablage.setItem(k + '_alt', alt); Ablage.setItem(k, JSON.stringify(n.stand)); this.neu = null; MAIN.seite(n.seite); this.zeig('Übernommen. Im Hauptmenü geht es mit „Weiterspielen“ los.'); },
  /* tauscht, damit nichts verloren geht */
  zurueck() { const k = this.schluessel(OPT.seite), alt = Ablage.getItem(k + '_alt'), jetzt = Ablage.getItem(k); if (!alt) return; Ablage.setItem(k, alt); if (jetzt) Ablage.setItem(k + '_alt', jetzt); MAIN.menuNeu(); this.zeig('Getauscht: ' + this.kurz(OPT.seite, Mission.stand())); },
  pruefe(d) {
    if (!d || d.spiel !== 'rotfels' || !d.stand || !d.stand.p) return null; const seite = d.seite === 'indianer' ? 'indianer' : 'cowboy', M = KAMPAGNE[seite], s = standNeu(d.stand, seite), p = s.p;
    const z = (v, a, b, sonst = a) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : sonst), g = (v, a, b) => Math.floor(z(v, a, b)), nur = (o, K, fn) => { const r = {}; for (const k of K) if (o && Object.hasOwn(o, k)) { const v = fn(o[k], k); if (v !== undefined) r[k] = v; } return r; };
    const zahlen = (o, K) => nur(o, K, v => z(v, 0, 1e6)), W_ = Object.keys(WAFFEN), waffen = nur(p.waffen, W_, v => (v ? 1 : undefined)); waffen.revolver = 1; const nr = g(s.nr, 0, M.length), pos = Array.isArray(s.pos) ? s.pos : [];
    const zahm = nur(p.zahm, Object.keys(TIERART).filter(a => meiner(TIERART[a], seite)), v => (v ? 1 : undefined));
    return { seite, stand: {
      v: 3, ...(nr === M.length && WELT.pruefe(s.k2, z) ? { k2: WELT.pruefe(s.k2, z) } : {}), rueck: g(s.rueck, 0, M.length), nr, sch: nr < M.length ? g(s.sch, 0, M[nr].schritte.length - 1) : 0, frei: g(s.frei, 1, M.length), merk: z(s.merk, 0, 1e6), zeit: z(s.zeit, 0, 24, 9), lager: [0, 1, 2, 3].map(i => { const l = Array.isArray(s.lager) && s.lager[i]; return [!!(l && l[0]), !!(l && l[1])]; }), tor: s.tor !== false, gold: !!s.gold, pos: [z(pos[0], -360, 360, 0), z(pos[1], -360, 360, 0), z(pos[2], -1e4, 1e4, 0)],
      p: { forts: FORT.pruefeAlle(p, z), zahm, mit: typeof p.mit === 'string' && Object.hasOwn(zahm, p.mit) ? p.mit : '', hp: z(p.hp, 40, 100, 100), geld: g(p.geld, 0, 1e6), verband: g(p.verband, 0, 99), doppel: !!p.doppel, punkte: typeof p.punkte === 'number' ? g(p.punkte, 0, 99) : altePunkte({ stat: { auf: zahlen(p.stat && p.stat.auf, Object.keys(NEBEN)) } }, { nr, lager: Array.isArray(s.lager) ? s.lager.slice(0, 4) : [] }), koennen: nur(p.koennen, Object.keys(KOENNEN), v => (v ? 1 : undefined)), waffen, waffe: waffen[p.waffe] === 1 ? p.waffe : 'revolver', wurf: Object.hasOwn(WURF, p.wurf) ? p.wurf : 'dynamit',
        up: nur(p.up, [...REZEPTE.map(r => r.id), ...Object.keys(GERAETE), 'tomahawk'], v => (v ? 1 : undefined)), inv: nur(p.inv, [...Object.keys(DING), ...Object.keys(WURF)], v => g(v, 0, 9999)), mag: nur(p.mag, W_, v => g(v, 0, 99)), mun: nur(p.mun, W_.map(k => WAFFEN[k].munition), v => g(v, 0, 999)),
        umbau: nur(p.umbau, W_, (o, k) => nur(o, Object.keys(UMBAU).filter(u => UMBAU[u].fuer.includes(k)), v => (v ? 1 : undefined))), farbe: nur(p.farbe, W_, o => nur(o, Object.keys(WFARBEN), (v, art) => (typeof v === 'string' && Object.hasOwn(WFARBEN[art], v) ? v : undefined))),
        stat: { ...(p.stat && p.stat.ruf ? { ruf: RUF.pruefe(p.stat.ruf, z) } : {}), kills: 0, haeute: 0, ...zahlen(p.stat, ['kills', 'haeute', 'hase', 'hirsch', 'wolf', 'see', 'mis', 'lag', 'aus', 'karten', 'schatz', 'steck', 'gefasst', 'prise', 'insel', 'fort', 'meer', 'hafen', 'hafens', 'kuh', 'schwein', 'schaf', 'huhn', 'baer', 'alligator', 'hai', 'rabe', 'geier', 'horst']), auf: zahlen(p.stat && p.stat.auf, Object.keys(NEBEN)), zeiten: zahlen(p.stat && p.stat.zeiten, Object.keys(STRECKEN)) } }
    } };
  }
};
