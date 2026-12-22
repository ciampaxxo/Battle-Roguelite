// Modalità Draft: si costruisce la squadra a turni (Pokémon, abilità, mosse, EV e IV, nature, strumenti), poi si lotta.
// Abilità e mosse sono casuali e qualsiasi Pokémon può averle. Tre sfide: contro il computer, scalata, amico online.
import { Battle, Dex } from './engine/showdown.js';
import { TIPI, $, app, esc, rnd, pesca, mischia, toast, testataCon, tipoHTML, miniatura, iconaPoke, iconaStrum, png, daFoglio, sprite, ritratto, nMossa, dMossa, nStrum, dStrum, nAbil, dAbil, bst, POOL, NATURE, NOMI_ALLEN, CLASSI, SFONDI, STRUMENTI, STRUMENTI_TIPO, STATO_UTILI, FORMATO, VELOCE, sceltaIA, valutaMossa, apriLotta, conduci, righeDa } from './comune.js';
import { nuovoCodice, apriStanza, entraStanza } from './rete.js';

const LIVELLO = 100, IN_SQUADRA = 6;
const FASI = [
  { id: 'pokemon', nome: 'Pokémon', titolo: 'Scegli un Pokémon', n: 3 },
  { id: 'abilita', nome: 'Abilità', titolo: 'Scegli l\'abilità', n: 3 },
  { id: 'mosse', nome: 'Mosse', titolo: 'Scegli una mossa', n: 3 },
  { id: 'ev', nome: 'EV e IV', titolo: 'Scegli EV e IV', n: 3 },
  { id: 'natura', nome: 'Natura', titolo: 'Scegli la natura', n: 3 },
  { id: 'strumento', nome: 'Strumento', titolo: 'Scegli lo strumento', n: 3 },
];
// Scalata draft: quanti Pokémon ha ogni avversario e quanto sceglie bene (0 = a caso, 1 = sempre il meglio)
const AVVERSARI = [[3, 0], [3, .2], [4, .2], [4, .4], [5, .4], [5, .6], [6, .6], [6, .75], [6, .9], [6, 1]];
const VITE = 2;
const STATS = [['hp', 'PS'], ['atk', 'Att'], ['def', 'Dif'], ['spa', 'AtS'], ['spd', 'DiS'], ['spe', 'Vel']];

// ---------- cosa può uscire (regole di Pokedraft: sempre tre proposte a caso, senza ripetizioni nella squadra) ----------
// tre gruppi: comuni, speciali (Paradosso e Ultracreature) e leggendari. Fuori i leggendari più forti (Mewtwo, Koraidon…)
const conTag = (s, ...t) => s.tags.some(x => t.includes(x));
const gruppo = id => { const s = Dex.species.get(id); return conTag(s, 'Restricted Legendary') || id === 'ditto' ? '' : conTag(s, 'Paradox', 'Ultra Beast') ? 'speciale' : conTag(s, 'Sub-Legendary', 'Mythical') ? 'leggendario' : bst(s) > 400 ? 'comune' : ''; };
const SPECIE = { comune: [], speciale: [], leggendario: [], mega: [] };
for (const id of POOL) if (Dex.species.get(id).baseSpecies !== 'Arceus') SPECIE[gruppo(id)]?.push(id);
// Ultracreature: non sono nei giochi di nona generazione, ma il motore le conosce
for (const id of ['nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela', 'kartana', 'guzzlord', 'naganadel', 'stakataka', 'blacephalon']) SPECIE.speciale.push(id);
// megapietre: specie → pietre. Solo le Megaevoluzioni classiche, senza i leggendari più forti
const PIETRE = {};
for (const it of Dex.items.all()) if (it.megaStone && it.isNonstandard === 'Past') for (const nome of Object.keys(it.megaStone)) { const x = Dex.species.get(nome); if (!conTag(x, 'Restricted Legendary')) (PIETRE[x.id] ||= []).push(it.name); }
for (const id in PIETRE) if (gruppo(id) !== 'leggendario') SPECIE.mega.push(id);
const CRISTALLI = {}; for (const it of Dex.items.all()) if (it.zMoveType) CRISTALLI[it.zMoveType] = it.name;
const naturali = specie => [...new Set(Object.values(Dex.species.get(specie).abilities).map(a => Dex.abilities.get(a).id))];
/** Che cosa esce in ogni giro, uguale per tutti e due i giocatori: con le regole attive un giro di soli leggendari e uno di sole specie che megaevolvono; sempre due giri con uno speciale tra le tre proposte. */
const creaPiano = (n, R) => mischia([...(R.leg ? ['leggendario'] : []), ...(R.mega ? ['mega'] : []), 'speciale', ...(n > 3 ? ['speciale'] : []), ...Array(n).fill('comune')].slice(0, n));
const creaPianoZ = (n, R) => R.z ? mischia([...Array(n).keys()]).slice(0, 2) : [];      // a chi viene proposto un Cristallo Z
// fuori solo le abilità legate a una specie o senza effetto nelle lotte singole
const ABIL_INUTILI = new Set('noability asoneglastrier asonespectrier battlebond commander disguise embodyaspectcornerstone embodyaspecthearthflame embodyaspectteal embodyaspectwellspring flowergift forecast gulpmissile hungerswitch iceface multitype powerconstruct rkssystem schooling shieldsdown stancechange terashift terashell teraformzero zenmode zerotohero ballfetch battery costar curiousmedicine flowerveil friendguard healer honeygather hospitality minus plus powerofalchemy powerspot receiver runaway symbiosis telepathy'.split(' '));
const ABILITA = Dex.abilities.all().filter(a => a.exists && !a.isNonstandard && !ABIL_INUTILI.has(a.id)).map(a => a.id);
// fuori solo le mosse per le lotte doppie e quelle che falliscono se non le usa la loro specie
const MOSSE_INUTILI = new Set('struggle helpinghand followme ragepowder allyswitch aromaticmist coaching dragoncheer spotlight quash afteryou instruct wideguard revivalblessing darkvoid aurawheel hyperspacefury teleport celebrate holdhands happyhour splash stockpile spitup swallow'.split(' '));
const MOSSE = Dex.moves.all().filter(m => m.exists && !m.isNonstandard && !m.isZ && !m.isMax && !MOSSE_INUTILI.has(m.id)).map(m => m.id);
const OGGETTI = [...new Set([...STRUMENTI, ...Object.values(STRUMENTI_TIPO), 'Black Sludge', 'Bright Powder', 'Clear Amulet', 'Covert Cloak', 'Eject Button', 'Red Card', 'Air Balloon', 'Flame Orb', 'Toxic Orb', 'Light Clay', 'Loaded Dice', 'Metronome', 'Punching Glove', 'Power Herb', 'Razor Claw', 'Throat Spray', 'White Herb', 'Wide Lens', 'King\'s Rock', 'Blunder Policy', 'Big Root', 'Eject Pack', 'Oran Berry', 'Cheri Berry', 'Chesto Berry', 'Pecha Berry', 'Rawst Berry', 'Aspear Berry', 'Persim Berry', 'Liechi Berry', 'Ganlon Berry', 'Salac Berry', 'Petaya Berry', 'Apicot Berry'])].filter(i => Dex.items.get(i).exists && !Dex.items.get(i).isNonstandard);

