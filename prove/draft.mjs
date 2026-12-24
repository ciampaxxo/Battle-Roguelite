// Partite intere della draft contro il computer: sfida, battaglia Metronomo e scalata, anche in doppio e con tutte le regole. Uso: node prove/draft.mjs [secondi al massimo]
import { prova } from './base.mjs';
import { giocatore } from './giocatore.mjs';
const LIMITE = +process.argv[2] || 55, tutte = { doppio: true, mega: true, z: true, dyn: true, tera: true, abil: true, leg: true, sup: true };
const PARTITE = [['sfida', '#g-bot', {}], ['sfida in doppio, tutte le regole', '#g-bot', tutte], ['Metronomo', '#g-metro', {}], ['scalata', '#g-scalata', {}], ['scalata in doppio', '#g-scalata', { doppio: true }]];
await prova('draft contro il computer', async ({ base, apri, male, foto }) => Promise.all(PARTITE.map(async ([nome, bottone, regole], n) => {
  const p = await apri({ 'draft-meta': { regole } }, {}, nome); await p.addInitScript(giocatore, {}); await p.goto(base + '?veloce');
  await p.click('#m-draft'); await p.click(bottone);
  // a metà si ricarica la pagina: la partita salvata deve ripartire dal menu
  await p.waitForFunction(() => __bot.tocchi > 40, null, { timeout: 30000 }); await p.reload(); await p.click('#m-draft');
  if (!await p.$('#cont')) { male(`${nome}: dopo una ricarica non si può riprendere`); return nome; } await p.click('#cont');
  let s; do { await p.waitForTimeout(300); s = await p.evaluate(() => ({ ...__bot, fermo: Date.now() - __bot.ultimo, h: document.querySelector('h1')?.textContent, t: performance.now() / 1000 })); } while (!s.fine && s.fermo < 12000 && s.t < LIMITE);
  if (!s.fine) { await foto(p, 'draft-' + n); male(`${nome}: ferma da ${Math.round(s.fermo / 1000)} s su "${s.h}"`); }
  const m = await p.evaluate(() => JSON.parse(localStorage['draft-meta']));
  if (s.fine && bottone !== '#g-scalata') {
    const conti = [m.vinte || 0, m.perse || 0, m.metroV || 0, m.metroP || 0], atteso = (/Hai vinto/.test(s.fine) ? 0 : 1) + (bottone === '#g-metro' ? 2 : 0);
    if (conti.some((x, i) => x !== +(i === atteso))) male(`${nome}: conti sbagliati ${conti} dopo "${s.fine}"`);
    if (!await p.$('#altra')) male(`${nome}: manca il pulsante per rigiocare`);
  }
  return `${nome}: ${s.fine || s.h}, ${s.lotte} lotte, ${s.tocchi} tocchi`;
})));
