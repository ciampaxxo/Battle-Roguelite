// Gli effetti aggiuntivi succedono davvero, e con la percentuale scritta sui pulsanti. Uso: node prove/effetti.mjs [prove per mossa]
// 1. ogni mossa con un effetto, usata centinaia di volte nel motore della draft e in quello della Scalata, anche con le abilità e gli strumenti che cambiano le probabilità;
// 2. lotte intere, confrontando a ogni colpo ciò che si legge sul pulsante con ciò che succede (tipi immuni, stati già presenti, campi, sostituti…);
// 3. abilità, strumenti e problemi di stato che dipendono dal caso, con i valori dei giochi.
// PARTE=1, 2 o 3 ne lancia una sola. LOG=1 stampa ogni percentuale. JSON=file salva le misure.
import fs from 'fs';
import { prova } from './base.mjs';
const QUANTE = +process.argv[2] || 200, PAGINE = 4, { PARTE, LOG, JSON: FILE } = process.env;

/** Gira nella pagina: misura una parte dei casi. Ogni esito è [nome, percentuale attesa, volte, prove]. */
async function misura({ io, pagine, quante, parte, soli }) {
  const { Dex, Battle } = await import('./engine/showdown.js'), { effettiMossa, effettiVeri } = await import('./comune.js'), { prove: d } = await import('./draft.js');
  const esiti = [], errori = {}, E = t => { errori[t] = (errori[t] || 0) + 1; }, zero = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, pieni = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, R = n => Math.floor(Math.random() * n);
  const pk = (species, moves, x = {}) => ({ name: species, species, moves, ability: 'No Ability', item: '', nature: 'Hardy', level: 100, evs: zero, ivs: pieni, gender: 'M', teraType: 'Normal', ...x });
  const VELOCE = { evs: { ...zero, spe: 252 } }, LENTO = { ivs: { ...pieni, spe: 0 }, nature: 'Brave' };
  const STAT = { atk: 'Att', def: 'Dif', spa: 'AtS', spd: 'DiS', spe: 'Vel', accuracy: 'Prec', evasion: 'Elus' }, STATO = { brn: 'scottatura', par: 'paralisi', frz: 'congelamento', psn: 'veleno', tox: 'veleno grave', slp: 'sonno' };
  const testoStat = v => { const k = Object.keys(v); return `${k.length > 4 ? 'tutte' : k.map(x => STAT[x]).join(' e ')} ${v[k[0]] > 0 ? '+' : '−'}${Math.abs(v[k[0]])}`; };
  /** Scrive nel registro quando qualcuno tentenna: il motore non lo dice finché non gli tocca muovere. */
  const ascolta = b => { for (const s of b.sides) for (const p of s.pokemon) { const f = p.addVolatile; p.addVolatile = function (x, ...a) { const r = f.call(this, x, ...a); if (r && (x.id || x) === 'flinch') b.log.push(`|tentenna|p${s.n + 1}${'ab'[this.position]}`); return r; }; } };
  /** Una lotta che non finisce mai: pulisci() rimette tutto com'era all'inizio. */
  const campo = (mia, sua, { doppio, scalata } = {}) => {
    const b = scalata ? new Battle({ formatid: 'gen9roguelitesingles' }) : d.creaLotta({ tera: true, doppio }); b.setPlayer('p1', { name: 'A', team: mia }); b.setPlayer('p2', { name: 'B', team: sua }); ascolta(b);
    const tutti = b.sides.flatMap(s => s.active), strum = new Map(tutti.map(p => [p, p.item]));
    b.pulisci = () => {
      for (const p of tutti) { p.hp = p.baseMaxhp = p.maxhp = 60000; p.clearVolatile(); p.status = ''; p.statusState = b.initEffectState({ id: '', target: p }); p.item = strum.get(p); p.itemState = b.initEffectState({ id: p.item, target: p }); for (const m of p.moveSlots) { m.pp = m.maxpp; m.disabled = false; } p.activeMoveActions = 0; }
      for (const s of b.sides) { s.sideConditions = {}; s.slotConditions = s.active.map(() => ({})); } b.field.clearWeather(); b.field.clearTerrain(); b.field.pseudoWeather = {}; b.log.length = 0; b.sentLogPos = 0; b.turn = 1; b.makeRequest('move');
    };
    return b;
  };
  /** Che cosa è successo in un turno, con le stesse parole dei pulsanti. */
  const successo = (b, posto = 'p2a') => {
    const out = new Set(), cambi = {}, t = b.p2.active[0], v = t.volatiles, l = b.p2.sideConditions;
    for (const x of b.log) { const a = x.split('|');
      if (a[1] === '-status' && a[2].startsWith(posto)) out.add(STATO[a[3]]); if (a[1] === '-start' && a[2].startsWith(posto) && /confusion/.test(a[3])) out.add('confusione');
      if ((a[1] === '-boost' || a[1] === '-unboost') && +a[4]) (cambi[a[2].slice(0, 3)] ||= {})[a[3]] = a[1] === '-boost' ? +a[4] : -a[4];
      if (a[1] === 'tentenna' && a[2] === posto) out.add('tentenna'); if (a[1] === '-activate' && /Fickle Beam/.test(x)) out.add('potenza doppia'); if (a[1] === '-activate' && /Eerie Spell/.test(x) && a[5] === '3') out.add('toglie 3 PP'); }
    for (const [chi, x] of Object.entries(cambi)) if (chi === posto || chi === 'p1a') out.add(testoStat(x));
    for (const [k, x] of [['trapped', 'non può cambiare'], ['throatchop', 'niente mosse sonore'], ['healblock', 'niente cure'], ['saltcure', 'perde PS ogni turno']]) if (v[k]) out.add(x);
    if (l.stealthrock) out.add('Levitoroccia'); if (l.spikes) out.add('Punte'); return out;
  };

  // ---------- 1. le mosse
  const MODI = { '': [1], Leggiadro: [.25, 'Serene Grace'], Forzabruta: [.12, 'Sheer Force'], Polvoscudo: [.12, '', '', { ability: 'Shield Dust' }], 'Copertura (Anonimanto)': [.12, '', '', { item: 'Covert Cloak' }], Inversione: [.12, 'Contrary'], Disinvoltura: [.12, 'Simple'],
    'Roccia di re': [2, '', "King's Rock"], Affilodente: [1, '', 'Razor Fang'], Tanfo: [2, 'Stench'], 'Leggiadro e Roccia di re': [2, 'Serene Grace', "King's Rock"], 'Forzabruta e Roccia di re': [2, 'Sheer Force', "King's Rock"], 'Catena Tossica': [2, 'Toxic Chain'], Velentocco: [2, 'Poison Touch'], 'Velentocco e Salvamani': [1, 'Poison Touch', 'Protective Pads'], 'Velentocco e Guantopugno': [1, 'Poison Touch', 'Punching Glove'], 'Leggiadro e Affilodente': [1, 'Serene Grace', 'Razor Fang'],
    'con Fiammosfera': [.25, '', 'Flame Orb'], 'con Tossicsfera': [.25, '', 'Toxic Orb'], 'con Elettropalla': [.25, '', 'Light Ball'], 'con Velenaculeo': [.25, '', 'Poison Barb'], 'con Roccia di re': [.25, '', "King's Rock"], 'con Affilodente': [.25, '', 'Razor Fang'], 'con Fiammosfera e Forzabruta': [.25, 'Sheer Force', 'Flame Orb'] };
  const CAMPIONE = ['tackle', 'surf', 'firefang', 'ironhead', 'poisonjab', 'diamondstorm', 'poweruppunch', 'bodyslam'];
  async function mosse() {
    const usate = new Set(Object.values(await (await fetch('./engine/mosse.json')).json()).flat()), casi = [];
    const conEffetti = Dex.moves.all().filter(m => m.exists && !m.isZ && !m.isMax && (!m.isNonstandard || usate.has(m.id)) && (m.secondaries || m.self?.chance || effettiMossa(m.id).length));
    for (const m of conEffetti) for (const modo of Object.keys(MODI).slice(0, 5)) if (!modo || m.secondaries?.length || m.self?.chance) casi.push([m, modo]);
    for (const m of conEffetti) if (m.self?.chance || m.secondaries?.some(s => s.self?.boosts)) for (const modo of ['Inversione', 'Disinvoltura']) casi.push([m, modo]);
    for (const modo of Object.keys(MODI).slice(7)) for (const id of modo.startsWith('con ') ? ['fling'] : CAMPIONE) casi.push([Dex.moves.get(id), modo]);
    for (const [m, modo] of casi.filter((_, k) => k % pagine === io)) {
      const [parti, ability = '', item = '', difesa = {}] = MODI[modo], n0 = Math.ceil(quante * parti), nome = `${m.id}${modo ? ', ' + modo : ''}`; if (soli && !soli.includes(nome)) continue;
      const salita = ['burningjealousy', 'alluringvoice'].includes(m.id), sua = m.id === 'upperhand' ? 'quickattack' : salita ? 'dragondance' : 'splash', tardi = m.id === 'eeriespell';
      const chi = pk({ aurawheel: 'Morpeko', hyperspacefury: 'Hoopa-Unbound' }[m.id] || 'Mew', [m.id], { ...(tardi ? LENTO : VELOCE), ability: ability || 'No Ability', item: item || (m.flags.charge ? 'Power Herb' : '') });
      const lotte = [false, true].map(scalata => campo([chi], [pk('Mew', [sua], { ...(tardi ? VELOCE : LENTO), gender: 'N', ...difesa })], { scalata })), conti = {}; let n = 0;
      for (let k = 0; k < n0; k++) {
        const b = lotte[k % 2], mio = b.p1.active[0]; b.pulisci(); if (salita) mio.boosts.spe = -6; if (m.id === 'snore') { mio.setStatus('slp'); mio.statusState.time = mio.statusState.startTime = 3; b.log.length = 0; }
        b.makeChoices('move 1', 'move 1'); if (!b.log.some(x => x.startsWith('|-damage|p2a'))) continue; n++;
        if (salita) b.log = b.log.filter(x => !x.startsWith('|-boost|p2a')); for (const t of successo(b)) conti[t] = (conti[t] || 0) + 1;
        if (b.log.includes('|tentenna|p2a') !== b.log.some(x => x.startsWith('|cant|p2a') && x.endsWith('|flinch')) && !b.log.some(x => /^\|cant\|p2a.*\|(slp|frz)$/.test(x))) E(`${m.id}: chi tentenna non perde il turno`);
      }
      if (n < n0 / 5) { E(`${nome}: riesce solo ${n} volte su ${n0}`); continue; }
      const attesi = effettiMossa(m.id, ability && Dex.abilities.get(ability).id, item && Dex.items.get(item).id).map(([p, t]) => { const x = t.replace(/ (per 3 turni|se si è potenziato)$/, ''); return [Object.keys(difesa).length && !/\+|Levitoroccia|Punte|doppia/.test(x) ? 0 : p, x]; });
      if (attesi.some(x => x[1] === 'stato a caso')) conti['stato a caso'] = Object.values(STATO).reduce((t, x) => { const c = conti[x] || 0; delete conti[x]; return t + c; }, 0);
      for (const [p, t] of attesi) { esiti.push([`${nome}: ${t}`, p, conti[t] || 0, n]); delete conti[t]; }
      for (const [t, v] of Object.entries(conti)) esiti.push([`${nome}: ${t} (non scritto)`, 0, v, n]);
    }
  }

  // ---------- 2. lotte intere
  const FERMANO = 'shielddust innerfocus owntempo limber insomnia vitalspirit sweetveil immunity pastelveil waterveil thermalexchange waterbubble magmaarmor comatose leafguard flowerveil purifyingsalt shieldsdown clearbody whitesmoke fullmetalbody hypercutter bigpecks keeneye illuminate mindseye contrary mirrorarmor simple'.split(' ');
  function lotte() {
    const somme = {}, segna = (k, p, si) => { const c = somme[k] ||= [0, 0, 0, 0]; c[0]++; c[1] += p; c[2] += p * (1 - p); c[3] += si; };
    const t0 = performance.now(); let viste = 0;
    while (viste < quante * 6 && performance.now() - t0 < 25000) {
      const re = { doppio: R(2), mega: R(2), z: R(2), dyn: R(2), tera: R(2), abil: R(2) }, b = d.creaLotta(re), sq = [d.squadraBot(6, .6, [], re), d.squadraBot(6, .6, [], re)];
      // più mosse con effetti, e ogni tanto campi, meteo, Salvaguardia e Sostituto, che cambiano ciò che può riuscire
      for (const m of sq.flat()) { if (R(2)) m.mosse[0] = CON[R(CON.length)]; if (R(3) === 0) m.mosse[1] = ['substitute', 'safeguard', 'mistyterrain', 'electricterrain', 'sunnyday', 'mist', 'raindance'][R(7)]; }
      const set = m => { const x = d.aSet(m); if (R(3) === 0) x.ability = ABIL[R(ABIL.length)]; if (R(6) === 0) x.item = "King's Rock"; return x; };
      b.setPlayer('p1', { name: 'A', team: sq[0].map(set) }); b.setPlayer('p2', { name: 'B', team: sq[1].map(set) }); ascolta(b);
      const f = b.actions.secondaries;
      b.actions.secondaries = function (targets, source, move, data, isSelf) {
        const lista = targets.filter(t => t !== false), t = lista[0]; if (lista.length !== 1 || !t || !t.hp || t.side === source.side || t.illusion || t.hasAbility('levitate') || t.hasItem('airballoon') || move.sourceEffect || move.self?.chance || move.isZ || move.isMax || move.id !== source.lastMove?.id && !source.moves.includes(move.id)) return f.apply(this, arguments);
        const giaTentenna = !!t.volatiles.flinch, tuttiScritti = effettiVeri(source, move.id, [t]).map(([p, x]) => [p, x.replace(' a colpo', '')]); const scritti = tuttiScritti.filter(x => !/Levitoroccia|Punte|doppia|potenziato|veleno grave$/.test(x[1]) || /veleno grave/.test(x[1]) && source.ability !== 'toxicchain').filter(x => !(x[1] === 'veleno' && source.ability === 'poisontouch')), prima = b.log.length, ferma = FERMANO.includes(t.ability) || t.alliesAndSelf().some(x => FERMANO.includes(x.ability)) || ['covertcloak', 'clearamulet'].includes(t.item), st = t.status, bo = { ...t.boosts }, bm = { ...source.boosts };
        f.apply(this, arguments); viste++; const log = b.log.slice(prima), qui = 'p' + (t.side.n + 1) + 'ab'[t.position], ora = new Set();
        if (!st && t.status || log.some(x => x.startsWith('|-status|' + qui))) { const s = log.find(x => x.startsWith('|-status|' + qui))?.split('|')[3] || t.status; ora.add(STATO[s]); if (['brn', 'par', 'frz', 'psn', 'slp'].includes(s) && ['triattack', 'direclaw'].includes(move.id)) { ora.clear(); ora.add('stato a caso'); } }
        if (log.some(x => x.startsWith('|-start|' + qui) && /confusion/.test(x))) ora.add('confusione'); if (log.includes('|tentenna|' + qui)) ora.add('tentenna');
        const giu = Object.keys(bo).some(k => t.boosts[k] < bo[k]), su = Object.keys(bm).some(k => source.boosts[k] !== bm[k]);
        for (const [p, testo] of scritti) {
          const stat = /[+−]\d/.test(testo), sue = /−/.test(testo) && Dex.moves.get(move.id).secondaries?.some(s => s.boosts), si = stat ? (sue ? giu : su) : ora.has(testo); if (!stat && !['tentenna', 'confusione', 'stato a caso', ...Object.values(STATO)].includes(testo)) continue; if (/per 3 turni/.test(testo) || testo === 'tentenna' && giaTentenna) continue;
          if (!p && si) E(`in lotta: ${move.id} di ${source.name} contro ${t.name}: "${testo}" scritto 0% ma succede [${log.join(' ')}]`);
          if (p && (!ferma || !sue && stat)) { segna(testo.replace(/^.*([+−])\d$/, (_, x) => sue ? 'statistiche avversarie' : 'statistiche proprie'), p / 100, si); if (p < 100) segna(`tutti gli effetti al ${p}%`, p / 100, si); } if (!p) segna('scritti 0%', 0, si);
        }
        for (const x of ora) if (!tuttiScritti.some(y => y[1] === x) && !/potenziato/.test(JSON.stringify(effettiMossa(move.id)))) E(`in lotta: ${move.id} di ${source.name} (${source.ability}, ${source.item}) contro ${t.name} dà "${x}", non scritto`);
      };
      try { for (let k = 0; !b.ended && k < 400; k++) for (const s of b.sides) { const q = s.activeRequest; if (b.ended || !q || q.wait || s.isChoiceDone()) continue; if (R(3) || !b.choose(s.id, s.active.map((_, k) => q.forceSwitch ? 'pass' : `move ${1 + R(4)}${s.active.length > 1 ? ' ' + (1 + R(2)) : ''}`).join(', '))) b.choose(s.id, 'default'); } } catch (e) { E('in lotta: ' + e.stack.slice(0, 300)); }
    }
    for (const [k, [n, somma, varia, si]] of Object.entries(somme)) esiti.push(['in lotta, ' + k, somma / n * 100, si, n, varia]);
  }
  const ABIL = ['Serene Grace', 'Sheer Force', 'Stench', 'Toxic Chain', 'Poison Touch', 'Contrary', 'Simple', 'Skill Link', 'Parental Bond', 'Infiltrator', 'Corrosion', 'Shield Dust'];
  const CON = Dex.moves.all().filter(m => m.exists && !m.isNonstandard && !m.isZ && !m.isMax && (m.secondaries?.length || m.multihit && m.category !== 'Status') && !m.flags.charge && !['snore', 'fakeout', 'upperhand', 'dreameater'].includes(m.id)).map(m => m.id);

  // ---------- 3. abilità, strumenti e problemi di stato
  function altro() {
    const casi = [], T = 'tackle', S = 'splash', st = (b, l, s) => { b.sides[l].active[0].setStatus(s); b.log.length = 0; }, ha = (b, re) => b.log.some(x => re.test(x));
    /** nome, percentuale, squadra 1, squadra 2, che cosa guardare dopo il turno (null: la prova non vale), che cosa preparare, scelte */
    const caso = (nome, p, a, z, guarda, prepara = () => {}, scelte = ['move 1', 'move 1'], opz) => casi.push([nome, p, a, z, guarda, prepara, scelte, opz]);
    const difende = (nome, abil, p, s, x = {}) => caso(nome, p, pk('Mew', [S], { ability: abil }), pk('Mew', [T], { gender: 'F', ...x }), b => (Array.isArray(s) ? s : [s]).includes(b.p2.active[0].status));
    difende('Elettrostato: paralisi', 'Static', 30, 'par'); difende('Corpodifuoco: scottatura', 'Flame Body', 30, 'brn'); difende('Velenopunto: veleno', 'Poison Point', 30, 'psn');
    difende('Spargispora: sonno', 'Effect Spore', 11, 'slp'); difende('Spargispora: paralisi', 'Effect Spore', 10, 'par'); difende('Spargispora: veleno', 'Effect Spore', 9, 'psn');
    caso('Incantevole: infatuazione', 30, pk('Mew', [S], { ability: 'Cute Charm' }), pk('Nidoqueen', [T], { gender: 'F' }), b => !!b.p2.active[0].volatiles.attract); caso('Corpofunesto: mossa bloccata', 30, pk('Mew', [S], { ability: 'Cursed Body' }), pk('Mew', [T]), b => !!b.p2.active[0].volatiles.disable);
    caso('Muta: guarisce', 33, pk('Mew', [S], { ability: 'Shed Skin' }), pk('Mew', [S]), b => !b.p1.active[0].status, b => st(b, 0, 'brn'));
    caso('Colpolesto: agisce prima', 30, pk('Mew', [T], { ...LENTO, ability: 'Quick Draw' }), pk('Mew', [T], VELOCE), b => b.log.find(x => x.startsWith('|move|')).startsWith('|move|p1a')); caso('Rapidartigli: agisce prima', 20, pk('Mew', [T], { ...LENTO, item: 'Quick Claw' }), pk('Mew', [T], VELOCE), b => b.log.find(x => x.startsWith('|move|')).startsWith('|move|p1a'));
    caso('Bandana: resiste con 1 PS', 10, pk('Mew', [S], { item: 'Focus Band' }), pk('Mew', [T]), b => b.p1.active[0].hp > 0, b => { b.p1.active[0].hp = 1; });
    caso('Paralisi: non si muove', 25, pk('Mew', [S]), pk('Mew', [S]), b => ha(b, /^\|cant\|p1a.*\|par/), b => st(b, 0, 'par')); caso('Congelamento: si scongela', 20, pk('Mew', [S]), pk('Mew', [S]), b => !b.p1.active[0].status, b => st(b, 0, 'frz'));
    caso('Confusione: si colpisce', 33, pk('Mew', [S]), pk('Mew', [S]), b => ha(b, /^\|-activate\|p1a.*confusion/) ? ha(b, /^\|-damage\|p1a/) : null, b => { b.p1.active[0].addVolatile('confusion'); b.log.length = 0; }); caso('Infatuazione: non si muove', 50, pk('Mew', [S]), pk('Mew', [S], { gender: 'F' }), b => ha(b, /^\|cant\|p1a.*\|Attract/), b => { b.p1.active[0].gender = 'M'; b.p2.active[0].gender = 'F'; b.p1.active[0].addVolatile('attract', b.p2.active[0], b.dex.getActiveMove('attract')); b.log.length = 0; });
    for (const n of [1, 2, 3]) caso(`Sonno: dorme ${n} turn${n > 1 ? 'i' : 'o'}`, 100 / 3, pk('Mew', [S]), pk('Mew', [S]), b => { let k = 0; while (b.p1.active[0].status) { b.log.length = 0; b.makeChoices('move 1', 'move 1'); if (ha(b, /^\|cant\|p1a.*\|slp/)) k++; } return k === n; }, b => st(b, 0, 'slp'), []);
    for (const n of [1, 2, 3, 4]) caso(`Confusione: agisce confuso ${n} turn${n > 1 ? 'i' : 'o'}`, 25, pk('Mew', [S]), pk('Mew', [S]), b => { let k = 0; while (b.p1.active[0].volatiles.confusion) { b.log.length = 0; b.makeChoices('move 1', 'move 1'); if (ha(b, /^\|-activate\|p1a.*confusion/)) k++; } return k === n; }, b => { b.p1.active[0].addVolatile('confusion'); }, []);
    for (const [k, p] of [[1, 100 / 3], [2, 100 / 9]]) caso(`Protezione di fila, volta ${k + 1}`, p, pk('Mew', ['protect']), pk('Mew', [S]), b => ha(b, /^\|-singleturn\|p1a/), b => { const q = b.p1.active[0]; q.addVolatile('stall'); q.volatiles.stall.counter = 3 ** k; b.log.length = 0; });
    for (const [nome, p, x] of [['normali', 100 / 24, {}], ['di una mossa che ne fa di più', 12.5, { moves: ['slash'] }], ['con Mirino', 12.5, { item: 'Scope Lens' }], ['con Mirino e una mossa che ne fa di più', 50, { moves: ['slash'], item: 'Scope Lens' }], ['sicuri', 100, { moves: ['wickedblow'] }]]) caso('Brutti colpi ' + nome, p, pk('Mew', x.moves || [T], x), pk('Snorlax', [S]), b => ha(b, /^\|-damage\|p2a/) ? ha(b, /^\|-crit\|p2a/) : null);
    caso('Tripletta: scottatura', 20 / 3, pk('Mew', ['triattack']), pk('Mew', [S]), b => b.p2.active[0].status === 'brn'); caso('Artigli Fatali: sonno', 50 / 3, pk('Mew', ['direclaw']), pk('Mew', [S]), b => b.p2.active[0].status === 'slp');
    for (const [n, p] of [[2, 35], [3, 35], [4, 15], [5, 15]]) caso(`Mosse da 2 a 5 colpi: ${n}`, p, pk('Mew', ['bulletseed']), pk('Mew', [S]), b => ha(b, new RegExp(`^\\|-hitcount\\|p2a.*\\|${n}$`)));
    // in doppio ogni bersaglio ha la sua probabilità
    const due = x => [pk('Mew', x), pk('Mew', x)], posto = k => b => b.log.some(x => x.startsWith(`|-damage|p2${'ab'[k]}`)) ? b.p2.active[k].status === 'brn' : null, opz = { doppio: true };
    for (const k of [0, 1]) caso(`Ondacalda in doppio, avversario ${k + 1}: scottatura`, 10, [pk('Mew', ['heatwave']), pk('Mew', [S])], due([S]), posto(k), () => {}, ['move 1, move 1', 'move 1, move 1'], opz);
    caso('Ondacalda in doppio: scottati tutti e due', 1, [pk('Mew', ['heatwave']), pk('Mew', [S])], due([S]), b => b.log.filter(x => x.startsWith('|-damage|p2')).length >= 2 && !b.log.some(x => x.startsWith('|-miss')) ? b.p2.active.every(p => p.status === 'brn') : null, () => {}, ['move 1, move 1', 'move 1, move 1'], opz);
    caso('Curacuore: guarisce il compagno', 30, [pk('Mew', [S], { ability: 'Healer' }), pk('Mew', [S])], due([S]), b => !b.p1.active[1].status, b => { b.p1.active[1].setStatus('brn'); b.log.length = 0; }, ['move 1, move 1', 'move 1, move 1'], opz);
    caso('Arcobaleno in doppio: Ondacalda', 20, [pk('Mew', ['heatwave']), pk('Mew', [S])], due([S]), posto(0), b => { b.p1.addSideCondition('waterpledge', b.p1.active[0]); const x = effettiVeri(b.p1.active[0], 'heatwave')[0][0]; if (x !== 20) E(`con l'arcobaleno sul pulsante c'è ${x}% invece di 20%`); b.log.length = 0; }, ['move 1, move 1', 'move 1, move 1'], opz);
    for (const [nome, p, a, z, guarda, prepara, scelte, opz2] of casi.filter((c, k) => k % pagine === io && (!soli || soli.includes(c[0])))) {
      const b = campo([].concat(a), [].concat(z), opz2); let n = 0, si = 0; for (let k = 0; k < quante * 5; k++) { b.pulisci(); prepara(b); if (scelte.length) b.makeChoices(...scelte); const x = guarda(b); if (b.p1.active[0].fainted || b.ended) { b.ended = false; for (const s of b.sides) for (const q of s.active) { q.fainted = false; q.faintQueued = false; q.isActive = true; q.hp = 1; } b.faintQueue = []; b.p1.pokemonLeft = b.p2.pokemonLeft = b.p1.active.length; } if (x === null) continue; n++; si += x; }
      esiti.push([nome, p, si, n]);
    }
  }
  const t0 = performance.now(), tempi = [];
  for (const [k, f] of [[1, mosse], [2, lotte], [3, altro]]) if ((!parte || parte === k) && !(soli && (k === 2) !== soli.some(x => x.startsWith('in lotta')) && k === 2)) { const t = performance.now(); try { await f(); } catch (e) { E(`parte ${k}: ${e.stack.slice(0, 500)}`); } tempi.push(Math.round((performance.now() - t) / 1000)); }
  return { esiti, errori, tempi, ms: performance.now() - t0 };
}
/** Quanto è lontana la misura dal valore atteso, in deviazioni standard: oltre 4 non è un caso. */
const scarto = ([, p, v, n, varia]) => varia !== undefined ? Math.abs(v - n * p / 100) / Math.sqrt(varia || 1e-9) : p <= 0 ? (v ? 99 : 0) : p >= 100 ? (v < n ? 99 : 0) : Math.abs(v - n * p / 100) / Math.sqrt(n * p / 100 * (1 - p / 100));
await prova('effetti', async ({ base, apri, male }) => {
  const pagine = await Promise.all([...Array(PAGINE)].map(async () => { const p = await apri(); await p.goto(base); await p.waitForSelector('#m-rogue'); return p; }));
  const lancia = async (quante, soli) => (await Promise.all(pagine.map((p, io) => p.evaluate(misura, { io, pagine: PAGINE, quante, parte: +PARTE, soli }))));
  const r = await lancia(QUANTE), esiti = new Map(), somma = (m, l) => { for (const [k, p, v, n, varia] of l) { const x = m.get(k); if (!x) m.set(k, [k, p, v, n, varia]); else { x[1] = (x[1] * x[3] + p * n) / (x[3] + n); x[2] += v; x[3] += n; if (varia !== undefined) x[4] += varia; } } };
  for (const x of r) { somma(esiti, x.esiti); for (const [t, n] of Object.entries(x.errori)) male(`${t} (${n})`); }
  // con centinaia di misure qualcuna è lontana per caso: quelle dubbie si rifanno da capo con molte più prove
  const dubbie = [...esiti.values()].filter(e => scarto(e) > 3 && scarto(e) < 99), nuove = new Map(); if (dubbie.length) for (const x of await lancia(QUANTE * 5, dubbie.filter(e => !/^in lotta/.test(e[0])).map(e => e[0].split(': ')[0]).concat(dubbie.map(e => e[0])))) somma(nuove, x.esiti);
  for (const e of esiti.values()) { const f = nuove.get(e[0]) && dubbie.includes(e) ? nuove.get(e[0]) : e; if (scarto(f) > 4) male(`${f[0]}: scritto ${+f[1].toFixed(1)}%, misurato ${(f[2] / f[3] * 100).toFixed(1)}% su ${f[3]}`); }
  if (FILE) fs.writeFileSync(FILE, JSON.stringify([...esiti.values()]));
  const l = [...esiti.values()], tot = `${l.length} percentuali, ${l.reduce((t, x) => t + x[3], 0)} prove, ${dubbie.length} rifatte, secondi ${r.map(x => x.tempi.join('+'))}`;
  return LOG ? [tot, ...l.map(x => `${x[0]}: ${+x[1].toFixed(1)}% → ${(x[2] / x[3] * 100).toFixed(2)}% su ${x[3]}`)] : tot;
});