function distribuzione() {      // EV: 510 punti a multipli di 10, da 0 a 250 per statistica; IV casuali
  const ev = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, iv = {};
  let resto = 51;
  while (resto) for (const [k] of mischia(STATS)) { const v = Math.min(resto, rnd(26 - ev[k] / 10)); ev[k] += v * 10; resto -= v; }
  for (const [k] of STATS) iv[k] = Math.max(rnd(32), rnd(32));
  return { ev, iv };
}
function creaOfferta(fase, squadra, i, tutte, R = {}, tipo = 'comune', conZ = false) {
  const n = FASI.find(f => f.id === fase).n;
  if (fase === 'pokemon') {
    const presi = new Set(tutte.flat().map(m => Dex.species.get(m.specie).baseSpecies)), out = [];
    const aggiungi = (g, quanti) => {      // prima si pesca la specie, poi la forma: chi ha tante forme non esce più spesso
      const perBase = {}; for (const id of SPECIE[g]) (perBase[Dex.species.get(id).baseSpecies] ||= []).push(id);
      for (const b of mischia(Object.keys(perBase))) { if (out.length >= quanti) break; if (!presi.has(b)) { presi.add(b); out.push(pesca(perBase[b])); } }
    };
    if (tipo === 'speciale') aggiungi('speciale', 1);
    aggiungi(tipo === 'leggendario' || tipo === 'mega' ? tipo : 'comune', n);
    return tipo === 'speciale' ? mischia(out) : out;
  }
  if (fase === 'abilita' && R.abil) return naturali(squadra[i].specie);      // scelta libera tra quelle del Pokémon
  if (fase === 'abilita') return mischia(ABILITA.filter(a => a !== squadra[i].abil)).slice(0, n);
  if (fase === 'mosse') return mischia(MOSSE.filter(x => !squadra.some(m => m.mosse?.includes(x)))).slice(0, n);
  if (fase === 'ev') return [...Array(n)].map(distribuzione);
  if (fase === 'natura') return mischia(Object.keys(NATURE).filter(x => x !== squadra[i].natura)).slice(0, n);
  const m = squadra[i], fissi = [];
  if (R.mega && PIETRE[Dex.species.get(m.specie).id]) fissi.push(pesca(PIETRE[Dex.species.get(m.specie).id]));      // chi può megaevolversi trova sempre la sua pietra
  if (conZ) { const t = m.mosse.map(x => Dex.moves.get(x)).filter(x => x.category !== 'Status').map(x => x.type); fissi.push(CRISTALLI[pesca(t.length ? t : m.mosse.map(x => Dex.moves.get(x).type))]); }
  return mischia([...fissi, ...mischia(OGGETTI.filter(o => !squadra.some(m => m.strum === o)))].slice(0, n));
}
function applica(fase, squadra, i, offerta, v, posto) {      // posto: mossa da sostituire
  if (fase === 'pokemon') { if (squadra[i]) { squadra[i].specie = offerta[v]; if (Dex.items.get(squadra[i].strum).megaStone) squadra[i].strum = pesca(STRUMENTI); } else squadra[i] = { specie: offerta[v] }; }
  if (fase === 'abilita') squadra[i].abil = offerta[v];
  if (fase === 'mosse') { const l = squadra[i].mosse ||= []; l[posto ?? l.length] = offerta[v]; }
  if (fase === 'ev') Object.assign(squadra[i], offerta[v]);
  if (fase === 'natura') squadra[i].natura = offerta[v];
  if (fase === 'strumento') squadra[i].strum = offerta[v];
}
const intero = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
function statistiche(m, extra = {}) {
  const x = { ...m, ...extra }, base = Dex.species.get(x.specie).baseStats, nat = x.natura ? Dex.natures.get(x.natura) : {}, out = {};
  for (const [k] of STATS) {
    const v = Math.floor((2 * base[k] + (x.iv ? x.iv[k] : 31) + Math.floor((x.ev ? x.ev[k] : 0) / 4)) * LIVELLO / 100);
    out[k] = k === 'hp' ? base.hp === 1 ? 1 : v + LIVELLO + 10 : Math.floor((v + 5) * (nat.plus === k ? 1.1 : nat.minus === k ? 0.9 : 1));
  }
  return out;
}
const teratipo = m => { const s = Dex.species.get(m.specie); return s.forceTeraType || s.types[0]; };
const aSet = m => ({ name: Dex.species.get(m.specie).name, species: Dex.species.get(m.specie).name, item: m.strum, ability: Dex.abilities.get(m.abil).name, moves: m.mosse.slice(), nature: m.natura, evs: { ...m.ev }, ivs: { ...m.iv }, level: LIVELLO, gender: '', teraType: teratipo(m) });

