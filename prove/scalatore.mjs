// Il giocatore automatico della Scalata, usato da scalata.mjs e obiettivi.mjs.
/** Gira dentro la pagina: tiene la squadra in forze, cattura fino a sei Pokémon e attacca con la mossa migliore. */
/** vedi: nome di una funzione della pagina da aspettare a ogni schermata nuova, prima di toccare qualcosa. */
export async function gioca({ fine, SENZA, basta, vedi }) {
  const { Dex } = await import('./engine/showdown.js'), $ = s => document.querySelector(s), q = s => [...document.querySelectorAll(s)].filter(x => !x.disabled && x.offsetParent), caso = l => l[Math.floor(Math.random() * l.length)], tocca = x => { x?.click(); return !!x; };
  const partita = () => JSON.parse(localStorage['scalata2-run'] || 'null'), passi = [], stima = (b, base) => base * (b.textContent.includes('superefficace') ? 2 : b.textContent.includes('poco') ? .5 : b.textContent.includes('nessun') ? 0 : 1);
  const mossa = (v, sp) => v.category === 'Status' ? 25 : v.basePower * (Array.isArray(v.multihit) ? 3 : v.multihit || 1) * (sp.types.includes(v.type) ? 1.5 : 1) * ((v.category === 'Physical') === (sp.baseStats.atk >= sp.baseStats.spa) ? 1.2 : .7) * (v.accuracy === true ? 1 : v.accuracy / 100) * (v.flags.charge || v.flags.recharge || v.selfdestruct || v.ohko || ['focuspunch', 'dreameater'].includes(v.id) ? .3 : 1);
  const passo = h => {
    if (q('#ok')[0]) return tocca($('#ok'));
    if (q('#vai')[0]) return tocca($('#vai'));
    if (q('[data-n]').length) {
      const sq = q('[data-m]'), hp = sq.map(x => +x.dataset.hp), lv = sq.map(x => +x.dataset.lv), usa = (k, i) => { q(`[data-uso="${k}"]`)[0].click(); return tocca($(`[data-m="${i}"]`)); };
      if (q('[data-uso="revive"]')[0] && hp.some(v => v <= 0)) return usa('revive', hp.findIndex(v => v <= 0));
      const giu = hp.findIndex(v => v > 0 && v < 40); if (giu >= 0 && q('[data-uso="pozione"]')[0]) return usa('pozione', giu);
      const forte = lv.reduce((b, v, i) => v > lv[b] && hp[i] > 30 ? i : b, 0); if (forte > 0 && (hp[0] <= 30 || lv[forte] > lv[0])) { $(`[data-m="${forte}"]`).click(); return tocca($('#testa')); }
      const nodi = q('[data-n]'), nomi = nodi.map(x => x.getAttribute('aria-label').split('. ')[0].replace(/^(Capopalestra|Superquattro|Campionessa).*/, 'Capo'));
      const pref = (hp.filter(v => v < 50).length >= Math.max(1, hp.length / 2) ? ['Centro Pokémon'] : []).concat(hp.length < 6 ? ['Zona di cattura'] : [], Math.random() < .5 ? ['Disco raro', 'Strumenti', 'Evento'] : [], ['Allenatore', 'Pokémon selvatico', 'Capo', 'Allenatore esperto', 'Pokémon leggendario', 'Evento', 'Centro Pokémon', 'Disco raro', 'Strumenti', 'Zona di cattura', 'Scambio']);
      const k = pref.map(p => nomi.indexOf(p)).find(i => i >= 0) ?? 0; passi.push(`→ ${nomi[k]} [${hp.map((x, i) => `${lv[i]}:${x}%`)}]`); return tocca(nodi[k]);
    }
    const vie = q('[data-lascia]').filter(x => !x.hasAttribute('disabled')); if (vie.length) return tocca(caso([...vie, $('#ann')]));      // al limite: ne sostituisce una a caso, o rinuncia
    if (q('[data-rel]').length) { if (SENZA) { const r = partita(); r.coda = r.coda.filter(x => x.t !== 'reliquia'); localStorage['scalata2-run'] = JSON.stringify(r); return 'ricarica'; } return tocca(caso(q('[data-rel]'))); }
    if (q('[data-ev]').length) return tocca(caso(q('[data-ev]')));
    if (/si evolve/.test(h)) return tocca(q('[data-sp]')[0]);
    if (q('[data-sc]').length) return tocca($('#salta'));
    if (q('[data-k]').length) return tocca($('.testa').textContent.includes('piena') ? $('#salta') : q('[data-k]')[0]);
    if (q('#avanti').length) return tocca($('#avanti'));
    if (q('[data-mn]').length && document.querySelectorAll('[data-dim]').length) {      // impara la mossa nuova solo se è migliore della peggiore che ha
      const r = partita(), [, nome, lv] = h.match(/(.*), livello (\d+)/), viste = q('[data-mn]').length, off = x => x.nuove?.length ? x.nuove : r.offerta?.v?.[x.uid] || r.coda?.[0]?.v?.[x.uid] || r.premio?.opz?.find(o => o.v)?.v[x.uid];
      const m = r.squadra.filter(x => x.set.name === nome && x.set.level === +lv).find(x => off(x)?.length === viste) || r.squadra.find(x => x.set.name === nome), l = off(m) || [], sp = Dex.species.get(m.set.species), val = x => mossa(Dex.moves.get(x), sp);
      const su = l.map((x, i) => [val(x), i]).sort((a, b) => b[0] - a[0])[0] || [1, 0], giu = m.set.moves.map((x, i) => [val(x), i]).sort((a, b) => a[0] - b[0])[0];
      if (su[0] <= giu[0] && /Tieni/.test($('#ann').textContent)) return tocca($('#ann'));
      document.querySelectorAll('[data-mn]')[su[1]].click(); return tocca(document.querySelectorAll('[data-dim]')[giu[1]]);
    }
    for (const s of ['[data-mn]', '[data-r]', '[data-set]']) if (q(s).length) return tocca(q(s)[0]);
    if (q('[data-it]').length && (!q('[data-i]').length || Math.random() < .5)) return tocca(caso(q('[data-it]')));      // prima lo strumento, poi a chi darlo
    if (q('[data-i]').length) return tocca(q('[data-i]').at(-1));
    if (q('[data-loc]').length) { const n = q('[data-loc]').filter(b => /Avversario/.test(b.textContent)), l = n.length ? n : q('[data-loc]'); return tocca(l.map(b => [stima(b, 100) - (b.textContent.match(/(\d+)%/)?.[1] || 0) / 2, b]).sort((a, b) => b[0] - a[0])[0][1]); }
    if (q('[data-mv]').length) return tocca(q('[data-mv]').map(b => [stima(b, +(b.textContent.match(/(?:Fisico|Speciale) (\d+)/)?.[1] || 0)) + Math.random(), b]).sort((a, b) => b[0] - a[0])[0][1]);
    if (q('[data-sw]').length) return tocca(q('[data-sw]')[0]);
    return tocca(q('#ann,#salta')[0]);
  };
  let ultimo = Date.now(), vista = '';
  while (Date.now() < fine) {
    if (basta?.every(o => JSON.parse(localStorage['scalata-meta'] || '{}').obiettivi?.[o])) return { fine: 'obiettivi raggiunti', passi };
    const h = $('h1')?.textContent || ''; if (/^Scalata finita|^Hai vinto la Lega/.test(h)) return { fine: h, passi, manca: !$('.resoconto .conti') };
    if (h && h !== vista) { passi.push(vista = h); if (vedi) await window[vedi](h, partita()?.mappa ?? 0); }
    const x = passo(h); if (x === 'ricarica') return { ricarica: true, passi }; if (x) ultimo = Date.now(); else if (Date.now() - ultimo > 8000) return { fine: 'BLOCCATA', passi, testo: $('#app').textContent.slice(-400) };
    await new Promise(f => setTimeout(f, x ? 0 : 15));
  }
  return { fine: 'tempo finito', passi };
}
