// Le schede dei Pokémon in lotta: i numeri devono essere quelli del motore, la Velocità vera dell'avversario deve stare in quella indicata, e non deve trapelare niente di non visto. Uso: node prove/schede.mjs [lotte]
import { prova } from './base.mjs';
await prova('schede dei Pokémon', async ({ base, apri, male, foto }) => {
  const vero = (x, t) => { if (!x) male(t); }, LOTTE = +process.argv[2] || 400;
  const numeri = async () => {
    const p = await apri(); await p.goto(base); await p.waitForSelector('#m-rogue');
    const r = await p.evaluate(async LOTTE => {
      const { Dex } = await import('./engine/showdown.js'), { Battle: Vista } = await import('./engine/scena.js'), S = await import('./schede.js'), C = await import('./comune.js'), { creaLotta } = await import('./draft.js');
      const conta = { propri: 0, veloci: 0, ampiezza: 0, segreti: 0, strane: 0, pp: 0 }, male = {}, caso = a => a[Math.floor(Math.random() * a.length)], K = ['atk', 'def', 'spa', 'spd', 'spe'];
      const sbaglio = (t, d) => { const v = male[t] ||= [0, d]; v[0]++; };
      const specie = Dex.species.all().filter(s => s.exists && !s.isNonstandard && !s.battleOnly && !s.requiredItem && !s.requiredItems && s.num > 0), mosse = Dex.moves.all().filter(m => !m.isNonstandard && !m.isZ && !m.isMax && m.id !== 'struggle'), abil = Dex.abilities.all().filter(a => !a.isNonstandard && a.id !== 'noability'), strum = Dex.items.all().filter(i => !i.isNonstandard && !i.megaStone && !i.zMove);
      const nature = Object.keys(C.NATURE), set = fisso => { const s = caso(specie), st = f => Object.fromEntries(['hp', ...K].map(k => [k, f()])); return { name: s.name, species: s.name, gender: '', level: fisso ? 5 + Math.floor(Math.random() * 90) : 100, ability: caso(abil).name, item: Math.random() < .7 ? caso(strum).name : '', moves: [...new Set([1, 2, 3, 4].map(() => caso(mosse).id))], nature: fisso ? 'Serious' : caso(nature), evs: st(() => fisso ? 84 : Math.floor(Math.random() * 11) * 10), ivs: st(() => fisso ? 31 : Math.floor(Math.random() * 32)), teraType: s.types[0] }; };
      for (let g = 0; g < LOTTE; g++) {
        const doppio = g % 3 === 2, fisso = g % 2 === 0, info = fisso ? { ev84: true, abilNote: false } : {};
        const b = creaLotta({ tera: true, doppio }), chiedi = f => { const x = [b.event, b.effect, b.effectState, b.eventDepth]; try { return f(); } catch { return null; } finally { [b.event, b.effect, b.effectState, b.eventDepth] = x; } }, sq = () => { const l = []; while (l.length < 4) { const s = set(fisso); if (!l.some(x => Dex.species.get(x.species).baseSpecies === Dex.species.get(s.species).baseSpecies)) l.push(s); } return l; };
        b.setPlayer('p1', { name: 'A', team: sq() }); b.setPlayer('p2', { name: 'B', team: sq() });
        const v = new Vista(); let letto = 0;
        for (let t = 0; t < 40 && !b.ended; t++) {
          const righe = C.righeDa(b.log, letto); letto = b.log.length; if (righe.length) { v.seeking = Infinity; v.stepQueue.push(...righe.slice(0, -1)); v.add(righe.at(-1)); }
          if (!v.atQueueEnd) await new Promise(f => setTimeout(f, 5));
          const req = b.p1.activeRequest, miei = req?.side?.pokemon.map(S.daRichiesta);
          if (miei && !req.forceSwitch && !req.wait) for (const [i, vivo] of v.nearSide.active.entries()) {
            const q = b.p1.active[i]; if (!vivo || !q || q.fainted || vivo.volatiles.transform) continue;
            const mio = S.statVere(v, vivo, miei[i], miei); conta.propri++; const strane = S.stravolte(v, vivo), escluse = strane.flatMap(x => ({ 'Speed Swap': ['spe'], 'Power Split': ['atk', 'spa'], 'Guard Split': ['def', 'spd'] })[x]); conta.strane += strane.length;
            // Attacco e Attacco Speciale possono dipendere dalla mossa: si confrontano con una qualsiasi
            for (const k of K) if (!escluse.includes(k)) { const x = chiedi(() => q.getStat(k)); if (x !== null && Math.abs(x - mio[k]) > Math.max(2, x * .012)) sbaglio(`${k}: motore ${(x / mio[k]).toFixed(2)} volte la scheda`, `${q.name} ${q.getAbility().name}, ${q.getItem().name || '-'}, ${q.status || 'sano'}, ${b.field.weather || '-'}, ${b.field.terrain || '-'}, ${JSON.stringify(q.boosts)}, ${Object.keys(q.volatiles)}, ${Object.keys(q.side.sideConditions)}; motore ${x}, scheda ${mio[k]}`); }
          }
          for (const [i, vivo] of v.farSide.active.entries()) {
            const q = b.p2.active[i]; if (!vivo || !q || q.fainted) continue;
            const o = S.velocita(v, vivo, info), x = chiedi(() => q.getStat('spe', true, true)), min = Math.min(...o.valori), max = Math.max(...o.valori); conta.veloci++; conta.ampiezza += max / min;
            if (!q.illusion && !q.transformed && !S.stravolte(v, vivo).includes('Speed Swap') && (x < min || x > max)) sbaglio('Velocità fuori', `${q.name} (${q.species.name}) lv ${q.level}: vera ${x}, scheda ${o.valori}`);
            const html = S.scheda({ vista: v, vivo, info }), testo = html.replace(/<[^>]*>/g, ' ');
            if (/undefined|NaN|\[object|\bnull\b/.test(testo)) sbaglio('testo rotto', testo.slice(0, 400));
            // niente di non visto: abilità, strumento e mosse compaiono solo se il registro li ha già nominati
            const visto = b.log.filter((r, n) => !r.startsWith('|split|') && !b.log[n - 1]?.startsWith('|split|')).join('\n');
            for (const [n, it, cosa] of [[q.getItem().name, C.nStrum(q.item), 'strumento'], ...(info.abilNote ? [] : [[q.getAbility().name, C.nAbil(q.ability), 'abilità']])]) if (n && testo.includes(it + ' ') && !visto.includes(n) && testo.split('Abilità')[1].split(' Mosse')[0].includes(it)) sbaglio('segreto: ' + cosa, `${q.name}: ${it}`);
            for (const m of q.baseMoveSlots) if (html.split(/Mosse viste/)[1]?.includes(`<b>${C.esc(C.nMossa(m.id))}</b>`) && !visto.includes(m.move)) sbaglio('segreto: mossa', `${q.name}: ${m.move}`); conta.segreti++;
          }
          for (const [i, p] of (miei || []).entries()) {
            const r = b.p1.pokemon[i], sc = v.findCorrespondingPokemon(p);      // PP rimasti, contati dalle mosse viste
            if (sc && !r.transformed && !sc.volatiles.transform && !sc.moveTrack.some(x => ['Mimic', 'Sketch'].includes(x[0]))) for (const m of r.moveSlots) { const t = sc.moveTrack.find(x => Dex.moves.get(x[0]).id === m.id); if (!t) continue; const [pp, max] = S.ppDi(t), l = [pp].flat(); conta.pp++; if (m.maxpp !== max || m.pp < Math.min(...l) || m.pp > Math.max(...l)) sbaglio('PP diversi', `${r.name} ${m.id}: motore ${m.pp}/${m.maxpp}, scheda ${l}/${max}`); }
            p.scena = sc || { moveTrack: [] }; const testo = S.scheda({ vista: v, vivo: p.active ? v.nearSide.active[i] : null, p, miei, info: { tera: true } }).replace(/<[^>]*>/g, ' '); if (/undefined|NaN|\[object|\bnull\b/.test(testo)) sbaglio('testo rotto', testo.slice(0, 400)); }
          for (const s of [b.p1, b.p2]) if (s.activeRequest && !s.activeRequest.wait && !s.isChoiceDone()) for (let k = 0; k < 30; k++) { const c = s.activeRequest.forceSwitch || k > 24 ? 'default' : s.active.map(() => Math.random() < .12 ? 'switch ' + (2 + Math.floor(Math.random() * 3)) : 'move ' + (1 + Math.floor(Math.random() * 4)) + (Math.random() < .06 ? ' terastallize' : '')).join(', '); if (b.choose(s.id, c)) break; }
        }
        v.destroy?.();
      }
      return { conta, male };
    }, LOTTE);
    globalThis.esito = r; for (const [t, [n, d]] of Object.entries(r.male)) (process.env.LOG || !/volte la scheda|PP diversi/.test(t) || n > r.conta.propri * .01) && male(`${t} ×${n}: ${d}`);
  };
  // gesti: tenere premuto apre la scheda senza scegliere, toccare fuori la chiude senza scegliere, un tocco breve e lo scorrimento fanno quello di sempre
  const gesti = async touch => {
    const chi = touch ? 'telefono' : 'computer', p = await apri({ 'scalata-rapida': 1 }, touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }, chi); await p.goto(base); await p.waitForSelector('#m-rogue');
    await p.evaluate(async () => {
      const C = await import('./comune.js'), { creaLotta } = await import('./draft.js'), uguali = n => Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, n]));
      const s = (n, ability, item, moves, x) => ({ name: n, species: n, gender: '', level: 50, ability, item, moves, nature: 'Serious', evs: uguali(84), ivs: uguali(31), teraType: 'Water', ...x });
      const b = creaLotta({ tera: true }, 'sodium,00000000000000000000000000000001');
      b.setPlayer('p1', { name: 'Tu', team: [s('Garchomp', 'Rough Skin', 'Leftovers', ['swordsdance', 'earthquake', 'dragonclaw', 'firefang']), s('Lapras', 'Water Absorb', 'Choice Specs', ['surf', 'icebeam', 'thunderbolt', 'sing']), s('Snorlax', 'Thick Fat', '', ['bodyslam'])] });
      b.setPlayer('p2', { name: 'Ada', team: [s('Corviknight', 'Mirror Armor', 'Rocky Helmet', ['irondefense', 'bravebird', 'roost', 'uturn']), s('Gyarados', 'Moxie', 'Life Orb', ['dragondance', 'waterfall', 'icefang', 'crunch'])] });
      const campo = C.apriLotta({ titolo: 'Ada', sotto: 'Draft', nome: 'Ada', quanti: 2, sfondo: 'forest', intro: 'Ada ti sfida!', schede: { tera: true } }); window.fatte = [];
      C.conduci(b, { ...campo, chiedi: async (...a) => { const v = await campo.chiedi(...a); window.fatte.push(v); return v; } }, async () => 'move 1');
    });
    const mosse = () => p.waitForSelector('[data-mv]', { timeout: 20000 }).then(() => p.waitForTimeout(150)), fatte = () => p.evaluate(() => window.fatte.length), testo = () => p.evaluate(() => document.querySelector('.scheda.ferma')?.innerText || ''), cdp = touch && await p.context().newCDPSession(p);
    const centro = async sel => { const r = await p.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const tieni = async (sel, ms = 750, giu = 0) => {
      const [x, y] = await centro(sel);
      if (!touch) { await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); return; }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let k = 1; k <= 5 && giu; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - giu * k / 5 }] });
      await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(60);
    };
    const tocca = async sel => { const [x, y] = await centro(sel); await (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)); await p.waitForTimeout(80); };
    const ha = async (cosa, si, no = []) => { const t = await testo(); for (const x of si) vero(t.includes(x), `${chi}, ${cosa}: manca "${x}" in "${t.replace(/\s+/g, ' ').slice(0, 260)}"`); for (const x of no) vero(!t.includes(x), `${chi}, ${cosa}: compare "${x}"`); };
    await mosse(); await tocca('[data-mv]'); await mosse(); const n = await fatte();
    await tieni('[data-info="campo suo 0"]'); await ha('avversario', ['Corviknight', 'Volante', 'Non ancora vista', 'Non ancora visto', '64–130', 'Dif +2', 'Ferroscudo', '23/24'], ['Specchiocorazza', 'Bitorzolelmo', 'Baldeali']); await foto(p, `scheda-${chi}-avversario`);
    await tocca('[data-mv]'); vero(!await testo(), `${chi}: toccando fuori la scheda non si chiude`); await p.waitForTimeout(200); vero(await fatte() === n, `${chi}: il tocco che chiude la scheda ha scelto una mossa`);
    await tieni('[data-info="campo mio 0"]'); await ha('il proprio', ['Garchomp', 'Cartavetro', 'Avanzi', 'Adesso', 'Att +2', '322', 'Danzaspada']); await foto(p, `scheda-${chi}-proprio`); await tocca('.s-chiudi'); vero(!await testo(), `${chi}: il pulsante non chiude la scheda`);
    await tocca('.rstatbar'); await ha('barra dei PS', ['Garchomp']); await p.keyboard.press('Escape'); vero(!await testo(), `${chi}: Esc non chiude la scheda`);
    await tocca('#cambia'); await tieni('[data-info="squadra 1"]'); await ha('panchina', ['Lapras', 'Lentiscelta', 'In campo', 'Surf', 'Geloraggio', 'Fulmine', 'Canto', '/']); await foto(p, `scheda-${chi}-panchina`); vero(await fatte() === n, `${chi}: tenendo premuto si è anche scelto il cambio`); await tocca('.sfida .chi');
    await tieni('[data-info="squadra 0"]'); await ha('chi è già in campo', ['Garchomp', 'Att +2']); await tocca('.sfida .chi');
    if (touch) { await tieni('[data-info="squadra 2"]', 700, 60); vero(!await testo(), 'telefono: scorrendo si apre la scheda'); }
    else { await p.mouse.move(5, 5); await p.hover('[data-info="squadra 2"]'); await p.waitForTimeout(350); vero(/Snorlax/.test(await p.evaluate(() => document.querySelector('.scheda:not(.ferma)')?.innerText)), 'computer: passando il mouse la scheda non compare'); await p.mouse.move(5, 5); await p.waitForTimeout(80); vero(!await p.$('.scheda'), 'computer: togliendo il mouse la scheda resta'); await p.focus('[data-sw="3"]'); await p.evaluate(() => document.activeElement.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: -1 }))); await ha('tasto Menu', ['Snorlax']); await p.keyboard.press('Escape'); vero(await p.evaluate(() => document.activeElement.dataset.sw === '3'), 'computer: chiudendo la scheda la tastiera perde il posto'); }
    await tocca('[data-sw="2"]'); vero(await fatte() === n + 1, `${chi}: un tocco breve non sceglie più il cambio`); vero(!await p.$('.scheda'), `${chi}: dopo la scelta resta aperta una scheda`);
    await mosse(); await tieni('[data-info="campo mio 0"]'); await ha('dopo il cambio', ['Lapras'], ['Att +2', 'Garchomp']); const fuori = await p.evaluate(() => { const r = document.querySelector('.scheda').getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }); vero(!fuori, `${chi}: la scheda esce dallo schermo`);
  };
  await Promise.all([numeri(), gesti(true), gesti(false)]);
  const { conta, male: m } = globalThis.esito; return `${conta.propri} volte le proprie statistiche, ${conta.veloci} la Velocità avversaria; differenze: ${Object.values(m).reduce((a, x) => a + x[0], 0)}`;
});
