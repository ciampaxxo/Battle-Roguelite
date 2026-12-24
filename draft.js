// Modalità Draft: si costruisce la squadra a turni (Pokémon, abilità, mosse, EV e IV, nature, strumenti), poi si lotta.
// Abilità e mosse sono casuali e qualsiasi Pokémon può averle. Contro il computer: sfide, scalata e battaglie Metronomo. Online con un amico: draft, Metronomo o cooperativa.
import { Battle, Dex } from './engine/showdown.js';
import { bilancio, TIPI, MOSSE_INUTILI, MOSSE_DOPPIO, VUOTO, visti, inDoppio, sceltaIADoppio, miei, $, app, esc, rnd, pesca, mischia, toast, testataCon, tipoHTML, iconaPoke, cartaPoke, cartaMossa, statHTML, tipoIco, TOCCO, iconaStrum, png, daFoglio, sprite, ritratto, nMossa, dMossa, nStrum, dStrum, nAbil, dAbil, bst, POOL, NATURE, NOMI_ALLEN, CLASSI, SFONDI, STRUMENTI_TIPO, STATO_UTILI, FORMATO, VELOCE, sceltaIA, valutaMossa, apriLotta, conduci, righeDa, SHINY } from './comune.js';
import { copertina, spriteCopertina } from './copertina.js';
import { strumentiUtili } from './strumenti.js';
import { segnala } from './errori.js';
import { nuovoCodice, apriStanza, entraStanza } from './rete.js';

const LIVELLO = 100, IN_SQUADRA = 6;
const dati = o => o.specie ? o : { specie: o };      // proposta di un Pokémon: { specie, shiny }; le partite salvate prima degli shiny hanno solo il nome
const FASI = [
  { id: 'pokemon', nome: 'Pokémon', titolo: 'Scegli un Pokémon', n: 3 },
  { id: 'abilita', nome: 'Abilità', titolo: 'Scegli l\'abilità', n: 3 },
  { id: 'mosse', nome: 'Mosse', titolo: 'Scegli una mossa', n: 3 },
  { id: 'ev', nome: 'EV e IV', titolo: 'Scegli EV e IV', n: 3 },
  { id: 'natura', nome: 'Natura', titolo: 'Scegli la natura', n: 3 },
  { id: 'tera', nome: 'Teratipo', titolo: 'Scegli il teratipo', n: 3 },      // solo con la regola Teracristal
  { id: 'strumento', nome: 'Strumento', titolo: 'Scegli lo strumento', n: 3 },
];
const fasiDi = conTera => conTera ? FASI : FASI.filter(f => f.id !== 'tera');
// Scalata draft: quanti Pokémon ha ogni avversario e quanto sceglie bene (0 = a caso, 1 = sempre il meglio)
const AVVERSARI = [[3, 0], [3, .2], [4, .2], [4, .4], [5, .4], [5, .6], [6, .6], [6, .75], [6, .9], [6, 1]];
const VITE = 2;
// Cooperativa: 3 Pokémon a testa, in doppio, contro questi avversari
const COOP = { quanti: 3, avversari: [[3, 0], [3, .2], [4, .3], [4, .5], [5, .6], [5, .8], [6, .85], [6, 1]] };
const grandezza = P => P.quanti || IN_SQUADRA;
const STATS = [['hp', 'PS'], ['atk', 'Att'], ['def', 'Dif'], ['spa', 'AtS'], ['spd', 'DiS'], ['spe', 'Vel']];

// ---------- cosa può uscire (regole di Pokedraft: sempre tre proposte a caso, senza ripetizioni nella squadra) ----------
// quattro gruppi: comuni, speciali (Paradosso e Ultracreature), leggendari e supremi (Mewtwo, Koraidon…, solo con la regola apposita)
const conTag = (s, ...t) => s.tags.some(x => t.includes(x));
const gruppo = id => { const s = Dex.species.get(id); return id === 'ditto' ? '' : conTag(s, 'Restricted Legendary') ? bst(s) >= 600 && !s.requiredItems ? 'supremo' : '' : conTag(s, 'Paradox', 'Ultra Beast') ? 'speciale' : conTag(s, 'Sub-Legendary', 'Mythical') ? 'leggendario' : bst(s) > 400 ? 'comune' : ''; };
const SPECIE = { comune: [], speciale: [], leggendario: [], supremo: [], mega: [] };
for (const id of POOL) if (Dex.species.get(id).baseSpecies !== 'Arceus') SPECIE[gruppo(id)]?.push(id);
// Ultracreature: non sono nei giochi di nona generazione, ma il motore le conosce
for (const id of ['nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela', 'kartana', 'guzzlord', 'naganadel', 'stakataka', 'blacephalon']) SPECIE.speciale.push(id);
// megapietre: specie → pietre. Solo le Megaevoluzioni classiche, senza i leggendari più forti
export const PIETRE = {};
for (const it of Dex.items.all()) if (it.megaStone && it.isNonstandard === 'Past') for (const nome of Object.keys(it.megaStone)) { const x = Dex.species.get(nome); if (!conTag(x, 'Restricted Legendary')) (PIETRE[x.id] ||= []).push(it.name); }
for (const id in PIETRE) if (gruppo(id) !== 'leggendario') SPECIE.mega.push(id);
export const CRISTALLI = {}; for (const it of Dex.items.all()) if (it.zMoveType) CRISTALLI[it.zMoveType] = it.name;
const naturali = specie => [...new Set(Object.values(Dex.species.get(specie).abilities).map(a => Dex.abilities.get(a).id))];
/** Che cosa esce in ogni giro, uguale per tutti e due i giocatori: con le regole attive un giro di soli leggendari, uno di soli leggendari più forti e uno di sole specie che megaevolvono; sempre due giri con uno speciale tra le tre proposte. */
const creaPiano = (n, R) => mischia([...(R.leg ? ['leggendario'] : []), ...(R.forti ? ['supremo'] : []), ...(R.mega ? ['mega'] : []), 'speciale', ...(n > 3 ? ['speciale'] : []), ...Array(n).fill('comune')].slice(0, n));
// fuori solo le abilità legate a una specie o senza effetto nelle lotte singole
const ABIL_INUTILI = new Set('noability asoneglastrier asonespectrier battlebond commander disguise embodyaspectcornerstone embodyaspecthearthflame embodyaspectteal embodyaspectwellspring flowergift forecast gulpmissile hungerswitch iceface multitype powerconstruct rkssystem schooling shieldsdown stancechange terashift terashell teraformzero zenmode zerotohero ballfetch battery costar curiousmedicine flowerveil friendguard healer honeygather hospitality minus plus powerofalchemy powerspot receiver runaway symbiosis telepathy'.split(' '));
// nelle lotte in doppio servono anche quelle che aiutano il compagno
const ABIL_DOPPIO = new Set('battery costar curiousmedicine friendguard healer hospitality minus plus powerofalchemy powerspot receiver symbiosis telepathy'.split(' '));
const ABILITA = Dex.abilities.all().filter(a => a.exists && !a.isNonstandard && (!ABIL_INUTILI.has(a.id) || ABIL_DOPPIO.has(a.id))).map(a => a.id);
// fuori solo le mosse per le lotte doppie (comprese quelle che nelle singole aiuterebbero l'avversario) e quelle che falliscono se non le usa la loro specie
const MOSSE = Dex.moves.all().filter(m => m.exists && !m.isNonstandard && !m.isZ && !m.isMax && (!MOSSE_INUTILI.has(m.id) || MOSSE_DOPPIO.has(m.id))).map(m => m.id);