// ---------- scelte del computer ----------
const DEBOLI = new Set('dreameater lastresort focuspunch belch steelroller synchronoise snore spitup fling naturalgift suckerpunch poltergeist burnup doubleshock'.split(' '));
function valoreAttacco(m, sp) {
  const mv = Dex.moves.get(m);
  if (mv.category === 'Status') return 0;
  let bp = mv.basePower || 50; if (mv.multihit) bp *= Array.isArray(mv.multihit) ? 3 : mv.multihit;
  const st = sp.baseStats[mv.category === 'Physical' ? 'atk' : 'spa'];
  let v = Math.min(bp, 150) * (mv.accuracy === true ? 1 : mv.accuracy / 100) * (sp.types.includes(mv.type) ? 1.5 : 1) * st / 100;
  if (mv.flags.charge || mv.flags.recharge || mv.flags.futuremove) v *= .5;
  if (mv.selfdestruct || mv.ohko || DEBOLI.has(mv.id)) v *= .35;
  return v;
}
function sceltaBot(fase, m, offerta, bravura) {
  const caso = Math.random() > bravura;
  if (fase === 'mosse') {
    const sp = Dex.species.get(m.specie), note = (m.mosse || []).map(x => Dex.moves.get(x)), haStato = note.some(x => x.category === 'Status');
    const val = x => { const mv = Dex.moves.get(x); if (caso) return Math.random() + (mv.category === 'Status' ? 0 : .5); return mv.category === 'Status' ? (STATO_UTILI.includes(mv.id) && !haStato ? 85 : 5) : valoreAttacco(x, sp) * (note.some(y => y.type === mv.type) ? .6 : 1); };
    return offerta.map((x, i) => [val(x), i]).sort((a, b) => b[0] - a[0])[0][1];
  }
  if (caso) return rnd(offerta.length);
  const fis = m?.mosse ? m.mosse.reduce((t, x) => t + (Dex.moves.get(x).category === 'Physical' ? 1 : Dex.moves.get(x).category === 'Special' ? -1 : 0), 0) >= 0 : m && Dex.species.get(m.specie).baseStats.atk >= Dex.species.get(m.specie).baseStats.spa;
  const peso = s => s[fis ? 'atk' : 'spa'] * 1.2 + s.spe * .7 + s.hp * .5 + (s.def + s.spd) * .4;
  const voto = o => {
    if (fase === 'pokemon') return bst(Dex.species.get(o));
    if (fase === 'abilita') return Dex.abilities.get(o).rating - (/^(huge|pure)power$/.test(o) && !fis ? 5 : 0);
    if (fase === 'ev') return peso(statistiche(m, o));
    if (fase === 'natura') return peso(statistiche(m, { natura: o }));
    const id = Dex.items.get(o).id, attacchi = m.mosse.map(x => Dex.moves.get(x)).filter(x => x.category !== 'Status');
    if (Dex.items.get(o).megaStone) return 9;
    if (Dex.items.get(o).zMove) return 6.5;
    const tipo = Object.keys(STRUMENTI_TIPO).find(t => STRUMENTI_TIPO[t] === o);
    if (tipo) return attacchi.some(x => x.type === tipo) ? 4 : 0;
    if (id === 'choiceband' || id === 'choicespecs') return attacchi.length === 4 && attacchi.filter(x => x.category === (id === 'choiceband' ? 'Physical' : 'Special')).length >= 3 ? 7 : 0;
    if (id === 'assaultvest') return attacchi.length === 4 ? 6 : 0;
    if (id === 'blacksludge') return Dex.species.get(m.specie).types.includes('Poison') ? 6 : -5;
    return { leftovers: 7, lifeorb: 7, focussash: 6, sitrusberry: 5, expertbelt: 5, heavydutyboots: 5, rockyhelmet: 4, lumberry: 4, weaknesspolicy: 4, choicescarf: attacchi.length === 4 ? 6 : 0, flameorb: -3, toxicorb: -3 }[id] ?? 2;
  };
  return offerta.map((o, i) => [voto(o) + Math.random() * .01, i]).sort((a, b) => b[0] - a[0])[0][1];
}
function squadraBot(quanti, bravura, contro = [], R = {}) {
  const sq = [], piano = creaPiano(quanti, R), pianoZ = creaPianoZ(quanti, R);
  for (const f of FASI) for (let i = 0; i < quanti; i++) for (let j = 0; j < (f.id === 'mosse' ? 4 : 1); j++) { const o = creaOfferta(f.id, sq, i, [sq, contro], R, piano[i], pianoZ.includes(i)); applica(f.id, sq, i, o, sceltaBot(f.id, sq[i], o, bravura)); }
  return sq;
}
// come l'IA della Scalata, ma cambia Pokémon quando non può fare danni
function sceltaBotLotta(battle) {
  const req = battle.p2.activeRequest, me = battle.p2.active[0], foe = battle.p1.active[0], a = req.active?.[0];
  if (a && foe && !foe.fainted && !a.trapped && !a.maybeTrapped && Math.random() < .6) {
    const forza = (p, l) => Math.max(0, ...l.map(x => Dex.moves.get(x).category === 'Status' ? 0 : valutaMossa(p, foe, x)));
    if (forza(me, a.moves.filter(m => !m.disabled && m.pp !== 0).map(m => m.id)) < 15) {
      const alt = battle.p2.pokemon.map((p, i) => ({ i, p })).filter(x => !x.p.fainted && !x.p.isActive).map(x => ({ i: x.i, v: forza(x.p, x.p.moves) })).sort((x, y) => y.v - x.v)[0];
      if (alt && alt.v > 40) return 'switch ' + (alt.i + 1);
    }
  }
  let v = sceltaIA(battle);
  const k = /^move (\d)$/.exec(v || '');
  if (!a || !k) return a && !a.canTerastallize ? v?.replace(' terastallize', '') : v;
  const i = k[1] - 1, attacca = Dex.moves.get(a.moves[i].id).category !== 'Status', ultimi = battle.p2.pokemon.filter(p => !p.fainted).length <= 2;
  if (a.canMegaEvo) v += ' mega';
  else if (a.canZMove?.[i] && attacca && Math.random() < .6) v += ' zmove';
  else if (a.canDynamax && attacca && (ultimi || Math.random() < .12)) v += ' dynamax';
  return v;
}

