// Il limite di 5 reliquie: chi le ha tutte può sostituirne una o tenere le sue, anche ricaricando la pagina a metà.
import { prova } from './base.mjs';
await prova('limite delle reliquie', async ({ base, apri, male, foto }) => {
  const vero = (x, t) => { if (!x) male(t); }, CINQUE = ['mirino', 'stivali', 'grazia', 'linfa', 'guscio'], uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const pg = await apri(); await pg.goto(base + '?veloce'); await pg.click('#m-rogue'); await pg.click('#nuova'); await pg.click('.scelte [data-sp]'); await pg.click('#parti'); await pg.waitForSelector('[data-n]');
  const inizio = await pg.evaluate(() => JSON.parse(localStorage['scalata2-run'])), tutte = await pg.evaluate(async () => Object.keys((await import('./reliquie.js')).RELIQUIE));
  const partita = p => p.evaluate(() => JSON.parse(localStorage['scalata2-run'])), entra = async p => { await p.goto(base + '?veloce'); await p.click('#m-rogue'); await p.click('#cont'); };
  /** Una partita nella prima tappa della terza mappa, con queste reliquie e la scelta di una nuova. */
  const con = async (reliquie, altro = {}, opz) => { const r = structuredClone(inizio); Object.assign(r, { mappa: 2, medaglie: [0, 1], strato: 0, pos: 0, percorso: [0], reliquie, coda: [], inCorso: 'evoluzione', borsa: { pozione: 3, revive: 2 } }, altro); r.grafo.strati[0][0].tipo = 'evento'; if (opz) r.coda = [{ t: 'reliquia', opz }]; const p = await apri({ 'scalata2-run': r }); await entra(p); return p; };
  const barra = async (p, t) => { await p.waitForSelector('[data-n]'); const x = await p.textContent('#reliquie'); vero(x.includes(t), `sulla mappa si legge "${x}" invece di "${t}"`); };
  await Promise.all([
    (async () => {      // sostituzione
      const p = await con(CINQUE, { stivali: 2 }, ['velo', 'lente', 'borsone']); await p.waitForSelector('[data-rel]'); await foto(p, 'reliquie-piene');
      vero(await p.locator('[data-lascia]').count() === 5 && await p.locator('[data-lascia][disabled]').count() === 5, 'le 5 reliquie da lasciare non sono in attesa di quella nuova');
      await p.locator('[data-lascia="mirino"]').click({ force: true }); vero(uguali((await partita(p)).reliquie, CINQUE), 'si perde una reliquia senza averne scelta una nuova');
      await p.click('[data-rel="velo"]'); await p.click('[data-rel="borsone"]'); vero(/Quale lasci per Borsone/.test(await p.textContent('#qui')), 'non si può cambiare idea su quella nuova'); await foto(p, 'reliquie-cambio');
      await entra(p); vero(uguali((await partita(p)).reliquie, CINQUE), 'ricaricando la pagina a metà le reliquie cambiano'); await p.click('[data-rel="borsone"]'); await p.click('[data-lascia="stivali"]'); await barra(p, '5 di 5');
      const r = await partita(p); vero(uguali(r.reliquie, ['mirino', 'borsone', 'grazia', 'linfa', 'guscio']), `dopo il cambio: ${r.reliquie}`); vero(!r.coda.length, 'la scelta resta in sospeso'); vero(r.borsa.pozione === 4 && r.borsa.revive === 3, 'il Borsone nuovo non dà la sua scorta');
      vero(!await p.$('.vola'), 'gli Stivali lasciati fanno ancora volare'); await foto(p, 'reliquie-mappa');
    })(),
    (async () => { const p = await con(CINQUE, { stivali: 2 }, ['velo', 'lente', 'borsone']); await p.click('#ann'); await barra(p, '5 di 5'); const r = await partita(p); vero(uguali(r.reliquie, CINQUE) && !r.coda.length && r.borsa.pozione === 3, 'rinunciando cambia qualcosa'); vero(await p.$('.vola') || r.grafo.strati[1].length < 2, 'gli Stivali tenuti non fanno volare'); })(),
    (async () => { const p = await con(CINQUE.slice(0, 4), { stivali: 3 }, ['velo', 'lente', 'borsone']); await p.waitForSelector('[data-rel]'); vero(!await p.$('[data-lascia]') && !await p.$('#ann'), 'sotto il limite chiede già quale lasciare'); await p.click('[data-rel="velo"]'); await barra(p, '5 di 5'); vero((await partita(p)).reliquie.length === 5, 'la quinta non si aggiunge'); })(),
    (async () => {      // dagli eventi: l'avviso, e gli Stivali senza più voli non tornano
      const p = await con(tutte.filter(x => !['stivali', 'velo', 'lente'].includes(x)), { stivali: 0, inCorso: 'evento', offerta: { mappa: 2, strato: 0, v: { e: 'patto', d: {} } } }); const e = p.locator('[data-ev]', { hasText: 'Stringi il patto' });
      vero(/potrai sostituirne una/.test(await e.textContent()), 'l\'evento non avvisa che si è al limite'); await e.click(); await p.click('#ok'); await p.waitForSelector('[data-rel]');
      const o = await p.$$eval('[data-rel]', l => l.map(x => x.dataset.rel).sort()); vero(uguali(o, ['lente', 'velo']), `proposte: ${o}`);
    })(),
  ]);
});