function distribuzione() {      // EV: 510 punti a multipli di 10, da 0 a 250 per statistica; IV casuali
  const ev = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, iv = {};
  let resto = 51;
  while (resto) for (const [k] of mischia(STATS)) { const v = Math.min(resto, rnd(26 - ev[k] / 10)); ev[k] += v * 10; resto -= v; }
  for (const [k] of STATS) iv[k] = Math.max(rnd(32), rnd(32));
  return { ev, iv };
}
function creaOfferta(fase, squadra, i, tutte, R = {}, tipo = 'comune') {
  const n = FASI.find(f => f.id === fase).n;
  if (fase === 'pokemon') {
    const presi = new Set(tutte.flat().map(m => Dex.species.get(m.specie).baseSpecies)), out = [];
    const aggiungi = (g, quanti) => {      // prima si pesca la specie, poi la forma: chi ha tante forme non esce più spesso
      const perBase = {}; for (const id of SPECIE[g]) (perBase[Dex.species.get(id).baseSpecies] ||= []).push(id);
      for (const b of mischia(Object.keys(perBase))) { if (out.length >= quanti) break; if (!presi.has(b)) { presi.add(b); out.push(pesca(perBase[b])); } }
    };
    if (tipo === 'speciale') aggiungi('speciale', 1);
    aggiungi(['leggendario', 'supremo', 'mega'].includes(tipo) ? tipo : 'comune', n);
    return (tipo === 'speciale' ? mischia(out) : out).map(specie => rnd(SHINY) ? { specie } : { specie, shiny: true });
  }
  if (fase === 'abilita' && R.abil) return naturali(squadra[i].specie);      // scelta libera tra quelle del Pokémon
  if (fase === 'abilita') return mischia(ABILITA.filter(a => a !== squadra[i].abil && (R.doppio || !ABIL_DOPPIO.has(a)))).slice(0, n);
  if (fase === 'mosse') {      // Ultima Fiamma e Doppiolampo riescono solo ai Pokémon del loro tipo
    const tipi = Dex.species.get(squadra[i].specie).types, vietata = { burnup: 'Fire', doubleshock: 'Electric' };
    return mischia(MOSSE.filter(x => (R.doppio || !MOSSE_DOPPIO.has(x)) && !squadra.some(m => m.mosse?.includes(x)) && (!vietata[x] || tipi.includes(vietata[x])))).slice(0, n);
  }
  if (fase === 'ev') return [...Array(n)].map(distribuzione);
  if (fase === 'natura') return mischia(Object.keys(NATURE).filter(x => x !== squadra[i].natura)).slice(0, n);
  const m = squadra[i], sp = Dex.species.get(m.specie);
  if (fase === 'tera') return sp.forceTeraType ? [sp.forceTeraType] : mischia(Object.keys(STRUMENTI_TIPO).filter(t => t !== m.tera)).slice(0, n);
  // strumenti: prima quelli delle regole attive (la megapietra e un Cristallo Z adatto), poi altri utili a quel Pokémon; i migliori escono più spesso
  const presi = new Set(squadra.map(x => x.strum)), out = [], libero = o => !presi.has(o) && !out.includes(o);
  if (R.mega && PIETRE[sp.id]) out.push(pesca(PIETRE[sp.id]));
  if (R.z) out.push(cristallo(m, sp));
  let utili = strumentiUtili(m, statistiche(m), R).map(([o, v]) => [v ** 1.5 * Math.random(), o]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  utili = [...utili.filter(libero), ...utili.filter(o => !libero(o))];
  for (const o of utili) if (out.length < n && !out.includes(o)) out.push(o);
  return mischia(out);
}
/** Cristallo Z adatto: quello della specie se conosce la mossa giusta, altrimenti quello di un attacco, i più forti più spesso. */
function cristallo(m, sp) {
  const suo = Dex.items.all().find(it => it.zMoveFrom && it.itemUser?.includes(sp.name) && m.mosse.includes(Dex.moves.get(it.zMoveFrom).id));
  if (suo) return suo.name;
  const l = m.mosse.map(x => [valoreAttacco(x, sp) * Math.random(), Dex.moves.get(x).type]).sort((a, b) => b[0] - a[0]);
  return CRISTALLI[l[0][1]];
}
function applica(fase, squadra, i, offerta, v, posto) {      // posto: mossa da sostituire
  if (fase === 'pokemon') { const nuovo = dati(offerta[v]); if (squadra[i]) { Object.assign(squadra[i], { shiny: false }, nuovo); ripara(squadra[i], squadra); } else squadra[i] = { ...nuovo }; }
  if (fase === 'abilita') squadra[i].abil = offerta[v];
  if (fase === 'mosse') { const l = squadra[i].mosse ||= []; l[posto ?? l.length] = offerta[v]; }
  if (fase === 'ev') Object.assign(squadra[i], offerta[v]);
  if (fase === 'natura') squadra[i].natura = offerta[v];
  if (fase === 'tera') squadra[i].tera = offerta[v];
  if (fase === 'strumento') squadra[i].strum = offerta[v];
}
/** Dopo aver cambiato Pokémon: se lo strumento non gli serve più ne prende uno utile. */
function ripara(m, squadra) {
  const utili = strumentiUtili(m, statistiche(m), { tera: !!m.tera }).map(x => x[0]), it = Dex.items.get(m.strum), f = Dex.species.get(m.specie).forceTeraType;
  if (m.tera && f) m.tera = f;
  if (utili.includes(m.strum) || it.zMove && !it.itemUser) return;
  m.strum = utili.find(o => !squadra.some(x => x.strum === o)) || utili[0];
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
const teratipo = m => { const s = Dex.species.get(m.specie); return s.forceTeraType || m.tera || s.types[0]; };
const aSet = m => ({ name: Dex.species.get(m.specie).name, species: Dex.species.get(m.specie).name, item: m.strum, ability: Dex.abilities.get(m.abil).name, moves: m.mosse.slice(), nature: m.natura, evs: { ...m.ev }, ivs: { ...m.iv }, level: LIVELLO, gender: '', shiny: !!m.shiny, teraType: teratipo(m) });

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
  const utili = fase === 'strumento' ? Object.fromEntries(strumentiUtili(m, statistiche(m), { tera: !!m.tera })) : {};
  const voto = o => {
    if (fase === 'pokemon') return bst(Dex.species.get(dati(o).specie));
    if (fase === 'abilita') return Dex.abilities.get(o).rating - (/^(huge|pure)power$/.test(o) && !fis ? 5 : 0);
    if (fase === 'ev') return peso(statistiche(m, o));
    if (fase === 'natura') return peso(statistiche(m, { natura: o }));
    if (fase === 'tera') {      // potenzia gli attacchi e copre le debolezze
      const sp = Dex.species.get(m.specie), att = Math.max(0, ...m.mosse.filter(x => Dex.moves.get(x).type === o).map(x => valoreAttacco(x, sp) * (sp.types.includes(o) ? 1.33 : 1.5)));
      return att / 60 - Object.keys(STRUMENTI_TIPO).reduce((t, x) => t + (Dex.getImmunity(x, [o]) ? Math.max(-1, Dex.getEffectiveness(x, [o])) : -2), 0) / 6;
    }
    if (Dex.items.get(o).megaStone) return 10;
    if (Dex.items.get(o).zMove) return 6.5;
    return utili[o] || 1;
  };
  return offerta.map((o, i) => [voto(o) + Math.random() * .01, i]).sort((a, b) => b[0] - a[0])[0][1];
}
function squadraBot(quanti, bravura, contro = [], R = {}) {
  const sq = [], piano = creaPiano(quanti, R);
  for (const f of fasiDi(R.tera)) for (let i = 0; i < quanti; i++) for (let j = 0; j < (f.id === 'mosse' ? 4 : 1); j++) { const o = creaOfferta(f.id, sq, i, [sq, contro], R, piano[i]); applica(f.id, sq, i, o, sceltaBot(f.id, sq[i], o, bravura)); }
  return sq;
}
// l'IA della Scalata più i potenziamenti delle regole opzionali
function sceltaBotLotta(battle) {
  if (inDoppio(battle)) return sceltaIADoppio(battle, (a, i, usati, attacca) => {
    const ultimi = battle.p2.pokemonLeft <= 2, si = x => !usati.has(x);
    return a.canMegaEvo && si('mega') ? 'mega' : a.canZMove?.[i] && si('zmove') && attacca && Math.random() < .6 ? 'zmove' : a.canDynamax && si('dynamax') && attacca && (ultimi || Math.random() < .12) ? 'dynamax' : a.canTerastallize && si('terastallize') && attacca && ultimi ? 'terastallize' : '';
  });
  const a = battle.p2.activeRequest.active?.[0];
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
const CHIAVE = 'draft2-partita', CHIAVE_META = 'draft-meta', OSPITO = 'draft-ospito', OSPITE = 'draft-ospite';      // partita col computer, preferenze, partita online di chi ospita e di chi è ospite
const meta = Object.assign({ nome: '', regole: {}, record: 0, vette: 0, vinte: 0, perse: 0, metroV: 0, metroP: 0 }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
const leggi = (k = CHIAVE) => JSON.parse(localStorage.getItem(k) || 'null');
const salva = P => localStorage.setItem(P.modo === 'online' ? OSPITO : CHIAVE, JSON.stringify(P));
const cancella = (k = CHIAVE) => localStorage.removeItem(k);

// ---------- pezzi di interfaccia ----------
const clic = (...sel) => new Promise(ok => sel.forEach(s => app.querySelectorAll(s).forEach(e => e.addEventListener('click', () => ok(e), { once: true }))));
const testata = (t, s = '', d = '', sfondo = 'city') => testataCon(sfondo, t, s, d);
const naturaTesto = n => { const x = Dex.natures.get(n), nome = k => STATS.find(s => s[0] === k)[1]; return x.plus ? `+10% ${nome(x.plus)}, -10% ${nome(x.minus)}` : 'Nessun effetto'; };
const MAX = 450;      // riempie le barrette delle statistiche al livello 100
const scheda = (m, extra = '', attr = '') => cartaPoke({ specie: m.specie, shiny: m.shiny, stat: statistiche(m), max: MAX, mosse: m.mosse, abil: m.abil, natura: m.natura && NATURE[m.natura], strum: m.strum, attr, extra: (m.tera ? `<div class="righe"><span><small>Teratipo</small>${tipoHTML(teratipo(m))}</span></div>` : '') + extra });
const striscia = (nome, sq, qui = -1, quanti = IN_SQUADRA) => `<div class="striscia"><b>${esc(nome)}</b><span>${[...Array(Math.max(quanti, sq.length))].map((_, i) => `<i class="${i === qui ? 'qui' : ''}${sq[i]?.shiny ? ' shiny' : ''}">${sq[i] ? iconaPoke(sq[i].specie) : ''}</i>`).join('')}</span></div>`;
function cartaOpzione(fase, o, i, m) {
  const a = `data-o="${i}"`, carta = d => `<div class="card click" ${a} ${TOCCO}>${d}</div>`;
  if (fase === 'pokemon') return scheda(dati(o), '', a);
  if (fase === 'abilita') return carta(`<b class="nome">${esc(nAbil(o))}</b><div class="mu">${esc(dAbil(o))}</div>`);
  if (fase === 'mosse') return cartaMossa(o, a);
  if (fase === 'ev') { const t = statistiche(m, o); return carta(`<table class="evt"><thead><tr><td></td>${STATS.map(([, n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead>${[['EV', o.ev], ['IV', o.iv], ['Tot', t]].map(([n, v]) => `<tr><th scope="row">${n}</th>${STATS.map(([k]) => `<td class="${n === 'EV' && v[k] >= 150 ? 'alto' : v[k] ? '' : 'zero'}">${v[k]}</td>`).join('')}</tr>`).join('')}</table>${statHTML(t, MAX)}`); }
  if (fase === 'natura') return carta(`<b class="nome">${NATURE[o]}</b><div class="mu">${naturaTesto(o)}</div>${statHTML(statistiche(m, { natura: o }), MAX)}`);
  if (fase === 'tera') {
    const tutti = Object.keys(STRUMENTI_TIPO), forti = tutti.filter(t => Dex.getImmunity(t, [o]) && Dex.getEffectiveness(t, [o]) > 0), suoi = m.mosse.filter(x => Dex.moves.get(x).category !== 'Status' && (Dex.moves.get(x).type === o || x === 'terablast'));
    return carta(`<div class="tera">${tipoHTML(o)}<span class="mu">Debole a ${forti.map(tipoIco).join('')}</span></div><div class="mu">${suoi.length ? 'Potenzia ' + suoi.map(x => esc(nMossa(x))).join(', ') : 'Nessun attacco di questo tipo'}</div>`);
  }
  return `<div class="card click premio" ${a} ${TOCCO}><span class="figura">${iconaStrum(o)}</span><span class="chi"><b class="nome">${esc(nStrum(o))}</b><span class="mu">${esc(dStrum(o))}</span></span></div>`;
}
/** Mostra un'offerta; risolve con la scelta. */
function mostraOfferta({ fase, offerta, m, dopo = '' }) {
  return new Promise(ok => {
    const box = document.createElement('div'); box.className = 'offerta'; app.append(box);
    box.innerHTML = `${m && fase !== 'pokemon' ? `<div class="sotto">${scheda(m)}</div>` : ''}<div class="scelte">${offerta.map((o, i) => cartaOpzione(fase, o, i, m)).join('')}</div>${dopo}`;
    box.querySelectorAll('[data-o]').forEach((c, i) => c.addEventListener('click', () => ok(i), { once: true }));
  });
}
// squadra nel formato di testo di Showdown (nomi inglesi), da importare altrove
function testoSquadra(sq) {
  const N = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }, riga = (o, salta) => STATS.filter(([k]) => o[k] !== salta).map(([k]) => `${o[k]} ${N[k]}`).join(' / ');
  return sq.map(aSet).map(x => `${x.species} @ ${x.item}\nAbility: ${x.ability}\n${x.shiny ? 'Shiny: Yes\n' : ''}Tera Type: ${x.teraType}\nEVs: ${riga(x.evs, 0)}\n${x.nature} Nature\n${riga(x.ivs, 31) ? `IVs: ${riga(x.ivs, 31)}\n` : ''}${x.moves.map(y => '- ' + Dex.moves.get(y).name).join('\n')}`).join('\n\n') + '\n';
}
function esporta(sq) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testoSquadra(sq)], { type: 'text/plain' })); a.download = 'squadra-draft.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- draft ----------
// Contro il computer P.k conta un turno a testa per giro. Online ognuno ha la sua draft (una parte con una sola squadra) e va avanti da solo.
// Nel turno delle mosse si fanno 4 scelte di fila
const nG = P => P.squadre.length;
const fasi = P => fasiDi(P.conTera);
const totale = P => fasi(P).length * grandezza(P) * nG(P);
const passo = P => { const n = nG(P), g = grandezza(P), giro = Math.floor(P.k / n); return { fase: fasi(P)[Math.floor(giro / g)], i: giro % g, chi: n === 1 ? 0 : (P.k + giro) % 2 }; };
/** Tutti i Pokémon che non possono più uscire: quelli delle due squadre e, online, quelli proposti in questo momento all'altro. */
const occupati = (P, altra) => altra ? [...P.squadre, ...altra.squadre, (passo(altra).fase?.id === 'pokemon' && altra.offerta || []).map(dati)] : P.squadre;
function preparaOfferta(P, altra) {
  const { fase, i, chi } = passo(P);
  P.regole ??= {}; P.piano ??= creaPiano(grandezza(P), P.regole);
  P.offerta ??= creaOfferta(fase.id, P.squadre[chi], i, occupati(P, altra), P.regole, P.piano[i]);
}
/** Segna la scelta e passa alla successiva. */
function avanza(P, v) {
  const { fase, i, chi } = passo(P);
  applica(fase.id, P.squadre[chi], i, P.offerta, v); P.offerta = null;
  if (fase.id !== 'mosse' || P.squadre[chi][i].mosse.length >= 4) P.k++;
}
const scelteFatte = Q => Q.squadre[0].reduce((t, m) => t + (m.mosse?.length || 0), 0) + Q.k - Math.min(Math.max(Q.k - 2 * grandezza(Q), 0), grandezza(Q));      // una parte: ogni mossa vale una scelta
const scelteTotali = Q => totale(Q) + 3 * grandezza(Q);
/** Online: a che punto è l'altro. Che cosa sceglie resta segreto, tranne che in cooperativa (sq). */
const progresso = a => a ? `<div class="altro" id="altro">${progressoDentro(a)}</div>` : '';
const progressoDentro = ({ nome, n, su, sq }) => `${sq?.length ? `<span class="fila">${sq.map(x => iconaPoke(x)).join('')}</span>` : ''}<span>${esc(nome)}${n >= su ? ' ha finito' : ` è alla scelta ${n + 1} di ${su}`}</span><span class="barra"><i style="width:${n / su * 100}%"></i></span>`;
const aggiornaAltro = a => { const e = $('#altro'); if (e) e.innerHTML = progressoDentro(a); };
/** Mostra la scelta da fare; risolve con quella fatta. A draft finita mostra la squadra e aspetta l'altro giocatore. */
function mostraDraft(P, altro) {
  const { fase, i } = passo(P), mia = P.squadre[0], m = mia[i], tipo = fase?.id === 'pokemon' && P.piano?.[i];
  const titolo = !fase ? 'Squadra completa' : ['leggendario', 'supremo'].includes(tipo) ? 'Scegli un leggendario' : tipo === 'mega' ? 'Scegli chi può megaevolversi' : fase.titolo;
  const sotto = !fase ? `In attesa che ${esc(altro.nome)} finisca` : `${m ? esc(Dex.species.get(m.specie).name) + ', ' : ''}${fase.id === 'mosse' ? `mossa ${(m.mosse || []).length + 1} di 4` : `${i + 1} di ${grandezza(P)}`}`;
  app.innerHTML = `${testata(titolo, sotto, '<button id="esci" class="ind">Menu</button>')}
    <div class="punto"><ol class="fasi">${fasi(P).map((f, x, l) => `<li class="${f === fase ? 'qui' : !fase || x < l.indexOf(fase) ? 'fatta' : ''}">${f.nome}</li>`).join('')}</ol>
    ${progresso(altro)}${striscia('Tu', mia, fase ? i : -1, grandezza(P))}</div>`;
  $('#esci').addEventListener('click', esciDraft);
  scrollTo(0, 0);
  const schede = `<div class="scelte">${mia.map(x => scheda(x)).join('')}</div>`;
  if (!fase) { app.insertAdjacentHTML('beforeend', schede); return new Promise(() => {}); }
  return mostraOfferta({ fase: fase.id, offerta: P.offerta, m, dopo: mia.length ? `<details><summary>La tua squadra</summary>${schede}</details>` : '' });
}
/** Contro il computer e in scalata. */
async function faiDraft(P) {
  while (P.k < totale(P)) {
    preparaOfferta(P); salva(P);
    const { fase, i, chi } = passo(P);
    // una sola abilità naturale o un teratipo obbligato: niente da scegliere
    avanza(P, P.offerta.length === 1 ? 0 : chi === 0 ? await mostraDraft(P) : sceltaBot(fase.id, P.squadre[1][i], P.offerta, P.bravura));
  }
  salva(P);
}
/** Online: le due draft vanno avanti insieme, senza aspettarsi. All'ospite arriva solo la sua parte; dell'altro si sa solo quante scelte ha fatto. */
async function draftInsieme(P, rete) {
  if (!P.parti) {      // il tipo di ogni proposta è uguale per tutti e due
    const piano = creaPiano(grandezza(P), P.regole);
    P.parti = [0, 1].map(() => ({ regole: P.regole, conTera: P.conTera, quanti: P.quanti, piano, squadre: [[]], k: 0, offerta: null }));
  }
  const parti = P.parti;
  const stato = g => ({ nome: P.nomi[g], n: scelteFatte(parti[g]), su: scelteTotali(parti[g]), ...(P.coop ? { sq: parti[g].squadre[0].map(m => m.specie) } : {}) });
  const parte = async (g, scegli) => {
    const Q = parti[g];
    while (Q.k < totale(Q)) {
      preparaOfferta(Q, parti[1 - g]); salva(P);      // proposte e scelte restano salvate: chi rientra ritrova le stesse
      avanza(Q, Q.offerta.length === 1 ? 0 : await scegli(Q)); salva(P);
      if (g) aggiornaAltro(stato(1)); else rete.invia({ t: 'altro', altro: stato(0) });
    }
    if (g) rete.invia({ t: 'draft', P: Q, altro: stato(0) }); else mostraDraft(Q, stato(1));
  };
  await Promise.all([
    parte(0, Q => mostraDraft(Q, stato(1))),
    parte(1, async Q => { let v; do v = await rete.domanda({ t: 'draft', P: Q, altro: stato(0) }); while (!intero(v, Q.offerta.length)); return v; }),
  ]);
  P.squadre = parti.map(Q => Q.squadre[0]); P.parti = null; salva(P);
}