// ---------- salvataggi ----------
const CHIAVE = 'draft2-partita', CHIAVE_META = 'draft-meta';
const meta = Object.assign({ nome: '', regole: {}, record: 0, vette: 0, vinte: 0, perse: 0 }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
const leggi = () => JSON.parse(localStorage.getItem(CHIAVE) || 'null');
const salva = P => { if (P.modo !== 'online') localStorage.setItem(CHIAVE, JSON.stringify(P)); };
const cancella = () => localStorage.removeItem(CHIAVE);

// ---------- pezzi di interfaccia ----------
const clic = (...sel) => new Promise(ok => sel.forEach(s => app.querySelectorAll(s).forEach(e => e.addEventListener('click', () => ok(e), { once: true }))));
const testata = (t, s = '', d = '', sfondo = 'city') => testataCon(sfondo, t, s, d);
const catTesto = mv => mv.category === 'Status' ? 'Stato' : (mv.category === 'Physical' ? 'Fisico ' : 'Speciale ') + (mv.basePower || 'variabile');
const rigaStat = s => `<div class="stat">${STATS.map(([k, n]) => `<span><small>${n}</small>${s[k]}</span>`).join('')}</div>`;
const naturaTesto = n => { const x = Dex.natures.get(n), nome = k => STATS.find(s => s[0] === k)[1]; return x.plus ? `+10% ${nome(x.plus)}, -10% ${nome(x.minus)}` : 'Nessun effetto'; };
function scheda(m, extra = '', attr = '') {
  const sp = Dex.species.get(m.specie);
  return `<div class="card ${attr ? 'click' : ''}" ${attr}><div class="poke">${miniatura(sp.id)}<div><div class="nome">${esc(sp.name)}</div>${sp.types.map(tipoHTML).join('')}</div></div>
    ${m.abil ? `<div class="mu" title="${esc(dAbil(m.abil))}"><b>${esc(nAbil(m.abil))}</b>${m.natura ? ' · ' + NATURE[m.natura] : ''}</div>` : ''}
    ${m.mosse ? `<div class="mu">${m.mosse.map(x => esc(nMossa(x))).join(' · ')}</div>` : ''}${m.strum ? `<div class="mu">${iconaStrum(m.strum)} ${esc(nStrum(m.strum))}</div><div class="mu">Teratipo ${tipoHTML(teratipo(m))}</div>` : ''}${rigaStat(statistiche(m))}${extra}</div>`;
}
const striscia = (nome, sq, qui = -1) => `<div class="striscia"><b>${esc(nome)}</b><span>${[...Array(Math.max(IN_SQUADRA, sq.length))].map((_, i) => `<i class="${i === qui ? 'qui' : ''}">${sq[i] ? iconaPoke(sq[i].specie) : ''}</i>`).join('')}</span></div>`;
function cartaOpzione(fase, o, i, m) {
  const a = `data-o="${i}"`;
  if (fase === 'pokemon') return scheda({ specie: o }, '', a);
  if (fase === 'abilita') return `<div class="card click" ${a}><div class="nome">${esc(nAbil(o))}</div><div class="mu">${esc(dAbil(o))}</div></div>`;
  if (fase === 'mosse') { const mv = Dex.moves.get(o); return `<div class="card click mossa" style="--t:${(TIPI[mv.type] || [])[1] || '#777'}" ${a}><div class="nome">${esc(nMossa(o))}</div><div>${tipoHTML(mv.type)} ${catTesto(mv)}${mv.accuracy === true ? '' : ' · Prec ' + mv.accuracy}</div><div class="mu">${esc(dMossa(o))}</div></div>`; }
  if (fase === 'ev') return `<div class="card click" ${a}><div class="nome">EV: ${STATS.filter(([k]) => o.ev[k]).map(([k, n]) => `${o.ev[k]} ${n}`).join(', ')}</div><div class="mu">IV: ${STATS.map(([k, n]) => `${o.iv[k]} ${n}`).join(', ')}</div>${rigaStat(statistiche(m, o))}</div>`;
  if (fase === 'natura') return `<div class="card click" ${a}><div class="nome">${NATURE[o]}</div><div class="mu">${naturaTesto(o)}</div>${rigaStat(statistiche(m, { natura: o }))}</div>`;
  return `<div class="card click" ${a}><div class="riga">${iconaStrum(o)}<span class="nome">${esc(nStrum(o))}</span></div><div class="mu">${esc(dStrum(o))}</div></div>`;
}
/** Mostra un'offerta; risolve con la scelta (mai, se si sta solo guardando). */
function mostraOfferta({ fase, offerta, m, attiva, dopo = '' }) {
  return new Promise(ok => {
    const box = document.createElement('div'); app.append(box);
    box.innerHTML = `${m && fase !== 'pokemon' ? `<div class="sotto">${scheda(m)}</div>` : ''}<div class="griglia ${attiva ? '' : 'guarda'}">${offerta.map((o, i) => cartaOpzione(fase, o, i, m)).join('')}</div>${dopo}`;
    if (attiva) box.querySelectorAll('[data-o]').forEach((c, i) => c.addEventListener('click', () => ok(i), { once: true }));
  });
}
// squadra nel formato di testo di Showdown (nomi inglesi), da importare altrove
function testoSquadra(sq) {
  const N = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }, riga = (o, salta) => STATS.filter(([k]) => o[k] !== salta).map(([k]) => `${o[k]} ${N[k]}`).join(' / ');
  return sq.map(aSet).map(x => `${x.species} @ ${x.item}\nAbility: ${x.ability}\nTera Type: ${x.teraType}\nEVs: ${riga(x.evs, 0)}\n${x.nature} Nature\n${riga(x.ivs, 31) ? `IVs: ${riga(x.ivs, 31)}\n` : ''}${x.moves.map(y => '- ' + Dex.moves.get(y).name).join('\n')}`).join('\n\n') + '\n';
}
function esporta(sq) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testoSquadra(sq)], { type: 'text/plain' })); a.download = 'squadra-draft.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- draft a turni ----------
// P.k = numero del turno: ogni giro ognuno ha un turno, e chi comincia si alterna. Nel turno delle mosse si fanno 4 scelte di fila
const nG = P => P.squadre.length;
const totale = P => FASI.length * IN_SQUADRA * nG(P);
const passo = P => { const n = nG(P), giro = Math.floor(P.k / n); return { fase: FASI[Math.floor(giro / IN_SQUADRA)], i: giro % IN_SQUADRA, chi: n === 1 ? 0 : (P.k + giro) % 2 }; };
function preparaOfferta(P) {
  const { fase, i, chi } = passo(P);
  P.regole ??= {}; P.piano ??= creaPiano(IN_SQUADRA, P.regole); P.pianoZ ??= creaPianoZ(IN_SQUADRA, P.regole);
  P.offerta ??= creaOfferta(fase.id, P.squadre[chi], i, P.squadre, P.regole, P.piano[i], P.pianoZ.includes(i));
}
function mostraDraft(P, io) {
  const { fase, i, chi } = passo(P), tocca = chi === io, altro = nG(P) > 1 ? 1 - io : null;
  app.innerHTML = `${testata(tocca ? fase.id === 'pokemon' && P.piano?.[i] === 'leggendario' ? 'Scegli un leggendario' : fase.id === 'pokemon' && P.piano?.[i] === 'mega' ? 'Scegli chi può megaevolversi' : fase.titolo : `Sceglie ${esc(P.nomi[chi])}`, `${P.squadre[chi][i] ? esc(Dex.species.get(P.squadre[chi][i].specie).name) + ', ' : ''}${fase.id === 'mosse' ? `mossa ${(P.squadre[chi][i].mosse || []).length + 1} di 4` : `${i + 1} di ${IN_SQUADRA}`}`, '<button id="esci">Menu</button>')}
    <ol class="fasi">${FASI.map(f => `<li class="${f === fase ? 'qui' : FASI.indexOf(f) < FASI.indexOf(fase) ? 'fatta' : ''}">${f.nome}</li>`).join('')}</ol>
    ${striscia('Tu', P.squadre[io], tocca ? i : -1)}${altro === null ? '' : striscia(P.nomi[altro], P.squadre[altro], tocca ? -1 : i)}
    <p class="mu ultima">${P.ultima && P.ultima.chi !== io ? `${esc(P.nomi[P.ultima.chi])} ha preso ${esc(P.ultima.testo)}.` : ''}</p>`;
  $('#esci').addEventListener('click', esciDraft);
  const guarda = P.squadre.map((sq, g) => ({ sq, g })).filter(x => x.sq.length).map(({ sq, g }) => `<details><summary>${g === io ? 'La tua squadra' : 'Squadra di ' + esc(P.nomi[g])}</summary><div class="griglia">${sq.map(m => scheda(m)).join('')}</div></details>`).join('');
  scrollTo(0, 0);
  return mostraOfferta({ fase: fase.id, offerta: P.offerta, m: P.squadre[chi][i], attiva: tocca, dopo: guarda });
}
function descrivi(fase, m, o, v) {
  const n = Dex.species.get(m.specie).name;
  return { pokemon: () => n, abilita: () => `${nAbil(o[v])} per ${n}`, mosse: () => `${m.mosse.map(nMossa).join(', ')} per ${n}`, ev: () => `EV e IV per ${n}`, natura: () => `la natura ${NATURE[o[v]]} per ${n}`, strumento: () => `${nStrum(o[v])} per ${n}` }[fase]();
}
async function faiDraft(P, rete) {
  while (P.k < totale(P)) {
    preparaOfferta(P); salva(P);
    const { fase, i, chi } = passo(P);
    rete?.invia({ t: 'draft', P });
    let v;
    if (fase.id === 'abilita' && P.offerta.length === 1) v = 0;      // una sola abilità naturale: niente da scegliere
    else if (chi === 0) v = await mostraDraft(P, 0);
    else if (rete) { mostraDraft(P, 0); do v = (await rete.attendi('scelta')).v; while (!intero(v, P.offerta.length)); }
    else v = sceltaBot(fase.id, P.squadre[1][i], P.offerta, P.bravura);
    applica(fase.id, P.squadre[chi], i, P.offerta, v);
    if (fase.id === 'mosse' && P.squadre[chi][i].mosse.length < 4) { P.offerta = null; continue; }      // ancora il suo turno
    P.ultima = { chi, testo: descrivi(fase.id, P.squadre[chi][i], P.offerta, v) };
    P.offerta = null; P.k++;
  }
  salva(P);
}

