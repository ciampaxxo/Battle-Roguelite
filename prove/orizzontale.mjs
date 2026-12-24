// Il gioco con il telefono in orizzontale: ogni schermata sta nella larghezza, la mappa e la lotta stanno tutte in uno schermo senza scorrere, i pulsanti si possono toccare. Uso: node prove/orizzontale.mjs [secondi]
// FOTO=1 salva in prove/foto un'immagine di ogni schermata.
import { prova } from './base.mjs';
import { gioca } from './scalatore.mjs';
const SECONDI = +process.argv[2] || 14, MISURE = { iphone: [844, 390, 47], browser: [740, 316, 0], piccolo: [667, 375, 0], grande: [932, 430, 59] };      // larghezza, altezza, bordo per la fotocamera
await prova('telefono in orizzontale', async ({ base, apri, male, foto }) => {
  const nuova = async (nome, memoria = {}) => {
    const [width, height, bordo] = MISURE[nome], p = await apri({ 'scalata-rapida': 1, ...memoria }, { viewport: { width, height }, hasTouch: true, isMobile: true }, nome);
    if (bordo) await (await p.context().newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { left: bordo, right: bordo, bottom: 21, top: 0 } }).catch(e => male('bordi: ' + e.message.slice(0, 100)));
    await p.goto(base); await p.waitForSelector('#m-rogue'); return p;
  };
  let n = 0; const scatta = (p, nome) => process.env.FOTO ? foto(p, 'o-' + nome) : null;
  /** intera: tutto deve stare in uno schermo; si controllano gli elementi scelti da chi. */
  const guarda = async (p, dove, { intera = '', larga = true } = {}) => {
    await p.waitForTimeout(120); n++;
    const l = await p.evaluate(({ intera }) => {
      const out = [], W = innerWidth, H = innerHeight, vede = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden', dir = e => (e.id ? '#' + e.id : '') + '.' + String(e.className?.baseVal ?? e.className).trim().replace(/ +/g, '.') + ' "' + e.textContent.trim().slice(0, 30) + '"';
      if (document.documentElement.scrollWidth > W + 1) out.push(`più larga dello schermo di ${document.documentElement.scrollWidth - W} px`);
      for (const e of document.querySelectorAll('#app button,#app .card,dialog[open] button')) if (vede(e) && !e.closest('.frasi')) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1) out.push('esce di lato: ' + dir(e)); if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON' && !e.matches('.mnodo,.modo')) out.push(`testo tagliato: ${dir(e)}`); }
      if (intera) { if (document.documentElement.scrollHeight > H + 1) out.push(`si deve scorrere di ${document.documentElement.scrollHeight - H} px`); for (const e of document.querySelectorAll(intera)) if (vede(e)) { const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (r.top < -1 || r.bottom > H + 1) out.push(`fuori dallo schermo (${Math.round(r.top)}-${Math.round(r.bottom)} su ${H}): ${dir(e)}`); else if (e.matches('button:not([disabled])')) { const c = document.elementFromPoint(x, y); if (!c || !e.contains(c)) out.push(`coperto: ${dir(e)} da ${c ? dir(c) : 'niente'}`); } } }
      return out;
    }, { intera });
    for (const t of new Set(l)) male(`${dove}: ${t}`); await scatta(p, dove.replace(/[^\w]+/g, '-'));
  };
  const memoria = { 'scalata-meta': { punti: 500, scalate: 9, vittorie: 1, dex: { bulbasaur: 2, eevee: 2, pikachu: 1 }, compagni: ['bulbasaur', 'eevee'], storia: [], obiettivi: { m1: '2026-12-01' } } };
  // menu e pagine
  const pagine = async nome => {
    const p = await nuova(nome, memoria); await guarda(p, nome + ' iniziale', { intera: '.modo,#impost' });
    for (const [a, b] of [['#impost', 'impostazioni'], ['#m-draft', 'menu draft'], ['#m-online', 'menu online'], ['#m-rogue', 'menu scalata']]) { await p.reload(); await p.waitForSelector('#m-rogue'); await p.click(a); await guarda(p, `${nome} ${b}`); }
    for (const [a, b] of [['#dex', 'pokedex'], ['#obiettivi', 'obiettivi']]) { await p.reload(); await p.click('#m-rogue'); await p.click(a); await guarda(p, `${nome} ${b}`); }
  };
  // una scalata vera: a ogni schermata nuova si guarda com'è
  const scalata = async (nome, prepara = '') => {
    const p = await nuova(nome, memoria), viste = new Set(); await p.goto(base + '?veloce'); await p.click('#m-rogue'); await p.click('#nuova'); await guarda(p, `${nome} partenza`); await p.click('.scelte [data-sp]'); await p.click('#parti');
    if (prepara) { await p.evaluate(x => { const r = JSON.parse(localStorage['scalata2-run']); new Function('r', x)(r); localStorage['scalata2-run'] = JSON.stringify(r); }, prepara); await p.reload(); await p.click('#m-rogue'); await p.click('#cont'); }
    await p.exposeFunction('__vedi', async (h, m) => {
      const mappa = await p.$('.p-mappa'), tipo = mappa ? 'mappa' : h.replace(/ si evolve.*/, 'evolve').replace(/^.*, livello \d+/, 'mossa nuova'), k = tipo + (mappa ? m : ''); if (viste.has(k) || viste.size > 24) return; viste.add(k);
      await guarda(p, `${nome} ${prepara ? 'fine ' : ''}${k}`, mappa ? { intera: '.mnodo,.membro,.borsa button,.testa button' } : {});
      if (mappa && viste.size < 3) { await p.click('[data-m="0"]'); await guarda(p, `${nome} dettagli`); await p.click('#chiudi'); await p.click('#aiuto'); await guarda(p, `${nome} aiuto`); await p.click('#finestra #chiudi'); await p.evaluate(() => [...document.querySelectorAll('.mnodo:not(.qui)')].at(-1).click()); await guarda(p, `${nome} fumetto`); }
    });
    const e = await p.evaluate(gioca, { fine: Date.now() + SECONDI * 1000, vedi: '__vedi' }); if (e.fine === 'BLOCCATA') male(`${nome}: bloccata, ${e.testo.slice(0, 200)}`);
  };
  // lotte con la scena, in singolo e in doppio, con tutte le potenze e le frasi dell'online
  const lotta = async (nome, doppio) => {
    const p = await nuova(nome), chi = `${nome} lotta${doppio ? ' in doppio' : ''}`;
    await p.evaluate(async doppio => {
      const C = await import('./comune.js'), { creaLotta } = await import('./draft.js'), u = v => Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, v]));
      const s = (n, ability, item, moves) => ({ name: n, species: n, gender: '', level: 100, ability, item, moves, nature: 'Serious', evs: u(84), ivs: u(31), teraType: 'Water' }), sq = [s('Garchomp', 'Rough Skin', 'Garchompite', ['thunderfang', 'highhorsepower', 'dragonclaw', 'triattack']), s('Fletchinder', 'Flame Body', 'Firium Z', ['flareblitz', 'acrobatics', 'dualwingbeat', 'populationbomb']), s('Snorlax', 'Thick Fat', '', ['bodyslam']), s('Lapras', 'Water Absorb', '', ['surf']), s('Crabominable', 'Iron Fist', '', ['icehammer']), s('Centiskorch', 'Flash Fire', '', ['firelash'])];
      const b = creaLotta({ tera: true, dyn: true, doppio }, 'sodium,00000000000000000000000000000001'); b.setPlayer('p1', { name: 'Tu', team: sq }); b.setPlayer('p2', { name: 'Ada', team: [s('Corviknight', 'Pressure', '', ['irondefense']), s('Gyarados', 'Moxie', '', ['splash'])] });
      const campo = C.apriLotta({ ritratto: 'acetrainer', titolo: 'Beatrice Lunga', sotto: 'Al meglio di 5: 1 a 1, lotta in doppio', nome: 'Beatrice', quanti: 6, sfondo: 'forest', intro: 'Beatrice ti sfida!', doppio, resa: true, amico: 'Beatrice', reagisci() {}, schede: { tera: true } });
      C.conduci(b, campo, async () => doppio ? 'move 1, move 1' : 'move 1');
    }, doppio);
    const TUTTO = '.campo,.sfida button,.mosse button,#comandi button,.frasi button:first-child,.log'; await p.waitForSelector('[data-mv]', { timeout: 20000 }); await guarda(p, chi, { intera: TUTTO });
    const grande = await p.evaluate(() => { const r = document.querySelector('.campo').getBoundingClientRect(), l = document.querySelector('.log').getBoundingClientRect(); return [r.width / innerWidth, r.height, l.height]; }); if (grande[0] < .42 || grande[2] < 50) male(`${chi}: campo largo ${Math.round(grande[0] * 100)}%, registro alto ${Math.round(grande[2])} px`);
    await p.dispatchEvent('[data-info="campo mio 0"]', 'contextmenu', { button: 2, clientX: 5 }); await guarda(p, chi + ' scheda'); const s = await p.evaluate(() => { const e = document.querySelector('.scheda'); return e && [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]; }); if (!s) male(chi + ': la scheda non si apre'); else if (s[0] > 2 || s[1] > 2) male(`${chi}: la scheda si deve scorrere (${s})`); await p.keyboard.press('Escape');
    if (doppio) { await p.click('[data-mv="3"]'); await p.waitForTimeout(60); await guarda(p, chi + ' bersaglio', { intera: TUTTO }); await p.click('#annulla'); }
    await p.click('#cambia'); await guarda(p, chi + ' cambio', { intera: TUTTO });
    // girando il telefono a metà lotta tutto si riadatta
    const [w, h] = MISURE[nome]; await p.setViewportSize({ width: h, height: w }); await guarda(p, chi + ' in piedi'); await p.setViewportSize({ width: w, height: h }); await guarda(p, chi + ' di nuovo', { intera: TUTTO });
  };
  // la draft: una schermata per ogni tipo di scelta, poi la squadra pronta
  const draft = async nome => {
    const p = await nuova(nome, { 'draft-meta': { regole: { tera: true, alterna: true } } }); await p.goto(base + '?veloce'); await p.click('#m-draft'); await p.click('#g-bot'); const viste = new Set(), t0 = Date.now();
    while (Date.now() - t0 < 30000) { const h = await p.textContent('h1'); if (!viste.has(h)) { viste.add(h); await guarda(p, `${nome} draft ${h}`); } if (h === 'Squadra pronta') break; await p.evaluate(() => { const l = [...document.querySelectorAll('.scelte>[data-o]')]; l[Math.floor(Math.random() * l.length)]?.click(); }); await p.waitForTimeout(8); }
    if (!viste.has('Squadra pronta')) return male(`${nome}: la draft non finisce, viste ${[...viste]}`);
    // la prima lotta fino in fondo: il pulsante per proseguire si vede senza scorrere
    await p.click('#via'); await p.waitForSelector('[data-mv]', { timeout: 20000 }); await p.click('#resa'); await p.waitForSelector('#avanti', { timeout: 20000 }); await guarda(p, `${nome} draft fine lotta`, { intera: '#avanti,.sfida button,.campo,.log' });
    await p.click('#avanti'); await p.waitForSelector('#via'); await guarda(p, `${nome} draft seconda lotta`); if (!/singolo/.test(await p.textContent('.tit p'))) male(`${nome}: la seconda lotta non è in singolo`);
  };
  const nomi = Object.keys(MISURE), coda = [...nomi.flatMap(x => [() => pagine(x), () => lotta(x, false), () => lotta(x, true)]), () => draft('iphone'), () => draft('browser'), () => scalata('iphone'), () => scalata('browser'), () => scalata('piccolo', 'r.mappa=9; r.grafo=null; r.strato=-1; r.squadra.forEach(m=>{m.set.level=80}); r.reliquie=["mirino","linfa","dado"]'), () => scalata('grande', 'r.mappa=8; r.grafo=null; r.strato=-1; r.squadra.forEach(m=>{m.set.level=80})')], solo = process.env.SOLO;
  const lista = solo ? coda.filter(f => new RegExp(solo).test(f + '')) : coda; await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = lista.shift());) await f(); }));
  return `${n} schermate guardate`;
});