// ---------- prima della lotta: chi va in campo per primo ----------
/** Regole della lotta di adesso. Con le lotte alternate si comincia in doppio e si cambia a ogni vittoria: un pareggio si rigioca nello stesso formato. */
const regoleOra = P => P.regole?.alterna ? { ...P.regole, doppio: (P.vittorie ? P.vittorie[0] + P.vittorie[1] : P.vinte) % 2 === 0 } : P.regole;
const formatoOra = P => P.regole?.alterna ? regoleOra(P).doppio ? ', lotta in doppio' : ', lotta in singolo' : '';
/** Risolve con i posti in squadra di chi comincia: uno, oppure due nelle lotte in doppio. */
const quantiCapi = R => R?.doppio || R?.metro ? 2 : 1;
async function scegliCapo(P, io, sotto, bottone = 'Lotta') {
  const n = P.coop ? 1 : quantiCapi(regoleOra(P)), capi = [0, 1].slice(0, n);
  while (true) {
    app.innerHTML = `${testata('Squadra pronta', sotto, '<button id="esci" class="ind">Menu</button>')}
      <p>${P.coop ? `Lottate fianco a fianco, un Pokémon a testa. Tocca quello che vuoi mandare in campo per primo accanto a quello di ${esc(P.nomi[1 - io])}.` : n > 1 ? 'Si lotta due contro due: tocca i due Pokémon che vuoi mandare in campo per primi.' : `${P.regole?.alterna ? 'Questa volta si lotta uno contro uno: tocca' : 'Tocca'} il Pokémon che vuoi mandare in campo per primo.`} <span class="mu">${P.regole?.metro ? 'Tutti conoscono solo Metronomo, che usa una mossa a caso tra quasi tutte. I PP non finiscono mai.' : `Regole: ${esc(regoleTesto(P.regole))}.`}</span></p>
      <div class="scelte">${P.squadre[io].map((m, i) => scheda(m, capi.includes(i) ? '<div class="primo">Primo in campo</div>' : '', `data-c="${i}"`)).join('')}</div>
      <div class="piede"><button class="pri grande" id="via">${bottone}</button>${P.regole?.metro ? '' : '<button id="esporta">Esporta la squadra</button>'}</div>`;
    $('#esporta')?.addEventListener('click', () => esporta(P.squadre[io]));
    $('#esci').addEventListener('click', esciDraft);
    capi.forEach(c => app.querySelectorAll('[data-c]')[c].classList.add('sel'));
    const e = await clic('[data-c]', '#via');
    if (e.id === 'via') return capi;
    const y = scrollY, c = +e.dataset.c; if (!capi.includes(c)) { capi.shift(); capi.push(c); } requestAnimationFrame(() => scrollTo(0, y));
  }
}
// ---------- battaglie Metronomo ----------
/** Due squadre da 6 Pokémon che possono imparare Metronomo, all'ultimo stadio: a ognuno corrisponde un avversario di forza simile. Niente strumenti. */
async function squadreMetronomo() {
  const tutte = await fetch('engine/mosse.json').then(r => r.json());
  const libere = mischia(Object.keys(tutte).filter(id => { const s = Dex.species.get(id); return tutte[id].includes('metronome') && !s.evos.length && !conTag(s, 'Restricted Legendary'); }));
  const uguali = v => Object.fromEntries(STATS.map(([k]) => [k, v])), base = id => Dex.species.get(id).baseSpecies, sq = [[], []];
  const togli = id => { for (let i = libere.length; i--;) if (base(libere[i]) === base(id)) libere.splice(i, 1); };
  while (sq[0].length < IN_SQUADRA) {
    const a = libere[0]; togli(a);
    const b = libere.find(x => Math.abs(bst(Dex.species.get(x)) - bst(Dex.species.get(a))) <= 20); if (!b) continue;
    togli(b);
    mischia([a, b]).forEach((specie, g) => sq[g].push({ specie, shiny: rnd(SHINY) === 0, abil: pesca(naturali(specie)), mosse: ['metronome'], ev: uguali(84), iv: uguali(31), natura: 'Serious', strum: '' }));
  }
  return sq;
}
const inOrdine = (sq, capi) => [...capi.map(c => sq[c]), ...sq.filter((_, i) => !capi.includes(i))].map(aSet);
let campoAttivo = null;
/** Una lotta. Risolve con 0 (vince il primo giocatore), 1 oppure null (pareggio). */
/** Lotta con le regole scelte: Mega e mosse Z dipendono solo dagli strumenti, il Dynamax va riacceso perché il motore lo limita all'ottava generazione. */
export function creaLotta(R = {}, seme, padroni) {      // con lo stesso seme e le stesse scelte la lotta si ripete identica
  const base = Dex.formats.get(FORMATO + (R.tera ? '' : '@@@Terastal Clause'), true), doppio = R.doppio || R.metro;
  const battle = new Battle({ seed: seme, formatid: base.id, format: doppio ? Object.assign(Object.create(Object.getPrototypeOf(base)), base, { gameType: 'doubles', activePerSide: 2 }) : base });
  if (doppio) {      // chi ha un Pokémon solo lascia vuoto il secondo posto: il motore vuole comunque qualcuno, e ci trova un segnaposto già esausto
    const inizio = battle.start, entra = battle.actions.switchIn;
    battle.start = function () { for (const s of this.sides) if (s.pokemon.length === 1) { const p = s.addPokemon({ name: VUOTO, species: 'Ditto', ability: 'Limber', moves: ['transform'], level: 1, evs: {}, ivs: {}, nature: 'Serious' }); p.hp = 0; p.fainted = true; } return inizio.call(this); };
    battle.actions.switchIn = function (p, posto, ...altro) { if (p?.name !== VUOTO) return entra.call(this, p, posto, ...altro); p.side.active[posto] = p; p.isActive = true; p.position = posto; p.side.pokemonLeft = 1; return false; };
  }
  if (padroni) {      // cooperativa: p1 è di due giocatori, uno per posto in campo. Al posto di un Pokémon entra solo un altro dello stesso padrone
    const inizio = battle.start, puo = battle.canSwitch, aCaso = battle.getRandomSwitchable, esausti = battle.checkFainted, trascina = battle.actions.dragIn, riserve = chi => battle.p1.pokemon.filter(p => p.padrone === chi && !p.fainted && !p.isActive);
    let solo = null, tutti = false;
    battle.start = function () { this.p1.pokemon.forEach((p, i) => { p.padrone = padroni[i]; }); return inizio.call(this); };
    battle.canSwitch = function (side) {
      const n = puo.call(this, side); if (side !== this.p1 || !n || tutti) return n;
      const escono = side.active.filter(p => p?.switchFlag), fermi = escono.filter(p => !riserve(p.padrone).length); fermi.forEach(p => { p.switchFlag = false; });      // chi non ha più riserve resta fuori, anche se l'amico ne ha
      if (escono.length) return escono.length > fermi.length ? n : 0;
      return this.activeMove && this.activePokemon?.side === side ? riserve(this.activePokemon.padrone).length : n;
    };
    battle.checkFainted = function () { tutti = true; esausti.call(this); tutti = false; };
    battle.actions.dragIn = function (side, posto) { solo = side === battle.p1 ? side.active[posto].padrone : null; const x = trascina.call(this, side, posto); solo = null; return x; };
    battle.getRandomSwitchable = function (side) { if (solo === null) return aCaso.call(this, side); const l = riserve(solo); return l.length ? this.sample(l) : null; };
  }
  if (R.metro) {      // PP infiniti, e niente effetti che vietano di usare Metronomo: nessuno resta costretto a Scontro
    const inizio = battle.start;
    battle.start = function () { for (const p of this.sides.flatMap(s => s.pokemon)) p.deductPP = (_, quanti) => quanti ? 0 : 1; return inizio.call(this); };
    battle.onEvent('TryAddVolatile', battle.format, effetto => ['taunt', 'torment', 'disable', 'imprison'].includes(effetto.id) ? null : undefined);
  }
  if (R.dyn) {
    const inizio = battle.start;
    battle.start = function () { for (const s of R.dyn === 'p1' ? [this.p1] : this.sides) { s.dynamaxUsed = false; s.canDynamaxNow = () => !s.dynamaxUsed; } return inizio.call(this); };
  }
  return battle;
}
/** Le due scelte della cooperativa in una sola: per ogni posto in campo vale quella del suo padrone. */
function unisci(battle, scelte) {
  const side = battle.p1, parti = scelte.map(v => String(v).slice(0, 80).split(', ')), forza = side.activeRequest.forceSwitch, usati = new Set();
  return side.active.map((p, k) => {
    let v = parti[p.padrone][k] || 'pass'; const entra = /^switch (\d+)$/.exec(v);
    if (forza ? !forza[k] : p.fainted || p.volatiles.commanding) return 'pass';
    if (entra ? side.pokemon[entra[1] - 1]?.padrone !== p.padrone : forza || !/^move \d/.test(v)) v = forza ? 'switch ' + (side.pokemon.findIndex(x => x.padrone === p.padrone && !x.fainted && !x.isActive) + 1) : 'move 1';
    const pot = / (mega|zmove|dynamax|terastallize)$/.exec(v)?.[1]; if (pot && usati.has(pot)) return null; usati.add(pot); return v;
  });
}
/** Cooperativa: chiede la mossa a tutti e due nello stesso momento. Se vogliono lo stesso potenziamento lo tiene chi ospita, e l'altro sceglie di nuovo. */
async function sceltaInsieme(battle, campo, rete, nomi, nemico, errore) {
  const req = battle.p1.activeRequest, mio = miei(battle.p1), mie = g => battle.p1.pokemon.map(p => p.padrone === g), chiediSua = errore => rete.domanda({ t: 'chiedi', req, nemico, mio, mie: mie(1), errore });
  let fatta = false; const resa = p => p.then(v => v === 'resa' ? v : new Promise(() => {}));
  const mia = campo.chiedi(req, nemico, mio, mie(0)).then(v => { if (v !== 'resa' && !fatta && !battle.ended) campo.attesa(`In attesa di ${esc(nomi[1])}…`); return v; }), sua = chiediSua(errore).then(v => { fatta = true; return v; });
  const insieme = async () => { const a = await mia; let b = await sua, v = unisci(battle, [a, b]); for (let i = 0; v.includes(null) && i < 9; i++) { campo.attesa(`Avete scelto lo stesso potenziamento: ${esc(nomi[1])} sceglie di nuovo…`); b = await chiediSua(`${nomi[0]} usa già quel potenziamento: scegli un'altra mossa`); if (b === 'resa') return b; v = unisci(battle, [a, b]); } return v.join(', '); };
  return Promise.race([resa(mia), resa(sua), insieme()]);
}
async function lottaDraft({ regole, squadre, nomi, ritr, sotto, sfondo, rete, valido, ripresa, salva, conti, padroni, amici, brano = 'rivale' }) {
  const battle = creaLotta(regole, ripresa?.seme, padroni);
  if (ripresa) { ripresa.seme ??= battle.prngSeed; salva(); }
  battle.setPlayer('p1', { name: 'G1', team: squadre[0] });
  battle.setPlayer('p2', { name: 'G2', team: squadre[1] });
  const info = g => ({ ritratto: ritr?.[g], titolo: nomi[g], sotto, nome: nomi[g], quanti: squadre[g].length, doppio: !!(regole.doppio || regole.metro), schede: { ev84: !!regole.metro, abilNote: !!(regole.abil || regole.metro), tera: !!regole.tera }, sfondo, resa: true, intro: `${esc(nomi[g])} ${padroni ? 'vi' : 'ti'} sfida!`, musica: brano });
  rete?.invia({ t: 'lotta', info: padroni ? { ...info(1), amico: amici[0] } : info(0) });
  const campo = campoAttivo = apriLotta({ ...info(1), amico: amici?.[1], reagisci: rete && (n => rete.avvisa({ t: 'reazione', n })) });
  // si suggerisce l'efficacia solo dai tipi visibili: abilità e strumenti dell'avversario restano nascosti
  const visto = s => visti(s, true);
  await conduci(battle, campo, rete && !padroni ? async i => String(await rete.domanda({ t: 'chiedi', req: battle.p2.activeRequest, nemico: visto(battle.p1), mio: miei(battle.p2), errore: i > 0 })).slice(0, 80) : async () => sceltaBotLotta(battle),
    { nemico: () => visto(battle.p2), dopo: rete ? da => rete.invia({ t: 'righe', righe: righeDa(battle.log, da, padroni ? 'p1' : 'p2') }) : undefined, scelgo: padroni && (errore => sceltaInsieme(battle, campo, rete, amici, visto(battle.p2), errore)), annullata: () => !valido(), registro: ripresa?.scelte, salva });
  if (!valido()) return null;
  const esito = battle.winner === 'G1' ? 0 : battle.winner === 'G2' ? 1 : null;
  if (conti) bilancio(battle.log).forEach((l, i) => { for (const [n, x] of Object.entries(l)) { const c = conti[i][n] ||= { ko: 0, danni: 0 }; c.ko += x.ko; c.danni += x.danni; } });
  rete?.invia({ t: 'finelotta', esito });
  await fineLotta(campo, esito === null ? null : esito === 0, !!padroni);
  return esito;
}
async function fineLotta(campo, vinta, insieme) {
  campo.scrivi(`<b>${vinta === null ? 'Pareggio: la lotta si ripete.' : `${insieme ? 'Avete' : 'Hai'} ${vinta ? 'vinto' : 'perso'} la lotta${vinta ? '!' : '.'}`}</b>`);
  $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>';
  await clic('#avanti'); campo.chiudi(); campoAttivo = null;
}

