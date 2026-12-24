// Le schede dei Pokémon in una partita online, lette di continuo dai due lati mentre giocano due giocatori automatici: numeri interi, niente di segreto, e tutto giusto anche per chi è entrato nella stanza.
// Uso: node prove/schede-online.mjs [draft|coop|metro] [regole] [secondi]
import { prova, incontri } from './base.mjs';
import { giocatore } from './giocatore.mjs';
const [gioco='draft', regole='doppio,tera,mega,dyn',secondi=24]=process.argv.slice(2);
await prova('schede online, '+gioco, async ({ base, contesto, ascolta, male, foto }) => {
  const mem = { 'scalata-rapida': 1, 'draft-peer': { host: '127.0.0.1', port: await incontri(), path: '/', config: { iceServers: [] } }, 'draft-meta': { regole: Object.fromEntries(regole.split(',').map(x => [x, true])) } }, G = {};
  for (const n of 'AB') { G[n] = ascolta(await (await contesto(mem)).newPage(), n); await G[n].addInitScript(giocatore, { lento: 12 }); }
  await G.A.goto(base); await G.A.click('#m-online'); await G.A.click(`[data-g="${gioco}"]`); await G.A.fill('#nome', 'Ada'); await G.A.click('#crea'); await G.A.waitForFunction(() => /aperta/.test(document.querySelector('#stato')?.textContent), null, { timeout: 20000 });
  await G.B.goto(`${base}?stanza=${await G.A.textContent('.codice')}`); await G.B.fill('#nome', 'Bea'); await G.B.click('#entra');
  await Promise.all('AB'.split('').map(n => G[n].waitForSelector('.sfida', { timeout: 30000 })));
  const lette = { A: 0, B: 0 }, consumati = { A: 0, B: 0 }, t0 = Date.now();
  const leggi = n => G[n].evaluate(() => { const out = []; for (const e of document.querySelectorAll('.tocca:not([hidden]),.posto')) { const k = e.dataset.info; e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: -1 })); const s = document.querySelector('.scheda'); if (s) { out.push([k, s.innerText.replace(/\s+/g, ' '), [...document.querySelectorAll('#log,.statbar')].map(x => x.innerText).join('')]); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); } } return out; });
  while (Date.now() - t0 < secondi * 1000) { for (const n of 'AB') for (const [k, t, log] of await leggi(n).catch(e => { male(e.message.slice(0, 300)); return []; })) {
    lette[n]++; const nome = t.split(/ (?:Shiny )?Lv /)[0]; if (t.includes(`l'avversario vede ${nome} `)) male(`${n}: finta Illusione: ${t.slice(0, 120)}`);
    if (!k.startsWith('campo suo') && [...t.matchAll(/(\d+)\/(\d+) PP/g)].some(x => +x[1] < +x[2])) consumati[n]++; if (/undefined|NaN|\bnull\b|\[object/.test(t)) male('testo rotto: ' + t.slice(0, 300));
    if (k.startsWith('campo suo')) { if (/ Base /.test(t)) male('statistiche esatte dell\'avversario: ' + t.slice(0, 200)); if (/ PS /.test(t) && !/\d+% PS| KO /.test(t)) male('PS esatti: ' + t.slice(0, 200)); if (!log.includes(t.split(' ♂')[0].split(/ (Lv|\()/)[0].trim())) male('mai visto: ' + t.slice(0, 60)); }
    else if (!/Base|Trasformato/.test(t)) male('senza statistiche: ' + k + ' ' + t.slice(0, 200));
  } await new Promise(f => setTimeout(f, 90)); }
  for (const n of 'AB') if (lette[n] < 50 || !consumati[n]) male(`${n}: ${lette[n]} schede lette, ${consumati[n]} con PP consumati`);
  return [`schede lette ${JSON.stringify(lette)}, con PP consumati ${JSON.stringify(consumati)}`];
});
