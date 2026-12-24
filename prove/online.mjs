// Due giocatori automatici in una partita online. Uso: node prove/online.mjs [draft|metro|coop] [guasti] [seme] [secondi]
// Con "guasti" ogni tanto uno dei due ricarica, chiude la pagina, rientra da un altro browser o cade di colpo: alla fine i risultati devono combaciare.
// FACILE=1 in cooperativa mette avversari deboli, per arrivare in fondo. PONTE=1 blocca il collegamento diretto e passa dal ponte di riserva. REGOLE=doppio,tera sceglie le regole opzionali; con alterna si controlla che il formato cambi a ogni lotta, per tutti e due. SERIE=5 gioca al meglio di 5.
import { createRequire } from 'module';
import http from 'http';
import { prova, incontri } from './base.mjs';
import { giocatore, formatiSbagliati } from './giocatore.mjs';
const require = createRequire(import.meta.url), [gioco = 'draft', g2 = '', seme0 = 1, limite = 55] = process.argv.slice(2), guasti = g2 === 'guasti', { PONTE, FACILE, REGOLE = '', SERIE = 3 } = process.env;
let seme = +seme0; const caso = () => (seme = seme * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff, pausa = ms => new Promise(f => setTimeout(f, ms)), scegli = l => l[Math.floor(caso() * l.length)];
/** Un server del ponte fatto in casa; conta i messaggi che passano in chiaro. */
async function ponte() {
  const a = await require('aedes').Aedes.createBroker(), ws = require('ws'), s = http.createServer(), conti = { messaggi: 0, chiari: 0 };
  new ws.Server({ server: s }).on('connection', (c, r) => a.handle(ws.createWebSocketStream(c), r)); a.on('publish', (k, c) => { if (!c || k.topic.startsWith('$')) return; conti.messaggi++; if (/"t":|ciao/.test(k.payload.toString())) conti.chiari++; });
  s.unref(); await new Promise(f => s.listen(0, '127.0.0.1', f)); return { url: `ws://127.0.0.1:${s.address().port}/`, conti };
}
await prova(`online ${gioco}${guasti ? ' con disconnessioni, seme ' + seme0 : ''}${PONTE ? ', dal ponte' : ''}`, async ({ base, contesto, ascolta, male, foto, secondi }) => {
  const via = PONTE && await ponte(), memoria = { ...(process.env.SITO ? {} : { 'draft-peer': { host: '127.0.0.1', port: await incontri(), path: '/', config: { iceServers: [], ...(via ? { iceTransportPolicy: 'relay' } : {}) } } }), ...(via ? { 'draft-ponti': [via.url] } : {}), 'draft-meta': { regole: Object.fromEntries(REGOLE.split(',').filter(Boolean).map(x => [x, true])) } };
  const G = { A: {}, B: {} }, visti = [], eventi = [];      // visti: i messaggi arrivati all'ospite
  const pagina = async n => {
    const p = G[n].p = ascolta(await G[n].c.newPage(), n); if (FACILE) await p.route(/\/draft\.js/, async r => { const x = await r.fetch(), t = await x.text(), f = t.replace(/(avversari: )\[\[\d.*?\]\]/, '$1[[1, 0], [1, 0], [1, 0], [1, 0], [1, 0], [1, 0], [1, 0], [1, 0]]'); if (f === t) male('FACILE non trova gli avversari da indebolire'); await r.fulfill({ response: x, body: f }); });
    await p.addInitScript(giocatore, { lento: guasti ? 60 : 12, resa: guasti ? .03 : 0 });
    if (n === 'B') { await p.exposeFunction('__visto', t => { visti.push(t); }); await p.addInitScript(() => { const J = JSON.parse; JSON.parse = function (t, ...a) { const m = J.call(this, t, ...a); if (m?.t && typeof t === 'string' && m.t !== 'battito') window.__visto(t); return m; }; }); }
    return p;
  };
  for (const n of 'AB') { G[n].c = await contesto(memoria); await pagina(n); }
  const stato = n => G[n].p.evaluate(() => ({ ...__bot, fermo: Date.now() - __bot.ultimo, h: document.querySelector('h1')?.textContent || '', lotta: !!document.querySelector('.sfida'), turno: +[...document.querySelectorAll('#log .t')].at(-1)?.textContent.slice(6) || 0, offerta: [...document.querySelectorAll('[data-o]')].map(x => x.textContent).join('|'), barra: document.querySelector('#rete')?.hidden === false ? document.querySelector('#rete span')?.textContent : '' })).catch(() => ({ h: '?', fermo: 0 }));
  const a = G.A.p, b = G.B.p; await a.goto(base + '?veloce'); await a.click('#m-online'); await a.click(`[data-g="${gioco}"]`); await a.fill('#nome', 'Ada'); if (gioco !== 'coop') await a.click(`[data-n="${SERIE}"]`); await a.click('#crea');
  await a.waitForFunction(() => /aperta/.test(document.querySelector('#stato')?.textContent), null, { timeout: 20000 }); const codice = await a.textContent('.codice'), link = `${base}?stanza=${codice}&veloce`;
  await b.goto(link); await b.fill('#nome', '<b>Bea'); await b.click('#entra'); await b.waitForSelector('.fasi,#via,.sfida', { timeout: 30000 });
  const finiti = async () => { const s = [await stato('A'), await stato('B')]; return s[0].fine && s[1].fine ? s : null; };
  const guasto = async () => {
    const n = caso() < .5 ? 'A' : 'B', g = G[n], tipo = scegli(n === 'B' ? ['ricarica', 'altro browser', 'chiusa', 'scollegata'] : ['ricarica', 'chiusa', 'ricarica']);
    await g.p.evaluate(() => { localStorage['prova-ferma'] = 1; }); await pausa(150); const prima = await stato(n); if (prima.fine) return;
    if (tipo === 'ricarica') await g.p.reload();
    else if (tipo === 'chiusa') { await g.p.close(); await pausa(300 + caso() * 2500); await (await pagina(n)).goto(link); }
    else if (tipo === 'altro browser') { await g.c.close(); await pausa(400); g.c = await contesto({ ...memoria, 'prova-ferma': 1 }); await pagina(n); await g.p.goto(link); await g.p.fill('#nome', 'Bea2'); await g.p.click('#entra'); }
    else await g.p.evaluate(() => { dispatchEvent(new Event('pagehide')); });      // il collegamento muore ma la pagina resta aperta
    await g.p.waitForFunction(() => { const h = document.querySelector('h1')?.textContent || ''; return (document.querySelector('.sfida') || h && !/Rientro|Collegamento|Online|Battle Rog/.test(h)) && !document.querySelector('#app').inert; }, null, { timeout: 25000 }).catch(async () => { await foto(g.p, `online-${n}`); throw Error(`${n} non rientra dopo "${tipo}" da "${prima.lotta ? 'lotta, turno ' + prima.turno : prima.h}": ${JSON.stringify(await stato(n)).slice(0, 300)}`); });
    await pausa(250); const dopo = await stato(n);
    if (prima.offerta && dopo.offerta && prima.offerta !== dopo.offerta) male(`${n} dopo "${tipo}" trova altre proposte: ${prima.offerta.slice(0, 80)} / ${dopo.offerta.slice(0, 80)}`);
    if (prima.lotta && dopo.lotta && dopo.turno < prima.turno) male(`${n} dopo "${tipo}" torna dal turno ${prima.turno} al ${dopo.turno}`);
    eventi.push(`${n} ${tipo} (${prima.lotta ? 'lotta, turno ' + prima.turno : prima.h})`); await g.p.evaluate(() => { delete localStorage['prova-ferma']; });
  };
  let fine, poi = secondi() + 1;
  while (!(fine = await finiti())) {
    const s = [await stato('A'), await stato('B')];
    if (Math.min(s[0].fermo, s[1].fermo) > (guasti ? 25000 : 15000) || secondi() > +limite + 60) { await foto(G.A.p, 'online-A'); await foto(G.B.p, 'online-B'); male(`partita ferma: ${JSON.stringify(s).slice(0, 700)}`); break; }
    if (secondi() > +limite) break;
    if (guasti && secondi() > poi && !s.some(x => x.fine)) { await guasto(); poi = secondi() + .8 + caso() * 1.8; }
    await pausa(150);
  }
  const s = fine || [await stato('A'), await stato('B')], out = [`${s[0].fine || 'in corso: ' + s[0].h} / ${s[1].fine || 'in corso: ' + s[1].h}; ${s[0].lotte} lotte, tocchi ${s[0].tocchi} e ${s[1].tocchi}`];
  if (fine) {
    const n = x => x.fine.match(/(\d+) (?:a|di) (\d+)$/)?.slice(1).map(Number) || []; const [x, y] = [n(s[0]), gioco === 'coop' ? n(s[1]) : n(s[1]).reverse()]; if (x.length !== 2 || x.join() !== y.join()) male('i due risultati non combaciano');
    const nomi = p => p.evaluate(() => [...document.querySelectorAll('.scelte')].map(e => [...e.querySelectorAll('.dati .nome')].map(x => x.firstChild.textContent.trim()))), [sa, sb] = [await nomi(G.A.p), await nomi(G.B.p)], id = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
    const quanti = gioco === 'coop' ? 3 : 6; if (sa.length !== 2 || sa.flat().length !== quanti * 2 || sa[0].join() !== sb[1]?.join() || sa[1].join() !== sb[0].join()) male(`riepiloghi diversi: ${JSON.stringify([sa, sb])}`);
    if (gioco !== 'metro' && new Set(sa.flat()).size !== quanti * 2) male('uno stesso Pokémon in tutte e due le squadre');
    if (gioco === 'coop' && s[0].comanda.some(x => s[1].comanda.includes(x))) male(`tutti e due hanno comandato lo stesso Pokémon: ${s[0].comanda} / ${s[1].comanda}`);
    // l'altra squadra resta segreta fino alla lotta, e all'ospite non arrivano mai i dati interni di chi ospita
    // (non contano le proposte fatte all'ospite: un Pokémon che ha rifiutato può uscire dopo a chi ospita)
    const dati = visti.map(t => JSON.parse(t)), primi = dati.filter(d => d.t === 'copione' ? !d.lista.some(x => ['lotta', 'fine'].includes(x.t)) : ['draft', 'altro', 'capo', 'attesa'].includes(d.t));
    const prima = JSON.stringify(primi, (k, v) => k === 'offerta' ? undefined : v), proposti = JSON.stringify(primi.flatMap(d => d.P?.offerta || []));
    if (gioco !== 'coop') { const fuga = sa[0].filter(x => !sa[1].includes(x) && prima.includes(`"specie":"${id(x)}"`)); if (fuga.length) male(`squadra segreta trapelata: ${fuga}`); const rif = sa[0].filter(x => proposti.includes(`"specie":"${id(x)}"`)); if (rif.length) out.push(`rifiutati dall'ospite e presi da chi ospita: ${rif}`); }
    const vietate = visti.filter(t => /"(seme|scelte|capi|parti|chiave|avv)":/.test(t)).length; if (vietate) male(`${vietate} messaggi con dati interni`);
    out.push(`messaggi all'ospite ${visti.length}, il più lungo ${Math.max(...visti.map(t => t.length))} byte`);
    const st = await Promise.all('AB'.split('').map(n => G[n].p.evaluate(() => JSON.parse(localStorage['draft-storico'] || '[]')))); if (st.some(l => l.length !== 1 || !!l[0].coop !== (gioco === 'coop'))) male(`storico sbagliato: ${JSON.stringify(st).slice(0, 300)}`);
    if (!guasti) { await G.A.p.click('#ancora'); await G.B.p.waitForFunction(() => document.querySelector('.fasi,#via,.sfida'), null, { timeout: 15000 }); out.push('nuova partita con la stessa stanza: ok'); }
  } else if (!guasti && gioco !== 'coop') male('la partita non è finita in tempo');
  if (/alterna/.test(REGOLE)) { const l = s.flatMap(x => x.formati), no = gioco === 'draft' ? formatiSbagliati(l) : l.filter(x => !x.endsWith('[doppio]')); if (no.length || !l.length) male(`formati sbagliati: ${no.join('; ') || 'nessuna lotta'}`); out.push(`formati: ${[...new Set(s[0].formati)].join('; ')}`); }
  if (via) { out.push(`ponte: ${via.conti.messaggi} messaggi, ${via.conti.chiari} in chiaro`); if (!via.conti.messaggi || via.conti.chiari) male('il ponte non è stato usato o ha visto messaggi in chiaro'); }
  return [...out, ...(eventi.length ? [`${eventi.length} disconnessioni: ${eventi.join(', ')}`] : [])];
});
