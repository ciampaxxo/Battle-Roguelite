// Le pagine fuori dalle lotte: si aprono tutte senza immagini rotte, i progressi si spostano da un browser all'altro, il promemoria della copia compare quando serve, gli errori si possono segnalare.
import { prova } from './base.mjs';
await prova('pagine', async ({ base, apri, contesto, ascolta, male, foto }) => {
  const vero = (x, t) => { if (!x) male(t); }, GIORNO = 864e5;
  const rotte = async (p, dove) => { await p.waitForTimeout(250); const l = await p.evaluate(() => [...document.images].filter(x => x.complete && !x.naturalWidth && x.offsetParent).map(x => x.getAttribute('src'))); if (l.length) male(`${dove}: immagini rotte ${l.slice(0, 5)}`); const largo = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (largo > 1) male(`${dove}: la pagina è più larga dello schermo di ${largo} px`); };
  const scheda = (k, x = {}) => ({ quando: Date.now() - k * GIORNO, diff: 'normale', vetta: false, med: k, consiglio: 0, mappa: k, tappa: 3, da: 'Allenatore Fabio', lv: 30, con: 'Pikachu', lotte: 12, turni: 80, punti: 9, reliquie: ['mirino', 'linfa'], squadra: [['pikachu', 32, 4, 350], ['pidgey', 28, 1, 90]], ...x });
  const dex = l => Object.fromEntries(l.map(x => [x, 2])), presi = ['bulbasaur', 'charmander', 'squirtle', 'pidgey', 'pikachu', 'eevee', 'snorlax', 'dratini', 'mew', 'togepi', 'larvitar', 'ralts'];
  const memoria = { 'scalata-meta': { punti: 500, scalate: 9, vittorie: 1, dex: dex(presi), compagni: ['bulbasaur', 'eevee', 'dratini'], compagniShiny: ['eevee'], shiny: { eevee: 2 }, storia: [scheda(1), scheda(3), scheda(8, { vetta: true, diff: 'difficile' })], obiettivi: { m1: '2026-12-01' }, omaggi: { comune: 1 } }, 'draft-meta': { nome: 'Ada', vinte: 3, perse: 1, metroV: 2, metroP: 1 }, 'draft-storico': [{ id: 'x', quando: Date.now(), metro: false, altro: 'Beatrice', io: 2, suo: 1, mia: ['mew'], sua: ['ditto'] }, { id: 'y', quando: Date.now(), coop: true, metro: false, altro: 'Beatrice', io: 5, suo: 0, mia: ['mew'], sua: ['ditto'] }] };

  const giro = async (dove, viewport) => {
    const p = await apri(memoria, { viewport }, dove); await p.goto(base); await p.waitForSelector('#m-rogue'); await rotte(p, dove + ' iniziale');
    await p.click('#m-rogue'); await rotte(p, dove + ' Scalata');
    for (const [b, t] of [['#obiettivi', 'Obiettivi'], ['#storia', 'Le tue scalate'], ['#dex', 'Pokédex']]) { await p.click(b); await rotte(p, `${dove} ${t}`); await foto(p, `pagina-${dove}-${b.slice(1)}`); await p.reload(); await p.click('#m-rogue'); }
    await p.reload(); await p.click('#m-draft'); await rotte(p, dove + ' Draft'); await p.click('#modi'); await p.click('#m-online'); await rotte(p, dove + ' Online');
    vero(/insieme fino a 5 su 8/.test(await p.textContent('.storico summary')), `${dove}: lo storico non mostra la cooperativa`);
    await p.click('#esci'); await p.click('#impost'); await rotte(p, dove + ' Impostazioni'); await foto(p, `pagina-${dove}-impostazioni`);
  };
  const progressi = async () => {
    const p = await apri(memoria); await p.goto(base); await p.waitForSelector('#m-rogue'); vero(await p.$('#copia-ora'), 'non compare il promemoria della copia'); await foto(p, 'promemoria');
    await p.click('#copia-poi'); vero(!await p.$('#copia-ora'), '"Più tardi" non chiude il promemoria');
    await p.evaluate(g => { localStorage.copia = JSON.stringify({ rinvio: Date.now() - g }); }, GIORNO); await p.reload(); await p.waitForSelector('#copia-ora');
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#copia-ora')]); await p.waitForFunction(() => !document.querySelector('#copia-ora'));
    await p.evaluate(g => { localStorage.copia = JSON.stringify({ fatta: Date.now() - 15 * g }); }, GIORNO); await p.reload(); await p.waitForSelector('#m-rogue'); vero(await p.$('#copia-ora'), 'dopo due settimane il promemoria non torna');
    const nuovo = await apri({}); await nuovo.goto(base); await nuovo.waitForSelector('#m-rogue'); vero(!await nuovo.$('#copia-ora'), 'il promemoria compare anche a chi non ha progressi');
    await nuovo.click('#impost'); await nuovo.setInputFiles('#p-apri', await file.path()); await nuovo.waitForSelector('#m-rogue', { timeout: 8000 }).catch(async () => male(`il file non si carica: ${await nuovo.textContent('#p-errore')}`));
    const m = await nuovo.evaluate(() => [localStorage['scalata-meta'], localStorage['draft-meta'], localStorage['draft-storico']]), a = await p.evaluate(() => [localStorage['scalata-meta'], localStorage['draft-meta'], localStorage['draft-storico']]); vero(m.every((x, i) => x && JSON.stringify(JSON.parse(x)) === JSON.stringify(JSON.parse(a[i]))), 'i progressi caricati sono diversi da quelli salvati');
  };
  const errori = async () => {
    const c = await contesto(memoria, { permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); p.setDefaultTimeout(8000); await p.goto(base); await p.click('#m-rogue');
    vero(await p.isHidden('#guasto'), 'l\'avviso di errore compare senza motivo');
    await p.evaluate(() => { setTimeout(() => { throw new Error('ResizeObserver loop limit exceeded'); }); }); await p.waitForTimeout(100); vero(await p.isHidden('#guasto'), 'l\'avviso compare per un errore innocuo');
    await p.evaluate(() => { setTimeout(() => { throw new Error('prova di Ada con Beatrice'); }); Promise.reject(new Error('promessa rotta')); }); await p.waitForSelector('#guasto:not([hidden])'); await foto(p, 'guasto');
    await p.click('[data-g=copia]'); await p.waitForFunction(() => /Copiati/.test(document.querySelector('#guasto').textContent)); const t = await p.evaluate(() => navigator.clipboard.readText());
    for (const [re, x] of [[/Battle Roguelite v\d/, 'la versione'], [/Browser: /, 'il browser'], [/Schermata: Scalata/, 'la schermata'], [/prova di/, 'l\'errore'], [/promessa rotta/, 'la promessa rifiutata'], [/gioco\.js|at /, 'il punto del codice']]) vero(re.test(t), `nei dettagli manca ${x}: ${t.slice(0, 400)}`);
    vero(!/\bAda\b|Beatrice/.test(t), 'nei dettagli ci sono i nomi dei giocatori');
    await p.click('[data-g=chiudi]'); vero(await p.isHidden('#guasto'), 'l\'avviso non si chiude');
    await p.goto(base); await p.click('#impost'); await p.click('#dettagli'); await p.waitForFunction(() => /copiati/i.test(document.querySelector('#toast').textContent));
    // un file che non arriva: niente schermata ferma sul caricamento
    const q = await c.newPage(); await q.route(/gioco\.js/, r => r.abort()); await q.goto(base); await q.waitForFunction(() => /Riprova/.test(document.querySelector('.carica')?.textContent), null, { timeout: 8000 }).catch(() => male('se un file non si carica il gioco resta fermo senza dirlo'));
  };
  // le novità: chi arriva ora non le vede, chi ha già giocato sì, una volta sola; saltando qualche versione si vedono tutte quelle perse
  const novita = async () => {
    const apre = async (p, testo) => { await p.goto(base); await p.waitForSelector('#m-rogue'); await p.waitForTimeout(150); const t = await p.evaluate(() => document.querySelector('dialog.novita[open]')?.innerText || ''); vero(testo ? testo.every(x => t.includes(x)) : !t, `novità: ${testo ? 'manca ' + testo.filter(x => !t.includes(x)) : 'compaiono senza motivo'} in "${t.slice(0, 200)}"`); };
    const [a, b, c] = await Promise.all([apri({}, { novita: true }), apri(memoria, { novita: true, viewport: { width: 390, height: 844 } }), apri(memoria, { novita: true })]), v = '1.32';
    await apre(a); await apre(a);
    await apre(b, ['Novità della versione', 'Ho capito']); await rotte(b, 'novità'); await foto(b, 'novita'); await b.click('#capito'); vero(!await b.$('dialog.novita'), 'la finestra delle novità non si chiude'); await apre(b);
    await b.click('#impost'); await b.click('#novita'); await b.click('.novita summary'); await rotte(b, 'novità vecchie'); await foto(b, 'novita-tutte'); await b.keyboard.press('Escape'); vero(!await b.$('dialog.novita'), 'le novità non si chiudono con Esc');
    await c.goto(base); await c.evaluate(() => { localStorage.novita = '1.28'; }); await apre(c, ['Che cosa è cambiato', 'Versione ' + v, 'Versione 1.29', 'Versioni precedenti']); vero(!/Versione 1\.28/.test(await c.evaluate(() => { const d = document.querySelector('.novita').cloneNode(true); d.querySelector('details').remove(); return d.textContent; })), 'tra le novità ce n\'è una già vista'); await foto(c, 'novita-saltate');
  };
  await Promise.all([novita(), giro('telefono', { width: 390, height: 844 }), giro('computer', { width: 1366, height: 768 }), progressi(), errori()]);
});
