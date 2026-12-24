// Il giocatore automatico della draft: vive dentro la pagina (addInitScript) e continua anche dopo una ricarica. Lascia i conti in window.__bot.
// Si ferma mentre localStorage['prova-ferma'] esiste. lento: millisecondi tra un tocco e l'altro.
export function giocatore({ lento = 10, resa = 0 } = {}) {
  const b = window.__bot = { tocchi: 0, lotte: 0, fine: '', comanda: [], formati: [], ultimo: Date.now() };
  const q = s => [...document.querySelectorAll(s)].filter(x => !x.disabled && x.offsetParent), caso = l => l[Math.floor(Math.random() * l.length)], ha = (l, r) => l.filter(x => r.test(x.textContent));
  const scelta = () => {
    const h = document.querySelector('h1')?.textContent || '';
    if (/Hai vinto la sfida|^Vince |completata!|^(Scalata|Cooperativa) finita/.test(h)) { b.fine = `${h} ${document.querySelector('.tit p')?.textContent || ''}`.trim(); return; }
    if (q('#avanti')[0]) { b.lotte++; return q('#avanti')[0]; }
    for (const s of ['.scelte>[data-o]', '[data-r]', '#via']) if (q(s).length) return caso(q(s));
    const mira = q('[data-loc]'); if (mira.length) return caso(ha(mira, /Avversario/).length && Math.random() < .95 ? ha(mira, /Avversario/) : mira);
    if (q('#indietro')[0] && Math.random() < .04) return q('#indietro')[0];
    if (q('#tutti')[0] && Math.random() < .5) return q('#tutti')[0];
    const mosse = q('[data-mv]');
    if (mosse.length) {
      const chi = document.querySelector('.turno-di')?.textContent.replace(/^Che cosa fa |\?$/g, ''); if (chi && !b.comanda.includes(chi)) b.comanda.push(chi);
      if (Math.random() < resa && q('#resa')[0]) return q('#resa')[0];
      if (Math.random() < .06 && q('#cambia')[0]) return q('#cambia')[0];
      if (Math.random() < .1 && q('[data-pot][aria-pressed=false]').length) return caso(q('[data-pot]'));
      const forti = ha(mosse, /superefficace/), attacchi = mosse.filter(x => !/Stato|nessun effetto/.test(x.textContent)); return caso(forti.length ? forti : attacchi.length ? attacchi : mosse);
    }
    return caso(q('[data-sw]'));
  };
  const segna = () => {      // ogni lotta con il punteggio di partenza e quanti Pokémon per parte ha in campo
    const t = document.querySelector('.sfida .mu')?.textContent, z = document.querySelector('[data-info="campo mio 1"]'); if (t && z) { const x = `${t} [${z.hidden ? 'singolo' : 'doppio'}]`; if (b.formati.at(-1) !== x) b.formati.push(x); }
  };
  setInterval(() => { segna(); if (localStorage['prova-ferma'] || document.querySelector('#app')?.inert || b.fine) return; const e = scelta(); if (e) { b.tocchi++; b.ultimo = Date.now(); e.click(); } }, lento);
}
/** Con le lotte alternate le pari (la prima, la terza…) sono in doppio, le altre in singolo, e chi gioca lo legge prima. Restituisce quelle sbagliate. */
export const formatiSbagliati = l => l.filter(x => { const [, a, b, k] = /: (\d+) a (\d+)|^Avversario (\d+)/.exec(x) || [], n = k ? k - 1 : +a + +b, d = n % 2 ? 'singolo' : 'doppio'; return !(x.includes(`lotta in ${d} [`) && x.endsWith(`[${d}]`)); });