// ---------- menu ----------
const FORMATI = [['', 'In singolo', 'Un Pokémon per parte in campo.'], ['doppio', 'In doppio', 'Due Pokémon per parte in campo insieme. Escono anche mosse e abilità che aiutano il compagno.'], ['alterna', 'Alternate', 'La prima lotta è in doppio, la seconda in singolo e così via. Nella scalata draft cambia a ogni avversario.']];
const formatoScelto = () => meta.regole.alterna ? 'alterna' : meta.regole.doppio ? 'doppio' : '';
const REGOLE = [['abil', 'Abilità naturali', 'Scegli tra quelle del Pokémon, nascosta compresa, invece di pescarle a caso.'], ['leg', 'Un leggendario garantito', 'Una scelta propone solo leggendari.'], ['forti', 'Leggendari più forti', 'Una scelta propone solo leggendari come Mewtwo, Rayquaza e Koraidon.'], ['mega', 'Megaevoluzione', 'Una scelta propone solo specie che megaevolvono, con la loro pietra tra gli strumenti.'],
  ['z', 'Mosse Z', 'Ogni Pokémon trova tra gli strumenti un Cristallo Z adatto a una sua mossa.'], ['dyn', 'Dynamax', 'Una volta per lotta, per tre turni: PS doppi e mosse Dynamax.'], ['tera', 'Teracristal', 'Una volta per lotta. Il teratipo di ogni Pokémon si sceglie tra tre a caso.']];
