// Migliaia di lotte nel motore del gioco, come nella draft: singole, in doppio, Metronomo e cooperativa. Il computer sceglie come nel gioco,
// l'avversario a caso (ogni mossa, bersaglio e potenziamento). Uso: node prove/lotte.mjs [secondi]
import { prova } from './base.mjs';
const SECONDI = +process.argv[2] || 20;
await prova('lotte', async ({ base, apri, male }) => Promise.all(['singolo', 'doppio', 'metronomo', 'cooperativa'].map(async modo => {
  const p = await apri({}, {}, modo); await p.goto(base); await p.waitForSelector('#m-rogue');
  const o = await p.evaluate(async ([MS, MODO]) => {
    const { prove: d } = await import('./draft.js'), { bilancio } = await import('./comune.js');
    const o = { lotte: 0, turni: 0, errori: {}, rifiuti: {}, vinte: 0 }, R = n => Math.floor(Math.random() * n), E = (k, v) => { o[k][v] = (o[k][v] || 0) + 1; }, t0 = performance.now(), coop = MODO === 'cooperativa', metro = MODO === 'metronomo';
    // una scelta a caso per p1; in cooperativa solo per i posti di quel giocatore
    const caso = (side, chi) => {
      const req = side.activeRequest, presi = new Set(), mio = p => chi === undefined || p.padrone === chi, n = side.active.length, riserve = () => side.pokemon.map((p, i) => i).filter(i => { const p = side.pokemon[i]; return !p.fainted && !p.isActive && !presi.has(i) && mio(p); });
      const entra = () => { const l = riserve(); if (!l.length) return 'pass'; const x = l[R(l.length)]; presi.add(x); return 'switch ' + (x + 1); };
      if (req.forceSwitch) return req.forceSwitch.map((x, k) => x && mio(side.active[k]) ? entra() : 'pass').join(', ');
      let pot = false;
      return side.active.map((io, k) => {
        if (!mio(io) || io.fainted || io.volatiles.commanding) return 'pass';
        const a = req.active[k]; if (!a.trapped && !a.maybeTrapped && riserve().length && R(9) === 0) return entra();
        const l = a.moves.map((m, i) => [m, i]).filter(([m]) => !m.disabled && m.pp !== 0); if (!l.length) return 'move 1';
        const [m, i] = l[R(l.length)]; let t = m.target, q = '';
        if (!pot && R(3) === 0) { if (a.canMegaEvo) q = ' mega'; else if (a.canZMove?.[i]) { q = ' zmove'; t = a.canZMove[i].target; } else if (a.canDynamax) { q = ' dynamax'; t = a.maxMoves.maxMoves[i].target; } else if (a.canTerastallize) q = ' terastallize'; pot = !!q; } else if (a.maxMoves && !a.canDynamax) t = a.maxMoves.maxMoves[i].target;
        const loc = n === 1 ? 0 : t === 'adjacentAlly' ? k - 2 : t === 'adjacentAllyOrSelf' ? -1 - R(2) : t === 'adjacentFoe' ? 1 + R(2) : ['normal', 'any'].includes(t) ? [1, 2, k - 2][R(3)] : 0;
        return `move ${i + 1}${loc ? ' ' + loc : ''}${q}`;
      }).join(', ');
    };
    const insieme = g => { for (let i = 0; i < 20; i++) { const v = d.unisci(g, [caso(g.p1, 0), caso(g.p1, 1)]); if (!v.includes(null)) return v.join(', '); } return 'default'; };
    // cooperativa: ognuno ha al massimo un Pokémon in campo, e resta senza solo se non ne ha più
    const regola = g => { if (g.requestState !== 'move') return; for (const chi of [0, 1]) { const in_ = g.p1.active.filter(p => p.padrone === chi && !p.fainted).length, vivi = g.p1.pokemon.filter(p => p.padrone === chi && !p.fainted).length; if (in_ !== Math.min(1, vivi)) return `il giocatore ${chi + 1} ha ${in_} Pokémon in campo e ${vivi} vivi`; } };
    while (performance.now() - t0 < MS) {
      const re = metro ? { metro: true } : { doppio: MODO !== 'singolo', mega: R(2), z: R(2), dyn: R(2), tera: R(2), abil: R(2) }, n = coop || R(8) ? 6 : 1 + R(2);
      try {
        const sq = metro ? await d.squadreMetronomo() : [d.squadraBot(n, .8, [], re), d.squadraBot(coop ? 4 + R(3) : R(8) ? 6 : 1, .8, [], re)], g = d.creaLotta(re, undefined, coop && [0, 1, 0, 0, 1, 1]);
        g.setPlayer('p1', { name: 'G1', team: sq[0].map(d.aSet) }); g.setPlayer('p2', { name: 'G2', team: sq[1].map(d.aSet) });
        for (let k = 0; !g.ended && k < 2500; k++) {
          const no = coop && regola(g); if (no) { E('errori', no + ' | ' + g.log.slice(-14).join(' ')); break; }
          for (const s of ['p1', 'p2']) {
            const r = g[s].activeRequest; if (g.ended || !r || r.wait || g[s].isChoiceDone()) continue;
            const v = s === 'p2' ? d.sceltaBotLotta(g) : coop ? insieme(g) : caso(g.p1);
            if (!g.choose(s, v)) { E('rifiuti', `${s === 'p2' ? 'computer' : 'giocatore'}: ${g[s].choice.error.slice(0, 90)}`); if (!g.choose(s, 'default')) throw Error('rifiutata anche la scelta automatica: ' + g[s].choice.error); }
          }
        }
        // il riepilogo conta tutti i KO dati, e non più di quelli
        const b = bilancio(g.log), ko = l => Object.values(b[l]).reduce((t, x) => t + x.ko, 0), caduti = l => g.sides[l].pokemon.filter(p => p.fainted).length; if (ko(0) > caduti(1) || ko(1) > caduti(0) || Object.values(b).some(x => Object.values(x).some(y => !(y.ko >= 0 && y.danni >= 0)))) E('errori', `riepilogo sbagliato: KO ${ko(0)} e ${ko(1)}, caduti ${caduti(1)} e ${caduti(0)} ${JSON.stringify(b)}`);
        if (g.log.some(x => x.startsWith('|replace|'))) o.illusioni = (o.illusioni || 0) + 1;
        o.lotte++; o.turni += g.turn; o.vinte += g.winner === 'G1'; if (!g.ended) E('errori', 'lotta non finita');
      } catch (e) { E('errori', e.stack.slice(0, 300)); }
    }
    return o;
  }, [SECONDI * 1000, modo]);
  for (const [t, n] of Object.entries(o.errori)) male(`${modo}: ${t} (${n})`);
  const rif = Object.entries(o.rifiuti).sort((a, b) => b[1] - a[1]), tot = rif.reduce((t, x) => t + x[1], 0);
  if (rif.some(x => /^computer/.test(x[0]) && x[1] > o.lotte * .02)) male(`${modo}: il computer fa scelte non valide: ${JSON.stringify(rif.slice(0, 3))}`);
  return `${modo}: ${o.lotte} lotte, ${(o.turni / o.lotte).toFixed(1)} turni in media, a caso vince il ${Math.round(o.vinte / o.lotte * 100)}%, scelte rifiutate ${tot}, illusioni ${o.illusioni || 0}${process.env.LOG ? ' ' + JSON.stringify(rif.slice(0, 8)) : ''}`;
})));
