// Parti comuni alle due modalità: dati, grafica, IA e schermata di lotta.
import { Battle, Dex, Teams, toID } from './engine/showdown.js';
import { MISURE, ICONE } from './engine/sprite.js';
import { creaCampo } from './campo.js';
import { suoni, regola, musica, zitto } from './suoni.js';
import { scheda, daRichiesta, ascoltaSchede, chiudiScheda, suggerimento } from './schede.js';

export const FORMATO = 'gen9roguelitesingles', CHIAVE_RAPIDA = 'scalata-rapida';
export const gen = Teams.getGenerator('gen9randombattle');
export const $ = s => document.querySelector(s);
export const app = $('#app');

// ---------- dati ----------
export const TIPI = { Normal: ['Normale', '#9a9a74'], Fire: ['Fuoco', '#e5743a'], Water: ['Acqua', '#4f86e0'], Electric: ['Elettro', '#e0b020'], Grass: ['Erba', '#5fae49'], Ice: ['Ghiaccio', '#5cc6c6'], Fighting: ['Lotta', '#b0342c'], Poison: ['Veleno', '#9447a0'], Ground: ['Terra', '#c9a24f'], Flying: ['Volante', '#8f84e0'], Psychic: ['Psico', '#e9507c'], Bug: ['Coleottero', '#99aa22'], Rock: ['Roccia', '#ad9638'], Ghost: ['Spettro', '#6a5592'], Dragon: ['Drago', '#6638f0'], Dark: ['Buio', '#6d5848'], Steel: ['Acciaio', '#9a9ab8'], Fairy: ['Folletto', '#e48ec8'], Stellar: ['Astrale', '#44a8b8'] };
export const STATI = { brn: ['SCT', '#e5743a', 'è stato scottato'], par: ['PAR', '#d0a810', 'è paralizzato'], psn: ['VEL', '#9447a0', 'è stato avvelenato'], tox: ['VEL', '#7a2c86', 'è stato gravemente avvelenato'], slp: ['SON', '#7f8aa0', 'si è addormentato'], frz: ['CON', '#5cc6c6', 'è stato congelato'] };
export const STAT = { atk: 'Attacco', def: 'Difesa', spa: 'Attacco Speciale', spd: 'Difesa Speciale', spe: 'Velocità', accuracy: 'Precisione', evasion: 'Elusione' };
// strumenti divisi per forza: quelli forti compaiono solo più in alto nella torre
export const STRUMENTI_BASE = ['Sitrus Berry', 'Lum Berry', 'Quick Claw', 'Shell Bell', 'Muscle Band', 'Wise Glasses', 'Scope Lens', 'Rocky Helmet', 'Heavy-Duty Boots', 'Leftovers'];
export const STRUMENTI_FORTI = ['Life Orb', 'Choice Scarf', 'Choice Band', 'Choice Specs', 'Focus Sash', 'Assault Vest', 'Expert Belt', 'Weakness Policy'];
export const STRUMENTI = STRUMENTI_BASE.concat(STRUMENTI_FORTI);
export const STRUMENTI_TIPO = { Normal: 'Silk Scarf', Fire: 'Charcoal', Water: 'Mystic Water', Electric: 'Magnet', Grass: 'Miracle Seed', Ice: 'Never-Melt Ice', Fighting: 'Black Belt', Poison: 'Poison Barb', Ground: 'Soft Sand', Flying: 'Sharp Beak', Psychic: 'Twisted Spoon', Bug: 'Silver Powder', Rock: 'Hard Stone', Ghost: 'Spell Tag', Dragon: 'Dragon Fang', Dark: 'Black Glasses', Steel: 'Metal Coat', Fairy: 'Fairy Feather' };
// mosse di stato che vale la pena insegnare
// mosse senza effetto, o a favore dell'avversario, nelle lotte singole
export const MOSSE_INUTILI = new Set('struggle helpinghand followme ragepowder allyswitch aromaticmist coaching dragoncheer spotlight quash afteryou instruct wideguard revivalblessing darkvoid aurawheel hyperspacefury teleport celebrate holdhands happyhour splash stockpile spitup swallow magneticflux healpulse floralhealing decorate'.split(' '));
/** Tra quelle, le mosse che nelle lotte in doppio servono: aiutano o curano il compagno. */
export const MOSSE_DOPPIO = new Set('helpinghand followme ragepowder allyswitch aromaticmist coaching dragoncheer spotlight quash afteryou instruct wideguard healpulse floralhealing decorate'.split(' '));
export const STATO_UTILI = ['swordsdance', 'nastyplot', 'calmmind', 'dragondance', 'bulkup', 'quiverdance', 'shellsmash', 'irondefense', 'agility', 'coil', 'curse', 'recover', 'roost', 'slackoff', 'softboiled', 'moonlight', 'synthesis', 'morningsun', 'shoreup', 'wish', 'willowisp', 'thunderwave', 'toxic', 'spore', 'sleeppowder', 'hypnosis', 'yawn', 'leechseed', 'protect', 'substitute', 'reflect', 'lightscreen', 'stealthrock', 'spikes', 'toxicspikes', 'taunt', 'encore', 'trickroom', 'tailwind', 'bellydrum', 'growth', 'workup', 'honeclaws', 'rockpolish', 'tidyup', 'victorydance', 'filletaway'];
export const NOMI_ALLEN = ['Fabio', 'Giulia', 'Marta', 'Luca', 'Sara', 'Davide', 'Irene', 'Paolo', 'Elena', 'Nico', 'Chiara', 'Tommaso', 'Alice', 'Marco', 'Bianca', 'Rocco', 'Vera', 'Dario'];
export const NATURE = { Hardy: 'Ardita', Lonely: 'Schiva', Brave: 'Audace', Adamant: 'Decisa', Naughty: 'Birbona', Bold: 'Sicura', Docile: 'Docile', Relaxed: 'Placida', Impish: 'Scaltra', Lax: 'Fiacca', Timid: 'Timida', Hasty: 'Lesta', Serious: 'Seria', Jolly: 'Allegra', Naive: 'Ingenua', Modest: 'Modesta', Mild: 'Mite', Quiet: 'Quieta', Bashful: 'Ritrosa', Rash: 'Ardente', Calm: 'Calma', Gentle: 'Gentile', Sassy: 'Vivace', Careful: 'Cauta', Quirky: 'Furba' };
export const CLASSI = ['youngster', 'lass', 'bugcatcher', 'hiker', 'camper', 'picnicker', 'beauty', 'blackbelt', 'birdkeeper', 'sailor', 'swimmerf', 'swimmer', 'psychicf', 'psychic', 'gentleman', 'scientist', 'worker', 'guitarist', 'fisherman', 'roughneck', 'pokemaniac', 'ruinmaniac', 'gardener', 'ninjaboy', 'parasollady', 'battlegirl'];
// grafica di Pokémon Showdown (scaricata in img/ da tools/scarica-grafica.mjs)
export const RITRATTI = ['nurse', 'veteran', 'veteranf', 'gambler', 'hexmaniac-gen6', 'acetrainercouple', 'youngster', 'acetrainer', 'pokemonbreederf'];
export const ICONE_PNG = ['potion', 'focus-band', 'revive', 'rare-candy', 'poke-ball', 'master-ball', 'tm-normal', 'leaf-stone', 'dynamax-band', 'fresh-water', 'soothe-bell', 'energy-root', 'moomoo-milk', 'lucky-egg', 'amulet-coin', 'relic-statue'];
export const SFONDI = ['forest', 'beach', 'earthycave', 'darkmeadow', 'meadow', 'orasdesert', 'city', 'icecave', 'elite4drake', 'skypillar', 'leaderwallace', 'aquacordetown', 'dampcave', 'darkcity', 'darkbeach', 'desert', 'orassea', 'library'];
export const SHINY = 4096;      // un Pokémon ogni 4096 è shiny, come nei giochi dalla sesta generazione in poi
export const rnd = n => Math.floor(Math.random() * n);
export const pesca = a => a[rnd(a.length)];
export const mischia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const VELOCE = location.search.includes('veloce');   // ?veloce: niente pause (per i test)
export const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
export const coloreTipo = t => (TIPI[t] || ['', '#777777'])[1];
export const tipoIco = t => TIPI[t] && t !== 'Stellar' ? `<img class="ti" src="img/tipi/${t.toLowerCase()}.svg" alt="">` : '';
export const tipoHTML = t => `<span class="tipo" style="--t:${coloreTipo(t)}">${tipoIco(t)}${(TIPI[t] || [t])[0]}</span>`;
// nomi italiani dai testi di Showdown, descrizioni italiane da PokeAPI (engine/testi.json)
export const TXT_IT = Dex.loadTextData('it'), TXT_EN = Dex.loadTextData();
export const nMossa = x => TXT_IT.Moves[toID(x)]?.name || Dex.moves.get(x).name;
/** Strumenti che non si tengono: si usano per cambiare abilità, o forma nel caso di Rotom. */
export const PER_ABILITA = {
  'Ability Capsule': ['Capsula Abilità', 'ability-capsule', 'Il Pokémon passa all\'altra abilità normale della sua specie.'],
  'Ability Patch': ['Cerotto Abilità', 'ability-patch', 'Il Pokémon ottiene la sua abilità nascosta. Se ce l\'ha già, torna a quella normale.'],
  'Rotom Catalog': ['Catalogo Rotom', 'rotom-catalog', 'Fa cambiare forma a Rotom, tutte le volte che vuoi fino alla fine della scalata.'],
};
export const nStrum = x => PER_ABILITA[x]?.[0] || (x ? TXT_IT.Items[toID(x)]?.name || Dex.items.get(x).name : '');
export const nAbil = x => TXT_IT.Abilities[toID(x)]?.name || Dex.abilities.get(x).name;
let TESTI = { m: {}, a: {}, i: {} };
fetch('engine/testi.json').then(r => r.json()).then(t => { TESTI = t; }).catch(() => {});
export const dMossa = x => TESTI.m[toID(x)] || TXT_IT.Moves[toID(x)]?.shortDesc || TXT_EN.Moves[toID(x)]?.shortDesc || '';
export const dStrum = x => PER_ABILITA[x]?.[2] || TESTI.i[toID(x)] || (Dex.items.get(x).zMoveType ? `Permette di usare una mossa Z di tipo ${TIPI[Dex.items.get(x).zMoveType][0]}.` : '') || TXT_IT.Items[toID(x)]?.shortDesc || TXT_EN.Items[toID(x)]?.shortDesc || '';
export const dAbil = x => TESTI.a[toID(x)] || TXT_IT.Abilities[toID(x)]?.shortDesc || TXT_EN.Abilities[toID(x)]?.shortDesc || '';
export const bst = sp => Object.values(sp.baseStats).reduce((a, b) => a + b, 0);