const opzioni = () => `<fieldset class="opzioni"><legend>Regole opzionali <small>valgono per tutti e due i giocatori</small></legend><div class="formato" id="formato"><b id="formato-t">Lotte</b><div class="schede" role="group" aria-labelledby="formato-t">${FORMATI.map(([id, n]) => `<button type="button" data-formato="${id}">${n}</button>`).join('')}</div><small id="formato-d"></small></div>${REGOLE.map(([id, n, d]) => `<label class="opzione"><span><b>${n}</b><small>${d}</small></span><input type="checkbox" role="switch" data-reg="${id}" ${meta.regole[id] ? 'checked' : ''}></label>`).join('')}</fieldset>`;
/** Segna il formato scelto. Con una lotta unica non c'è niente da alternare: vale il singolo. */
function mostraFormato(unica = false) {
  const f = formatoScelto(), ora = unica && f === 'alterna' ? '' : f; if (!$('#formato')) return;
  app.querySelectorAll('[data-formato]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.formato === ora); b.hidden = unica && b.dataset.formato === 'alterna'; }); $('#formato-d').textContent = FORMATI.find(x => x[0] === ora)[2];
}
function ascoltaOpzioni() {
  app.querySelectorAll('[data-reg]').forEach(e => e.addEventListener('change', () => { meta.regole[e.dataset.reg] = e.checked; salvaMeta(); }));
  app.querySelectorAll('[data-formato]').forEach(b => b.addEventListener('click', () => { meta.regole.doppio = b.dataset.formato === 'doppio'; meta.regole.alterna = b.dataset.formato === 'alterna'; salvaMeta(); mostraFormato($('[data-n="1"]')?.getAttribute('aria-pressed') === 'true'); })); mostraFormato();
}
const regoleTesto = R => R?.metro ? 'battaglia Metronomo' : [R?.alterna ? 'Lotte in doppio e in singolo alternate' : R?.doppio ? 'Lotte in doppio' : '', ...REGOLE.filter(([id]) => R?.[id]).map(x => x[1])].filter(Boolean).join(', ') || 'nessuna regola opzionale';
let sessione = 0, reteAttiva = null, daAmico = false, liberaStanza = null;      // la sessione cambia quando si esce: le attese rimaste in sospeso non fanno più nulla
function esciDraft() {
  if (reteAttiva && !confirm('Vuoi uscire? La partita resta salvata: puoi rientrare da qui, con il link o con il codice.')) return;
  daAmico ? homeOnline() : homeDraft();
}
function lascia() {
  sessione++; daAmico = false; campoAttivo?.chiudi(); campoAttivo = null; reteAttiva?.chiudi(); reteAttiva = null;
  liberaStanza?.(); liberaStanza = null; avvisoRete(''); indirizzo('');
}
export function homeDraft() {
  lascia();
  const P = leggi();
  const dove = P && (P.k < totale(P) ? 'draft da finire' : P.modo === 'scalata' ? `avversario ${P.vinte + 1} di ${AVVERSARI.length}` : `${P.vittorie[0]} a ${P.vittorie[1]} contro ${P.nomi[1]}`);
  app.innerHTML = `${testata('Draft', 'Squadre mai viste, costruite un pezzo alla volta', `<div class="eroi">${copertina('draft').map(x => `<img src="${spriteCopertina(x)}" alt="">`).join('')}</div><button id="modi" class="ind">Modalità</button>`)}
    ${P ? `<div class="ripresa"><span class="chi"><b>Partita in corso</b><small>${P.modo === 'scalata' ? 'Scalata draft' : P.regole?.metro ? 'Battaglia Metronomo' : 'Contro il computer'}, ${esc(dove)}</small></span><button class="pri" id="cont">Continua</button><button id="butta">Abbandona</button></div>` : ''}
    <div class="due">
      <section><h2>Nuova partita</h2><div class="sfide">
        <button id="g-bot">${ritratto('acetrainer')}<span class="chi"><b>Contro il computer</b><small>Al meglio di 3 lotte. Vinte ${meta.vinte}, perse ${meta.perse}.</small></span></button>
        <button id="g-scalata">${ritratto('acetrainerf')}<span class="chi"><b>Scalata draft</b><small>${AVVERSARI.length} avversari sempre più forti e ${VITE} vite. Dopo ogni vittoria cambi un pezzo. Record: ${meta.record}.</small></span></button>
        <button id="g-metro">${ritratto('psychic')}<span class="chi"><b>Battaglia Metronomo</b><small>Niente draft: 6 Pokémon a caso che usano solo Metronomo, in doppio contro il computer. Vinte ${meta.metroV}, perse ${meta.metroP}.</small></span></button>
      </div>
      <p class="mu">A ogni scelta escono tre proposte a caso e ne tieni una: prima 6 Pokémon, poi per ognuno abilità, 4 mosse, EV e IV, natura e strumento. Qualsiasi Pokémon può avere qualsiasi mossa, mentre gli strumenti proposti sono solo quelli che gli servono. La squadra avversaria resta segreta: la scopri in lotta. Per giocarla con un amico vai su Online. Si lotta al livello ${LIVELLO}.</p></section>
      <section>${opzioni()}</section>
    </div>`;
  ascoltaOpzioni();
  $('#modi').addEventListener('click', () => dispatchEvent(new Event('modalita')));
  $('#cont')?.addEventListener('click', () => gioca(P));
  $('#butta')?.addEventListener('click', () => { if (confirm('Abbandonare la partita in corso?')) { cancella(); homeDraft(); } });
  const nuova = f => () => { if (!P || confirm('La partita in corso andrà persa. Ne inizi una nuova?')) gioca(f()); };
  $('#g-bot').addEventListener('click', nuova(() => contro(meta.regole))); $('#g-metro').addEventListener('click', nuova(() => contro({ metro: true })));
  $('#g-scalata').addEventListener('click', nuova(() => ({ modo: 'scalata', regole: { ...meta.regole }, conTera: !!meta.regole.tera, k: 0, offerta: null, squadre: [[]], nomi: ['Tu'], vinte: 0, vite: VITE })));
}
/** Una sfida nuova contro il computer. */
const contro = R => ({ modo: 'bot', regole: { ...R }, conTera: !!R.tera, k: 0, offerta: null, serie: 3, bravura: .8, squadre: [[], []], nomi: ['Tu', pesca(NOMI_ALLEN)], ritr: [null, pesca(CLASSI)], vittorie: [0, 0], sfondo: pesca(SFONDI) });
async function gioca(P) {
  lascia(); const s = sessione, valido = () => s === sessione;
  if (!P.regole?.metro) await faiDraft(P);
  else if (!P.squadre[0].length) { P.squadre = await squadreMetronomo(); if (!valido()) return; P.k = totale(P); salva(P); }
  if (P.modo === 'bot') await serie(P, null, valido); else await scalata(P, valido);
}

// ---------- serie di lotte (computer o amico) ----------
/** Quello che si manda all'amico online dopo la draft: niente squadra di chi ospita, niente seme e scelte della lotta. */
const punteggio = (P, io = 0) => P.serie === 1 ? 'Lotta unica' : `Al meglio di ${P.serie}: ${P.vittorie[io]} a ${P.vittorie[1 - io]}${formatoOra(P)}`;
const perOspite = P => P.coop ? { coop: true, quanti: P.quanti, regole: P.regole, nomi: P.nomi, vittorie: P.vittorie, squadre: P.squadre, vinte: P.vinte, vite: P.vite } : ({ regole: P.regole, serie: P.serie, nomi: P.nomi, vittorie: P.vittorie, squadre: [[], P.squadre[1]] });
async function serie(P, rete, valido) {
  const servono = Math.ceil(P.serie / 2);
  while (Math.max(...P.vittorie) < servono) {
    if (!P.lotta) {
      let capi;
      if (rete) {
        const suo = rete.domanda({ t: 'capo', P: { ...perOspite(P), regole: regoleOra(P) } });
        const mio = await scegliCapo(P, 0, punteggio(P));
        if (!valido()) return;
        app.innerHTML = `${testata('Quasi pronti', '', '<button id="esci" class="ind">Menu</button>')}<p>In attesa che ${esc(P.nomi[1])} scelga chi mandare in campo…</p>`; $('#esci').addEventListener('click', esciDraft);
        const c = await suo; capi = [mio, Array.isArray(c) && c.length === mio.length && new Set(c).size === c.length && c.every(x => intero(x, IN_SQUADRA)) ? c : mio.map((_, i) => i)];
      } else capi = [await scegliCapo(P, 0, punteggio(P)), mischia([...Array(IN_SQUADRA).keys()]).slice(0, quantiCapi(regoleOra(P)))];
      if (!valido()) return;
      P.lotta = { capi, scelte: [] };
    }
    const { capi } = P.lotta; P.conti ??= [{}, {}];
    const e = await lottaDraft({ regole: regoleOra(P), squadre: P.squadre.map((q, i) => inOrdine(q, [capi[i]].flat())), nomi: P.nomi, ritr: P.ritr, sotto: punteggio(P), sfondo: P.sfondo, rete, valido, conti: P.conti, ripresa: P.lotta, salva: () => { if (valido()) salva(P); } });
    if (!valido()) return;
    P.lotta = null; if (e !== null) P.vittorie[e]++;
    salva(P);
  }
  const vinta = P.vittorie[0] > P.vittorie[1];
  if (rete) { P.id = P.codice + Date.now().toString(36); rete.invia({ t: 'fine', P: { ...perOspite(P), squadre: P.squadre, conti: P.conti, id: P.id } }); ricordaSfida(P, 0); cancella(OSPITO); indirizzo(''); }      // sfida finita: le squadre si scoprono
  else { meta[P.regole?.metro ? vinta ? 'metroV' : 'metroP' : vinta ? 'vinte' : 'perse']++; salvaMeta(); cancella(); }
  finePartita(P, 0, !!rete);
}
/** Una squadra a sfida finita, con quanto ha fatto ogni Pokémon. */
const conto = (P, l, m) => P.conti?.[P.coop ? 0 : l]?.[aSet(m).name];
function resoconto(P, l) {
  return `<div class="scelte">${P.squadre[l].map(m => { const c = conto(P, l, m); return scheda(m, P.conti ? `<div class="conto">${c ? `<b>${+c.ko} KO</b><span>${Math.round(c.danni)}% di danni</span>` : '<span>Mai in campo</span>'}</div>` : ''); }).join('')}</div>`;
}
function migliore(P, io) {
  if (!P.conti || !P.squadre[1 - io].length) return '';
  const [c, m, l] = [0, 1].flatMap(l => P.squadre[l].map(m => [conto(P, l, m), m, l])).filter(x => x[0]).sort((a, b) => b[0].ko - a[0].ko || b[0].danni - a[0].danni)[0] || [];
  return c ? `<div class="ripresa migliore">${iconaPoke(m.specie)}<span class="chi"><b>Migliore: ${esc(Dex.species.get(m.specie).name)} ${l === io ? '(tuo)' : `(di ${esc(P.nomi[l])})`}</b><small>${+c.ko} KO e ${Math.round(c.danni)}% di danni. 100% equivale a tutti i PS di un Pokémon.</small></span></div>` : '';
}
function finePartita(P, io, online) {
  const vinta = P.vittorie[io] > P.vittorie[1 - io], n = COOP.avversari.length;
  app.innerHTML = `${P.coop ? testata(P.vinte >= n ? 'Cooperativa completata!' : 'Cooperativa finita', `Avversari battuti insieme: ${+P.vinte} di ${n}`) : testata(vinta ? 'Hai vinto la sfida!' : `Vince ${esc(P.nomi[1 - io])}`, `${P.vittorie[io]} a ${P.vittorie[1 - io]}`)}
    ${migliore(P, io)}<h2>La tua squadra</h2>${resoconto(P, io)}
    ${P.squadre[1 - io].length ? `<h2>La squadra di ${esc(P.nomi[1 - io])}</h2>${resoconto(P, 1 - io)}` : ''}
    <div class="piede">${online && io === 0 ? `<button class="pri" id="ancora">${P.coop ? 'Riprovate con nuove squadre' : P.regole?.metro ? 'Rivincita con nuove squadre' : 'Nuova draft con lo stesso amico'}</button>` : online ? '' : `<button class="pri" id="altra">${P.regole?.metro ? 'Rivincita con nuove squadre' : 'Nuova draft'}</button>`}<button id="ok" class="${online && io === 1 ? 'pri' : ''}">Torna al menu</button></div>
    ${online && io === 1 ? `<p class="mu">Se resti qui, ${esc(P.nomi[0])} può iniziare un'altra partita.</p>` : ''}`;
  $('#ok').addEventListener('click', () => online ? homeOnline() : homeDraft()); $('#altra')?.addEventListener('click', () => gioca(contro(P.regole))); scrollTo(0, 0);
}

// ---------- storico delle sfide con gli amici ----------
const STORICO = 'draft-storico';
function ricordaSfida(P, io) {
  const l = leggi(STORICO) || [], id = P.id || P.nomi.join() + P.vittorie.join(); if (l.some(x => x.id === id)) return;      // chi rientra riceve di nuovo la fine
  l.unshift({ id, quando: Date.now(), ...(P.coop ? { coop: true } : {}), metro: !!P.regole?.metro, altro: P.nomi[1 - io], io: P.coop ? P.vinte : P.vittorie[io], suo: P.coop ? 0 : P.vittorie[1 - io], mia: P.squadre[io].map(m => m.specie), sua: P.squadre[1 - io].map(m => m.specie) });
  localStorage.setItem(STORICO, JSON.stringify(l.slice(0, 200)));
}
function storico() {
  const l = leggi(STORICO) || []; if (!l.length) return '';
  const amici = new Map(); for (const x of l) { const k = x.altro.toLowerCase(); if (!amici.has(k)) amici.set(k, []); amici.get(k).push(x); }
  const fila = s => `<span class="fila">${s.map(x => iconaPoke(x)).join('')}</span>`;
  return `<h2>Le vostre sfide</h2><div class="elenco storico">${[...amici.values()].map(v => { const sfide = v.filter(x => !x.coop), si = sfide.filter(x => x.io > x.suo).length, no = sfide.length - si, co = v.filter(x => x.coop); return `<details><summary><b>${esc(v[0].altro)}</b><span>${[sfide.length && `${si} ${si === 1 ? 'vinta' : 'vinte'}, ${no} ${no === 1 ? 'persa' : 'perse'}`, co.length && `insieme fino a ${Math.max(...co.map(x => +x.io))} su ${COOP.avversari.length}`].filter(Boolean).join(', ')}</span></summary>${v.slice(0, 20).map(x => `<div class="incontro">${x.coop ? `<b>Insieme: ${+x.io} su ${COOP.avversari.length}</b>` : `<b class="${x.io > x.suo ? 'si' : 'no'}">${x.io > x.suo ? 'Vinta' : 'Persa'} ${+x.io} a ${+x.suo}</b>`}<small>${new Date(x.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}, ${x.coop ? 'cooperativa' : x.metro ? 'Metronomo' : 'draft'}</small>${fila(x.mia)}${fila(x.sua)}</div>`).join('')}</details>`; }).join('')}</div>`;
}

// ---------- scalata draft ----------
async function scalata(P, valido) {
  while (valido()) {
    if (P.ritocco) { const sq = P.squadre[0]; await ritocca(P.ritocco, sq, P, [sq], d => mostraRitocco(sq, d), () => salva(P)); if (!valido()) return; P.ritocco = null; salva(P); }
    if (P.vinte >= AVVERSARI.length || P.vite <= 0) break;
    const [quanti, bravura] = AVVERSARI[P.vinte], ultimo = P.vinte === AVVERSARI.length - 1;
    P.avv ??= { nome: ultimo ? 'Aurora' : pesca(NOMI_ALLEN), ritr: ultimo ? 'acetrainerf' : pesca(CLASSI), sfondo: ultimo ? 'skypillar' : SFONDI[P.vinte % 8], squadra: squadraBot(quanti, bravura, P.squadre[0], P.regole) };
    salva(P);
    const stato = `Avversario ${P.vinte + 1} di ${AVVERSARI.length}, ${P.vite === 1 ? 'ultima vita' : P.vite + ' vite'}${formatoOra(P)}`;
    const capo = await scegliCapo(P, 0, stato);
    const e = await lottaDraft({ regole: regoleOra(P), squadre: [inOrdine(P.squadre[0], capo), P.avv.squadra.map(aSet)], nomi: ['Tu', P.avv.nome], ritr: [null, P.avv.ritr], sotto: stato, sfondo: P.avv.sfondo, valido, brano: ultimo ? 'campione' : P.vinte >= 6 ? 'rivale' : 'allenatore' });
    if (!valido()) return;
    if (e === 0) { P.vinte++; P.avv = null; meta.record = Math.max(meta.record, P.vinte); salvaMeta(); if (P.vinte < AVVERSARI.length) P.ritocco = { carte: carteRitocco(P, P.squadre[0]) }; }
    else if (e === 1) P.vite--;
    salva(P);
  }
  const vetta = P.vinte >= AVVERSARI.length;
  if (vetta) { meta.vette++; salvaMeta(); }
  cancella();
  app.innerHTML = `${testata(vetta ? 'Scalata completata!' : 'Scalata finita', `Avversari battuti: ${P.vinte} di ${AVVERSARI.length}`)}
    <div class="scelte">${P.squadre[0].map(m => scheda(m)).join('')}</div><div class="piede"><button class="pri grande" id="ok">Torna al menu</button></div>`;
  $('#ok').addEventListener('click', homeDraft);
}
const carteRitocco = (P, sq) => mischia(fasi(P).map(f => f.id)).map(fase => {
  let quali = [...sq.keys()];
  if (fase === 'tera') quali = quali.filter(i => !Dex.species.get(sq[i].specie).forceTeraType);
  if (fase === 'abilita' && P.regole.abil) quali = quali.filter(i => naturali(sq[i].specie).length > 1);
  return { fase, i: pesca(quali), j: fase === 'mosse' ? rnd(4) : undefined };
}).filter(c => c.i !== undefined).slice(0, 3);
const ICONA_FASE = { pokemon: () => png('poke-ball'), abilita: () => png('rare-candy'), mosse: () => png('tm-normal'), ev: () => png('potion'), natura: () => png('leaf-stone'), strumento: () => daFoglio(714), tera: () => '<img class="ico" src="img/sprites/types/TeraStellar.png" alt="">' };
/** Dopo una vittoria si ripesca un pezzo della squadra. R = { carte, scelta, offerta } resta salvato; chiedi(domanda) la pone a chi deve scegliere, qui o in rete. */
async function ritocca(R, sq, P, tutte, chiedi, salvaTutto) {
  if (R.scelta === undefined) {
    const v = await chiedi({ carte: R.carte }); if (!intero(v, R.carte.length)) return;
    const c = R.carte[R.scelta = v]; R.offerta = creaOfferta(c.fase, sq, c.i, tutte, P.regole, gruppo(sq[c.i].specie) || 'comune'); salvaTutto();
  }
  const c = R.carte[R.scelta], v = await chiedi({ c, offerta: R.offerta }); if (!intero(v, R.offerta.length)) return;
  applica(c.fase, sq, c.i, R.offerta, v, c.j);
  if (c.fase !== 'pokemon' || !P.regole.abil) return;
  const l = naturali(sq[c.i].specie); sq[c.i].abil = l[0]; ripara(sq[c.i], sq);      // il nuovo Pokémon ha altre abilità naturali
  if (l.length > 1) { R.carte = [{ fase: 'abilita', i: c.i }]; R.scelta = 0; R.offerta = l; salvaTutto(); return ritocca(R, sq, P, tutte, chiedi, salvaTutto); }
}
/** La schermata di una domanda di ritocca. Risolve con la scelta, o con null se si tiene tutto com'è. */
async function mostraRitocco(sq, { carte, c, offerta }) {
  const nomeF = id => FASI.find(f => f.id === id).nome, esci = '<button id="esci" class="ind">Menu</button>';
  if (carte) {
    app.innerHTML = `${testata('Cambia un pezzo', 'Scegli che cosa ripescare', esci)}
      <div class="scelte">${carte.map((c, i) => `<div class="card click premio" data-r="${i}" ${TOCCO}><span class="figura">${ICONA_FASE[c.fase]()}</span><span class="chi"><b class="nome">${nomeF(c.fase)}</b><span class="mu">${c.fase === 'pokemon' ? 'Sostituisce' : c.fase === 'mosse' ? `Al posto di ${esc(nMossa(sq[c.i].mosse[c.j]))}, per` : 'Per'} ${esc(Dex.species.get(sq[c.i].specie).name)}</span></span>${iconaPoke(sq[c.i].specie)}</div>`).join('')}</div>
      <div class="piede"><button id="salta">Tieni la squadra com'è</button></div>`;
    $('#esci').addEventListener('click', esciDraft); scrollTo(0, 0);
    const e = await clic('[data-r]', '#salta'); return e.id === 'salta' ? null : +e.dataset.r;
  }
  app.innerHTML = testata(FASI.find(f => f.id === c.fase).titolo, `Per ${esc(Dex.species.get(sq[c.i].specie).name)}`, esci);
  $('#esci').addEventListener('click', esciDraft); scrollTo(0, 0);
  const p = mostraOfferta({ fase: c.fase, offerta, m: sq[c.i], dopo: '<div class="piede"><button id="tieni">Tieni quello che hai</button></div>' });
  return Promise.race([p, clic('#tieni').then(() => null)]);
}

// ---------- cooperativa: due amici dalla stessa parte ----------
const statoCoop = P => `Avversario ${P.vinte + 1} di ${COOP.avversari.length}, ${P.vite === 1 ? 'ultima vita' : P.vite + ' vite'}`;
const aspetta = nome => { app.innerHTML = `${testata('Quasi pronti', '', '<button id="esci" class="ind">Menu</button>')}<p>In attesa di ${esc(nome)}…</p>`; $('#esci').addEventListener('click', esciDraft); };
/** Conduce la cooperativa dal lato di chi ospita, fino all'ultimo avversario o all'ultima vita. */
async function cooperativa(P, rete, valido) {
  const l = COOP.avversari;
  while (P.vinte < l.length && P.vite > 0) {
    if (P.ritocchi) {      // ognuno ripesca un pezzo della sua squadra, nello stesso momento
      await Promise.all(P.ritocchi.map(async (R, g) => {
        if (R) { await ritocca(R, P.squadre[g], P, P.squadre, d => g ? rete.domanda({ t: 'ritocco', sq: P.squadre[1], d }) : mostraRitocco(P.squadre[0], d), () => { if (valido()) salva(P); }); if (!valido()) return; P.ritocchi[g] = null; salva(P); }
        if (!g && P.ritocchi[1]) aspetta(P.nomi[1]);
      }));
      if (!valido()) return; P.ritocchi = null; salva(P);
    }
    const [quanti, bravura] = l[P.vinte], ultimo = P.vinte === l.length - 1;
    P.avv ??= { nome: ultimo ? 'Aurora' : pesca(NOMI_ALLEN), ritr: ultimo ? 'acetrainerf' : pesca(CLASSI), sfondo: ultimo ? 'skypillar' : SFONDI[P.vinte % 8], squadra: squadraBot(quanti, bravura, P.squadre.flat(), P.regole) };
    salva(P);
    if (!P.lotta) {
      const sua = rete.domanda({ t: 'capo', P: perOspite(P) }), mio = (await scegliCapo(P, 0, statoCoop(P)))[0]; if (!valido()) return;
      aspetta(P.nomi[1]); const c = await sua; if (!valido()) return;
      P.lotta = { capi: [mio, intero(c?.[0], P.quanti) ? c[0] : 0], scelte: [] };
    }
    const [a, b] = P.squadre.map((q, g) => inOrdine(q, [P.lotta.capi[g]])), padroni = [0, 1, ...a.slice(1).map(() => 0), ...b.slice(1).map(() => 1)]; P.conti ??= [{}, {}];
    const e = await lottaDraft({ regole: P.regole, squadre: [[a[0], b[0], ...a.slice(1), ...b.slice(1)], P.avv.squadra.map(aSet)], padroni, amici: P.nomi, nomi: ['Voi', P.avv.nome], ritr: [null, P.avv.ritr], sotto: statoCoop(P), sfondo: P.avv.sfondo, rete, valido, conti: P.conti, ripresa: P.lotta, salva: () => { if (valido()) salva(P); }, brano: ultimo ? 'campione' : P.vinte >= 5 ? 'rivale' : 'allenatore' });
    if (!valido()) return;
    P.lotta = null;
    if (e === 0) { P.vinte++; P.avv = null; if (P.vinte < l.length) P.ritocchi = P.squadre.map(q => ({ carte: carteRitocco(P, q) })); } else if (e === 1) P.vite--;
    salva(P);
  }
  P.id = P.codice + Date.now().toString(36); rete.invia({ t: 'fine', P: { ...perOspite(P), conti: P.conti, id: P.id } }); ricordaSfida(P, 0); cancella(OSPITO); indirizzo('');
  finePartita(P, 0, true);
}

// ---------- amico online: chi crea la stanza conduce la partita, l'altro riceve e risponde ----------
/** Barra in basso quando il collegamento manca. Senza testo si nasconde. */
function avvisoRete(testo, bottoni = []) {
  const e = $('#rete'); e.hidden = !testo; e.innerHTML = testo ? `<span>${testo}</span>${bottoni.map(([n], i) => `<button data-b="${i}">${n}</button>`).join('')}` : '';
  e.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', bottoni[+b.dataset.b][1]));
  document.body.classList.toggle('senza-rete', !!testo);
  if (!testo) app.inert = false;
}
/** Il codice resta nell'indirizzo: ricaricando la pagina si rientra da soli. */
function indirizzo(codice) {
  const q = new URLSearchParams(location.search); q.delete('stanza'); if (codice) q.set('stanza', codice);
  const s = q.toString().replace(/=(?=&|$)/g, ''); history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
}
const linkStanza = codice => `${location.origin}${location.pathname}?stanza=${codice}`;
const copiaLink = codice => navigator.clipboard ? navigator.clipboard.writeText(linkStanza(codice)).then(() => toast('Link copiato'), () => prompt('Copia il link:', linkStanza(codice))) : prompt('Copia il link:', linkStanza(codice));
/** Dal pannello di condivisione si manda il link senza lasciare la pagina, che così resta attiva. */
const mandaLink = codice => navigator.share({ title: 'Battle Roguelite', text: `Gioca con me su Battle Roguelite! Codice ${codice}`, url: linkStanza(codice) }).catch(e => { if (e.name !== 'AbortError') copiaLink(codice); });
const condivide = () => !!navigator.share && matchMedia('(pointer:coarse)').matches;
/** Una stanza si può ospitare da una scheda sola: chi apre il proprio link in un'altra scheda entra come amico. */
const occupa = codice => !navigator.locks ? Promise.resolve(true) : new Promise(ok => {
  const s = sessione, basta = new AbortController(), t = setTimeout(() => basta.abort(), 1500);
  navigator.locks.request('stanza-' + codice, { signal: basta.signal }, () => { clearTimeout(t); if (s !== sessione) return ok(false); return new Promise(libera => { liberaStanza = libera; ok(true); }); }).catch(() => ok(false));
});
const online = () => [[OSPITO, leggi(OSPITO)], [OSPITE, leggi(OSPITE)]].filter(x => x[1]);
const ripreseOnline = () => online().map(([k, x]) => `<div class="ripresa"><span class="chi"><b>Partita online${k === OSPITO ? x.nomi[1] ? ' con ' + esc(x.nomi[1]) : '' : ' con ' + esc(x.altro)}</b><small>Stanza ${esc(x.codice)}${x.regole?.metro ? ', Metronomo' : x.coop ? ', cooperativa' : ''}${k === OSPITO ? x.nomi[1] ? `, ${!x.squadre[0].length ? 'draft da finire' : x.coop ? `avversario ${x.vinte + 1} di ${COOP.avversari.length}` : `${x.vittorie[0]} a ${x.vittorie[1]}`}` : ', in attesa del tuo amico' : ''}</small></span><button class="pri" data-rientra="${esc(x.codice)}">Rientra</button><button data-lascia="${k}">Abbandona</button></div>`).join('');
function ascoltaRiprese(ridisegna) {
  app.querySelectorAll('[data-rientra]').forEach(b => b.addEventListener('click', () => rientra(b.dataset.rientra)));
  app.querySelectorAll('[data-lascia]').forEach(b => b.addEventListener('click', () => { if (confirm('Abbandonare la partita online? Non potrai più rientrare.')) { cancella(b.dataset.lascia); ridisegna(); } }));
}
/** Riprende una partita online salvata in questo browser, da chi ospita o da ospite. Falso se quel codice non è suo. */
async function rientra(codice) {
  const P = leggi(OSPITO), g = leggi(OSPITE);
  if (P?.codice !== codice && g?.codice !== codice) return false;
  lascia(); const s = sessione;
  app.innerHTML = `${testataOnline('Rientro…', 'Stanza ' + esc(codice), '<button id="esci" class="ind">Annulla</button>')}`; $('#esci').addEventListener('click', () => homeOnline());
  if (P?.codice === codice && await occupa(codice)) { if (s === sessione) stanza(P); return true; }
  if (s !== sessione) return true;
  if (g?.codice !== codice) return false;
  entra(codice, g.nome); return true;
}
const testataOnline = (t, s, d) => testata(t, s, d, 'beach');
const GIOCHI = [['draft', 'acetrainer', 'Draft', 'Costruite la squadra una scelta alla volta, tutti e due nello stesso momento.'], ['metro', 'psychic', 'Battaglia Metronomo', 'Ricevete 6 Pokémon a caso, di forza simile, che sanno usare solo Metronomo. Si lotta in doppio.'], ['coop', 'acetrainercouple', 'Cooperativa', `Voi due contro il computer: una draft da ${COOP.quanti} Pokémon a testa, poi ${COOP.avversari.length} avversari sempre più forti in doppio, con ${VITE} vite.`]];
/** Menu delle partite con un amico. Con un codice serve solo a entrare. */
export function homeOnline(codice = '', errore = '') {
  lascia(); indirizzo(codice);
  app.innerHTML = `${testataOnline('Online', codice ? 'Entra nella stanza del tuo amico' : 'Contro un amico, o insieme a un amico', `<div class="eroi">${copertina('online').map(x => `<img src="${spriteCopertina(x)}" alt="">`).join('')}</div><button id="esci" class="ind">Modalità</button>`)}
    ${errore ? `<p class="errore">${esc(errore)}</p>` : ''}${ripreseOnline()}
    <label class="campo-t">Il tuo nome<input id="nome" maxlength="14" autocomplete="nickname" value="${esc(meta.nome)}"></label>
    ${codice ? '' : `<h2>Crea una stanza</h2><div class="sfide giochi">${GIOCHI.map(([id, r, n, d]) => `<button data-g="${id}">${ritratto(r)}<span class="chi"><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>
    <div class="schede" id="serie">${[[1, 'Lotta unica'], [3, 'Al meglio di 3'], [5, 'Al meglio di 5']].map(([n, t]) => `<button data-n="${n}" aria-pressed="${n === 3}">${t}</button>`).join('')}</div>
    <div id="reg-draft">${opzioni()}</div><p><button class="pri grande" id="crea">Crea la stanza</button></p>`}
    <h2>Entra con un codice</h2>
    <div class="riga"><input id="cod" class="cod" maxlength="6" autocomplete="off" autocapitalize="characters" aria-label="Codice della stanza" placeholder="CODICE" value="${esc(codice)}"><button id="entra" class="${codice ? 'pri' : ''}">Entra</button></div>
    <p class="mu">Per farvi incontrare si usa il servizio pubblico PeerJS; poi le scelte passano direttamente tra voi o, se le vostre reti non lo permettono, cifrate da un server pubblico. Se la pagina si chiude o cade la rete, si rientra con lo stesso link o codice e si riprende da dove eravate.</p>${storico()}`;
  let n = 3, gioco = GIOCHI.some(g => g[0] === meta.gioco) ? meta.gioco : 'draft';
  const mostraGioco = () => { app.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === gioco)); if (!$('#reg-draft')) return; $('#reg-draft').hidden = gioco === 'metro'; $('#serie').hidden = gioco === 'coop'; $('#formato').hidden = gioco === 'coop'; };
  app.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { gioco = b.dataset.g; mostraGioco(); })); mostraGioco();
  ascoltaOpzioni(); ascoltaRiprese(() => homeOnline(codice));
  app.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; app.querySelectorAll('[data-n]').forEach(x => { x.setAttribute('aria-pressed', x === b); }); mostraFormato(n === 1); }));
  const nome = () => { meta.gioco = gioco; meta.nome = $('#nome').value.trim().slice(0, 14); salvaMeta(); return meta.nome; };
  const libero = (k, c) => { const x = leggi(k); return !x || x.codice === c || confirm('Hai un\'altra partita online in sospeso. Se continui non potrai più rientrare in quella.'); };
  $('#esci').addEventListener('click', () => dispatchEvent(new Event('modalita')));
  $('#crea')?.addEventListener('click', () => { if (libero(OSPITO)) crea(n, nome() || 'Giocatore 1', gioco); });
  $('#entra').addEventListener('click', async () => {
    const c = $('#cod').value.trim().toUpperCase(), mio = nome();
    if (c.length !== 6) return toast('Il codice ha 6 caratteri');
    if (!libero(OSPITE, c)) return;
    if (!await rientra(c)) entra(c, mio || 'Giocatore 2');
  });
}
export async function entraDaLink(c) { const codice = c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (!await rientra(codice)) homeOnline(codice); }
const nomeSicuro = (x, d) => (typeof x === 'string' && x.replace(/[|<>\n]/g, '').trim().slice(0, 14)) || d;
const DIVERSE = 'Tu e il tuo amico avete due versioni diverse del gioco. Chiudetelo e riapritelo tutti e due, o ricaricate la pagina, e riprovate.';
const BLOCCATO = 'Vi siete trovati, ma una delle due reti blocca il collegamento, anche quello di riserva. Riprovo da solo: intanto uno dei due provi a passare dal Wi-Fi ai dati mobili, o viceversa.';
const nuovaOnline = (codice, serie, regole, nomi, coop) => ({ modo: 'online', codice, ...(coop ? { coop, quanti: COOP.quanti, vinte: 0, vite: VITE, avv: null, ritocchi: null } : {}), regole, conTera: !!regole.tera, serie, nomi, squadre: [[], []], vittorie: [0, 0], ritr: [null, null], sfondo: pesca(SFONDI), parti: null, lotta: null });
async function crea(n, nome, gioco) {
  lascia(); const s = sessione, P = nuovaOnline(nuovoCodice(), n, gioco === 'metro' ? { metro: true } : { ...meta.regole, ...(gioco === 'coop' ? { doppio: true, alterna: false } : n === 1 ? { alterna: false } : {}) }, [nome, null], gioco === 'coop');
  if (await occupa(P.codice) && s === sessione) stanza(P);
}
/** La partita di chi ospita, nuova o ripresa. Va avanti anche mentre l'altro non c'è: quando rientra trova la domanda che lo aspetta. */
async function stanza(P) {
  daAmico = true; const s = sessione, valido = () => s === sessione, codice = P.codice;
  salva(P); indirizzo(codice);
  let arrivato, aperta = false, finita = false; const primo = new Promise(ok => { arrivato = ok; });
  const manca = () => avvisoRete(`${esc(P.nomi[1])} non è in linea. Può rientrare con lo stesso link o con il codice <b>${codice}</b>: la partita è salvata.`, [['Copia il link', () => copiaLink(codice)]]);
  if (!P.nomi[1]) {
    app.innerHTML = `${testataOnline('La tua stanza', 'Manda il codice o il link al tuo amico', '<button id="esci" class="ind">Annulla</button>')}<p class="codice">${codice}</p><div class="riga">${condivide() ? '<button class="pri" id="manda">Manda il link</button><button id="copia">Copia il link</button>' : '<button class="pri" id="copia">Copia il link</button>'}</div><p id="stato" role="status">Apertura della stanza…</p><p class="mu">Poi resta su questa pagina: con un'altra app davanti il telefono la mette in pausa e il tuo amico non può entrare. Appena torni si collega da solo.</p>`;
    $('#copia').addEventListener('click', () => copiaLink(codice)); $('#manda')?.addEventListener('click', () => mandaLink(codice));
    $('#esci').addEventListener('click', () => { cancella(OSPITO); homeOnline(); });
  } else manca();
  let rete;
  try {
    rete = await apriStanza(codice, {
      chiave: P.chiave,
      accogli: ciao => {
        const nome = nomeSicuro(ciao.nome, 'Amico'), torna = !!P.nomi[1]; P.nomi[1] ||= nome === P.nomi[0] ? nome + ' 2' : nome; P.chiave = String(ciao.chiave); if (!finita) salva(P);
        avvisoRete(''); if (torna) toast(`${P.nomi[1]} è di nuovo in partita`); arrivato(); return { nome: P.nomi[0] };
      },
      reazione: n => { if (valido()) campoAttivo?.reazione(n); },
      caduta: () => { if (valido()) finita ? avvisoRete(`${esc(P.nomi[1])} ha lasciato la stanza.`) : manca(); },
      stato: x => {
        if (!valido()) return;
        if (x === 'versione') return toast('Il tuo amico ha una versione vecchia del gioco: digli di chiuderlo e riaprirlo, o di ricaricare la pagina');
        if (x === 'aperta') aperta = true;
        const e = $('#stato'); if (e && !P.nomi[1]) e.textContent = { aperta: 'Stanza aperta. In attesa del tuo amico…', bussa: 'Il tuo amico ti ha trovato: apro il collegamento…', bloccato: BLOCCATO }[x] || (aperta ? 'Riapro la stanza…' : 'Il servizio per farvi incontrare non risponde: riprovo da solo…');
      },
    });
  } catch (e) { console.warn(e); if (valido()) homeOnline('', 'Non riesco ad aprire la stanza. Controlla la connessione e riprova.'); return; }
  if (!valido()) return rete.chiudi();
  reteAttiva = rete;
  if (!P.nomi[1]) await primo;
  while (valido()) {
    if (P.regole.metro) { if (!P.squadre[0].length) { P.squadre = await squadreMetronomo(); if (valido()) salva(P); } }
    else if (P.parti || !P.squadre[0].length) await draftInsieme(P, rete);
    if (valido()) await (P.coop ? cooperativa : serie)(P, rete, valido);
    if (!valido()) return;
    finita = true; await clic('#ancora');
    if (!valido()) return;
    finita = false; P = { ...nuovaOnline(codice, P.serie, P.regole, P.nomi, P.coop), chiave: P.chiave }; indirizzo(codice);
    if (!rete.presente) manca();
  }
}
/** L'amico che entra, o rientra, nella stanza. Se ha già giocato in questa stanza la sua chiave gli ridà il posto. */
async function entra(codice, nome) {
  lascia(); daAmico = true; const s = sessione, valido = () => s === sessione, prima = leggi(OSPITE), mia = prima?.codice === codice ? prima : null, chiave = mia?.chiave || nuovoCodice() + nuovoCodice();
  app.innerHTML = `${testata(mia ? 'Rientro…' : 'Collegamento…', 'Stanza ' + esc(codice), '<button id="esci" class="ind">Annulla</button>')}<p id="stato" role="status">${mia ? `Cerco la stanza di ${esc(mia.altro)}. Se non è in linea aspetto qui che torni.` : 'Cerco la stanza del tuo amico…'}</p>${mia ? '' : '<div class="riga"><button id="codice">Cambia codice</button></div>'}`; const cerca = $('#stato'), chi = mia?.altro || 'Il tuo amico';
  $('#codice')?.addEventListener('click', () => homeOnline(codice));
  $('#esci').addEventListener('click', () => homeOnline());
  // i messaggi si eseguono in ordine; le domande al giocatore non bloccano quelli successivi. Chi rientra riceve il copione: si riparte da zero, senza animazioni
  let coda = Promise.resolve(), campo = null, insieme = false, giro = 0, altro = mia?.altro || 'il tuo amico', finita = false, rete;
  const attesa = t => { app.innerHTML = `${testata('Quasi pronti', '', '<button id="esci" class="ind">Menu</button>')}<p>${t}</p>`; $('#esci').addEventListener('click', esciDraft); };
  const rispondi = id => { const g = giro; return v => { if (valido() && g === giro) rete.invia({ t: 'risposta', id, v }); }; };
  const inGioco = () => { finita = false; localStorage.setItem(OSPITE, JSON.stringify({ codice, chiave, nome, altro })); indirizzo(codice); };
  const fai = {
    draft: ({ P, altro: a, id }) => { inGioco(); mostraDraft(P, a).then(rispondi(id)); },
    altro: ({ altro: a }) => aggiornaAltro(a),
    capo: ({ P, id }) => { inGioco(); const ok = rispondi(id); scegliCapo(P, 1, P.coop ? statoCoop(P) : punteggio(P, 1)).then(c => { ok(c); if (!campo) attesa(`In attesa di ${esc(altro)}…`); }); },
    attesa: () => attesa(`In attesa di ${esc(altro)}…`),
    ritocco: ({ sq, d, id }) => { inGioco(); const ok = rispondi(id); mostraRitocco(sq, d).then(v => { attesa(`In attesa di ${esc(altro)}…`); ok(v); }); },
    lotta: ({ info }) => { insieme = !!info.amico; campo = campoAttivo = apriLotta({ ...info, intro: `${esc(info.nome)} ${insieme ? 'vi' : 'ti'} sfida!`, reagisci: n => rete.invia({ t: 'reazione', n }) }); },
    righe: ({ righe }, subito) => { campo.attesa(''); return campo.mostra(righe, subito); },
    chiedi: ({ req, nemico, mio, mie, errore, id }) => { if (errore) toast(typeof errore === 'string' ? errore : 'Scelta non valida'); const c = campo, ok = rispondi(id); c.chiedi(req, nemico, mio, mie).then(v => { c.attesa(insieme ? `In attesa di ${esc(altro)}…` : 'In attesa dell\'avversario…'); ok(v); }); },
    finelotta: ({ esito }) => { const c = campo; campo = null; return fineLotta(c, esito === null ? null : esito === (insieme ? 0 : 1), insieme).then(() => attesa('In attesa dell\'altro giocatore…')); },
    fine: ({ P }) => { finita = true; if (P.squadre[0].length) ricordaSfida(P, 1); cancella(OSPITE); indirizzo(''); finePartita(P, 1, true); },
  };
  const esegui = (m, subito) => { const g = giro; coda = coda.then(() => valido() && g === giro && fai[m.t]?.(m, subito)).catch(segnala); };
  const MOTIVI = {
    versione: DIVERSE, sostituito: 'La partita continua in un\'altra scheda o su un altro dispositivo.', piena: 'La stanza è già occupata da un altro giocatore.',
    'browser-incompatible': 'Questo browser non permette i collegamenti diretti. Prova ad aprire il link con Safari o Chrome.',
  };
  const FASI = {
    servizio: 'Il servizio che vi fa incontrare non risponde. Controlla la connessione: riprovo da solo.',
    assente: `La stanza ${codice} ora non è aperta. ${chi} deve avere il gioco davanti, non un'altra app: appena torna sulla pagina vi collegate da soli.${mia ? '' : ' Controlla anche che il codice sia giusto.'}`,
    muta: `${chi} non risponde ancora: forse ha un'altra app davanti, come WhatsApp. Appena torna sul gioco vi collegate da soli.`,
    trovata: 'Stanza trovata: apro il collegamento…', ponte: 'Le vostre reti bloccano il collegamento diretto: passo dal ponte di riserva…', bloccato: BLOCCATO,
    piena: 'La stanza risulta occupata. Se eri tu e ti sei appena scollegato, tra qualche secondo rientri: riprovo da solo.',
  };
  try {
    rete = await entraStanza(codice, { nome, chiave }, {
      fase: x => { if ((x === 'trovata' || x === 'ponte') && cerca.textContent === BLOCCATO) return; cerca.textContent = FASI[x]; },      // il consiglio resta leggibile mentre si riprova
      dentro: b => { altro = nomeSicuro(b.nome, 'Amico'); avvisoRete(''); if (!finita) inGioco(); },
      messaggio: m => {
        if (m.t === 'reazione') return void campo?.reazione(m.n);      // subito, senza aspettare le animazioni
        if (m.t !== 'copione') return esegui(m);
        giro++; campoAttivo?.chiudi(); campo = campoAttivo = null; coda = Promise.resolve(); m.lista.forEach(x => esegui(x, true));
      },
      caduta: () => {
        if (!valido()) return;
        if (finita) { rete.chiudi(); return avvisoRete(`${esc(altro)} ha lasciato la stanza.`); }
        app.inert = true; avvisoRete(`Collegamento con ${esc(altro)} interrotto. Riprovo da solo, e la partita riprende da dove eravate.`, [['Menu', esciDraft]]);
      },
      fuori: motivo => { if (valido()) homeOnline(motivo === 'versione' ? '' : codice, MOTIVI[motivo]); },
    });
  } catch (e) { console.warn(e); if (valido()) homeOnline(codice, 'Non riesco a collegarmi. Controlla la connessione e riprova.'); return; }
  if (!valido()) return rete.chiudi();
  reteAttiva = rete;
}

// per le prove di bilanciamento
export const prove = { creaOfferta, strumentiUtili, statistiche, squadraBot, naturali, aSet, gruppo, squadreMetronomo, sceltaBotLotta, creaLotta, unisci, inOrdine, SPECIE, PIETRE };
