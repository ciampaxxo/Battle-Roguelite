// Un giocatore automatico affronta la Scalata. Uso: node prove/scalata.mjs [facile|normale|difficile] [partite] [secondi]
// Serve a trovare errori e a misurare la difficoltà: stampa medaglie, reliquie e squadra di ogni partita.
// PREPARA contiene istruzioni che cambiano la partita appena iniziata (r), per esempio PREPARA="r.mappa=8; r.grafo=null; r.strato=-1".
// SENZA=1 rifiuta le reliquie, per misurare quanto contano. LOG=1 stampa ogni passo.
import { prova } from './base.mjs';
import { gioca } from './scalatore.mjs';
const [diff = 'normale', partite = 2, secondi = 45] = process.argv.slice(2), { PREPARA, SENZA, LOG } = process.env;

prova(`scalata ${diff}`, async ({ base, apri, male, foto }) => {
  const fine = Date.now() + secondi * 1000;
  // quattro alla volta: di più rallentano il caricamento delle pagine
  const righe = []; let prossima = 0; const gioca1 = async k => {
    const pg = await apri(); await pg.goto(base + '?veloce'); await pg.click('#m-rogue'); await pg.click('#nuova'); await pg.click(`[data-diff="${diff}"]`); await pg.click('.scelte [data-sp]'); if (diff === 'difficile') await pg.click('.scelte [data-sp]:nth-child(2)'); await pg.click('#parti');
    const riprendi = async () => { await pg.reload(); await pg.click('#m-rogue'); await pg.click('#cont'); };
    if (PREPARA) { await pg.evaluate(x => { const r = JSON.parse(localStorage['scalata2-run']); new Function('r', x)(r); localStorage['scalata2-run'] = JSON.stringify(r); }, PREPARA); await riprendi(); }
    let e; for (;;) { e = await pg.evaluate(gioca, { fine, SENZA }); if (LOG) console.log(e.passi.join('\n')); if (!e.ricarica) break; await riprendi(); }
    if (e.fine === 'BLOCCATA') { male('Bloccata: ' + e.testo); await foto(pg, `scalata-${diff}-${k}`); } if (e.manca) male('Manca il riepilogo a fine scalata');
    const r = await pg.evaluate(() => { const m = JSON.parse(localStorage['scalata-meta'] || '{}'), r = JSON.parse(localStorage['scalata2-run'] || 'null'), s = m.storia?.[0]; return r ? { med: r.medaglie.length, mappa: r.mappa, tappa: r.strato + 1, reliquie: r.reliquie, squadra: r.squadra.map(x => x.set.name + ' ' + x.set.level) } : s && { med: s.med, mappa: s.mappa, tappa: s.tappa, reliquie: s.reliquie, da: s.da, lv: s.lv, lotte: s.lotte, squadra: s.squadra.map(x => `${x[0]} ${x[1]} (${x[2]} KO, ${x[3]}%)`) }; });
    righe[k] = `${e.fine}: ${r?.med} medaglie, mappa ${r?.mappa + 1} tappa ${r?.tappa}${r?.da ? `, ${r.da} (livello ${r.lv})` : ''}; ${r?.squadra.join(', ')}; reliquie: ${r?.reliquie?.join(' ')}`; await pg.context().close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (prossima < partite && Date.now() < fine) await gioca1(prossima++); }));
  const med = righe.map(x => +/(\d+) medaglie/.exec(x)?.[1]); return [...righe, `media ${(med.reduce((a, b) => a + b, 0) / med.length).toFixed(1)} medaglie in ${med.length} partite`];
});