// ---------- grafica ----------
export const spriteid = s => { const b = toID(s.baseSpecies); return (b === s.id ? b : b + '-' + toID(s.forme)).replace('greninja-bond', 'greninja').replace('rockruff-dusk', 'rockruff'); };
export function sprite(specie, shiny) {
  const s = Dex.species.get(specie), anim = MISURE[s.id]?.front;
  return `img/sprites/${anim ? 'ani' : 'gen5'}${shiny ? '-shiny' : ''}/${spriteid(s)}.${anim ? 'gif' : 'png'}`;
}
export const miniatura = (specie, cls = '') => `<span class="ritr ${cls}"><img src="${sprite(specie)}" alt="" loading="lazy"></span>`;
export function iconaPoke(specie, cls = '') {      // icona piccola dal foglio 40x30, 12 per riga
  const s = Dex.species.get(specie), n = ICONE[s.id] ?? s.num;
  return iconaFoglio(n, cls);
}
export const iconaFoglio = (n, cls = '') => `<span class="picona ${cls}" style="background-position:-${n % 12 * 40}px -${Math.floor(n / 12) * 30}px"></span>`;
export const daFoglio = n => `<span class="sicona" style="background-position:-${n % 16 * 24}px -${Math.floor(n / 16) * 24}px"></span>`;
export const iconaStrum = item => PER_ABILITA[item] ? png(PER_ABILITA[item][1]) : item ? daFoglio(Dex.items.get(item).spritenum || 0) : '';
/** Icona di un oggetto dal nome inglese: dal foglio di Showdown o, per quelli che il motore non conosce, dal suo file. */
export const oggetto = nome => Dex.items.get(nome).exists ? daFoglio(Dex.items.get(nome).spritenum) : png(nome.toLowerCase().replace(/ /g, '-'));
export const png = n => `<img class="ico" src="img/sprites/itemicons/${n}.png" alt="">`;
/** Altoparlante, acceso o spento. */
export const altoparlante = si => `<svg class="alt" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${si ? '<path d="M16 9c1.6 1.7 1.6 4.3 0 6M18.5 6.5c3 3 3 8 0 11"' : '<path d="M16.5 9.5l5 5m0-5l-5 5"'} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
export const volto = n => `<img class="allen" src="img/volti/${n}.png" alt="">`;      // solo il viso, per i nodi della mappa
export const ritratto = n => `<img class="allen" src="img/sprites/trainers/${n}.png" alt="">`;
export const BALL = png('poke-ball');
/** Imposta il luogo: --sf è lo sfondo nitido (mappa), --sfs la miniatura sfocata che riempie la pagina. */
const luce = n => { document.body.style.setProperty('--sf', `url(img/sprites/gen6bgs/bg-${n}.jpg)`); document.body.style.setProperty('--sfs', `url(img/sfocati/bg-${n}.jpg)`); };
/** Testata di una schermata. Lo sfondo del luogo riempie tutta la pagina (body::before). dentro: pulsanti e, nelle pagine iniziali, i Pokémon in mostra. */
export const testataCon = (sfondo, titolo, sotto = '', dentro = '') => {
  luce(sfondo); app.className = '';
  return `<header class="testa ${dentro.includes('eroi') ? 'grande' : ''}">${dentro}<div class="tit"><h1>${titolo}</h1>${sotto ? `<p>${sotto}</p>` : ''}</div></header>`;
};
// ---------- schede ----------
export const TOCCO = 'role="button" tabindex="0"';      // schede da toccare: si usano anche da tastiera
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button]')) { e.preventDefault(); e.target.click(); } });
const SIGLE = [['hp', 'PS'], ['atk', 'Att'], ['def', 'Dif'], ['spa', 'AtS'], ['spd', 'DiS'], ['spe', 'Vel']];
export const STAT_BREVI = { ...Object.fromEntries(SIGLE), accuracy: 'Prec', evasion: 'Elus' };
/** Statistiche come barrette. max: valore che riempie la barra (160 per le basi, 450 per quelle al livello 100). */
export const statHTML = (v, max = 160) => `<div class="stats">${SIGLE.map(([k, n]) => { const q = Math.min(1, v[k] / max); return `<span class="${q < .35 ? 'q1' : q < .52 ? 'q2' : q < .7 ? 'q3' : 'q4'}"><small>${n}</small><b>${v[k]}</b><i style="--q:${Math.round(q * 100)}%"></i></span>`; }).join('')}</div>`;
export const barraPS = q => `<span class="barra"><i class="${q < .25 ? 'b' : q < .5 ? 'm' : ''}" style="width:${Math.round(q * 100)}%"></i></span>`;
export const catMossa = mv => mv.category === 'Status' ? 'Stato' : `${mv.category === 'Physical' ? 'Fisico' : 'Speciale'} ${mv.basePower || 'variabile'}`;
export const mossaMini = id => { const mv = Dex.moves.get(id); return `<span class="mv" style="--t:${coloreTipo(mv.type)}">${tipoIco(mv.type)}${esc(nMossa(id))}</span>`; };
/** Una mossa intera: nome, tipo, categoria, precisione, descrizione. corta: senza descrizione. */
export const cartaMossa = (id, attr = '', { corta = false, cls = '' } = {}) => { const mv = Dex.moves.get(id); return `<${attr.startsWith('data-dim') ? 'button' : 'div'} class="card mossa ${attr ? 'click' : ''} ${cls}" style="--t:${coloreTipo(mv.type)}" ${attr} ${attr ? TOCCO : ''}><div class="riga-n">${tipoIco(mv.type)}<b class="nome">${esc(nMossa(id))}</b></div><div class="dett">${catMossa(mv)}${mv.accuracy === true ? '' : ' · Prec ' + mv.accuracy}${corta ? '' : ` · ${mv.pp * 1.6 | 0} PP${testoEffetti(effettiMossa(id)).map(t => ' · ' + t).join('')}`}</div>${corta ? '' : `<div class="mu">${esc(dMossa(id))}</div>`}</${attr.startsWith('data-dim') ? 'button' : 'div'}>`; };
/** Scheda di un Pokémon, uguale in tutte le schermate: si mostra solo quello che viene passato. */
export function cartaPoke({ specie, shiny, lv, hp, stat, max, mosse, abil, strum, natura, extra = '', attr = '', cls = '' }) {
  const s = Dex.species.get(specie), [a, b = a] = s.types.map(coloreTipo);
  return `<div class="card pk ${attr ? 'click' : ''} ${shiny ? 'shiny' : ''} ${cls}" style="--t:${a};--t2:${b}" ${attr} ${attr ? TOCCO : ''}>
    <div class="testa-pk"><span class="ritr"><img src="${sprite(s.id, shiny)}" alt="" loading="lazy"></span>
      <div class="dati"><div class="nome">${esc(s.name)}${shiny ? ' <span class="et-shiny">Shiny</span>' : ''}${lv ? ` <span class="lv">Lv ${lv}</span>` : ''}</div><div class="tipi">${s.types.map(tipoHTML).join('')}</div>${hp === undefined ? '' : barraPS(hp)}</div></div>
    ${stat ? statHTML(stat, max) : ''}${mosse?.length ? `<div class="mvs">${mosse.map(mossaMini).join('')}</div>` : ''}
    ${abil || strum ? `<div class="righe">${abil ? `<span title="${esc(dAbil(abil))}"><small>Abilità</small>${esc(nAbil(abil))}${natura ? ' · ' + natura : ''}</span>` : ''}${strum ? `<span title="${esc(dStrum(strum))}"><small>Strumento</small>${iconaStrum(strum)}${esc(nStrum(strum))}</span>` : ''}</div>` : ''}${extra}</div>`;
}

export const POOL = Object.keys(gen.randomSets).filter(id => { const s = Dex.species.get(id); return s.exists && !s.battleOnly; });
export const leggendario = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox', 'Ultra Beast'].includes(t));

// ---------- IA avversaria ----------
// abilità che annullano un tipo di mossa (l'abilità del nemico è visibile, come nei giochi recenti)
export const IMMUNE_ABIL = { levitate: 'Ground', eartheater: 'Ground', voltabsorb: 'Electric', lightningrod: 'Electric', motordrive: 'Electric', waterabsorb: 'Water', stormdrain: 'Water', dryskin: 'Water', flashfire: 'Fire', wellbakedbody: 'Fire', sapsipper: 'Grass' };
export function efficacia(tipoMossa, bersaglio) {
  if (!Dex.getImmunity(tipoMossa, bersaglio)) return 0;
  if (IMMUNE_ABIL[bersaglio.ability] === tipoMossa) return 0;
  if (bersaglio.ability === 'wonderguard' && Dex.getEffectiveness(tipoMossa, bersaglio) <= 0) return 0;
  if (tipoMossa === 'Ground' && bersaglio.item === 'airballoon') return 0;
  return Math.pow(2, Dex.getEffectiveness(tipoMossa, bersaglio));
}
/** I Pokémon in campo di un lato che possono ancora lottare. */
export const vivi = side => side.active.filter(p => p && !p.fainted);
export const inDoppio = battle => battle.gameType === 'doubles';
/** Tipo con cui la mossa parte in questo momento, chiesto al motore: cambia con abilità (Pellecielo…), meteo, campo, Teracristal e specie. */
export function tipoVero(poke, id) {
  const b = poke.battle, m = b.dex.getActiveMove(id), foe = vivi(poke.side.foe)[0] || poke.side.foe.active[0];
  try { b.singleEvent('ModifyType', m, null, poke, foe, m, m); b.runEvent('ModifyType', poke, foe, m, m); } catch (e) { console.warn(e); return Dex.moves.get(id).type; }
  return m.type;
}
const PREC_METEO = ['thunder', 'hurricane', 'blizzard', 'bleakwindstorm', 'wildboltstorm', 'sandsearstorm'];
/** Precisione della mossa in questo momento: conta meteo, gravità, statistiche modificate, abilità e strumento propri.
 *  Abilità e strumento dell'avversario non contano, per non svelarli. true = non può sbagliare. */
export function precisioneVera(poke, id, foe = vivi(poke.side.foe)[0]) {
  const b = poke.battle, m = b.dex.getActiveMove(id);
  if (!foe || m.accuracy === true || id === 'toxic' && poke.hasType('Poison')) return true;
  const { ability, item } = foe, bacca = poke.volatiles.micleberry;      // la Baccamicle si consumerebbe solo a guardarla
  foe.ability = foe.item = ''; if (bacca) delete poke.volatiles.micleberry;
  try {
    let a = m.accuracy;
    if (m.ohko) { if (foe.level > poke.level) return 0; a = (m.ohko === 'Ice' && !poke.hasType('Ice') ? 20 : 30) + poke.level - foe.level; }
    else {
      if (PREC_METEO.includes(id)) { b.singleEvent('ModifyMove', m, null, poke, foe, m, m); a = m.accuracy; }
      a = b.runEvent('ModifyAccuracy', foe, poke, m, a);
      if (a !== true) {
        const lim = v => Math.max(-6, Math.min(6, v)), st = p => b.runEvent('ModifyBoost', p, null, null, { ...p.boosts });
        let g = lim(st(poke).accuracy); if (!m.ignoreEvasion && !poke.hasAbility(['keeneye', 'mindseye', 'illuminate', 'unaware'])) g = lim(g - st(foe).evasion);
        a = Math.floor(g > 0 ? a * (3 + g) / 3 : g < 0 ? a * 3 / (3 - g) : a);
        if (bacca) a = Math.floor(a * 1.2);
      }
    }
    a = b.runEvent('Accuracy', foe, poke, m, a);
    return a === true ? true : Math.min(100, a);
  } catch (e) { console.warn(e); return m.accuracy; }
  finally { foe.ability = ability; foe.item = item; if (bacca) poke.volatiles.micleberry = bacca; }
}
const EFFETTI = { brn: 'scottatura', par: 'paralisi', frz: 'congelamento', psn: 'veleno', tox: 'veleno grave', slp: 'sonno', flinch: 'tentenna', confusion: 'confusione' };
/** Effetti che nel motore sono scritti a mano: { p: percentuale, t: testo, e a volte ciò che serve per capire se può riuscire }. forse: non succede sempre, quindi non toglie spazio a un altro stato. */
const EFFETTI_FISSI = {
  triattack: [{ p: 20, t: 'stato a caso', stato: ['brn', 'par', 'frz'] }], direclaw: [{ p: 50, t: 'stato a caso', stato: ['psn', 'par', 'slp'] }], ficklebeam: [{ p: 30, t: 'potenza doppia' }],
  alluringvoice: [{ p: 100, t: 'confusione se si è potenziato', vol: 'confusion' }], burningjealousy: [{ p: 100, t: 'scottatura se si è potenziato', stato: ['brn'], forse: true }], syrupbomb: [{ p: 100, t: 'Vel −1 per 3 turni', sue: { spe: -1 } }],
  anchorshot: [{ p: 100, t: 'non può cambiare', vol: 'trapped' }], spiritshackle: [{ p: 100, t: 'non può cambiare', vol: 'trapped' }], throatchop: [{ p: 100, t: 'niente mosse sonore', vol: 'throatchop' }], psychicnoise: [{ p: 100, t: 'niente cure', vol: 'healblock' }],
  saltcure: [{ p: 100, t: 'perde PS ogni turno', vol: 'saltcure' }], eeriespell: [{ p: 100, t: 'toglie 3 PP', vol: 'pp' }], stoneaxe: [{ p: 100, t: 'Levitoroccia' }], ceaselessedge: [{ p: 100, t: 'Punte' }],
};
const testoStat = b => { const k = Object.keys(b), v = b[k[0]]; return `${k.length > 4 ? 'tutte' : k.map(x => STAT_BREVI[x]).join(' e ')} ${v > 0 ? '+' : '−'}${Math.abs(v)}`; };
/** Effetti aggiuntivi di una mossa usata con questa abilità e questo strumento. doppi: l'arcobaleno di due Patti, in doppio, raddoppia le probabilità.
 *  stato, vol, sue: ciò che subisce il bersaglio; mie: le statistiche di chi la usa. */
function effettiDi(id, { abil = '', strum = '', doppi = false, largo = false } = {}) {
  const m = Dex.moves.get(id), out = [], colpo = m.category !== 'Status', lancio = m.id === 'fling' && Dex.items.get(strum).fling;
  if (lancio?.status) out.push({ p: 100, t: EFFETTI[lancio.status], stato: [lancio.status] }); else if (lancio?.volatileStatus) out.push({ p: 100, t: EFFETTI[lancio.volatileStatus], vol: lancio.volatileStatus });
  if (!(abil === 'sheerforce' && m.secondaries)) {      // Forzabruta li toglie tutti
    out.push(...(EFFETTI_FISSI[m.id] || []).map(x => ({ ...x, sec: !!m.secondaries })));
    const mie = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, abil === 'contrary' ? -x : abil === 'simple' ? x * 2 : x]));
    for (const s of m.secondaries || []) {
      if (!s.chance) continue; const io = s.self?.boosts && mie(s.self.boosts);
      if (s.status) out.push({ p: s.chance, t: EFFETTI[s.status], stato: [s.status], sec: true }); else if (EFFETTI[s.volatileStatus]) out.push({ p: s.chance, t: EFFETTI[s.volatileStatus], vol: s.volatileStatus, sec: true });
      else if (s.boosts) out.push({ p: s.chance, t: testoStat(s.boosts), sue: s.boosts, sec: true }); else if (io) out.push({ p: s.chance, t: testoStat(io), mie: io, sec: true });
    }
    if (m.self?.chance && m.self.boosts) { const io = mie(m.self.boosts); out.push({ p: m.self.chance, t: testoStat(io), mie: io, sec: true }); }
  }
  const grazia = abil === 'serenegrace'; if (doppi) for (const x of out) if (x.sec && !(grazia && x.vol === 'flinch')) x.p *= 2;
  if (colpo && (['kingsrock', 'razorfang'].includes(strum) || abil === 'stench') && !out.some(x => x.vol === 'flinch')) out.push({ p: 10, t: EFFETTI.flinch, vol: 'flinch', sec: true });
  for (const x of out) if (x.sec) x.p = Math.min(100, x.p * (grazia ? 2 : 1));
  if (colpo && abil === 'toxicchain') out.push({ p: 30, t: EFFETTI.tox, stato: ['tox'] });
  if (colpo && abil === 'poisontouch' && m.flags.contact && !(strum === 'punchingglove' && m.flags.punch)) out.push({ p: 30, t: EFFETTI.psn, stato: ['psn'] });
  if (m.multihit || colpo && abil === 'parentalbond' && !largo && !m.ohko && !['noparentalbond', 'charge', 'futuremove'].some(f => m.flags[f])) for (const x of out) x.t += ' a colpo';      // ogni colpo ha la sua probabilità
  return out;
}
/** Le percentuali da scrivere. Un Pokémon ha un solo problema di stato alla volta: il secondo riesce solo se il primo è fallito, e due uguali si sommano. q: quanta parte dell'effetto può riuscire. */
function unisciEffetti(l, q = () => 1) {
  const out = new Map(); let libero = 1;
  for (const x of l) { let p = x.p * q(x); if (x.stato && !x.forse) { p *= libero; libero -= p / 100; } out.set(x.t, (out.get(x.t) || 0) + p); }
  return [...out].map(([t, p]) => [Math.round(p), t]);
}
/** Le percentuali scritte sulle schede: [percentuale, testo]. */
export const effettiMossa = (id, abil, strum) => unisciEffetti(effettiDi(id, { abil, strum }));
/** Quanta parte dell'effetto può riuscire adesso, da 0 a 1, contando solo ciò che si vede: tipi, stato, sostituto, meteo, campo, Salvaguardia, statistiche al limite.
 *  Abilità e strumento dell'avversario non contano, per non svelarli. */
function possibile(x, poke, foe, m) {
  const b = poke.battle, passa = poke.hasAbility('infiltrator');
  if (x.mie) return +Object.entries(x.mie).some(([k, v]) => v > 0 ? poke.boosts[k] < 6 : poke.boosts[k] > -6);
  if (!x.stato && !x.vol && !x.sue) return 1;
  if (foe.volatiles.substitute && !m.flags.bypasssub && !passa) return 0;
  const lato = foe.side.sideConditions, tipi = (foe.illusion || foe).getTypes(), { ability, item } = foe; foe.ability = foe.item = ''; const aTerra = foe.isGrounded(); foe.ability = ability; foe.item = item;
  const riparo = lato.safeguard && !passa || aTerra && b.field.isTerrain('mistyterrain');
  if (x.sue) return +(Object.entries(x.sue).some(([k, v]) => v < 0 ? foe.boosts[k] > -6 : foe.boosts[k] < 6) && !(lato.mist && !passa));
  if (x.vol === 'confusion') return +!(foe.volatiles.confusion || riparo);
  if (x.vol === 'flinch') return +!foe.volatiles.dynamax;
  if (x.vol === 'trapped') return +!tipi.includes('Ghost');
  if (x.vol) return 1;
  if (foe.status || riparo) return 0;
  return x.stato.filter(st => (['psn', 'tox'].includes(st) && poke.hasAbility('corrosion') || b.dex.getImmunity(st, tipi)) && !(st === 'frz' && ['sunnyday', 'desolateland'].includes(b.field.effectiveWeather())) && !(st === 'slp' && aTerra && b.field.isTerrain('electricterrain'))).length / x.stato.length;
}
/** Gli effetti di una mossa contro chi si ha davanti: [percentuale di adesso, testo]. Se colpisce più avversari vale quello su cui riesce meglio. */
export function effettiVeri(poke, id, nemici = vivi(poke.side.foe)) {
  const m = Dex.moves.get(id), foes = nemici.filter(f => f && !f.fainted);
  const l = effettiDi(id, { abil: poke.ignoringAbility() ? '' : poke.ability, strum: poke.ignoringItem() ? '' : poke.item, doppi: !!poke.side.sideConditions.waterpledge, largo: foes.length > 1 && ['allAdjacent', 'allAdjacentFoes'].includes(m.target) });
  const ognuno = foes.length ? foes.map(f => unisciEffetti(l, x => possibile(x, poke, f, m))) : [unisciEffetti(l)];
  return ognuno[0].map(([, t], k) => [Math.max(...ognuno.map(o => o[k][0])), t]);
}
export const testoEffetti = l => l.map(([c, t]) => `${c}% ${t}`);
/** Quello che serve sapere del proprio Pokémon per i pulsanti delle mosse: tipo, precisione ed effetti reali, e se colpisce gli Spettro. */
const datiMosse = (p, nemici) => ({ tipi: Object.fromEntries(p.moves.map(id => [id, tipoVero(p, id)])), prec: Object.fromEntries(p.moves.map(id => [id, nemici ? nemici.map(f => f && !f.fainted ? precisioneVera(p, id, f) : null) : precisioneVera(p, id)])), effetti: Object.fromEntries(p.moves.map(id => [id, effettiVeri(p, id)])), spettri: p.hasAbility(['scrappy', 'mindseye']) });
/** In doppio è un elenco, uno per posto, e ogni precisione è a sua volta un elenco: una per avversario. */
export const miei = side => inDoppio(side.battle) ? side.active.map(p => p && !p.fainted ? datiMosse(p, side.foe.active) : null) : side.active[0] && datiMosse(side.active[0]);
/** Quello che si vede dei Pokémon in campo di un lato. segreto: abilità e strumento restano nascosti. */
export function visti(side, segreto = false) {
  const l = side.active.map(p => { if (!p || p.fainted) return null; const q = p.illusion || p; return { types: q.getTypes(), ...(segreto ? {} : { ability: p.ability, item: p.item }), nome: q.name, specie: q.species.name, pct: Math.ceil(p.hp / p.maxhp * 100) }; });
  return inDoppio(side.battle) ? l : l[0];
}
const dannoFisso = m => !!(m.damage || m.damageCallback || m.ohko);      // conta solo l'immunità, non la debolezza
/** Efficacia di una mossa precisa. tipo: quello reale; spettri: Normale e Lotta colpiscono anche gli Spettro. */
export function efficaciaMossa(m, bersaglio, tipo = m.type, spettri = false) {
  let types = bersaglio.getTypes ? bersaglio.getTypes() : bersaglio.types;
  if (m.ohko === 'Ice' && types.includes('Ice')) return 0;
  if (spettri && (tipo === 'Normal' || tipo === 'Fighting')) types = types.filter(t => t !== 'Ghost');
  const visto = { types, ability: bersaglio.ability, item: bersaglio.item };
  if (dannoFisso(m)) return efficacia(tipo, { ...visto, ability: visto.ability === 'wonderguard' ? '' : visto.ability }) ? 1 : 0;
  let e = efficacia(tipo, visto);
  if (e && m.id === 'freezedry' && types.includes('Water')) e *= 2 / Math.pow(2, Dex.getEffectiveness(tipo, 'Water'));
  if (e && m.id === 'flyingpress') e *= Math.pow(2, Dex.getEffectiveness('Flying', types));
  return e;
}
/** Mosse che adesso fallirebbero di sicuro: il computer non le usa. */
function fallirebbe(p, foe, m) {
  const f = p.battle.field, lato = m.target === 'foeSide' ? foe.side : p.side, cond = m.sideCondition && lato.sideConditions[m.sideCondition];
  if (['fakeout', 'firstimpression'].includes(m.id)) return p.activeMoveActions > 0;
  if (m.id === 'dreameater') return foe.status !== 'slp' && foe.ability !== 'comatose';
  if (m.id === 'snore' || m.id === 'sleeptalk') return p.status !== 'slp' && p.ability !== 'comatose';
  if (m.id === 'burnup') return !p.hasType('Fire');
  if (m.id === 'doubleshock') return !p.hasType('Electric');
  if (m.id === 'steelroller') return !f.terrain;
  if (m.id === 'lastresort') return p.moveSlots.length < 2 || p.moveSlots.some(x => x.id !== m.id && !x.used);
  if (m.id === 'fling') return !p.item;
  if (m.id === 'auroraveil' && !f.isWeather(['hail', 'snowscape'])) return true;
  if (m.id === 'substitute') return p.hp <= p.maxhp / 4 || !!p.volatiles.substitute;
  if (cond) return !m.condition?.onSideRestart || cond.layers >= (m.id === 'toxicspikes' ? 2 : 3);
  if (m.weather && f.isWeather(m.weather) || m.terrain && f.isTerrain(m.terrain)) return true;
  if (m.category !== 'Status') return false;
  if (m.volatileStatus && !m.stallingMove && (m.target === 'self' ? p : foe).volatiles[m.volatileStatus]) return true;
  if (m.target !== 'normal') return false;
  if (m.flags.powder && (!Dex.getImmunity('powder', foe) || foe.ability === 'overcoat')) return true;
  return !!m.status && (!!foe.status || !Dex.getImmunity(m.status, foe) || m.id === 'thunderwave' && !Dex.getImmunity('Electric', foe));
}
export function valutaMossa(poke, nemico, id) {
  const m = Dex.moves.get(id);
  if (poke.isActive && fallirebbe(poke, nemico, m)) return 0;
  if (m.category === 'Status') {
    if (m.boosts && m.target === 'self') return Object.values(poke.boosts).some(b => b >= 2) ? 5 : 45;
    if (m.status) return nemico.status ? 0 : 55;
    if (m.heal || m.id === 'recover' || m.id === 'roost') return poke.hp / poke.maxhp < 0.5 ? 90 : 5;
    return 30;
  }
  let bp = m.basePower > 1 ? m.basePower : 60; if (m.multihit) bp *= Array.isArray(m.multihit) ? 3 : m.multihit;
  const tipo = tipoVero(poke, id), stab = poke.hasType(tipo) && !dannoFisso(m) ? 1.5 : 1;
  // statistiche memorizzate (senza eventi): chiamare getStat fuori dal turno manda in errore alcune abilità
  const st = (p, k) => p.storedStats[k] * (p.boosts[k] >= 0 ? (2 + p.boosts[k]) / 2 : 2 / (2 - p.boosts[k]));
  const att = m.category === 'Physical' ? st(poke, 'atk') / Math.max(1, st(nemico, 'def')) : st(poke, 'spa') / Math.max(1, st(nemico, 'spd'));
  return bp * stab * efficaciaMossa(m, nemico, tipo, poke.hasAbility(['scrappy', 'mindseye'])) * att * (m.accuracy === true ? 1 : m.accuracy / 100);
}
export function sceltaIA(battle) {
  const side = battle.p2, req = side.activeRequest;
  if (!req || req.wait) return null;
  if (inDoppio(battle)) return sceltaIADoppio(battle);
  const foe = battle.p1.active[0];
  if (req.forceSwitch) {
    const vivi = req.side.pokemon.map((p, i) => ({ p: side.pokemon[i], i })).filter(x => !x.p.fainted && !x.p.isActive);
    if (!vivi.length) return 'pass';
    vivi.sort((a, b) => punteggioIngresso(b.p, foe) - punteggioIngresso(a.p, foe));
    return 'switch ' + (vivi[0].i + 1);
  }
  const me = side.active[0], mosse = req.active[0].moves;
  if (!foe || foe.fainted || !me) return "default";      // nessun bersaglio valutabile: sceglie il motore
  // se non può fare danni, di solito cambia Pokémon
  if (!req.active[0].trapped && !req.active[0].maybeTrapped && Math.random() < .6) {
    const forza = (p, l) => Math.max(0, ...l.map(x => Dex.moves.get(x).category === 'Status' ? 0 : valutaMossa(p, foe, x)));
    if (forza(me, mosse.filter(m => !m.disabled && m.pp !== 0).map(m => m.id)) < 15) {
      const alt = side.pokemon.map((p, i) => ({ i, p })).filter(x => !x.p.fainted && !x.p.isActive).map(x => ({ i: x.i, v: forza(x.p, x.p.moves) })).sort((x, y) => y.v - x.v)[0];
      if (alt && alt.v > 40) return 'switch ' + (alt.i + 1);
    }
  }
  let migliore = 0, top = -1;
  mosse.forEach((mv, i) => { if (mv.disabled || mv.pp === 0) return; const v = valutaMossa(me, foe, mv.id) * (0.85 + Math.random() * 0.3); if (v > top) { top = v; migliore = i; } });
  if (top < 0) return 'default';
  if (req.active[0].canMegaEvo) return `move ${migliore + 1} mega`;
  const tera = req.active[0].canTerastallize && battle.p2.pokemon.filter(p => !p.fainted).length === 1 ? ' terastallize' : '';
  return `move ${migliore + 1}${tera}`;
}
// mosse che chiedono di scegliere un bersaglio. 1 e 2 sono i posti degli avversari, -1 e -2 i propri
const DA_MIRARE = ['normal', 'any', 'adjacentFoe', 'adjacentAlly', 'adjacentAllyOrSelf'];
/** Le scelte del computer in doppio. potenzia(a, i, usati): il potenziamento da usare con la mossa i, o ''. */
export function sceltaIADoppio(battle, potenzia) {
  const side = battle.p2, req = side.activeRequest, foes = vivi(battle.p1), presi = new Set(), usati = new Set(), mire = {};
  if (!req || req.wait) return null;
  const riserve = () => side.pokemon.map((p, i) => ({ p, i })).filter(x => !x.p.fainted && !x.p.isActive && !presi.has(x.i));
  const entra = x => { presi.add(x.i); return 'switch ' + (x.i + 1); };
  if (req.forceSwitch) {
    const voto = p => foes.reduce((t, f) => t + punteggioIngresso(p, f), 0);
    return req.forceSwitch.map(si => { const x = si && riserve().sort((a, b) => voto(b.p) - voto(a.p))[0]; return x ? entra(x) : 'pass'; }).join(', ');
  }
  potenzia ||= (a, i, u) => a.canMegaEvo && !u.has('mega') ? 'mega' : a.canTerastallize && !u.has('terastallize') && side.pokemonLeft === 1 ? 'terastallize' : '';
  return side.active.map((me, k) => {
    if (!me || me.fainted || me.volatiles.commanding) return 'pass';
    const a = req.active[k], amico = side.active[1 - k], conAmico = amico && !amico.fainted;
    if (!foes.length || !a.moves[0].target) return 'move 1';      // mossa già in corso
    const nemico = f => battle.p1.active.indexOf(f) + 1;
    // colpire in due lo stesso Pokémon quasi esausto spreca un attacco
    const su = (f, id) => valutaMossa(me, f, id) * (mire[nemico(f)] && f.hp < f.maxhp * .4 ? .6 : 1);
    const opz = a.moves.map((mv, i) => {
      if (mv.disabled || mv.pp === 0) return null;
      const m = Dex.moves.get(mv.id), l = foes.map(f => [su(f, mv.id), nemico(f)]).sort((x, y) => y[0] - x[0]), t = a.maxMoves && !a.canDynamax ? a.maxMoves.maxMoves[i].target : mv.target; let [v, loc] = l[0]; const mira = loc;
      if (t === 'adjacentAlly' || t === 'adjacentAllyOrSelf') { loc = t === 'adjacentAlly' ? k - 2 : -(k + 1); v = conAmico ? 20 : 0; }
      else if (m.category === 'Status' && m.flags.heal && DA_MIRARE.includes(t)) { loc = k - 2; v = conAmico && amico.hp < amico.maxhp / 2 ? 60 : 0; }
      else if (['allAdjacentFoes', 'allAdjacent'].includes(t) && m.category !== 'Status') { v = l.reduce((s, x) => s + x[0], 0) * (l.length > 1 || t === 'allAdjacent' && conAmico ? .75 : 1) - (t === 'allAdjacent' && conAmico ? valutaMossa(me, amico, mv.id) * .75 : 0); }
      return { i, v: v * (.85 + Math.random() * .3), loc: DA_MIRARE.includes(t) ? loc : 0, mira, attacca: m.category !== 'Status' };
    }).filter(Boolean).sort((x, y) => y.v - x.v);
    if (!opz.length) return 'move 1';
    const forte = Math.max(0, ...opz.filter(o => o.attacca).map(o => o.v));
    if (forte < 15 && !a.trapped && !a.maybeTrapped && Math.random() < .6) {
      const x = riserve().map(x => ({ ...x, v: Math.max(0, ...x.p.moves.flatMap(id => Dex.moves.get(id).category === 'Status' ? [] : foes.map(f => valutaMossa(x.p, f, id)))) })).sort((x, y) => y.v - x.v)[0];
      if (x && x.v > 40) return entra(x);
    }
    const o = opz[0], pot = potenzia(a, o.i, usati, o.attacca); if (pot) usati.add(pot);
    const loc = pot === 'zmove' || pot === 'dynamax' ? o.attacca ? o.mira : 0 : o.loc;
    if (o.attacca) mire[o.mira] = true;
    return `move ${o.i + 1}${loc ? ' ' + loc : ''}${pot ? ' ' + pot : ''}`;
  }).join(', ');
}
export function punteggioIngresso(p, foe) {
  if (!foe) return p.hp;
  let v = p.hp / p.maxhp;
  for (const t of foe.getTypes()) v -= efficacia(t, p) / 4;          // quanto subisce
  for (const t of p.getTypes()) v += efficacia(t, foe) / 3;          // quanto fa
  return v;
}

// ---------- schermata di lotta ----------
export const nomeDa = id => id.replace(/^p[12][a-z]?: /, '');
export const lato = id => id.startsWith('p1') ? 'mio' : 'nem';
/** Frasi pronte da mandare all'amico durante una lotta online: tra i due browser viaggia solo il numero. Le nuove vanno in fondo. */
export const REAZIONI = ['Bel colpo!', 'Che sfortuna!', 'Ben giocata!', 'Non ci credo!', 'Ci penso un attimo', 'Che bella sfida!'];
/** Nome del posto vuoto quando in doppio si ha un Pokémon solo. */
export const VUOTO = '-';
/** Dove premere sul campo per aprire la scheda di chi c'è: le stesse aree di Showdown, su una scena di 640x360. */
const AREE = [['suo 0', 390, 90, 100, 100], ['mio 0', 130, 200, 120, 160], ['suo 1', 290, 85, 100, 100], ['mio 1', 250, 200, 150, 160]];
const aree = info => AREE.map(([k, x, y, l, a]) => `<div class="tocca" data-info="campo ${k}" ${TOCCO} aria-label="Dettagli ${k.startsWith('mio') ? 'del tuo Pokémon' : 'del Pokémon avversario'}${info.doppio ? k.endsWith('0') ? ', primo posto' : ', secondo posto' : ''}" ${k.endsWith('1') && !info.doppio ? 'hidden' : ''} style="left:${x / 6.4}%;top:${y / 3.6}%;width:${l / 6.4}%;height:${a / 3.6}%"></div>`).join('');
/** Schermata di lotta: chi guarda è sempre p1. info: { ritratto, titolo, sotto, nome, selvatico, quanti, sfondo, intro, resa, musica, reagisci, amico (in cooperativa, chi lotta dalla stessa parte), schede (che cosa si sa in partenza dei Pokémon avversari: vedi schede.js) } */
export function apriLotta(info) {
  let rapida = localStorage.getItem(CHIAVE_RAPIDA) === '1';
  luce(info.sfondo); app.className = 'p-lotta';
  app.innerHTML = `
    <div class="sfida">${info.ritratto ? ritratto(info.ritratto) : ''}<div class="chi"><b>${esc(info.titolo)}</b><span class="mu">${esc(info.sotto)}</span></div>
      <div class="balls" id="contaNem"></div><button id="audio" class="lieve"></button><button id="rapida" class="lieve"></button></div>
    <div class="arena"><div class="campo"><div class="battle" id="campo"></div>${aree(info)}<div class="detto mio" hidden></div><div class="detto suo" hidden></div></div>
    <div class="log" id="log" role="log"></div></div>
    <div id="comandi"></div>${info.reagisci ? `<div class="frasi" role="group" aria-label="Frasi per ${esc(info.amico || info.nome)}">${REAZIONI.map((t, i) => `<button data-frase="${i}">${t}</button>`).join('')}</div>` : ''}`;
  const logEl = $('#log'), box = $('#comandi');
  const scrivi = (t, cls = '') => { const p = document.createElement('p'); p.innerHTML = t; if (cls) p.className = cls; logEl.append(p); logEl.scrollTop = logEl.scrollHeight; };
  scrivi(info.intro); if (suggerimento()) scrivi(suggerimento(), 't');
  let koNem = 0;
  const contaNemici = () => { $('#contaNem').innerHTML = info.selvatico ? '' : [...Array(info.quanti)].map((_, i) => `<span class="${i < info.quanti - koNem ? '' : 'ko'}">${BALL}</span>`).join(''); };
  contaNemici();
  const nem = s => (lato(s) === 'nem' ? (info.selvatico ? 'Il ' : 'Il nemico ') : '') + esc(nomeDa(s));
  const nemm = s => nem(s).replace(/^Il /, 'il ');
  const di = s => lato(s) === 'nem' ? 'del' + nem(s).slice(2) : 'di ' + esc(nomeDa(s));
  // testo italiano di una riga del registro di Showdown
  function testoDi(r) {
    const a = r.split('|'), k = a[1];
    if (k === 'switch' || k === 'drag') return lato(a[2]) === 'mio' ? `Vai, ${esc(nomeDa(a[2]))}!` : info.selvatico ? '' : `${esc(info.nome)} manda in campo ${esc(nomeDa(a[2]))}!`;
    if (k === 'move') return `${nem(a[2])} usa <b>${esc(nMossa(a[3]))}</b>!`;
    if (k === '-message') return esc(a[2]);      // reliquie
    if (a.includes('[silent]')) return '';      // cambi di PS del Dynamax: li mostra già la barra
    if (k === '-damage' || k === '-heal') {
      const da = (a[4] || '').replace('[from] ', '').replace(/^(item|ability|move): /, '');
      return da ? k === '-damage' ? `${nem(a[2])} è colpito da ${esc(traduci(da))}.` : `${nem(a[2])} recupera PS (${esc(traduci(da))}).` : '';
    }
    if (k === '-supereffective') return 'È superefficace!';
    if (k === '-resisted') return 'Non è molto efficace…';
    if (k === '-immune') return `Non ha effetto su ${nemm(a[2])}…`;
    if (k === '-crit') return 'Brutto colpo!';
    if (k === '-miss') return `${nem(a[3] || a[2])} evita l'attacco!`;
    if (k === '-fail') return 'Ma non ha effetto!';
    if (k === 'faint') return `${nem(a[2])} è esausto!`;
    if (k === '-status') return `${nem(a[2])} ${STATI[a[3]] ? STATI[a[3]][2] : 'è ' + esc(a[3])}!`;
    if (k === '-curestatus') return `${nem(a[2])} è guarito.`;
    if (k === '-boost' || k === '-unboost') return +a[4] ? `${STAT[a[3]] || esc(a[3])} ${di(a[2])} ${k === '-boost' ? 'aumenta' : 'diminuisce'}${+a[4] > 1 ? ' molto' : ''}!` : '';
    if (k === 'cant') return `${nem(a[2])} non riesce a muoversi${a[3] === 'slp' ? ': dorme' : a[3] === 'par' ? ': è paralizzato' : a[3] === 'frz' ? ': è congelato' : ''}!`;
    if (k === '-mega') return `${nem(a[2])} si megaevolve!`;
    if (k === '-zpower') return `${nem(a[2])} sprigiona il Potere Z!`;
    if (k === '-start' && a[3] === 'Dynamax') return `${nem(a[2])} si dynamaxizza!`;
    if (k === '-end' && a[3] === 'Dynamax') return `${nem(a[2])} torna alla sua forma normale.`;
    if (k === '-terastallize') return `${nem(a[2])} si teracristallizza: tipo ${(TIPI[a[3]] || [a[3]])[0]}!`;
    if (k === '-weather' && !r.includes('[upkeep]')) return { RainDance: 'Inizia a piovere.', SunnyDay: 'Il sole picchia forte.', Sandstorm: 'Si alza una tempesta di sabbia.', Snowscape: 'Inizia a nevicare.', none: 'Il tempo torna sereno.' }[a[2]] || '';
    if (k === '-ability' && a[3]) return `Abilità ${esc(nAbil(a[3]))} ${di(a[2])}.`;
    if (k === '-enditem' && !r.includes('[eat]')) return `${nem(a[2])} consuma ${esc(nStrum(a[3]))}.`;
    if (k === '-start' && a[3] === 'confusion') return `${nem(a[2])} diventa confuso!`;
    if (k === '-end' && a[3] === 'confusion') return `${nem(a[2])} non è più confuso.`;
    if (k === '-activate' && a[3] === 'confusion') return `${nem(a[2])} è confuso!`;
    if (k === '-activate' && a[3] === 'trapped') return `${nem(a[2])} non può più fuggire!`;
    if (k === '-activate' && a[2] && a[3]) return `${esc(traduci(a[3].replace(/^(move|ability|item): /, '')))} (${nemm(a[2])}).`;
    return '';
  }
  function alTesto(r) {
    const a = r.split('|');
    if (a[1] === 'faint' && lato(a[2]) === 'nem') { koNem++; contaNemici(); }
    if (a[1] === 'turn') scrivi(`Turno ${+a[2]}`, 't');
    const t = testoDi(r); if (t) scrivi(t);
    return t;
  }
  const campo = VELOCE ? { mostra: async righe => righe.forEach(alTesto), chiudi() {}, velocita() {} } : creaCampo({ cornice: $('#campo'), sfondo: info.sfondo, nome: traduci, tipi: TIPI, alTesto, veloce: rapida });
  // schede dei Pokémon: i propri dalla richiesta di Showdown, tutto il resto da ciò che la scena ha già mostrato
  let richiesta = null, fresca = false;
  ascoltaSchede(chiave => {
    const inScena = p => miei.some(x => x !== p && x.ident === p.ident) ? null : vista?.findCorrespondingPokemon(p) || { moveTrack: [] };      // con due compagni uguali non si sa a chi si riferiscono i PP usati
    const [dove, di, n] = chiave.split(' '), vista = campo.vista, miei = richiesta?.side.pokemon.map(daRichiesta), dati = { vista, info: info.schede || {}, fresca, miei };
    if (dove === 'squadra') {
      const p = miei?.[di]; if (!p) return '';
      const vivo = vista && p.active ? vista.nearSide.active[di] : null; p.scena = inScena(p);
      return scheda({ ...dati, p, vivo });
    }
    const vivo = vista?.[di === 'mio' ? 'nearSide' : 'farSide'].active[n]; if (!vivo || vivo.name === VUOTO) return '';
    if (di !== 'mio') return scheda({ ...dati, vivo });
    // mentre il turno si svolge la richiesta è ancora quella di prima: il Pokémon si cerca per nome, perché può essere cambiato
    const uguali = miei?.filter(x => x.ident === vivo.ident) || [], p = fresca ? miei[n] : uguali.find(x => x.maxhp === vivo.maxhp) || uguali[0];
    if (!p) return '';
    p.scena = inScena(p); return scheda({ ...dati, p, vivo, info: { ...dati.info, pp: fresca ? richiesta.active?.[n]?.moves : null } });
  });
  /** Mostra una frase sul campo e nel registro: mia, oppure dell'altro giocatore. */
  const reazione = (n, mia) => {
    const t = REAZIONI[n], e = $(mia ? '.detto.mio' : '.detto.suo'); if (!t || !e) return;
    e.classList.toggle('amico', !!info.amico); e.textContent = info.amico && !mia ? `${info.amico}: ${t}` : t; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => { e.hidden = true; }, 3200);
    scrivi(`${mia ? 'Tu' : esc(info.amico || info.nome)}: ${t}`, 'frase');
  };
  const frasi = [...app.querySelectorAll('[data-frase]')];
  frasi.forEach(b => b.addEventListener('click', () => { info.reagisci(+b.dataset.frase); reazione(+b.dataset.frase, true); frasi.forEach(x => { x.disabled = true; }); setTimeout(() => frasi.forEach(x => { x.disabled = false; }), 3000); }));
  const scriviRapida = () => { $('#rapida').textContent = rapida ? '2x' : '1x'; $('#rapida').title = 'Velocità delle animazioni'; $('#rapida').setAttribute('aria-label', 'Animazioni veloci'); $('#rapida').setAttribute('aria-pressed', rapida); };
  scriviRapida();
  const scriviAudio = () => { const b = $('#audio'); b.innerHTML = altoparlante(suoni.attivi); b.setAttribute('aria-label', 'Suoni'); b.setAttribute('aria-pressed', suoni.attivi); };
  scriviAudio(); $('#audio').addEventListener('click', () => { regola({ attivi: !suoni.attivi }); scriviAudio(); });
  if (!VELOCE) musica(info.musica || 'allenatore');
  $('#rapida').addEventListener('click', () => { rapida = !rapida; localStorage.setItem(CHIAVE_RAPIDA, rapida ? '1' : '0'); campo.velocita(rapida); scriviRapida(); });

  /** Chiede la mossa al giocatore. req è la richiesta di Showdown; per i suggerimenti nemico = { types, ability, item } e mio = miei(...). mie: in cooperativa, quali Pokémon della squadra comanda chi sceglie. */
  const chiedi = async (req, nemico, mio, mie) => {
    richiesta = req; fresca = true;
    const n = (req.forceSwitch || req.active).length;
    if (n === 1) return chiediUno(req, nemico, mio);
    // in doppio si sceglie un Pokémon alla volta; chi è esausto passa
    const fatte = [], miei = req.side.pokemon, ko = p => !p || p.condition.endsWith('fnt');
    const passa = k => req.forceSwitch ? !req.forceSwitch[k] || mie && !mie[k] || !miei.some((p, i) => !ko(p) && !p.active && (!mie || mie[i]) && !fatte.includes('switch ' + (i + 1))) : ko(miei[k]) || miei[k].commanding || mie && !mie[k];
    for (let k = 0; k < n;) {
      if (passa(k)) { fatte[k++] = 'pass'; continue; }
      const prima = fatte.findLastIndex(x => x !== 'pass'), v = await chiediUno(req, nemico, mio?.[k], { k, fatte, mie, indietro: prima >= 0 });
      if (v === 'resa') return v;
      if (v === 'tutti') return 'move 1, move 1';
      if (v === 'indietro') { k = prima; fatte.length = k; } else fatte[k++] = v;
    }
    return fatte.join(', ');
  };
  /** doppio: { k: posto di chi sceglie, fatte: scelte già fatte in questo turno, indietro: si può tornare alla scelta prima }. */
  const chiediUno = (req, nemico, mio, doppio) => new Promise(ok => {
    const k = doppio?.k || 0, usato = x => !!doppio?.fatte.some(f => f.endsWith(' ' + x));
    const scegli = v => { chiudiScheda(); box.innerHTML = ''; ok(v); };
    const squadra = req.side.pokemon.map((p, i) => {
      const [ps, max] = p.condition.split(' ')[0].split('/').map(Number), ko = p.condition.endsWith('fnt'), det = p.details.split(', '), lv = det.find(x => /^L\d/.test(x));
      return { i, ko, mio: !doppio?.mie || doppio.mie[i], finto: p.ident.endsWith(': ' + VUOTO), entra: usato('switch ' + (i + 1)) || !!doppio?.fatte.includes('switch ' + (i + 1)), attivo: p.active, nome: nomeDa(p.ident), specie: det[0], pct: ko ? 0 : Math.round(ps / max * 100), lv: lv ? lv.slice(1) : 100 };
    });
    const elenco = forzato => `<div class="squadra">${squadra.filter(p => !p.finto && p.mio).map(p => `<div class="posto" data-info="squadra ${p.i}"><button data-sw="${p.i + 1}" ${p.ko || p.attivo || p.entra ? 'disabled' : ''}>${iconaPoke(p.specie)}<span class="chi"><b>${esc(p.nome)}</b><small>${p.attivo ? 'In campo' : p.entra ? 'Sta entrando' : p.ko ? 'KO' : 'Lv ' + p.lv + ' · ' + p.pct + '%'}</small>${barraPS(p.pct / 100)}</span><span class="tt">${Dex.species.get(p.specie).types.map(tipoIco).join('')}</span></button></div>`).join('')}</div>${suggerimento() ? `<p class="mu">${suggerimento()}</p>` : ''}${forzato ? '' : '<div class="piede"><button id="annulla">Indietro</button></div>'}`;
    const collega = () => box.querySelectorAll('[data-sw]').forEach(b => b.addEventListener('click', () => scegli('switch ' + b.dataset.sw)));
    const torna = doppio?.indietro ? '<button id="indietro">Indietro</button>' : '', ascoltaTorna = () => $('#indietro')?.addEventListener('click', () => scegli('indietro'));
    if (req.forceSwitch) { box.innerHTML = '<h2>Chi mandi in campo?</h2>' + elenco(true) + (torna && `<div class="piede">${torna}</div>`); ascoltaTorna(); return collega(); }
    const a = req.active[k], trap = a.trapped || a.maybeTrapped;
    // potenziamenti disponibili in questo turno: se ne può usare uno alla volta
    const POT = [['mega', a.canMegaEvo, 'Megaevoluzione'], ['zmove', a.canZMove, 'Mossa Z'], ['dynamax', a.canDynamax, 'Dynamax'], ['terastallize', a.canTerastallize, `Teracristal (${(TIPI[a.canTerastallize] || [a.canTerastallize])[0]})`]].filter(x => x[1] && !usato(x[0]));
    let pot = '';
    // precisione di adesso, colorata se è diversa da quella normale; le mosse su di sé non ce l'hanno
    const prec = (id, potenziata, posto) => {
      const base = Dex.moves.get(id).accuracy, sue = mio?.prec?.[id], l = Array.isArray(sue) ? (posto === undefined ? sue : [sue[posto]]).filter(x => x !== null) : [sue ?? base], ora = potenziata || !l.length ? potenziata ? true : base : l[0];
      if (!potenziata && new Set(l).size > 1) return `<span>Prec ${l.map(x => x === true ? '—' : x).join(' / ')}</span>`;
      if (ora === true) return Dex.moves.get(id).category === 'Status' && base === true ? '' : '<span>Prec —</span>';
      return `<span${ora < base ? ' class="meno"' : ora > base ? ' class="piu"' : ''}>Prec ${ora}</span>`;
    };
    const nemici = doppio ? nemico || [] : [nemico], compagno = doppio && squadra[1 - k], conCompagno = compagno && !compagno.ko && !doppio.fatte[1 - k]?.startsWith('switch');
    // etichetta dell'efficacia: in doppio, se cambia da un avversario all'altro, si dice su chi è superefficace
    const etichetta = (mv, tipo) => {
      const l = nemici.filter(Boolean).map(f => [efficaciaTesto(mv, f, tipo, mio?.spettri), f.nome]), t = l[0]?.[0]; if (!t || l.every(x => x[0] === t)) return t && t !== 'normale' ? [t, t] : null;
      const su = l.find(x => x[0] === 'superefficace'); return su ? ['superefficace su ' + esc(su[1]), su[0]] : null;
    };
    const badge = e => e ? `<em class="${e[1] === 'superefficace' ? 'su' : 'giu'}">${e[0]}</em>` : '';
    const AMPIEZZA = { allAdjacentFoes: 'Colpisce entrambi', allAdjacent: 'Colpisce tutti, anche il compagno' };
    /** Le caselle fra cui scegliere il bersaglio; vuoto se non serve sceglierlo. */
    const bersagli = (t, stato) => {
      if (!doppio || !DA_MIRARE.includes(t)) return [];
      const nem = nemici.map((f, i) => f && { loc: i + 1, ...f }).filter(Boolean), io = squadra[k], am = conCompagno ? [{ loc: k - 2, nome: compagno.nome, specie: compagno.specie, pct: compagno.pct, mio: info.amico ? 'Di ' + esc(info.amico) : 'Il tuo compagno' }] : [];
      if (t === 'adjacentAlly') return am.length ? am : [{ loc: k - 2 }];
      if (t === 'adjacentAllyOrSelf') return [{ loc: -(k + 1), nome: io.nome, specie: io.specie, pct: io.pct, mio: 'Se stesso' }, ...am];
      nem.reverse();      // nell'ordine in cui si vedono sul campo, da sinistra a destra
      return t === 'adjacentFoe' || !stato && nem.length === 1 ? nem : [...nem, ...am];
    };
    const mira = (i, l, mv, tipo) => {
      const m = a.moves[i], pronta = loc => scegli(`move ${i + 1}${loc ? ' ' + loc : ''}${pot ? ' ' + pot : ''}`);
      if (l.length < 2) return pronta(l[0]?.loc);
      box.innerHTML = `<h2>Su chi usa ${esc(nMossa(mv.id || m.id))}?</h2><div class="squadra bersagli">${l.map(b => `<button data-loc="${b.loc}" data-info="campo ${b.loc > 0 ? 'suo ' + (b.loc - 1) : 'mio ' + (-b.loc - 1)}">${iconaPoke(b.specie)}<span class="chi"><b>${esc(b.nome)}</b><small>${b.mio || 'Avversario'} · ${b.pct}%${b.mio ? '' : ' · ' + (prec(m.id, pot === 'zmove' || !!a.maxMoves && (pot === 'dynamax' || !a.canDynamax), b.loc - 1) || 'Sicura')}</small>${barraPS(b.pct / 100)}</span>${b.mio ? '' : badge((e => e && e !== 'normale' && [e, e])(efficaciaTesto(mv, nemici[b.loc - 1], tipo, mio?.spettri)))}</button>`).join('')}</div><div class="piede"><button id="annulla">Indietro</button></div>`;
      box.querySelectorAll('[data-loc]').forEach(b => b.addEventListener('click', () => pronta(+b.dataset.loc))); $('#annulla').addEventListener('click', menu);
    };
    const soloMetronomo = doppio && k === 0 && !compagno?.ko && req.active.every(x => x.moves.length === 1 && x.moves[0].id === 'metronome');
    const menu = () => {
      const mire = [];
      const max = a.maxMoves && (pot === 'dynamax' || !a.canDynamax) ? a.maxMoves.maxMoves : null;
      box.innerHTML = `${doppio ? `<h2 class="turno-di">${iconaPoke(squadra[k].specie)}Che cosa fa ${esc(squadra[k].nome)}?</h2>` : ''}<div class="mosse">${a.moves.map((m, i) => {
        const base = Dex.moves.get(m.id), z = pot === 'zmove' ? a.canZMove[i] : null; let mv = base, nome = nMossa(m.id), forza = base.basePower > 1 ? base.basePower : 0, tipo = pot === 'terastallize' && ['terablast', 'revelationdance'].includes(m.id) ? a.canTerastallize : mio?.tipi[m.id] || base.type; const suoTipo = tipo;
        if (z) { nome = z.move.startsWith('Z-') ? 'Z ' + nome : nMossa(z.move); if (base.category !== 'Status') forza = Dex.moves.get(z.move).basePower > 1 ? Dex.moves.get(z.move).basePower : base.zMove?.basePower || forza; }
        if (max?.[i]) { mv = Dex.moves.get(max[i].move); nome = nMossa(mv.id); if (base.category !== 'Status') { forza = base.maxMove?.basePower || forza; tipo = mv.type; } }
        const col = (TIPI[tipo] || ['', '#777'])[1], vera = z || max?.[i] ? { ...mv, category: base.category, damage: 0, damageCallback: 0, ohko: 0, id: '' } : base, ef = etichetta(vera, z ? suoTipo : tipo), bers = z ? z.target : max?.[i] ? max[i].target : m.target, no = m.disabled || m.pp === 0 || pot === 'zmove' && !z || max?.[i]?.disabled;
        if (m.id === 'recharge') { mire[i] = [[], base, 'Normal']; return `<button data-mv="${i + 1}" style="--t:#777"><span class="chi"><b>Si ricarica</b><small class="dati"><span>Salta questo turno</span></small></span></button>`; }
        mire[i] = [bersagli(bers, base.category === 'Status'), vera, z ? suoTipo : tipo];
        return `<button data-mv="${i + 1}" style="--t:${col}" ${no ? 'disabled' : ''} title="${esc((TIPI[tipo] || [tipo])[0] + '. ' + dMossa(mv.id))}">${tipoIco(tipo)}<span class="chi"><b>${esc(nome)}</b><small class="dati"><span>${base.category === 'Status' ? 'Stato' : (base.category === 'Physical' ? 'Fisico ' : 'Speciale ') + (forza || 'variabile')}</span>${prec(m.id, z || max?.[i])}<span>PP ${m.pp ?? '-'}/${m.maxpp ?? '-'}</span>${doppio && AMPIEZZA[bers] && base.category !== 'Status' ? `<span>${AMPIEZZA[bers]}</span>` : ''}</small>${z || max?.[i] ? '' : testoEffetti(mio?.effetti?.[m.id] || effettiMossa(m.id)).map(t => `<small class="eff${t.startsWith('0%') ? ' nullo' : ''}">${t}</small>`).join('')}</span>${badge(ef)}</button>`; }).join('')}</div>
        <div class="riga azioni">
          ${soloMetronomo ? '<button id="tutti" class="pri">Metronomo con tutti e due</button>' : ''}
          <button id="cambia" ${trap || !squadra.some(p => !p.ko && !p.attivo && !p.entra && p.mio) ? 'disabled' : ''}>Cambia<span class="in-piedi"> Pokémon</span></button>
          ${POT.map(([id, , n]) => `<button data-pot="${id}" aria-pressed="${pot === id}" class="${pot === id ? 'pri' : ''}">${n}</button>`).join('')}
          ${torna}${info.resa ? '<button id="resa">Arrenditi</button>' : ''}
        </div>`;
      box.querySelectorAll('[data-pot]').forEach(b => b.addEventListener('click', () => { pot = pot === b.dataset.pot ? '' : b.dataset.pot; menu(); }));
      box.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => mira(b.dataset.mv - 1, ...mire[b.dataset.mv - 1]))); ascoltaTorna(); $('#tutti')?.addEventListener('click', () => scegli('tutti'));
      $('#cambia').addEventListener('click', () => { box.innerHTML = '<h2>Cambia con</h2>' + elenco(false); collega(); $('#annulla').addEventListener('click', menu); });
      $('#resa')?.addEventListener('click', () => { if (confirm(info.amico ? `Vuoi arrenderti? Tu e ${info.amico} perdete questa lotta.` : 'Vuoi arrenderti? Perdi questa lotta.')) scegli('resa'); });
    };
    menu();
  });
  return { scrivi, reazione, mostra: (righe, subito) => { window.diario = [...(window.diario || []), ...righe.filter(r => r.length > 1)].slice(-25); fresca = false; chiudiScheda(); return campo.mostra(righe, subito); }, chiudi: () => { zitto(); ascoltaSchede(null); campo.chiudi(); }, chiedi, attesa: t => { box.innerHTML = t ? `<p class="mu">${t}</p>` : ''; } };
}
// righe nuove del registro viste da un lato: PS esatti per i propri Pokémon, percentuali per gli altri
export function righeDa(log, da, chi = 'p1') {
  const righe = [];
  for (let i = da; i < log.length; i++) {
    const r = log[i];
    if (r.startsWith('|split|')) { righe.push(log[i + (r === '|split|' + chi ? 1 : 2)]); i += 2; }
    else if (r && !r.startsWith('|raw|')) righe.push(r);
  }
  return chi === 'p1' ? righe : righe.map(scambiaLati);
}
/** Chi ha messo KO e quanti danni ha fatto (in percentuale dei PS), per ogni Pokémon delle due squadre: [{ nome: { ko, danni } }, ...]. */
export function bilancio(log) {
  const conti = [{}, {}], attivo = {}, ps = {}, colpito = {}, prima = {}; let mossa = null;
  const voce = (l, n) => conti[l][n] ||= { ko: 0, danni: 0 }, ident = x => [+x[1] - 1, nomeDa(x)], parte = c => { const [a, b] = c.split(' ')[0].split('/').map(Number); return b ? a / b : 0; };
  let doppio = false; const di = a => a.map(x => /^\[of\] (p[12][a-z]?: .*)/.exec(x)?.[1]).find(Boolean), solo = l => doppio ? null : attivo[`p${l + 1}a`];
  for (let i = 0; i < log.length; i++) {
    if (log[i] === '|gametype|doubles') doppio = true;
    let r = log[i]; if (r.startsWith('|split|')) { r = log[i + 1]; i += 2; }
    const a = r.split('|'), k = a[1]; if (!/^p[12][a-z]?: /.test(a[2] || '')) continue;
    const [l, n] = ident(a[2]), chi = l + n, posto = a[2].slice(0, 3).replace(':', 'a');
    if (k === 'switch' || k === 'drag') { attivo[posto] = n; ps[chi] = parte(a[4]); prima[posto] = { ...voce(l, n) }; }
    else if (k === 'replace') {      // finisce un'Illusione: ciò che ha fatto da travestito passa a chi c'era davvero
      const finto = attivo[posto], v = voce(l, n), f = voce(l, finto); for (const x of ['ko', 'danni']) { v[x] += f[x] - prima[posto][x]; f[x] = prima[posto][x]; }
      attivo[posto] = n; ps[chi] = ps[l + finto]; if (colpito[l + finto]) colpito[chi] = colpito[l + finto]; if (mossa?.[0] === l && mossa[1] === finto) mossa = [l, n];
    }
    else if (k === 'move') mossa = [l, n];
    else if (k === '-heal') ps[chi] = parte(a[3]);
    else if (k === '-damage') {
      const tolti = Math.max(0, (ps[chi] ?? 1) - parte(a[3])), da = a.find(x => x.startsWith('[from]')) || ''; ps[chi] = parte(a[3]);
      const autore = !da ? mossa && mossa[0] !== l ? mossa[1] : null : /recoil|Life Orb|Struggle|Steel Beam|Mind Blown|Jump Kick|Axe Kick/i.test(da) ? null : di(a) && ident(di(a))[0] !== l ? ident(di(a))[1] : solo(1 - l) || colpito[chi];
      if (autore) { voce(1 - l, autore).danni += tolti * 100; colpito[chi] = autore; }
    } else if (k === 'faint') { const autore = colpito[chi] || solo(1 - l); if (autore) voce(1 - l, autore).ko++; }
  }
  return conti;
}
export const scambiaLati = r => r.replace(/(^|[|\s])p([12])(?=[ab]?:|\||$)/g, (_, a, n) => a + 'p' + (3 - n));
/** Porta avanti una lotta fino alla fine. avversario(): scelta di p2 (IA o giocatore in rete). dopo(da): avvisa che ci sono righe nuove.
 *  scelgo(): scelta di p1, se non la fa solo chi guarda (cooperativa: allora p2 è il computer).
 *  registro: elenco delle scelte già fatte, [lato, scelta]; se non è vuoto la lotta riprende da lì, e si allunga a ogni scelta nuova (salva() la conserva). */
