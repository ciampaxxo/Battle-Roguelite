// Prova ogni scelta di ogni evento della Scalata, ricaricando la pagina a metà: l'effetto deve restare e non ripetersi.
import { prova } from './base.mjs';
prova('eventi', async ({ base, apri, male, foto }) => {
  const pg = await apri(); await pg.goto(base + '?veloce'); await pg.click('#m-rogue'); await pg.click('#nuova'); await pg.click('.scelte [data-sp]'); await pg.click('#parti'); await pg.waitForSelector('[data-n]');
  const elenco = await pg.evaluate(async () => Object.entries((await import('./eventi.js')).eventi({ run: { squadra: [], borsa: {} }, ritratto: () => '', oggetto: () => '' })).map(([k, x]) => [k, x.scelte.length, x.scelte.map(s => !!s.chi), x.scelte.map(s => !!s.lotta)]));
  const inizio = await pg.evaluate(() => ({ run: JSON.parse(localStorage['scalata2-run']), meta: JSON.parse(localStorage['scalata-meta']) })), lavori = elenco.flatMap(([k, n, chi, lotta]) => [...Array(n)].map((_, i) => ({ k, i, chi: chi[i], lotta: lotta[i] })));
  const righe = [], stato = p => p.evaluate(() => { const r = JSON.parse(localStorage['scalata2-run']); return JSON.stringify([r.squadra.map(m => [m.set.species, m.set.level, Math.round(m.hp * 100), m.set.item]), r.borsa, r.reliquie, r.coda.map(c => c.t), r.patto]); });
  await Promise.all([...Array(4)].map(async (_, w) => {
    const p = w ? await apri({ 'scalata-meta': inizio.meta, 'scalata2-run': inizio.run }) : pg;
    if (w) await p.goto(base + '?veloce');
    for (let l; (l = lavori.shift());) {
      const nome = `${l.k} ${l.i + 1}`;
      try {
        await p.evaluate(([k, run]) => {
          const r = structuredClone(run), copia = (m, x) => ({ ...structuredClone(m), uid: m.uid + x }); r.squadra = [r.squadra[0], copia(r.squadra[0], 'b'), copia(r.squadra[0], 'c')]; r.squadra.forEach((m, i) => { m.hp = .8; m.set.level = 4 + i; });      // livelli bassi: nessuno si evolve
          r.borsa = { pozione: 3, revive: 2 }; r.mappa = 2; r.medaglie = ['Fire', 'Water']; r.strato = 0; r.pos = 0; r.percorso = [0]; r.grafo.strati[0][0].tipo = 'evento'; r.inCorso = 'evento'; r.offerta = k === 'ferito' ? null : { mappa: 2, strato: 0, v: { e: k, d: {} } };
          localStorage['scalata2-run'] = JSON.stringify(r);
        }, [l.k, inizio.run]);
        const riprendi = async () => { await p.goto(base + '?veloce'); await p.click('#m-rogue'); await p.click('#cont'); };
        await riprendi();
        if (l.k === 'ferito') { for (let n = 0; n < 200 && !/ferito/.test(await p.textContent('h1')); n++) { await p.evaluate(() => { const r = JSON.parse(localStorage['scalata2-run']); r.offerta = null; r.visti = 'mercante altare nebbia duello nido fontana carte frana patto maestra zaino'.split(' '); localStorage['scalata2-run'] = JSON.stringify(r); }); await riprendi(); } }
        await p.waitForSelector('[data-ev]'); const prima = await stato(p); if (await p.$(`[data-ev="${l.i}"][disabled]`)) { male(`${nome}: scelta spenta`); continue; }
        if (process.env.FOTO && !l.i) await foto(p, 'evento-' + l.k);
        await p.click(`[data-ev="${l.i}"]`); if (l.chi) await p.click('[data-i]:not([disabled])');
        if (l.lotta) { await p.waitForSelector('.sfida'); righe.push(`${nome}: lotta`); continue; }
        await p.waitForSelector('#ok'); const dopo = await stato(p), detto = await p.textContent('.annuncio');
        await riprendi(); if (await stato(p) !== dopo) male(`${nome}: ricaricando la pagina cambia qualcosa\n${dopo}\n${await stato(p)}`);
        for (let n = 0; n < 40 && !await p.$('[data-n]'); n++) await p.evaluate(() => { const q = s => [...document.querySelectorAll(s)].filter(x => !x.disabled && x.offsetParent); if (q('[data-mn]').length) { q('[data-mn]')[0].click(); return q('[data-dim]')[0]?.click(); } (q('[data-rel]')[0] || q('[data-k]')[0] || q('#avanti')[0] || (!q('[data-i]').length && q('[data-it]')[0]) || q('[data-i]')[0] || q('#salta')[0] || q('#ann')[0] || q('[data-sp]')[0] || q('#ok')[0])?.click(); });
        if (!await p.$('[data-n]')) male(`${nome}: non si torna alla mappa (${await p.textContent('h1')})`);
        else if ((await p.evaluate(() => JSON.parse(localStorage['scalata2-run']).coda.length))) male(`${nome}: resta una scelta in sospeso`);
        const fine = await stato(p); if (fine === prima && !/Non succede|sta bene|buone mani|Carta sbagliata/.test(detto)) male(`${nome}: non cambia niente (${detto})`);
        righe.push(`${nome}: ${detto}`);
      } catch (e) { male(`${nome}: ${e.message.slice(0, 200)}`); await foto(p, 'evento-' + l.k + l.i); }
    }
  }));
  return process.env.LOG ? righe.sort() : `${righe.length} scelte provate`;
});