// ---------- prima della lotta: chi va in campo per primo ----------
async function scegliCapo(P, io, sotto, bottone = 'Lotta') {
  let capo = 0;
  const altro = P.squadre[1 - io] || P.avv?.squadra, nomeAltro = P.nomi[1 - io] || P.avv?.nome;
  while (true) {
    app.innerHTML = `${testata('Squadra pronta', sotto, '<button id="esci">Menu</button>')}
      ${altro ? striscia(nomeAltro, altro) : ''}<p>Tocca il Pokémon che vuoi mandare in campo per primo. <span class="mu">Regole: ${esc(regoleTesto(P.regole))}.</span></p>
      <div class="griglia">${P.squadre[io].map((m, i) => scheda(m, i === capo ? '<div class="primo">Primo in campo</div>' : '', `data-c="${i}"`)).join('')}</div>
      <p class="conferma"><button class="pri" id="via">${bottone}</button> <button id="esporta">Esporta la squadra</button></p>`;
    $('#esporta').addEventListener('click', () => esporta(P.squadre[io]));
    $('#esci').addEventListener('click', esciDraft);
    app.querySelectorAll('[data-c]')[capo].classList.add('sel');
    const e = await clic('[data-c]', '#via');
    if (e.id === 'via') return capo;
    const y = scrollY; capo = +e.dataset.c; requestAnimationFrame(() => scrollTo(0, y));
  }
}
const inOrdine = (sq, capo) => [sq[capo], ...sq.filter((_, i) => i !== capo)].map(aSet);
let campoAttivo = null;
/** Una lotta. Risolve con 0 (vince il primo giocatore), 1 oppure null (pareggio). */
/** Lotta con le regole scelte: Mega e mosse Z dipendono solo dagli strumenti, il Dynamax va riacceso perché il motore lo limita all'ottava generazione. */
function creaLotta(R = {}) {
  const battle = new Battle({ formatid: FORMATO + (R.tera ? '' : '@@@Terastal Clause') });
  if (R.dyn) {
    const inizio = battle.start;
    battle.start = function () { for (const s of this.sides) { s.dynamaxUsed = false; s.canDynamaxNow = () => !s.dynamaxUsed; } return inizio.call(this); };
  }
  return battle;
}
async function lottaDraft({ regole, squadre, nomi, ritr, sotto, sfondo, rete, valido }) {
  const battle = creaLotta(regole);
  battle.setPlayer('p1', { name: 'G1', team: squadre[0] });
  battle.setPlayer('p2', { name: 'G2', team: squadre[1] });
  const info = g => ({ ritratto: ritr?.[g], titolo: nomi[g], sotto, nome: nomi[g], quanti: squadre[g].length, sfondo, resa: true, intro: `${esc(nomi[g])} ti sfida!` });
  rete?.invia({ t: 'lotta', info: info(0) });
  const campo = campoAttivo = apriLotta(info(1));
  // si suggerisce l'efficacia solo dai tipi visibili: abilità e strumenti dell'avversario restano nascosti
  const visto = s => { const p = s.active[0]; return p && { types: (p.illusion || p).getTypes() }; };
  await conduci(battle, campo, rete ? async i => { rete.invia({ t: 'chiedi', req: battle.p2.activeRequest, nemico: visto(battle.p1), errore: i > 0 }); return String((await rete.attendi('mossa')).v).slice(0, 40); } : async () => sceltaBotLotta(battle),
    { nemico: () => visto(battle.p2), dopo: rete ? da => rete.invia({ t: 'righe', righe: righeDa(battle.log, da, 'p2') }) : undefined, annullata: () => !valido() });
  if (!valido()) return null;
  const esito = battle.winner === 'G1' ? 0 : battle.winner === 'G2' ? 1 : null;
  rete?.invia({ t: 'finelotta', esito });
  await fineLotta(campo, esito === null ? null : esito === 0);
  return esito;
}
async function fineLotta(campo, vinta) {
  campo.scrivi(`<b>${vinta === null ? 'Pareggio: la lotta si ripete.' : vinta ? 'Hai vinto la lotta!' : 'Hai perso la lotta.'}</b>`);
  $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>';
  await clic('#avanti'); campo.chiudi(); campoAttivo = null;
}

// ---------- menu ----------
const REGOLE = [['abil', 'Abilità naturali', 'Scegli tra quelle del Pokémon, nascosta compresa, invece di pescarle a caso.'], ['leg', 'Un leggendario garantito', 'Una delle 6 scelte propone solo leggendari.'], ['mega', 'Megaevoluzione', 'Una scelta propone solo specie che megaevolvono, con la loro pietra tra gli strumenti.'],
  ['z', 'Mosse Z', 'A due Pokémon viene proposto un Cristallo Z adatto a una loro mossa.'], ['dyn', 'Dynamax', 'Una volta per lotta, per tre turni: PS doppi e mosse Dynamax.'], ['tera', 'Teracristal', 'Una volta per lotta, con il primo tipo del Pokémon.']];