export async function conduci(battle, campo, avversario, { nemico = () => visti(battle.p2), dopo, scelgo, annullata = () => false, registro = [], salva = () => {} } = {}) {
  let letto = 0, subito = registro.length > 0;
  const gioca = (chi, v) => { if (v === 'resa') battle.lose(chi); else if (!battle.choose(chi, v)) return false; return true; };
  for (const [chi, v] of registro) gioca(chi, v);
  const scegli = (chi, v) => { const ok = !!v && gioca(chi, v); if (ok) { registro.push([chi, v]); salva(); } return ok; };
  while (true) {
    const da = letto; letto = battle.log.length;
    dopo?.(da);
    await campo.mostra(righeDa(battle.log, da), subito); subito = false;
    if (battle.ended) return;
    // se il registro cresce il turno si è svolto: prima di chiedere altro va mostrato
    const serve = s => !battle.ended && battle.log.length === letto && s.activeRequest && !s.activeRequest.wait && !s.isChoiceDone();
    const io = async () => {
      for (let i = 0; serve(battle.p1); i++) {
        const v = await (scelgo ? scelgo(i > 0) : campo.chiedi(battle.p1.activeRequest, nemico(), miei(battle.p1)));
        if (battle.ended) return;
        if (!scegli('p1', v)) toast('Scelta non valida');
        else if (!scelgo && serve(battle.p2)) campo.attesa(dopo ? 'In attesa dell\'avversario…' : '');
      }
    };
    const altro = async () => {
      for (let i = 0; serve(battle.p2) && i < 20; i++) {
        const v = await avversario(i);
        if (battle.ended) return;
        if (!scegli('p2', v) && i > 2 && (!dopo || scelgo)) scegli('p2', 'default');
      }
    };
    if (!dopo) { await altro(); await io(); continue; }
    // in rete: le due scelte arrivano in qualsiasi ordine; una resa o un collegamento perso interrompono l'attesa
    let timer;
    await Promise.race([Promise.all([io(), altro()]), new Promise(f => { timer = setInterval(() => (battle.ended || annullata()) && f(), 200); })]);
    clearInterval(timer); campo.attesa('');
    if (annullata()) return;
  }
}
export function traduci(s) { return { psn: 'veleno', tox: 'veleno', brn: 'scottatura', Sandstorm: 'tempesta di sabbia', confusion: 'confusione', 'Stealth Rock': 'Levitoroccia', Spikes: 'Punte', 'Life Orb': 'Assorbisfera', Leftovers: 'Avanzi', 'Rocky Helmet': 'Bitorzolelmo', Recoil: 'contraccolpo', recoil: 'contraccolpo', drain: 'assorbimento' }[s] || (TXT_IT.Items[toID(s)] || TXT_IT.Abilities[toID(s)] || TXT_IT.Moves[toID(s)])?.name || s; }
export function efficaciaTesto(mv, bersaglio, tipo, spettri) {
  if (!bersaglio || mv.category === 'Status') return '';
  const e = efficaciaMossa(mv, bersaglio, tipo, spettri);
  return e === 0 ? 'nessun effetto' : e > 1 ? 'superefficace' : e < 1 ? 'poco efficace' : 'normale';
}
