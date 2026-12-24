// Obiettivi della Scalata: ognuno si raggiunge quando deve, dà il suo premio una volta sola, e le uova gratis si aprono senza spendere punti.
import { prova } from './base.mjs';
import { gioca } from './scalatore.mjs';

/** Gira nella pagina: prepara una partita con una squadra di draghi fortissima. cambia: istruzioni su r (la partita) e S (i sei draghi). */
function prepara(cambia) {
  const r = JSON.parse(localStorage['scalata2-run']), massimi = v => ({ hp: v, atk: v, def: v, spa: v, spd: v, spe: v });
  const drago = (n, item, ability, moves, nature) => ({ hp: 1, uid: n, set: { ...r.squadra[0].set, name: n, species: n, item, ability, moves, nature, level: 100, evs: { ...massimi(0), hp: 4, atk: 252, spe: 252 }, ivs: massimi(31), shiny: false } });
  const S = [
    drago('Dragonite', 'Leftovers', 'Multiscale', ['dragonclaw', 'earthquake', 'extremespeed', 'icepunch'], 'Adamant'), drago('Garchomp', 'Rocky Helmet', 'Rough Skin', ['dragonclaw', 'earthquake', 'stoneedge', 'firefang'], 'Jolly'),
    drago('Salamence', 'Expert Belt', 'Intimidate', ['dragonclaw', 'earthquake', 'fly', 'ironhead'], 'Jolly'), drago('Haxorus', 'Lum Berry', 'Mold Breaker', ['dragonclaw', 'earthquake', 'rockslide', 'ironhead'], 'Jolly'),
    drago('Kommo-o', 'Life Orb', 'Bulletproof', ['dragonclaw', 'closecombat', 'ironhead', 'earthquake'], 'Jolly'), drago('Baxcalibur', 'Focus Sash', 'Thermal Exchange', ['iciclecrash', 'dragonclaw', 'earthquake', 'iceshard'], 'Jolly'),
  ];
  r.borsa = { ...r.borsa, pozione: 0, revive: 0 }; r.cure = 0; r.mono = null;
  new Function('r', 'S', cambia)(r, S); localStorage['scalata2-run'] = JSON.stringify(r);
}
await prova('obiettivi', async ({ base, apri, male, foto }) => {
  const raggiunti = new Set(), meta = p => p.evaluate(() => JSON.parse(localStorage['scalata-meta']));
  const controlla = (m, ids, dove) => ids.forEach(i => { if (m.obiettivi?.[i]) raggiunti.add(i); else male(`${dove}: "${i}" non raggiunto`); });
  const inizio = await apri(); await inizio.goto(base + '?veloce'); await inizio.click('#m-rogue'); await inizio.click('#nuova'); await inizio.click('.scelte [data-sp]'); await inizio.click('#parti'); await inizio.waitForSelector('[data-n]');
  const elenco = await inizio.evaluate(async () => (await import('./obiettivi.js')).OBIETTIVI.map(o => ({ id: o.id, premio: o.premio })));
  const ids = await inizio.evaluate(async () => (await import('./linee.js')).NEL_DEX.slice(0, 400)), partita = await inizio.evaluate(() => JSON.parse(localStorage['scalata2-run']));
  const premi = l => elenco.filter(o => l.includes(o.id)).reduce((t, o) => ({ punti: t.punti + (o.premio.punti || 0), comune: t.comune + (o.premio.uovo === 'comune'), raro: t.raro + (o.premio.uovo === 'raro') }), { punti: 0, comune: 0, raro: 0 });

  /** Quelli che si leggono da ciò che si è già fatto. */
  const daiProgressi = async () => {
    const l = ['dex50', 'dex150', 'dex400', 'shiny', 'giorno5', 'bot', 'torre', 'amico', 'coop'], sfida = x => ({ id: 's' + x.io, quando: Date.now(), metro: false, altro: 'Bea', mia: [], sua: [], ...x });
    const p = await apri({ 'scalata-meta': { dex: Object.fromEntries(ids.map(x => [x, 2])), shiny: { pidgey: 2 }, sfideGiorno: 5, punti: 7 }, 'draft-meta': { vinte: 1, record: 10 }, 'draft-storico': [sfida({ io: 2, suo: 0 }), sfida({ coop: true, io: 8, suo: 0 })] });
    const menu = async () => { await p.click('#m-rogue'); await p.waitForSelector('#obiettivi'); return meta(p); };
    await p.goto(base + '?veloce'); let m = await menu(); controlla(m, l, 'progressi');
    const a = premi(l); if (m.punti !== 7 + a.punti || m.omaggi.comune !== a.comune || m.omaggi.raro !== a.raro) male(`premi sbagliati: ${m.punti} punti, ${JSON.stringify(m.omaggi)} invece di ${JSON.stringify(a)}`);
    await p.reload(); if ((await menu()).punti !== m.punti) male('i premi si ripetono riaprendo il menu');
    for (const k of ['raro', 'comune']) {
      const prima = await meta(p); await p.click(`[data-uovo="${k}"]`); await p.waitForSelector('#ok'); m = await meta(p); await p.click('#ok');
      if (m.punti !== prima.punti || m.omaggi[k] !== prima.omaggi[k] - 1 || m.compagni.length !== prima.compagni.length + 1) male(`uovo gratis (${k}): punti da ${prima.punti} a ${m.punti}, gratis da ${prima.omaggi[k]} a ${m.omaggi[k]}`);
    }
    await p.click('#obiettivi'); await foto(p, 'obiettivi');
  };
  /** Quelli che arrivano giocando. */
  const inLotta = async (nome, l, cambia) => {
    const p = await apri({ 'scalata2-run': partita, 'scalata-meta': {} }); await p.goto(base + '?veloce'); await p.evaluate(prepara, cambia);
    await p.reload(); await p.click('#m-rogue'); await p.click('#cont'); if (nome === 'finale') await p.click('[data-n]:not([disabled])');      // la via di sinistra
    const e = await p.evaluate(gioca, { fine: Date.now() + 40000, basta: l }), m = await meta(p); controlla(m, l, `${nome} (${e.fine})`);
    const a = premi(Object.keys(m.obiettivi || {})); if ((m.omaggi?.comune || 0) !== a.comune || (m.omaggi?.raro || 0) !== a.raro) male(`${nome}: uova ${JSON.stringify(m.omaggi)} invece di ${JSON.stringify(a)}`);
    if (l.some(x => !m.obiettivi?.[x])) await foto(p, 'obiettivi-' + nome);
  };
  const capo = 'r.strato = r.grafo.strati.length - 1; r.pos = 0; r.percorso = r.grafo.strati.map(() => 0); r.inCorso = "boss";', nodo = 'r.strato = 0; r.pos = 0; r.percorso = [0];';
  const lega = 'r.squadra = S; r.diff = "difficile"; r.doppio = true; r.mappa = 9; r.medaglie = [0, 1, 2, 3, 4, 5, 6, 7]; r.reliquie = ["mirino", "guscio", "grazia", "linfa", "rugiada", "respiro", "velo", "lente", "rivalsa", "scudo", "scatto"];';
  await Promise.all([
    daiProgressi(),
    inLotta('palestra', ['m1', 'm4', 'cure3', 'mono3', 'pochi', 'intatti'], `r.squadra = S.slice(0, 3); r.mappa = 3; r.medaglie = [0, 1, 2]; ${capo}`),
    inLotta('ottava palestra', ['m8'], `r.squadra = S; r.mappa = 7; r.medaglie = [0, 1, 2, 3, 4, 5, 6]; ${capo}`),
inLotta('finale', ['rivale'], `${lega} r.strato = -1; r.pos = null; r.grafo = null; r.percorso = [];`),
    inLotta('campione', ['lega', 'dura', 'cure', 'mono'], `${lega} r.boss = 4; ${capo}`),
    inLotta('leggendario', ['legg'], `r.squadra = S; r.mappa = 4; ${nodo} r.grafo.strati[0][0].tipo = r.inCorso = "leggendario";`),
    inLotta('reliquie', ['rel6'], `r.squadra = S; r.reliquie = ["mirino", "guscio", "grazia", "linfa", "rugiada"]; ${nodo} r.inCorso = "evoluzione"; r.coda = [{ t: "reliquia", opz: ["velo", "lente", "scudo"] }];`),
  ]);
  const mancano = elenco.filter(o => !raggiunti.has(o.id)); if (mancano.length) male(`non raggiunti: ${mancano.map(o => o.id)}`);
  return `${raggiunti.size} obiettivi raggiunti su ${elenco.length}`;
});