const opzioni = () => `<fieldset class="opzioni"><legend>Regole opzionali, valide per tutti e due</legend>${REGOLE.map(([id, n, d]) => `<label class="opzione"><input type="checkbox" data-reg="${id}" ${meta.regole[id] ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</fieldset>`;
const ascoltaOpzioni = () => app.querySelectorAll('[data-reg]').forEach(e => e.addEventListener('change', () => { meta.regole[e.dataset.reg] = e.checked; salvaMeta(); }));
const regoleTesto = R => REGOLE.filter(([id]) => R?.[id]).map(x => x[1]).join(', ') || 'nessuna regola opzionale';
let sessione = 0, reteAttiva = null;      // la sessione cambia quando si esce: le attese rimaste in sospeso non fanno più nulla
function esciDraft() {
  if (reteAttiva && !confirm('Vuoi uscire? La partita online finisce anche per il tuo amico.')) return;
  homeDraft();
}
function lascia() { sessione++; campoAttivo?.chiudi(); campoAttivo = null; reteAttiva?.chiudi(); reteAttiva = null; }
export function homeDraft() {
  lascia();
  const P = leggi();
  const dove = P && (P.k < totale(P) ? 'draft da finire' : P.modo === 'scalata' ? `avversario ${P.vinte + 1} di ${AVVERSARI.length}` : `${P.vittorie[0]} a ${P.vittorie[1]} contro ${P.nomi[1]}`);
  app.innerHTML = `${testata('Draft', 'Squadre mai viste, costruite un pezzo alla volta', `<div class="eroi">${['regirock', 'garchomp', 'slaking'].map(x => `<img src="${sprite(x)}" alt="">`).join('')}</div><button id="modi">Modalità</button>`)}
    <p>A ogni scelta escono tre proposte a caso e ne tieni una. Prima 6 Pokémon, poi per ognuno abilità, 4 mosse, EV e IV, natura e strumento. Abilità e mosse sono del tutto casuali e qualsiasi Pokémon può averle; le abilità si possono limitare a quelle naturali. Si lotta al livello ${LIVELLO} con le regole di nona generazione.</p>
    ${P ? `<h2>Partita in corso</h2><div class="riga"><button class="pri" id="cont">Continua (${P.modo === 'scalata' ? 'scalata' : 'computer'}, ${esc(dove)})</button><button id="butta">Abbandona</button></div>` : ''}
    <h2>Nuova partita</h2>
    ${opzioni()}
    <div class="sfide">
      <button id="g-bot">${ritratto('acetrainer')}<span><b>Contro il computer</b><small>Draft a turni, poi al meglio di 3 lotte. Vinte ${meta.vinte}, perse ${meta.perse}.</small></span></button>
      <button id="g-scalata">${ritratto('acetrainerf')}<span><b>Scalata draft</b><small>Una squadra contro ${AVVERSARI.length} avversari sempre più forti, con ${VITE} vite. Dopo ogni vittoria puoi cambiare un pezzo. Record: ${meta.record}.</small></span></button>
      <button id="g-online">${ritratto('youngster')}<span><b>Amico online</b><small>Crea una stanza o entra con un codice. Una lotta, al meglio di 3 o di 5.</small></span></button>
    </div>`;
  ascoltaOpzioni();
  $('#modi').addEventListener('click', () => dispatchEvent(new Event('modalita')));
  $('#cont')?.addEventListener('click', () => gioca(P));
  $('#butta')?.addEventListener('click', () => { if (confirm('Abbandonare la partita in corso?')) { cancella(); homeDraft(); } });
  const nuova = f => () => { if (!P || confirm('La partita in corso andrà persa. Ne inizi una nuova?')) gioca(f()); };
  const base = modo => ({ modo, regole: { ...meta.regole }, k: 0, offerta: null, ultima: null });
  $('#g-bot').addEventListener('click', nuova(() => ({ ...base('bot'), serie: 3, bravura: .8, squadre: [[], []], nomi: ['Tu', pesca(NOMI_ALLEN)], ritr: [null, pesca(CLASSI)], vittorie: [0, 0], sfondo: pesca(SFONDI) })));
  $('#g-scalata').addEventListener('click', nuova(() => ({ ...base('scalata'), squadre: [[]], nomi: ['Tu'], vinte: 0, vite: VITE })));
  $('#g-online').addEventListener('click', () => menuOnline());
}
async function gioca(P) {
  lascia(); const s = sessione, valido = () => s === sessione;
  await faiDraft(P);
  if (P.modo === 'bot') await serie(P, null, valido); else await scalata(P, valido);
}

// ---------- serie di lotte (computer o amico) ----------
async function serie(P, rete, valido) {
  const servono = Math.ceil(P.serie / 2), punteggio = () => P.serie === 1 ? 'Lotta unica' : `Al meglio di ${P.serie}: ${P.vittorie[0]} a ${P.vittorie[1]}`;
  while (Math.max(...P.vittorie) < servono) {
    rete?.invia({ t: 'capo', P });
    let capi;
    if (rete) {
      const suo = rete.attendi('pronto');
      const mio = await scegliCapo(P, 0, punteggio());
      app.innerHTML = `${testata('Quasi pronti')}<p>In attesa che ${esc(P.nomi[1])} scelga chi mandare in campo…</p>`;
      const c = (await suo).capo; capi = [mio, intero(c, IN_SQUADRA) ? c : 0];
    } else capi = [await scegliCapo(P, 0, punteggio()), rnd(IN_SQUADRA)];
    if (!valido()) return;
    const e = await lottaDraft({ regole: P.regole, squadre: P.squadre.map((q, i) => inOrdine(q, capi[i])), nomi: P.nomi, ritr: P.ritr, sotto: punteggio(), sfondo: P.sfondo, rete, valido });
    if (!valido()) return;
    if (e !== null) P.vittorie[e]++;
    salva(P);
  }
  const vinta = P.vittorie[0] > P.vittorie[1];
  if (!rete) { meta[vinta ? 'vinte' : 'perse']++; salvaMeta(); cancella(); }
  rete?.invia({ t: 'fine', P });
  finePartita(P, 0, !!rete);
  if (rete) { $('#ancora')?.addEventListener('click', () => ospita(P, rete, valido)); }
}
function finePartita(P, io, online) {
  const vinta = P.vittorie[io] > P.vittorie[1 - io];
  app.innerHTML = `${testata(vinta ? 'Hai vinto la sfida!' : `Vince ${esc(P.nomi[1 - io])}`, `${P.vittorie[io]} a ${P.vittorie[1 - io]}`)}
    <h2>La tua squadra</h2><div class="griglia">${P.squadre[io].map(m => scheda(m)).join('')}</div>
    <h2>Squadra di ${esc(P.nomi[1 - io])}</h2><div class="griglia">${P.squadre[1 - io].map(m => scheda(m)).join('')}</div>
    <div class="riga conferma">${online && io === 0 ? '<button class="pri" id="ancora">Nuova draft con lo stesso amico</button>' : ''}<button id="ok" class="${online && io === 0 ? '' : 'pri'}">Torna al menu</button></div>
    ${online && io === 1 ? `<p class="mu">Se resti qui, ${esc(P.nomi[0])} può iniziare un'altra draft.</p>` : ''}`;
  $('#ok').addEventListener('click', homeDraft); scrollTo(0, 0);
}

// ---------- scalata draft ----------
async function scalata(P, valido) {
  while (valido()) {
    if (P.ritocco) { await ritocca(P); if (!valido()) return; }
    if (P.vinte >= AVVERSARI.length || P.vite <= 0) break;
    const [quanti, bravura] = AVVERSARI[P.vinte], ultimo = P.vinte === AVVERSARI.length - 1;
    P.avv ??= { nome: ultimo ? 'Aurora' : pesca(NOMI_ALLEN), ritr: ultimo ? 'acetrainerf' : pesca(CLASSI), sfondo: ultimo ? 'skypillar' : SFONDI[P.vinte % 8], squadra: squadraBot(quanti, bravura, P.squadre[0], P.regole) };
    salva(P);
    const stato = `Avversario ${P.vinte + 1} di ${AVVERSARI.length}, ${P.vite === 1 ? 'ultima vita' : P.vite + ' vite'}`;
    const capo = await scegliCapo(P, 0, stato);
    const e = await lottaDraft({ regole: P.regole, squadre: [inOrdine(P.squadre[0], capo), P.avv.squadra.map(aSet)], nomi: ['Tu', P.avv.nome], ritr: [null, P.avv.ritr], sotto: stato, sfondo: P.avv.sfondo, valido });
    if (!valido()) return;
    if (e === 0) { P.vinte++; P.avv = null; meta.record = Math.max(meta.record, P.vinte); salvaMeta(); if (P.vinte < AVVERSARI.length) P.ritocco = { carte: carteRitocco(P) }; }
    else if (e === 1) P.vite--;
    salva(P);
  }
  const vetta = P.vinte >= AVVERSARI.length;
  if (vetta) { meta.vette++; salvaMeta(); }
  cancella();
  app.innerHTML = `${testata(vetta ? 'Scalata completata!' : 'Scalata finita', `Avversari battuti: ${P.vinte} di ${AVVERSARI.length}`)}
    <div class="griglia">${P.squadre[0].map(m => scheda(m)).join('')}</div><p class="conferma"><button class="pri" id="ok">Torna al menu</button></p>`;
  $('#ok').addEventListener('click', homeDraft);
}
const carteRitocco = P => mischia(FASI.map(f => f.id)).map(fase => {
  let quali = [...Array(IN_SQUADRA).keys()];
  if (fase === 'abilita' && P.regole.abil) quali = quali.filter(i => naturali(P.squadre[0][i].specie).length > 1);
  return { fase, i: pesca(quali), j: fase === 'mosse' ? rnd(4) : undefined };
}).filter(c => c.i !== undefined).slice(0, 3);
const ICONA_FASE = { pokemon: () => png('poke-ball'), abilita: () => png('rare-candy'), mosse: () => png('tm-normal'), ev: () => png('potion'), natura: () => png('leaf-stone'), strumento: () => daFoglio(714) };
async function ritocca(P) {
  const R = P.ritocco, sq = P.squadre[0], nomeF = id => FASI.find(f => f.id === id).nome;
  const chiudi = () => { P.ritocco = null; salva(P); };
  if (R.scelta === undefined) {
    app.innerHTML = `${testata('Cambia un pezzo', 'Scegli che cosa ripescare', '<button id="esci">Menu</button>')}
      <div class="griglia">${R.carte.map((c, i) => `<div class="card click" data-r="${i}"><div class="nodo">${ICONA_FASE[c.fase]()}</div><div class="nome">${nomeF(c.fase)}</div><div class="riga">${iconaPoke(sq[c.i].specie)}<span class="mu">${c.fase === 'pokemon' ? 'Sostituisce' : c.fase === 'mosse' ? `Al posto di ${esc(nMossa(sq[c.i].mosse[c.j]))}, per` : 'Per'} ${esc(Dex.species.get(sq[c.i].specie).name)}</span></div></div>`).join('')}</div>
      <p><button id="salta">Tieni la squadra com'è</button></p>`;
    $('#esci').addEventListener('click', esciDraft);
    const e = await clic('[data-r]', '#salta');
    if (e.id === 'salta') return chiudi();
    R.scelta = +e.dataset.r; const c = R.carte[R.scelta];
    R.offerta = creaOfferta(c.fase, sq, c.i, [sq], P.regole, gruppo(sq[c.i].specie) || 'comune', P.regole.z && rnd(2) === 0); salva(P);
  }
  const c = R.carte[R.scelta];
  app.innerHTML = testata(FASI.find(f => f.id === c.fase).titolo, `Per ${esc(Dex.species.get(sq[c.i].specie).name)}`, '<button id="esci">Menu</button>');
  $('#esci').addEventListener('click', esciDraft);
  const p = mostraOfferta({ fase: c.fase, offerta: R.offerta, m: sq[c.i], attiva: true, dopo: '<p><button id="tieni">Tieni quello che hai</button></p>' });
  const v = await Promise.race([p, clic('#tieni').then(() => null)]);
  if (v !== null) applica(c.fase, sq, c.i, R.offerta, v, c.j);
  if (v !== null && c.fase === 'pokemon' && P.regole.abil) {      // il nuovo Pokémon ha altre abilità naturali
    const l = naturali(sq[c.i].specie); sq[c.i].abil = l[0];
    if (l.length > 1) { R.carte = [{ fase: 'abilita', i: c.i }]; R.scelta = 0; R.offerta = l; salva(P); return ritocca(P); }
  }
  chiudi();
}

// ---------- amico online: chi crea la stanza conduce la partita, l'altro riceve e risponde ----------
function menuOnline(codice = '', errore = '') {
  lascia();
  app.innerHTML = `${testata('Amico online', 'I due browser si collegano tra loro', '<button id="esci">Indietro</button>')}
    ${errore ? `<p class="errore">${esc(errore)}</p>` : ''}
    <label class="campo-t">Il tuo nome<input id="nome" maxlength="14" autocomplete="nickname" value="${esc(meta.nome)}"></label>
    ${codice ? '' : `<h2>Crea una stanza</h2><div class="riga" id="serie">${[[1, 'Lotta unica'], [3, 'Al meglio di 3'], [5, 'Al meglio di 5']].map(([n, t]) => `<button data-n="${n}" class="${n === 3 ? 'pri' : ''}" aria-pressed="${n === 3}">${t}</button>`).join('')}</div>
    ${opzioni()}<p><button class="pri" id="crea">Crea la stanza</button></p>`}
    <h2>Entra con un codice</h2>
    <div class="riga"><input id="cod" class="cod" maxlength="6" autocomplete="off" autocapitalize="characters" aria-label="Codice della stanza" placeholder="CODICE" value="${esc(codice)}"><button id="entra" class="${codice ? 'pri' : ''}">Entra</button></div>
    <p class="mu">Per farvi incontrare si usa il servizio pubblico PeerJS; poi le scelte passano direttamente tra voi. Tieni aperta la pagina: se si chiude, la partita online non si può riprendere.</p>`;
  let n = 3;
  ascoltaOpzioni();
  app.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; app.querySelectorAll('[data-n]').forEach(x => { x.classList.toggle('pri', x === b); x.setAttribute('aria-pressed', x === b); }); }));
  const nome = () => { meta.nome = $('#nome').value.trim().slice(0, 14); salvaMeta(); return meta.nome; };
  $('#esci').addEventListener('click', homeDraft);
  $('#crea')?.addEventListener('click', () => crea(n, nome() || 'Giocatore 1'));
  $('#entra').addEventListener('click', () => { const c = $('#cod').value.trim().toUpperCase(); if (c.length !== 6) return toast('Il codice ha 6 caratteri'); entra(c, nome() || 'Giocatore 2'); });
}
export const entraDaLink = c => menuOnline(c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
const nomeSicuro = (x, d) => (typeof x === 'string' && x.replace(/[|<>\n]/g, '').trim().slice(0, 14)) || d;
function collega(rete) {
  reteAttiva = rete;
  rete.suChiusura = () => { reteAttiva = null; lascia(); app.innerHTML = `${testata('Collegamento perso')}<p>L'altro giocatore è uscito o la rete si è interrotta. La partita online non si può riprendere.</p><p><button class="pri" id="ok">Torna al menu</button></p>`; $('#ok').addEventListener('click', homeDraft); };
}
async function crea(n, nome) {
  const s = sessione, codice = nuovoCodice(), link = `${location.origin}${location.pathname}?stanza=${codice}`;
  app.innerHTML = `${testata('La tua stanza', 'Manda il codice o il link al tuo amico', '<button id="esci">Annulla</button>')}<p class="codice">${codice}</p><div class="riga"><button class="pri" id="copia">Copia il link</button></div><p class="mu" id="stato" role="status">Apertura della stanza…</p>`;
  $('#copia').addEventListener('click', () => navigator.clipboard?.writeText(link).then(() => toast('Link copiato'), () => prompt('Copia il link:', link)));
  let stanza;
  $('#esci').addEventListener('click', () => { stanza?.annulla(); homeDraft(); });
  try {
    stanza = await apriStanza(codice, ok => { if ($('#stato')) $('#stato').textContent = ok ? 'Stanza aperta. In attesa del tuo amico…' : 'Riapro la stanza…'; });
    const rete = await stanza.promessa;
    if (s !== sessione) return rete.chiudi();
    collega(rete);
    const altro = nomeSicuro((await rete.attendi('ciao')).nome, 'Amico');
    await ospita({ serie: n, regole: { ...meta.regole }, nomi: [nome, altro === nome ? altro + ' 2' : altro] }, rete, () => s === sessione);
  } catch (e) { console.warn(e); if (s === sessione) menuOnline('', 'Non riesco ad aprire la stanza. Controlla la connessione e riprova.'); }
}
async function ospita({ serie: n, regole, nomi }, rete, valido) {
  const P = { modo: 'online', regole, k: 0, offerta: null, ultima: null, serie: n, nomi, squadre: [[], []], vittorie: [0, 0], ritr: [null, null], sfondo: pesca(SFONDI) };
  rete.svuota();
  await faiDraft(P, rete);
  if (valido()) await serie(P, rete, valido);
}
async function entra(codice, nome) {
  const s = sessione;
  app.innerHTML = `${testata('Collegamento…', 'Stanza ' + esc(codice), '<button id="esci">Annulla</button>')}<p class="mu">Cerco la stanza del tuo amico.</p>`;
  $('#esci').addEventListener('click', homeDraft);
  let rete;
  try { rete = await entraStanza(codice); } catch (e) { console.warn(e); if (s === sessione) menuOnline(codice, e.type === 'peer-unavailable' ? 'Nessuna stanza con questo codice. Controllalo con il tuo amico.' : 'Non riesco a raggiungere la stanza. Controlla il codice e che il tuo amico abbia la pagina aperta. Se è tutto giusto, provate con un\'altra connessione: alcune reti bloccano i collegamenti diretti.'); return; }
  if (s !== sessione) return rete.chiudi();
  collega(rete);
  // i messaggi si eseguono in ordine; le domande al giocatore non bloccano quelli successivi
  let coda = Promise.resolve(), campo = null;
  const fai = {
    draft: ({ P }) => { mostraDraft(P, 1).then(v => rete.invia({ t: 'scelta', v })); },
    capo: ({ P }) => { scegliCapo(P, 1, P.serie === 1 ? 'Lotta unica' : `Al meglio di ${P.serie}: ${P.vittorie[1]} a ${P.vittorie[0]}`).then(capo => { rete.invia({ t: 'pronto', capo }); if (!campo) app.innerHTML = `${testata('Quasi pronti')}<p>In attesa di ${esc(P.nomi[0])}…</p>`; }); },
    lotta: ({ info }) => { campo = campoAttivo = apriLotta({ ...info, intro: `${esc(info.nome)} ti sfida!` }); },
    righe: ({ righe }) => { campo.attesa(''); return campo.mostra(righe); },
    chiedi: ({ req, nemico, errore }) => { if (errore) toast('Scelta non valida'); campo.chiedi(req, nemico).then(v => { campo.attesa('In attesa dell\'avversario…'); rete.invia({ t: 'mossa', v }); }); },
    finelotta: ({ esito }) => { const c = campo; campo = null; return fineLotta(c, esito === null ? null : esito === 1).then(() => { app.innerHTML = `${testata('Un momento')}<p>In attesa dell'altro giocatore…</p>`; }); },
    fine: ({ P }) => finePartita(P, 1, true),
  };
  rete.suMessaggio = m => { coda = coda.then(() => s === sessione && fai[m.t]?.(m)).catch(e => console.error(e)); };
  rete.invia({ t: 'ciao', nome });
}

// per le prove di bilanciamento
export const prove = { squadraBot, naturali, aSet, gruppo, sceltaBotLotta, creaLotta, SPECIE, PIETRE };
