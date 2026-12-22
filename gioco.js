// Scalata — roguelite di lotte Pokémon. Le lotte usano il motore di Pokémon Showdown (engine/showdown.js).
// Struttura: 8 mappe a rami (ognuna chiusa da un Custode che dà una medaglia) e la Vetta finale.
import { Battle, Dex, Teams, toID } from './engine/showdown.js';
import { MISURE, ICONE } from './engine/sprite.js';
import { creaCampo } from './campo.js';

const FORMATO = 'gen9roguelitesingles';
const N_MAPPE = 9;                          // 8 Custodi + la Vetta
const STRATI = [3, 4, 3, 4, 3, 2];          // larghezza degli strati di una mappa, poi il Custode
const STRATI_VETTA = [3, 4, 3];             // poi i 4 del Consiglio e il Campione, uno dopo l'altro
const CHIAVE_RAPIDA = 'scalata-rapida', CHIAVE_RUN = 'scalata2-run', CHIAVE_META = 'scalata-meta';
const gen = Teams.getGenerator('gen9randombattle');
const $ = s => document.querySelector(s);
const app = $('#app');
// ---------- dati e utilità ----------
const TIPI = { Normal: ['Normale', '#9a9a74'], Fire: ['Fuoco', '#e5743a'], Water: ['Acqua', '#4f86e0'], Electric: ['Elettro', '#e0b020'], Grass: ['Erba', '#5fae49'], Ice: ['Ghiaccio', '#5cc6c6'], Fighting: ['Lotta', '#b0342c'], Poison: ['Veleno', '#9447a0'], Ground: ['Terra', '#c9a24f'], Flying: ['Volante', '#8f84e0'], Psychic: ['Psico', '#e9507c'], Bug: ['Coleottero', '#99aa22'], Rock: ['Roccia', '#ad9638'], Ghost: ['Spettro', '#6a5592'], Dragon: ['Drago', '#6638f0'], Dark: ['Buio', '#6d5848'], Steel: ['Acciaio', '#9a9ab8'], Fairy: ['Folletto', '#e48ec8'], Stellar: ['Astrale', '#44a8b8'] };
const STATI = { brn: ['SCT', '#e5743a', 'è stato scottato'], par: ['PAR', '#d0a810', 'è paralizzato'], psn: ['VEL', '#9447a0', 'è stato avvelenato'], tox: ['VEL', '#7a2c86', 'è stato gravemente avvelenato'], slp: ['SON', '#7f8aa0', 'si è addormentato'], frz: ['CON', '#5cc6c6', 'è stato congelato'] };
const STAT = { atk: 'Attacco', def: 'Difesa', spa: 'Attacco Speciale', spd: 'Difesa Speciale', spe: 'Velocità', accuracy: 'Precisione', evasion: 'Elusione' };
// strumenti divisi per forza: quelli forti compaiono solo più in alto nella torre
const STRUMENTI_BASE = ['Sitrus Berry', 'Lum Berry', 'Quick Claw', 'Shell Bell', 'Muscle Band', 'Wise Glasses', 'Scope Lens', 'Rocky Helmet', 'Heavy-Duty Boots', 'Leftovers'];
const STRUMENTI_FORTI = ['Life Orb', 'Choice Scarf', 'Choice Band', 'Choice Specs', 'Focus Sash', 'Assault Vest', 'Expert Belt', 'Weakness Policy'];
const STRUMENTI = STRUMENTI_BASE.concat(STRUMENTI_FORTI);
const STRUMENTI_TIPO = { Normal: 'Silk Scarf', Fire: 'Charcoal', Water: 'Mystic Water', Electric: 'Magnet', Grass: 'Miracle Seed', Ice: 'Never-Melt Ice', Fighting: 'Black Belt', Poison: 'Poison Barb', Ground: 'Soft Sand', Flying: 'Sharp Beak', Psychic: 'Twisted Spoon', Bug: 'Silver Powder', Rock: 'Hard Stone', Ghost: 'Spell Tag', Dragon: 'Dragon Fang', Dark: 'Black Glasses', Steel: 'Metal Coat', Fairy: 'Fairy Feather' };
// mosse di stato che vale la pena insegnare
const STATO_UTILI = ['swordsdance', 'nastyplot', 'calmmind', 'dragondance', 'bulkup', 'quiverdance', 'shellsmash', 'irondefense', 'agility', 'coil', 'curse', 'recover', 'roost', 'slackoff', 'softboiled', 'moonlight', 'synthesis', 'morningsun', 'shoreup', 'wish', 'willowisp', 'thunderwave', 'toxic', 'spore', 'sleeppowder', 'hypnosis', 'yawn', 'leechseed', 'protect', 'substitute', 'reflect', 'lightscreen', 'stealthrock', 'spikes', 'toxicspikes', 'taunt', 'encore', 'trickroom', 'tailwind', 'bellydrum', 'growth', 'workup', 'honeclaws', 'rockpolish', 'tidyup', 'victorydance', 'filletaway'];
const NOMI_ALLEN = ['Fabio', 'Giulia', 'Marta', 'Luca', 'Sara', 'Davide', 'Irene', 'Paolo', 'Elena', 'Nico', 'Chiara', 'Tommaso', 'Alice', 'Marco', 'Bianca', 'Rocco', 'Vera', 'Dario'];
const CLASSI = ['youngster', 'lass', 'bugcatcher', 'hiker', 'camper', 'picnicker', 'beauty', 'blackbelt', 'birdkeeper', 'sailor', 'swimmerf', 'swimmer', 'psychicf', 'psychic', 'gentleman', 'scientist', 'worker', 'guitarist', 'fisherman', 'roughneck', 'pokemaniac', 'ruinmaniac', 'gardener', 'ninjaboy', 'parasollady', 'battlegirl'];
// grafica di Pokémon Showdown (scaricata in img/ da tools/scarica-grafica.mjs)
const RITRATTI = ['nurse', 'youngster', 'acetrainer', 'pokemonbreederf'];
const ICONE_PNG = ['potion', 'revive', 'rare-candy', 'poke-ball', 'master-ball', 'tm-normal', 'leaf-stone'];
const SFONDI = ['forest', 'beach', 'earthycave', 'darkmeadow', 'meadow', 'orasdesert', 'city', 'icecave', 'skypillar'];
const SBLOCCHI = [
  { id: 'starter', nome: 'Una scelta in più del primo Pokémon', costo: 15, max: 2 },
  { id: 'pozioni', nome: '+1 Pozione a inizio scalata', costo: 10, max: 3 },
  { id: 'revive', nome: '+1 Revitalizzante a inizio scalata', costo: 20, max: 2 },
  { id: 'strum', nome: 'Il primo Pokémon parte con uno strumento', costo: 25, max: 1 },
  { id: 'cambio', nome: '+1 nuova estrazione delle ricompense per scalata', costo: 20, max: 2 },
];

const rnd = n => Math.floor(Math.random() * n);
const pesca = a => a[rnd(a.length)];
const mischia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VELOCE = location.search.includes('veloce');   // ?veloce: niente pause (per i test)
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
const tipoHTML = t => `<span class="tipo" style="background:${(TIPI[t] || ['', '#777'])[1]}">${(TIPI[t] || [t])[0]}</span>`;
// nomi italiani di mosse, strumenti e abilità (testi di Showdown); descrizioni in inglese dove manca la traduzione
const TXT_IT = Dex.loadTextData('it'), TXT_EN = Dex.loadTextData();
const nMossa = x => TXT_IT.Moves[toID(x)]?.name || Dex.moves.get(x).name;
const nStrum = x => x ? TXT_IT.Items[toID(x)]?.name || Dex.items.get(x).name : '';
const nAbil = x => TXT_IT.Abilities[toID(x)]?.name || Dex.abilities.get(x).name;
const dMossa = x => TXT_IT.Moves[toID(x)]?.shortDesc || TXT_EN.Moves[toID(x)]?.shortDesc || '';
const dStrum = x => TXT_IT.Items[toID(x)]?.shortDesc || TXT_EN.Items[toID(x)]?.shortDesc || '';
const bst = sp => Object.values(sp.baseStats).reduce((a, b) => a + b, 0);

// ---------- grafica ----------
const spriteid = s => { const b = toID(s.baseSpecies); return (b === s.id ? b : b + '-' + toID(s.forme)).replace('greninja-bond', 'greninja'); };
function sprite(specie) {
  const s = Dex.species.get(specie), anim = MISURE[s.id]?.front;
  return `img/sprites/${anim ? 'ani' : 'gen5'}/${spriteid(s)}.${anim ? 'gif' : 'png'}`;
}
const miniatura = (specie, cls = '') => `<span class="ritr ${cls}"><img src="${sprite(specie)}" alt="" loading="lazy"></span>`;
function iconaPoke(specie, cls = '') {      // icona piccola dal foglio 40x30, 12 per riga
  const s = Dex.species.get(specie), n = ICONE[s.id] ?? s.num;
  return `<span class="picona ${cls}" style="background-position:-${n % 12 * 40}px -${Math.floor(n / 12) * 30}px"></span>`;
}
const daFoglio = n => `<span class="sicona" style="background-position:-${n % 16 * 24}px -${Math.floor(n / 16) * 24}px"></span>`;
const iconaStrum = item => item ? daFoglio(Dex.items.get(item).spritenum || 0) : '';
const png = n => `<img class="ico" src="img/sprites/itemicons/${n}.png" alt="">`;
const ritratto = n => `<img class="allen" src="img/sprites/trainers/${n}.png" alt="">`;
const BALL = png('poke-ball');
const sfondoMappa = (m = run ? run.mappa : 8) => SFONDI[Math.min(m, 8)];
const testata = (titolo, sotto = '', dentro = '') => `<header class="testata" style="background-image:url(img/sprites/gen6bgs/bg-${sfondoMappa()}.jpg)">${dentro}<div class="tit"><h1>${titolo}</h1>${sotto ? `<p>${sotto}</p>` : ''}</div></header>`;

// ---------- salvataggi ----------
const meta = Object.assign({ punti: 0, record: 0, scalate: 0, vittorie: 0, sb: {} }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
let run = JSON.parse(localStorage.getItem(CHIAVE_RUN) || 'null');
const salvaRun = () => run ? localStorage.setItem(CHIAVE_RUN, JSON.stringify(run)) : localStorage.removeItem(CHIAVE_RUN);
const sb = id => meta.sb[id] || 0;
// ---------- Custodi e Vetta ----------
const CUSTODI = [
  { nome: 'Ardesia', sprite: 'hiker' }, { nome: 'Corallo', sprite: 'swimmerf' }, { nome: 'Fulvio', sprite: 'blackbelt' }, { nome: 'Selene', sprite: 'psychicf' },
  { nome: 'Rovo', sprite: 'camper' }, { nome: 'Ginestra', sprite: 'beauty' }, { nome: 'Ottone', sprite: 'worker' }, { nome: 'Brina', sprite: 'skier' },
];
const CONSIGLIO = [
  { nome: 'Oberon', titolo: 'Consiglio della Vetta', sprite: 'gentleman' }, { nome: 'Morgana', titolo: 'Consiglio della Vetta', sprite: 'madame' },
  { nome: 'Tancredi', titolo: 'Consiglio della Vetta', sprite: 'dragontamer' }, { nome: 'Isotta', titolo: 'Consiglio della Vetta', sprite: 'lady' },
  { nome: 'Aurora', titolo: 'Campionessa della Vetta', sprite: 'acetrainerf' },
];
const NOMI_MAPPE = ['Sentiero del Muschio', 'Costa Ventosa', 'Gole Rosse', 'Bosco Lunare', 'Altopiano', 'Valle delle Rovine', 'Città d\'Acciaio', 'Ghiacciaio', 'La Vetta'];
const BOSS_LV = 6;   // posizione del Custode nella curva dei livelli

// ---------- specie, livelli e squadre ----------
const POOL = Object.keys(gen.randomSets).filter(id => { const s = Dex.species.get(id); return s.exists && !s.battleOnly; });
const leggendario = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox', 'Ultra Beast'].includes(t));
const TETTO_BST = [470, 485, 500, 520, 540, 600, 600, 600, 999];   // forza massima delle specie in ogni mappa
function poolMappa(m = run.mappa) {
  return POOL.filter(id => { const s = Dex.species.get(id); return bst(s) <= TETTO_BST[Math.min(m, 8)] && (m >= 8 ? !s.tags.includes('Restricted Legendary') : !leggendario(s)); });
}
const poolLeggendari = () => POOL.filter(id => { const s = Dex.species.get(id); return leggendario(s) && !s.tags.includes('Restricted Legendary') && !s.tags.includes('Mythical'); });
function creaSet(specie, livello) {
  let sp = Dex.species.get(specie);
  if (!gen.randomSets[sp.id]) sp = Dex.species.get(sp.baseSpecies);   // forme estetiche (es. Gastrodon-East)
  if (!gen.randomSets[sp.id]) sp = Dex.species.get(pesca(POOL));
  const set = gen.randomSet(sp.id);
  set.level = Math.max(1, Math.min(100, Math.round(livello)));
  set.name = Dex.species.get(set.species).name;
  delete set.shiny; delete set.role; delete set.speciesId;
  return set;
}
function nuovoMembro(specie, livello, item = '') {
  const set = creaSet(specie, livello); set.item = item;   // i tuoi Pokémon partono senza strumento: li trovi lungo la strada
  return { set, hp: 1, uid: Math.random().toString(36).slice(2) };
}
// Curva dei livelli: +8 per mappa, e dentro la mappa salgono strato dopo strato (come in Pokelike)
const OFFSET_STRATO = [0, 1, 2, 3, 4, 5, 6, BOSS_LV];
const livRif = (m = run.mappa, s = Math.max(0, run.strato)) => Math.min(100, 10 + m * 8 + OFFSET_STRATO[Math.min(s, 7)]);
const SCARTO = { selvatico: -2, allenatore: 0, elite: 2, leggendario: 4, boss: 0 };
const livelloNemico = tipo => Math.min(100, livRif() + (SCARTO[tipo] || 0));
function quantiNemici(tipo) {
  const m = run.mappa;
  if (tipo === 'selvatico' || tipo === 'leggendario') return 1;
  if (tipo === 'boss') return m < 8 ? [2, 3, 3, 4, 4, 5, 5, 6][m] : [5, 5, 6, 6, 6][run.boss || 0];
  return Math.min(6, [1, 2, 2, 3, 3, 4, 4, 5, 5][m] + (tipo === 'elite' ? 1 : 0) + (m >= 2 && rnd(3) === 0 ? 1 : 0));
}
const livelloMedio = () => { const v = run.squadra.map(m => m.set.level); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const livelloCattura = () => Math.max(3, livRif() - 1);   // come in Pokelike: dipende dalla posizione sulla mappa

// ---------- schermata iniziale ----------
const avanzamento = r => r.mappa >= 8 ? `Vetta (${r.boss || 0}/5)` : `${r.medaglie.length} medaglie`;
function home() {
  app.innerHTML = `
    ${testata('Scalata', 'Otto mappe, otto Custodi, una Vetta', `<div class="eroi">${(run ? run.squadra.map(m => m.set.species) : ['venusaur', 'charizard', 'blastoise']).slice(0, 3).map(x => `<img src="${sprite(x)}" alt="">`).join('')}</div>`)}
    <p>Roguelite di lotte Pokémon. Attraversa 8 mappe a rami: scegli la strada tra lotte, catture, strumenti e insegnanti di mosse, batti il Custode di ogni mappa per la sua medaglia e affronta la Vetta. Se tutta la squadra va KO la scalata finisce, ma i punti restano.</p>
    <div class="riga"><span class="chip">Record: ${meta.recordTesto || '—'}</span><span class="chip">Scalate: ${meta.scalate}</span><span class="chip">Vette conquistate: ${meta.vittorie}</span><span class="chip">Punti: ${meta.punti}</span></div>
    <h2>${run ? 'Scalata in corso' : 'Nuova scalata'}</h2>
    <div class="riga">${run ? `<button class="pri" id="cont">Continua (${esc(NOMI_MAPPE[run.mappa])}, ${avanzamento(run)})</button><button id="abb">Abbandona</button>` : '<button class="pri" id="nuova">Inizia</button>'}</div>
    <h2>Potenziamenti permanenti</h2>
    <div class="griglia">${SBLOCCHI.map(s => `<div class="card"><div>${s.nome}</div><div class="mu">Livello ${sb(s.id)}/${s.max}</div>
      <button data-sb="${s.id}" ${sb(s.id) >= s.max || meta.punti < s.costo ? 'disabled' : ''}>${sb(s.id) >= s.max ? 'Completo' : `Compra (${s.costo} punti)`}</button></div>`).join('')}</div>
    <p class="mu" style="margin-top:18px">Motore di lotta: <a href="https://github.com/smogon/pokemon-showdown" style="color:var(--ac)">Pokémon Showdown</a> (licenza MIT). Sprite, icone e animazioni: Pokémon Showdown. Gioco amatoriale non ufficiale. <a href="https://ciampaxxo.github.io/Pokerole-Companion-app/" style="color:var(--ac)">Master Pokérole</a></p>`;
  $('#cont')?.addEventListener('click', riprendi);
  $('#abb')?.addEventListener('click', () => { if (confirm('Abbandonare la scalata? Ricevi comunque i punti guadagnati.')) fine(false); });
  $('#nuova')?.addEventListener('click', sceltaStarter);
  app.querySelectorAll('[data-sb]').forEach(b => b.addEventListener('click', () => {
    const s = SBLOCCHI.find(x => x.id === b.dataset.sb); meta.punti -= s.costo; meta.sb[s.id] = sb(s.id) + 1; salvaMeta(); home();
  }));
}
function sceltaStarter() {
  const n = 3 + sb('starter');
  // primi compagni: specie modeste, di tipi diversi
  // solo specie che attaccano davvero: un compagno tutto mosse di stato all'inizio non vince da solo
  const attacca = id => gen.randomSets[id].sets.every(st => st.movepool.filter(x => Dex.moves.get(x).category !== 'Status').length >= 3);
  const cand = mischia(POOL.filter(id => { const s = Dex.species.get(id); return !leggendario(s) && bst(s) <= 480 && bst(s) >= 400 && attacca(id); }));
  const opz = [];
  for (const id of cand) { const t = Dex.species.get(id).types[0]; if (!opz.some(o => Dex.species.get(o).types[0] === t)) opz.push(id); if (opz.length >= n) break; }
  app.innerHTML = `${testata('Scegli il primo compagno', 'Parte al livello 13')}<p class="mu">È un po' sopra i primi avversari. Il resto della squadra lo catturerai per strada (massimo 6).</p>
    <div class="griglia">${opz.map(id => schedaSpecie(id)).join('')}</div><p><button id="ind">Indietro</button></p>`;
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => {
    const m = nuovoMembro(c.dataset.sp, 13, sb('strum') ? pesca(STRUMENTI_BASE) : '');
    run = { mappa: 0, strato: -1, pos: null, grafo: null, medaglie: [], boss: 0, squadra: [m], borsa: { pozione: 2 + sb('pozioni'), revive: sb('revive') }, cambi: sb('cambio'), tipiBoss: tipiCustodi() };
    meta.scalate++; salvaMeta(); salvaRun(); mappa();
  }));
  $('#ind').addEventListener('click', home);
}
function tipiCustodi() {   // un tipo diverso per ogni Custode e per ogni membro del Consiglio
  const tipi = mischia(Object.keys(TIPI).filter(t => t !== 'Stellar'));
  return tipi.slice(0, 12);
}
function schedaSpecie(id, extra = '') {
  const sp = Dex.species.get(id);
  return `<div class="card click" data-sp="${sp.id}"><div class="poke">${miniatura(sp.id)}<div><div class="nome">${esc(sp.name)}</div>${sp.types.map(tipoHTML).join('')}</div></div>
    <div class="mu">PS ${sp.baseStats.hp} · Att ${sp.baseStats.atk} · Dif ${sp.baseStats.def} · AtS ${sp.baseStats.spa} · DiS ${sp.baseStats.spd} · Vel ${sp.baseStats.spe}</div>${extra}</div>`;
}

// ---------- mappa a rami ----------
const NODI = {
  selvatico: [png('leaf-stone'), 'Pokémon selvatico', 'Lotta contro un Pokémon selvatico. Vincendo sali di livello e a volte puoi catturarlo.'],
  allenatore: [ritratto('youngster'), 'Allenatore', 'Lotta contro un allenatore: più livelli e un piccolo premio.'],
  elite: [ritratto('acetrainer'), 'Allenatore esperto', 'Squadra più numerosa e più forte. Premio grande.'],
  cattura: [BALL, 'Zona di cattura', 'Scegli un Pokémon tra tre e aggiungilo alla squadra, senza lottare.'],
  oggetti: [daFoglio(714), 'Strumenti', 'Prendi uno strumento da tenere, scelto tra tre.'],
  mosse: [png('tm-normal'), 'Insegnante di mosse', 'Un tuo Pokémon impara una nuova mossa a scelta tra tre.'],
  scambio: [ritratto('pokemonbreederf'), 'Scambio', 'Cedi un Pokémon per uno misterioso, 3 livelli più alto. Vedi solo uno dei suoi tipi.'],
  evento: [daFoglio(0), 'Evento', 'Chissà cosa trovi…'],
  leggendario: [png('master-ball'), 'Pokémon leggendario', 'Un avversario leggendario, molto forte. Se vinci si unisce a te.'],
  centro: [ritratto('nurse'), 'Centro Pokémon', 'Cura tutta la squadra, KO compresi.'],
  boss: ['', 'Custode', 'Il Custode della mappa. Vincendo ottieni la medaglia e la squadra viene curata.'],
};
const LOTTE = ['selvatico', 'allenatore', 'elite', 'leggendario'];
// Pesi dei nodi mappa per mappa (ripresi dalla struttura di Pokelike, con elite, leggendari e insegnanti in più)
const PESI = [
  { selvatico: 25, cattura: 30, oggetti: 15, allenatore: 30 },
  { selvatico: 20, cattura: 20, oggetti: 15, allenatore: 30, evento: 10, scambio: 5, mosse: 6 },
  { selvatico: 16, cattura: 14, oggetti: 12, allenatore: 27, evento: 13, mosse: 9, scambio: 9, elite: 5 },
  { selvatico: 13, cattura: 12, oggetti: 10, allenatore: 27, evento: 13, mosse: 8, scambio: 8, elite: 7, leggendario: 2 },
  { selvatico: 13, cattura: 10, oggetti: 9, allenatore: 27, evento: 15, mosse: 8, scambio: 7, elite: 8, leggendario: 3 },
  { selvatico: 18, cattura: 9, oggetti: 13, allenatore: 20, evento: 9, mosse: 8, scambio: 5, elite: 10, leggendario: 4 },
];
function estrai(pesi, esclusi = []) {
  const lib = Object.entries(pesi).filter(([t, w]) => w > 0 && !esclusi.includes(t));
  let x = Math.random() * lib.reduce((a, [, w]) => a + w, 0);
  return (lib.find(([, w]) => (x -= w) < 0) || lib[0])[0];
}
function generaGrafo(m) {
  const pesi = PESI[Math.min(m, PESI.length - 1)], larg = m >= 8 ? STRATI_VETTA : STRATI;
  const strati = larg.map((w, s) => {
    const fila = [];
    for (let i = 0; i < w; i++) fila.push({ tipo: estrai(pesi, fila.length >= 2 ? fila.map(n => n.tipo).filter(t => t !== 'allenatore') : []) });
    if (w >= 3 && !fila.some(n => LOTTE.includes(n.tipo))) fila[rnd(w)].tipo = 'allenatore';     // ogni strato ha almeno una lotta
    return fila;
  });
  if (m === 0) strati[0][rnd(3)].tipo = 'cattura';                                               // si parte con una cattura a portata di mano
  if (m < 8) strati[strati.length - 1][rnd(2)].tipo = 'centro';                                 // un Centro Pokémon prima del Custode
  else strati[strati.length - 1][rnd(strati[strati.length - 1].length)].tipo = 'centro';
  const nBoss = m >= 8 ? 5 : 1;
  for (let b = 0; b < nBoss; b++) strati.push([{ tipo: 'boss', boss: b }]);
  // collegamenti tra strati vicini: ogni nodo va ai più vicini sopra di lui, senza lasciare nodi irraggiungibili
  const archi = [];
  for (let s = 0; s + 1 < strati.length; s++) {
    const a = strati[s].length, b = strati[s + 1].length, e = new Set();
    for (let i = 0; i < a; i++) {
      const x = (i + 0.5) / a, vicini = [...Array(b).keys()].sort((p, q) => Math.abs((p + 0.5) / b - x) - Math.abs((q + 0.5) / b - x));
      e.add(i + ':' + vicini[0]);
      if (b > 1 && Math.abs((vicini[1] + 0.5) / b - x) < 0.75 / Math.min(a, b) && Math.random() < 0.6) e.add(i + ':' + vicini[1]);
    }
    for (let j = 0; j < b; j++) if (![...e].some(k => +k.split(':')[1] === j)) {
      const y = (j + 0.5) / b; let best = 0; for (let i = 1; i < a; i++) if (Math.abs((i + 0.5) / a - y) < Math.abs((best + 0.5) / a - y)) best = i; e.add(best + ':' + j);
    }
    archi.push([...e].map(k => k.split(':').map(Number)));
  }
  return { strati, archi };
}
const raggiungibili = () => {
  const g = run.grafo;
  if (run.strato < 0) return g.strati[0].map((_, i) => i);
  if (run.strato + 1 >= g.strati.length) return [];
  return g.archi[run.strato].filter(([i]) => i === run.pos).map(([, j]) => j);
};
function infoNodo(n) {
  const [ic, nome, desc] = n.tipo === 'boss' && run.mappa >= 8 ? [ritratto(CONSIGLIO[n.boss].sprite), CONSIGLIO[n.boss].titolo + ' · ' + CONSIGLIO[n.boss].nome, `Specialista ${TIPI[run.tipiBoss[8 + n.boss]]?.[0] || '?'}. ${n.boss === 4 ? 'L\'ultima lotta.' : 'Vincendo la squadra viene curata.'}`]
    : n.tipo === 'boss' ? [ritratto(CUSTODI[run.mappa].sprite), 'Custode ' + CUSTODI[run.mappa].nome, `Specialista ${TIPI[run.tipiBoss[run.mappa]][0]}. ${NODI.boss[2]}`] : NODI[n.tipo];
  return { ic, nome, desc };
}
let selezionato = null;
function mappa() {
  if (!run.grafo) { run.grafo = generaGrafo(run.mappa); salvaRun(); }
  const g = run.grafo, L = g.strati.length, H = 72, alt = (L + 1) * H;
  const prossimi = raggiungibili();
  const y = s => alt - (s + 1.5) * H + H / 2, x = (s, i) => (i + 0.5) / g.strati[s].length * 100;
  if (selezionato !== null && !prossimi.includes(selezionato)) selezionato = null;
  const linee = g.archi.map((arr, s) => arr.map(([i, j]) => {
    const fatto = run.percorso?.[s] === i && run.percorso?.[s + 1] === j;
    return `<line x1="${x(s, i)}" y1="${y(s)}" x2="${x(s + 1, j)}" y2="${y(s + 1)}" class="${fatto ? 'fatto' : ''}"/>`;
  }).join('')).join('') + (run.strato < 0 ? g.strati[0].map((_, i) => `<line x1="50" y1="${alt - H / 2}" x2="${x(0, i)}" y2="${y(0)}"/>`).join('') : `<line x1="50" y1="${alt - H / 2}" x2="${x(0, run.percorso[0])}" y2="${y(0)}" class="fatto"/>`);
  const nodi = g.strati.map((fila, s) => fila.map((n, i) => {
    const inf = infoNodo(n), vis = run.percorso?.[s] === i && s <= run.strato, qui = s === run.strato + 1 && prossimi.includes(i);
    return `<button class="mnodo ${n.tipo === 'boss' ? 'mboss' : ''} ${vis ? 'vis' : ''} ${qui ? 'qui' : ''} ${selezionato === i && qui ? 'sel' : ''}" style="left:${x(s, i)}%;top:${y(s)}px" ${qui ? `data-n="${i}"` : 'tabindex="-1"'} title="${esc(inf.nome)}">${inf.ic}</button>`;
  }).join('')).join('');
  const sel = selezionato !== null ? g.strati[run.strato + 1][selezionato] : null, infS = sel && infoNodo(sel);
  app.innerHTML = `
    ${testata(esc(NOMI_MAPPE[run.mappa]), `Mappa ${run.mappa + 1} di ${N_MAPPE}, nemici intorno al livello ${livRif(run.mappa, run.strato + 1)}`, '<button id="esci">Menu</button>')}
    <div class="medaglie">${[...Array(8).keys()].map(i => `<img src="img/medaglie/m${i + 1}.png" alt="" class="${run.medaglie.includes(i) ? '' : 'spenta'}" title="${run.medaglie.includes(i) ? 'Medaglia di ' + CUSTODI[i].nome : 'Medaglia non ancora ottenuta'}">`).join('')}</div>
    <div class="mappa" style="height:${alt}px;--sf:url(img/sprites/gen6bgs/bg-${sfondoMappa()}.jpg)"><svg viewBox="0 0 100 ${alt}" preserveAspectRatio="none">${linee}</svg>${nodi}<span class="mstart" style="${run.strato < 0 ? `left:50%;top:${alt - H / 2}px` : `left:${x(run.strato, run.pos)}%;top:${y(run.strato) - 26}px`}">${iconaPoke(run.squadra[0].set.species)}</span></div>
    <div class="card dett">${sel ? `<div class="nome"><span class="icnodo">${infS.ic}</span>${esc(infS.nome)}</div><div class="mu">${esc(infS.desc)}${LOTTE.includes(sel.tipo) || sel.tipo === 'boss' ? ` Livello ~${livelloNemico(sel.tipo === 'boss' ? 'boss' : sel.tipo)}${sel.tipo === 'boss' ? '' : ''}.` : ''}</div><button class="pri" id="vai">Vai</button>` : '<div class="mu">Tocca uno dei nodi illuminati per scegliere la strada.</div>'}</div>
    <h2>Squadra</h2>${squadraHTML(true)}
    <div class="riga" style="margin-top:8px"><span class="chip">${png('potion')} Pozioni: ${run.borsa.pozione}</span><span class="chip">${png('revive')} Revitalizzanti: ${run.borsa.revive}</span></div>`;
  $('#esci').addEventListener('click', home);
  app.querySelectorAll('[data-n]').forEach(c => c.addEventListener('click', () => { selezionato = +c.dataset.n; mappa(); }));
  $('#vai')?.addEventListener('click', () => { const i = selezionato; selezionato = null; entra(i); });
  collegaSquadra(mappa);
}
function squadraHTML(azioni) {
  return `<div class="griglia">${run.squadra.map((m, i) => {
    const sp = Dex.species.get(m.set.species), pct = Math.round(m.hp * 100);
    return `<div class="card"><div class="poke">${miniatura(sp.id)}<div style="flex:1"><div class="nome">${esc(sp.name)} <span class="mu">Lv ${m.set.level}</span></div>${sp.types.map(tipoHTML).join('')}
      <div class="barra" style="margin-top:4px"><i class="${pct < 25 ? 'b' : pct < 50 ? 'm' : ''}" style="width:${pct}%"></i></div></div></div>
      <div class="mu">${m.set.moves.map(id => esc(nMossa(id))).join(' · ')}<br>${m.set.item ? iconaStrum(m.set.item) + esc(nStrum(m.set.item)) : 'Nessuno strumento'} · ${esc(nAbil(m.set.ability))}</div>
      ${azioni ? `<div class="riga">${m.hp <= 0 ? `<button data-rev="${i}" ${run.borsa.revive ? '' : 'disabled'}>Revitalizza</button>` : `<button data-poz="${i}" ${run.borsa.pozione && m.hp < 1 ? '' : 'disabled'}>Pozione</button>`}${i ? `<button data-cap="${i}" title="Metti in testa alla squadra">In testa</button>` : ''}</div>` : ''}</div>`;
  }).join('')}</div>`;
}
function collegaSquadra(ridisegna) {
  app.querySelectorAll('[data-poz]').forEach(b => b.addEventListener('click', () => { const m = run.squadra[+b.dataset.poz]; m.hp = Math.min(1, m.hp + 0.5); run.borsa.pozione--; salvaRun(); ridisegna(); }));
  app.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => { run.squadra[+b.dataset.rev].hp = 0.5; run.borsa.revive--; salvaRun(); ridisegna(); }));
  app.querySelectorAll('[data-cap]').forEach(b => b.addEventListener('click', () => { const [m] = run.squadra.splice(+b.dataset.cap, 1); run.squadra.unshift(m); salvaRun(); ridisegna(); }));
}

function entra(i) {
  const s = run.strato + 1, nodo = run.grafo.strati[s][i];
  if ((LOTTE.includes(nodo.tipo) || nodo.tipo === 'boss') && !run.squadra.some(m => m.hp > 0)) return toast('Non hai Pokémon in grado di lottare: usa un Revitalizzante.');
  // il passo è fatto: se ricarichi la pagina riprendi da questo nodo, non puoi cambiare strada
  run.percorso = run.percorso || []; run.percorso[s] = i; run.strato = s; run.pos = i; run.inCorso = nodo.tipo; salvaRun();
  esegui(nodo);
}
function riprendi() {
  if (run.inCorso === 'premio') return ricompense();
  if (!run.inCorso || run.strato < 0) return mappa();
  esegui(run.grafo.strati[run.strato][run.pos]);
}
function esegui(nodo) {
  if (nodo.tipo === 'centro') { run.squadra.forEach(m => m.hp = 1); toast('Squadra curata!'); return avanza(); }
  if (nodo.tipo === 'evento') return evento();
  if (nodo.tipo === 'cattura') return nodoCattura();
  if (nodo.tipo === 'mosse') return nodoMosse(avanza, avanza);
  if (nodo.tipo === 'oggetti') return sceltaStrumento(offertaStrumenti(), 'Strumenti: scegli cosa prendere e a chi darlo', avanza, avanza);
  if (nodo.tipo === 'scambio') return nodoScambio();
  if (nodo.tipo === 'boss') run.boss = nodo.boss;
  if (!run.squadra.some(m => m.hp > 0)) return fine(false);
  lotta(nodo.tipo);
}
function avanza() {
  run.inCorso = null; run.offerta = null;
  const g = run.grafo;
  if (run.strato + 1 >= g.strati.length) {                // finito l'ultimo strato: mappa successiva
    if (run.mappa >= 8) return fine(true);
    run.mappa++; run.strato = -1; run.pos = null; run.grafo = null; run.percorso = []; run.boss = 0;
  }
  salvaRun(); mappa();
}

function evento() {
  const e = estrai({ pozioni: 3, strumento: 2, fontana: 3, trappola: 2, uovo: 2, revive: 2, allenamento: 2 });
  let testo = '';
  if (e === 'pozioni') { run.borsa.pozione += 2; testo = 'Trovi uno zaino abbandonato: dentro ci sono 2 Pozioni.'; }
  if (e === 'revive' || e === 'uovo' && run.squadra.length >= 6) { run.borsa.revive++; testo = 'Un vecchio allenatore ti regala un Revitalizzante.'; }
  else if (e === 'uovo') {
    const id = pesca(poolMappa()); const m = nuovoMembro(id, livelloCattura() - 2); run.squadra.push(m);
    testo = `Un Pokémon solitario si unisce a te: ${Dex.species.get(id).name}!`;
  }
  if (e === 'strumento') return sceltaStrumento([pesca(offertaStrumenti())], 'Trovi uno strumento a terra. A chi lo dai?', avanza, avanza);
  if (e === 'fontana') { run.squadra.forEach(m => { if (m.hp > 0) m.set.level = Math.min(100, m.set.level + 1); }); testo = 'Una fontana misteriosa: tutti i Pokémon in forze salgono di 1 livello.'; }
  if (e === 'allenamento') { const m = run.squadra.reduce((a, b) => a.set.level <= b.set.level ? a : b); m.set.level = Math.min(100, m.set.level + 3); testo = `Un istruttore allena ${m.set.name}: +3 livelli.`; }
  if (e === 'trappola') { run.squadra.forEach(m => { if (m.hp > 0) m.hp = Math.max(0.05, m.hp - 0.25); }); testo = 'Una frana! I tuoi Pokémon perdono un quarto dei PS.'; }
  salvaRun();
  app.innerHTML = `${testata('Evento')}<div class="card"><p>${testo}</p><button class="pri" id="ok">Prosegui</button></div>`;
  $('#ok').addEventListener('click', avanza);
}

// ---------- avversari ----------
function creaAvversario(tipo) {
  const lv = livelloNemico(tipo), n = quantiNemici(tipo);
  let pool = tipo === 'leggendario' ? poolLeggendari() : poolMappa(), info;
  if (tipo === 'boss') {
    const vetta = run.mappa >= 8, d = vetta ? CONSIGLIO[run.boss] : CUSTODI[run.mappa];
    const tipoBoss = vetta && run.boss === 4 ? null : run.tipiBoss[vetta ? 8 + run.boss : run.mappa];
    const conTipo = tipoBoss ? pool.filter(id => Dex.species.get(id).types.includes(tipoBoss)) : pool;
    if (conTipo.length >= n) pool = conTipo; else pool = conTipo.concat(mischia(pool).slice(0, n));
    info = { nome: d.nome, titolo: vetta ? d.titolo : 'Custode', sprite: d.sprite, tipoBoss };
  } else if (tipo === 'selvatico' || tipo === 'leggendario') info = { nome: '', selvatico: true };
  else info = { nome: pesca(NOMI_ALLEN), titolo: tipo === 'elite' ? 'Allenatore esperto' : 'Allenatore', sprite: pesca(CLASSI) };
  const specie = [];
  for (const id of mischia(pool)) { if (!specie.some(x => Dex.species.get(x).baseSpecies === Dex.species.get(id).baseSpecies)) specie.push(id); if (specie.length >= n) break; }
  const team = specie.map((id, i) => {
    const capo = tipo === 'boss' && i === specie.length - 1;
    const s = creaSet(id, tipo === 'boss' ? lv - 2 + (capo ? 2 : rnd(2)) : lv - rnd(2));
    if (tipo === 'selvatico' || tipo === 'leggendario' || run.mappa < 2 && !capo || run.mappa < 5 && tipo === 'allenatore' && rnd(2)) s.item = '';   // pochi strumenti all'inizio
    return s;
  });
  return { tipo, info, team };
}

// ---------- IA avversaria ----------
// abilità che annullano un tipo di mossa (l'abilità del nemico è visibile, come nei giochi recenti)
const IMMUNE_ABIL = { levitate: 'Ground', eartheater: 'Ground', voltabsorb: 'Electric', lightningrod: 'Electric', motordrive: 'Electric', waterabsorb: 'Water', stormdrain: 'Water', dryskin: 'Water', flashfire: 'Fire', wellbakedbody: 'Fire', sapsipper: 'Grass' };
function efficacia(tipoMossa, bersaglio) {
  if (!Dex.getImmunity(tipoMossa, bersaglio)) return 0;
  if (IMMUNE_ABIL[bersaglio.ability] === tipoMossa) return 0;
  if (tipoMossa === 'Ground' && bersaglio.item === 'airballoon') return 0;
  return Math.pow(2, Dex.getEffectiveness(tipoMossa, bersaglio));
}
function valutaMossa(poke, nemico, id) {
  const m = Dex.moves.get(id);
  if (m.category === 'Status') {
    if (m.boosts && m.target === 'self') return Object.values(poke.boosts).some(b => b >= 2) ? 5 : 45;
    if (m.status) return nemico.status ? 0 : 55;
    if (m.heal || m.id === 'recover' || m.id === 'roost') return poke.hp / poke.maxhp < 0.5 ? 90 : 5;
    return 30;
  }
  let bp = m.basePower || 60; if (m.multihit) bp *= Array.isArray(m.multihit) ? 3 : m.multihit;
  const stab = poke.hasType(m.type) ? 1.5 : 1;
  // statistiche memorizzate (senza eventi): chiamare getStat fuori dal turno manda in errore alcune abilità
  const st = (p, k) => p.storedStats[k] * (p.boosts[k] >= 0 ? (2 + p.boosts[k]) / 2 : 2 / (2 - p.boosts[k]));
  const att = m.category === 'Physical' ? st(poke, 'atk') / Math.max(1, st(nemico, 'def')) : st(poke, 'spa') / Math.max(1, st(nemico, 'spd'));
  return bp * stab * efficacia(m.type, nemico) * att * (m.accuracy === true ? 1 : m.accuracy / 100);
}
function sceltaIA(battle) {
  const side = battle.p2, req = side.activeRequest;
  if (!req || req.wait) return null;
  const foe = battle.p1.active[0];
  if (req.forceSwitch) {
    const vivi = req.side.pokemon.map((p, i) => ({ p: side.pokemon[i], i })).filter(x => !x.p.fainted && !x.p.isActive);
    if (!vivi.length) return 'pass';
    vivi.sort((a, b) => punteggioIngresso(b.p, foe) - punteggioIngresso(a.p, foe));
    return 'switch ' + (vivi[0].i + 1);
  }
  const me = side.active[0], mosse = req.active[0].moves;
  if (!foe || foe.fainted || !me) return "default";      // nessun bersaglio valutabile: sceglie il motore
  let migliore = 0, top = -1;
  mosse.forEach((mv, i) => { if (mv.disabled || mv.pp === 0) return; const v = valutaMossa(me, foe, mv.id) * (0.85 + Math.random() * 0.3); if (v > top) { top = v; migliore = i; } });
  if (top < 0) return 'default';
  const tera = req.active[0].canTerastallize && battle.p2.pokemon.filter(p => !p.fainted).length === 1 ? ' terastallize' : '';
  return `move ${migliore + 1}${tera}`;
}
function punteggioIngresso(p, foe) {
  if (!foe) return p.hp;
  let v = p.hp / p.maxhp;
  for (const t of foe.getTypes()) v -= efficacia(t, p) / 4;          // quanto subisce
  for (const t of p.getTypes()) v += efficacia(t, foe) / 3;          // quanto fa
  return v;
}

// ---------- lotta ----------
const nomeDa = id => id.replace(/^p[12][a-z]?: /, '');
const lato = id => id.startsWith('p1') ? 'mio' : 'nem';
async function lotta(tipo) {
  const avv = creaAvversario(tipo);
  const inCampo = run.squadra.filter(m => m.hp > 0);
  const battle = new Battle({ formatid: FORMATO });
  battle.setPlayer('p1', { name: 'Tu', team: inCampo.map(m => m.set) });
  battle.p1.pokemon.forEach((p, i) => p.sethp(Math.max(1, Math.round(inCampo[i].hp * p.maxhp))));
  battle.setPlayer('p2', { name: avv.info.selvatico ? 'Selvatico' : avv.info.nome, team: avv.team });

  const intro = avv.info.selvatico ? `Appare un ${esc(avv.team[0].name)} selvatico!` : `${esc(avv.info.titolo)} ${esc(avv.info.nome)} ti sfida!`;
  let rapida = localStorage.getItem(CHIAVE_RAPIDA) === '1';
  app.innerHTML = `
    <div class="sfida">${avv.info.sprite ? ritratto(avv.info.sprite) : ''}<div><b>${esc(avv.info.selvatico ? NODI[tipo][1] : avv.info.titolo + ' ' + avv.info.nome)}</b><span class="mu">${esc(NOMI_MAPPE[run.mappa])}</span></div>
      <div class="balls" id="contaNem"></div><button id="rapida"></button></div>
    <div class="campo"><div class="battle" id="campo"></div></div>
    <div class="log" id="log" role="log"></div>
    <div id="comandi"></div>`;
  const logEl = $('#log');
  const scrivi = (t, cls = '') => { const p = document.createElement('p'); p.innerHTML = t; if (cls) p.className = cls; logEl.append(p); logEl.scrollTop = logEl.scrollHeight; };
  scrivi(intro);
  let koNem = 0;
  const contaNemici = () => { $('#contaNem').innerHTML = avv.info.selvatico ? '' : avv.team.map((_, i) => `<span class="${i < avv.team.length - koNem ? '' : 'ko'}">${BALL}</span>`).join(''); };
  contaNemici();

  const nem = s => (lato(s) === 'nem' ? (avv.info.selvatico ? 'Il ' : 'Il nemico ') : '') + esc(nomeDa(s));
  const nemm = s => nem(s).replace(/^Il /, 'il ');
  const di = s => lato(s) === 'nem' ? 'del' + nem(s).slice(2) : 'di ' + esc(nomeDa(s));
  // testo italiano di una riga del registro di Showdown
  function testoDi(r) {
    const a = r.split('|'), k = a[1];
    if (k === 'switch' || k === 'drag') return lato(a[2]) === 'mio' ? `Vai, ${esc(nomeDa(a[2]))}!` : avv.info.selvatico ? '' : `${esc(avv.info.nome)} manda in campo ${esc(nomeDa(a[2]))}!`;
    if (k === 'move') return `${nem(a[2])} usa <b>${esc(nMossa(a[3]))}</b>!`;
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
    if (k === '-status') return `${nem(a[2])} ${STATI[a[3]] ? STATI[a[3]][2] : 'è ' + a[3]}!`;
    if (k === '-curestatus') return `${nem(a[2])} è guarito.`;
    if (k === '-boost' || k === '-unboost') return +a[4] ? `${STAT[a[3]] || a[3]} ${di(a[2])} ${k === '-boost' ? 'aumenta' : 'diminuisce'}${+a[4] > 1 ? ' molto' : ''}!` : '';
    if (k === 'cant') return `${nem(a[2])} non riesce a muoversi${a[3] === 'slp' ? ': dorme' : a[3] === 'par' ? ': è paralizzato' : a[3] === 'frz' ? ': è congelato' : ''}!`;
    if (k === '-terastallize') return `${nem(a[2])} si teracristallizza: tipo ${(TIPI[a[3]] || [a[3]])[0]}!`;
    if (k === '-weather' && !r.includes('[upkeep]')) return { RainDance: 'Inizia a piovere.', SunnyDay: 'Il sole picchia forte.', Sandstorm: 'Si alza una tempesta di sabbia.', Snowscape: 'Inizia a nevicare.', none: 'Il tempo torna sereno.' }[a[2]] || '';
    if (k === '-ability' && a[3]) return `Abilità ${esc(nAbil(a[3]))} ${di(a[2])}.`;
    if (k === '-enditem' && !r.includes('[eat]')) return `${nem(a[2])} consuma ${esc(nStrum(a[3]))}.`;
    if (k === '-activate' && a[2] && a[3]) return `${esc(traduci(a[3].replace(/^(move|ability|item): /, '')))} (${nemm(a[2])}).`;
    return '';
  }
  function alTesto(r) {
    const a = r.split('|');
    if (a[1] === 'faint' && lato(a[2]) === 'nem') { koNem++; contaNemici(); }
    if (a[1] === 'turn') scrivi(`Turno ${a[2]}`, 't');
    const t = testoDi(r); if (t) scrivi(t);
    return t;
  }
  const campo = VELOCE ? { mostra: async righe => righe.forEach(alTesto), chiudi() {}, velocita() {} } : creaCampo({ cornice: $('#campo'), sfondo: tipo === 'boss' && run.mappa < 8 ? 'elite4drake' : sfondoMappa(), nome: traduci, tipi: TIPI, alTesto, veloce: rapida });
  const scriviRapida = () => { $('#rapida').textContent = rapida ? 'Velocità: rapida' : 'Velocità: normale'; };
  scriviRapida();
  $('#rapida').addEventListener('click', () => { rapida = !rapida; localStorage.setItem(CHIAVE_RAPIDA, rapida ? '1' : '0'); campo.velocita(rapida); scriviRapida(); });

  let letto = 0;
  function riproduci() {
    const righe = [];
    for (; letto < battle.log.length; letto++) {
      const r = battle.log[letto];
      if (r.startsWith('|split|')) { righe.push(battle.log[letto + (r === '|split|p1' ? 1 : 2)]); letto += 2; }   // PS esatti per i tuoi, in percentuale per gli altri
      else if (r) righe.push(r);
    }
    return campo.mostra(righe);
  }

  function comandi() {
    const req = battle.p1.activeRequest, box = $('#comandi');
    if (!req || req.wait) { box.innerHTML = ''; return; }
    const squadra = (forzato) => `<div class="squadra">${battle.p1.pokemon.map((p, i) => `<button data-sw="${i + 1}" ${p.fainted || p.isActive ? 'disabled' : ''}>${iconaPoke(p.species.id)}<span><b>${esc(p.name)}</b><br><small>${p.fainted ? 'KO' : Math.round(p.hp / p.maxhp * 100) + '%'} · Lv ${p.level}</small></span></button>`).join('')}</div>${forzato ? '' : '<p><button id="annulla">Indietro</button></p>'}`;
    if (req.forceSwitch) { box.innerHTML = '<b>Chi mandi in campo?</b>' + squadra(true); }
    else {
      const a = req.active[0], trap = a.trapped || a.maybeTrapped;
      box.innerHTML = `<div class="mosse">${a.moves.map((m, i) => { const mv = Dex.moves.get(m.id), col = (TIPI[mv.type] || ['', '#777'])[1];
        return `<button data-mv="${i + 1}" style="--t:${col}" ${m.disabled || m.pp === 0 ? 'disabled' : ''} title="${esc(dMossa(m.id))}"><b>${esc(nMossa(m.id))}</b><small>${(TIPI[mv.type] || [mv.type])[0]} · ${mv.category === 'Status' ? 'Stato' : mv.category === 'Physical' ? 'Fisico ' + mv.basePower : 'Speciale ' + mv.basePower} · PP ${m.pp ?? '-'}/${m.maxpp ?? '-'}${efficaciaTesto(mv, battle.p2.active[0]) ? ' · ' + efficaciaTesto(mv, battle.p2.active[0]) : ''}</small></button>`; }).join('')}</div>
        <div class="riga" style="margin-top:8px">
          <button id="cambia" ${trap || !battle.p1.pokemon.some(p => !p.fainted && !p.isActive) ? 'disabled' : ''}>Cambia Pokémon</button>
          ${a.canTerastallize ? `<label class="chip"><input type="checkbox" id="tera"> Teracristal (${(TIPI[a.canTerastallize] || [a.canTerastallize])[0]})</label>` : ''}
        </div>`;
      box.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => agisci(`move ${b.dataset.mv}${$('#tera')?.checked ? ' terastallize' : ''}`)));
      $('#cambia').addEventListener('click', () => { box.innerHTML = '<b>Cambia con:</b>' + squadra(false); collegaCambi(); $('#annulla').addEventListener('click', comandi); });
      return;
    }
    collegaCambi();
    function collegaCambi() { box.querySelectorAll('[data-sw]').forEach(b => b.addEventListener('click', () => agisci('switch ' + b.dataset.sw))); }
  }
  async function turnoIA() { for (let i = 0; i < 4; i++) { const c = !battle.ended && !battle.p2.isChoiceDone() && sceltaIA(battle); if (!c) break; battle.choose('p2', c); } }
  async function agisci(scelta) {
    $('#comandi').innerHTML = '';
    if (!battle.choose('p1', scelta)) { toast('Scelta non valida'); return comandi(); }
    await turnoIA();
    await riproduci();
    if (battle.ended) return fineLotta();
    await turnoIA(); await riproduci();
    if (battle.ended) return fineLotta();
    comandi();
  }
  function fineLotta() {
    const vinto = battle.winner === 'Tu';
    battle.p1.pokemon.forEach(p => { const m = inCampo.find(x => x.set === p.set); if (m) m.hp = p.fainted ? 0 : p.hp / p.maxhp; });
    if (!vinto) { scrivi('<b>Tutta la tua squadra è esausta…</b>'); salvaRun(); return setTimeout(() => { campo.chiudi(); fine(false); }, 1500); }
    // esperienza: livelli fissi per tipo di lotta, più un recupero per chi è indietro rispetto alla mappa
    const base = { selvatico: 1, allenatore: 2, elite: 3, leggendario: 2, boss: 3 }[tipo], rif = livRif();
    const su = [];
    inCampo.forEach(m => { if (m.hp > 0) {
      const g = Math.max(0, Math.min(base + 4, base + Math.round((rif + 1 - m.set.level) / 2)));
      m.set.level = Math.min(100, m.set.level + g); if (g) su.push(`${esc(m.set.name)} +${g}`);
      m.hp = tipo === 'boss' ? 1 : Math.min(1, m.hp + 0.4);
    } });
    if (tipo === 'boss') run.squadra.forEach(m => m.hp = 1);       // dopo un Custode la squadra viene curata
    else inCampo.forEach(m => { if (m.hp <= 0) m.hp = 0.25; });      // chi è andato KO si rialza a fatica
    scrivi(`<b>Hai vinto!</b> ${su.length ? 'Livelli: ' + su.join(', ') + '.' : ''} ${tipo === 'boss' ? 'La squadra viene curata.' : 'Chi era esausto si rialza con pochi PS, gli altri recuperano qualche PS.'}`);
    if (tipo === 'boss' && run.mappa < 8) { run.medaglie.push(run.mappa); scrivi(`Ottieni la medaglia di ${esc(CUSTODI[run.mappa].nome)}!`); }
    // il premio resta salvato: ricaricando la pagina non si rigioca la lotta
    const unisce = tipo === 'leggendario' || tipo === 'selvatico' && Math.random() < 0.4;
    run.premio = { tipo, set: unisce ? Object.assign(JSON.parse(JSON.stringify(avv.team[0])), { item: '' }) : null };
    run.inCorso = 'premio';
    if (tipo === 'boss' && run.mappa >= 8 && run.boss === 4) { salvaRun(); $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>'; return $('#avanti').addEventListener('click', () => { campo.chiudi(); fine(true); }); }
    salvaRun();
    $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>';
    $('#avanti').addEventListener('click', () => { campo.chiudi(); ricompense(); });
  }

  await turnoIA();
  await riproduci();
  comandi();
}
function traduci(s) { return { psn: 'veleno', tox: 'veleno', brn: 'scottatura', Sandstorm: 'tempesta di sabbia', confusion: 'confusione', 'Stealth Rock': 'Levitoroccia', Spikes: 'Punte', 'Life Orb': 'Assorbisfera', Leftovers: 'Avanzi', 'Rocky Helmet': 'Bitorzolelmo', Recoil: 'contraccolpo', recoil: 'contraccolpo', drain: 'assorbimento' }[s] || (TXT_IT.Items[toID(s)] || TXT_IT.Abilities[toID(s)] || TXT_IT.Moves[toID(s)])?.name || s; }
function efficaciaTesto(mv, bersaglio) {
  if (!bersaglio || mv.category === 'Status') return '';
  const e = efficacia(mv.type, bersaglio);
  return e === 0 ? 'nessun effetto' : e > 1 ? 'superefficace' : e < 1 ? 'poco efficace' : 'normale';
}
// ---------- ricompense ----------
// selvatico: a volte si unisce a te · allenatore: premio piccolo · esperto e Custode: premio grande · leggendario: si unisce a te
function ricompense() {
  const pr = run.premio; if (!pr) return avanza();
  const chiudi = () => { run.premio = null; salvaRun(); avanza(); };
  if (pr.tipo === 'selvatico' || pr.tipo === 'leggendario') {
    if (!pr.set) return chiudi();
    return catturaDa([pr.set], pr.tipo === 'leggendario' ? `${pr.set.name} ti ha riconosciuto: vuole unirsi a te!` : `${pr.set.name} vuole unirsi alla tua squadra!`, chiudi);
  }
  if (run.mappa >= 8 && pr.tipo === 'boss') return chiudi();
  const grande = pr.tipo !== 'allenatore';
  if (!pr.opz) {
    pr.opz = grande
      ? mischia([{ k: 'strumento', items: offertaStrumenti() }, { k: 'mossa' }, { k: 'caramelle', n: 3 }, pesca([{ k: 'revive', n: 2 }, { k: 'pozioni', n: 3 }])]).slice(0, 3)
      : mischia([{ k: 'pozioni', n: 2 }, { k: 'revive', n: 1 }, { k: 'caramelle', n: 2 }, { k: 'pozioni', n: 1, revive: 1 }]).slice(0, 2);
    salvaRun();
  }
  const ICONE = { strumento: daFoglio(714), caramelle: png('rare-candy'), pozioni: png('potion'), revive: png('revive'), mossa: png('tm-normal') };
  const nome = o => ({ strumento: 'Strumento', caramelle: `Caramelle Rare (+${o.n})`, pozioni: o.revive ? 'Pozione e Revitalizzante' : `${o.n} Pozion${o.n > 1 ? 'i' : 'e'}`, revive: `${o.n} Revitalizzant${o.n > 1 ? 'i' : 'e'}`, mossa: 'Nuova mossa' }[o.k]);
  const desc = o => ({ strumento: 'Scegli tra ' + (o.items || []).map(x => esc(nStrum(x))).join(', ') + '.', caramelle: `Un Pokémon a scelta sale di ${o.n} livelli.`, pozioni: 'Una Pozione cura metà dei PS fuori dalla lotta.', revive: 'Rianima un Pokémon esausto con metà dei PS.', mossa: 'Un Pokémon a scelta impara una mossa tra tre proposte.' }[o.k]);
  const disegna = () => {
    app.innerHTML = `${testata('Premio', 'Scegline uno')}
      <div class="griglia">${pr.opz.map((o, i) => `<div class="card click" data-r="${i}"><div class="nodo">${ICONE[o.k]}</div><div class="nome">${nome(o)}</div><div class="mu">${desc(o)}</div></div>`).join('')}</div>
      <div class="riga" style="margin-top:10px">${run.cambi && grande ? `<button id="rer">Estrai di nuovo (${run.cambi})</button>` : ''}<button id="salta">Salta</button></div>`;
    app.querySelectorAll('[data-r]').forEach(c => c.addEventListener('click', () => prendi(pr.opz[+c.dataset.r])));
    $('#rer')?.addEventListener('click', () => { run.cambi--; pr.opz = null; ricompense(); });
    $('#salta').addEventListener('click', chiudi);
  };
  const prendi = o => {
    if (o.k === 'strumento') return sceltaStrumento(o.items, 'Scegli strumento e Pokémon', chiudi, disegna);
    if (o.k === 'caramelle') return sceltaPokemon(`Chi mangia le Caramelle Rare? (+${o.n} livelli)`, m => { m.set.level = Math.min(100, m.set.level + o.n); chiudi(); }, disegna);
    if (o.k === 'mossa') return nodoMosse(chiudi, disegna);
    if (o.k === 'pozioni') { run.borsa.pozione += o.n; if (o.revive) run.borsa.revive += o.revive; }
    if (o.k === 'revive') run.borsa.revive += o.n;
    chiudi();
  };
  disegna();
}
function sceltaPokemon(titolo, fatto, annulla, anchePiene) {
  app.innerHTML = `${testata(esc(titolo))}<div class="griglia">${run.squadra.map((m, i) => `<div class="card click" data-i="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">Lv ${m.set.level} · ${m.hp <= 0 ? 'KO' : Math.round(m.hp * 100) + '%'}${m.set.item ? ' · ' + iconaStrum(m.set.item) + esc(nStrum(m.set.item)) : ''}</div></div></div></div>`).join('')}</div>
    <p><button id="ann">Indietro</button></p>`;
  app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => fatto(run.squadra[+c.dataset.i])));
  $('#ann').addEventListener('click', () => annulla ? annulla() : mappa());
}
function sceltaStrumento(items, titolo, dopo, annulla) {
  let item = items[0];
  const disegna = () => {
    app.innerHTML = `${testata(esc(titolo))}<div class="riga">${items.map(i => `<button data-it="${esc(i)}" class="${i === item ? 'pri' : ''}" title="${esc(dStrum(i))}">${iconaStrum(i)}${esc(nStrum(i))}</button>`).join('')}</div>
      <p class="mu"><b>${esc(nStrum(item))}</b>: ${esc(dStrum(item))}</p><h2>A chi lo dai?</h2>
      <div class="griglia">${run.squadra.map((m, i) => `<div class="card click" data-i="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">${m.set.item ? iconaStrum(m.set.item) + 'Ha ' + esc(nStrum(m.set.item)) + ' (verrà sostituito)' : 'Nessuno strumento'}</div></div></div></div>`).join('')}</div>
      ${annulla ? '<p><button id="ann">Lascia perdere</button></p>' : ''}`;
    $('#ann')?.addEventListener('click', annulla);
    app.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', () => { item = b.dataset.it; disegna(); }));
    app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => { run.squadra[+c.dataset.i].set.item = item; toast('Strumento assegnato'); dopo(); }));
  };
  disegna();
}
// ---------- nodi senza lotta ----------
function offertaStrumenti() {
  const m = run.mappa, out = new Set();
  const tipiSquadra = [...new Set(run.squadra.flatMap(x => Dex.species.get(x.set.species).types))];
  out.add(STRUMENTI_TIPO[pesca(tipiSquadra)] || pesca(STRUMENTI_BASE));            // uno legato ai tuoi tipi
  while (out.size < 3) out.add(pesca(m >= 2 && Math.random() < Math.min(0.6, 0.1 + m * 0.07) ? STRUMENTI_FORTI : STRUMENTI_BASE));
  return mischia([...out]);
}
// Le offerte restano salvate nel nodo: tornare indietro o ricaricare non ne estrae di nuove
function offertaFissa(gen) { if (!run.offerta || run.offerta.strato !== run.strato || run.offerta.mappa !== run.mappa) { run.offerta = { mappa: run.mappa, strato: run.strato, v: gen() }; salvaRun(); } return run.offerta.v; }
function nodoCattura() {
  const lv = livelloCattura(), inSquadra = run.squadra.map(m => Dex.species.get(m.set.species).baseSpecies);
  const sets = offertaFissa(() => {
    const out = [];
    for (const id of mischia(poolMappa().filter(id => !inSquadra.includes(Dex.species.get(id).baseSpecies)))) {
      if (!out.some(s => Dex.species.get(s.species).baseSpecies === Dex.species.get(id).baseSpecies)) out.push(creaSet(id, lv));
      if (out.length >= 3) break;
    }
    return out;
  });
  catturaDa(sets, 'Zona di cattura', avanza);
}
function catturaDa(sets, titolo, dopo) {
  app.innerHTML = `${testata(esc(titolo))}<p class="mu">${sets.length > 1 ? 'Scegli chi catturare.' : ''} ${run.squadra.length >= 6 ? 'Squadra piena: dovrai lasciarne andare uno.' : ''}</p>
    <div class="griglia">${sets.map((set, i) => schedaSpecie(set.species, `<div><b>Lv ${set.level}</b></div><div class="mu">${set.moves.map(x => esc(nMossa(x))).join(' · ')}<br>${esc(nAbil(set.ability))}</div>`).replace('data-sp=', `data-k="${i}" data-sp=`)).join('')}</div>
    <p><button id="salta">Non catturare</button></p>`;
  app.querySelectorAll('[data-k]').forEach(c => c.addEventListener('click', () => {
    const set = JSON.parse(JSON.stringify(sets[+c.dataset.k])); set.item = '';
    const nuovo = { set, hp: 1, uid: Math.random().toString(36).slice(2) };
    if (run.squadra.length < 6) { run.squadra.push(nuovo); toast(`${set.name} si unisce alla squadra!`); return dopo(); }
    sceltaPokemon(`Squadra piena: chi lasci andare per far posto a ${set.name}?`, m => { run.squadra[run.squadra.indexOf(m)] = nuovo; toast(`${set.name} si unisce alla squadra!`); dopo(); }, () => catturaDa(sets, titolo, dopo));
  }));
  $('#salta').addEventListener('click', dopo);
}
function nodoScambio() {
  // per ognuno dei tuoi Pokémon un'offerta misteriosa: specie della mappa successiva, 3 livelli in più
  const offerte = offertaFissa(() => run.squadra.map(m => { const s = creaSet(pesca(poolMappa(Math.min(8, run.mappa + 1))), m.set.level + 3); return { uid: m.uid, set: s, tipo: pesca(Dex.species.get(s.species).types) }; }));
  app.innerHTML = `${testata('Scambio')}<p class="mu">Un allenatore ti offre un Pokémon misterioso, 3 livelli più alto di quello che cedi. Vedi solo uno dei suoi tipi. Lo strumento resta al nuovo arrivato.</p>
    <div class="griglia">${run.squadra.map((m, i) => { const o = offerte.find(x => x.uid === m.uid); return o ? `<div class="card click" data-sc="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)} <span class="mu">Lv ${m.set.level}</span></div><div class="mu">in cambio di</div></div></div><div class="riga">${iconaPoke('', 'grande')} ${tipoHTML(o.tipo)} <b>Lv ${o.set.level}</b></div></div>` : ''; }).join('')}</div>
    <p><button id="salta">Rifiuta</button></p>`;
  app.querySelectorAll('[data-sc]').forEach(c => c.addEventListener('click', () => {
    const m = run.squadra[+c.dataset.sc], o = offerte.find(x => x.uid === m.uid);
    o.set.item = m.set.item; run.squadra[+c.dataset.sc] = { set: o.set, hp: 1, uid: Math.random().toString(36).slice(2) };
    salvaRun();
    app.innerHTML = `${testata('Scambio fatto!')}<div class="card"><div class="poke">${miniatura(o.set.species)}<div><div class="nome">${esc(o.set.name)} <span class="mu">Lv ${o.set.level}</span></div>${Dex.species.get(o.set.species).types.map(tipoHTML).join('')}</div></div><div class="mu">${o.set.moves.map(x => esc(nMossa(x))).join(' · ')}</div></div><p><button class="pri" id="ok">Prosegui</button></p>`;
    $('#ok').addEventListener('click', avanza);
  }));
  $('#salta').addEventListener('click', avanza);
}
let MOSSE = null;
const caricaMosse = () => MOSSE ? Promise.resolve(MOSSE) : fetch('engine/mosse.json').then(r => r.json()).then(d => (MOSSE = d));
function proposteMosse(m) {
  const sp = Dex.species.get(m.set.species), p = run.mappa;
  const note = new Set(m.set.moves.map(x => Dex.moves.get(x).id));
  const tetto = [75, 80, 90, 95, 100, 110, 120, 999, 999][Math.min(p, 8)];                    // potenza massima proposta
  const fisico = sp.baseStats.atk >= sp.baseStats.spa;
  const tutte = (MOSSE[sp.id] || MOSSE[Dex.species.get(sp.baseSpecies).id] || []).map(x => Dex.moves.get(x))
    .filter(mv => mv.exists && !note.has(mv.id) && !mv.isNonstandard && !mv.isZ && !mv.isMax);
  const attacchi = tutte.filter(mv => mv.category !== 'Status' && (mv.basePower >= 50 || mv.priority > 0) && mv.basePower <= tetto && !mv.flags.charge && !mv.selfdestruct && !mv.ohko);
  const valore = mv => mv.basePower * (sp.types.includes(mv.type) ? 1.5 : 1) * ((mv.category === 'Physical') === fisico ? 1.2 : 0.7) * (mv.accuracy === true ? 1 : mv.accuracy / 100) * (0.7 + Math.random() * 0.6);
  const tipiNoti = new Set(m.set.moves.map(x => Dex.moves.get(x)).filter(mv => mv.category !== 'Status').map(mv => mv.type));
  const out = [];
  const migliore = l => l.sort((a, b) => valore(b) - valore(a)).find(mv => !out.includes(mv));
  const stab = migliore(attacchi.filter(mv => sp.types.includes(mv.type))); if (stab) out.push(stab);
  const cop = migliore(attacchi.filter(mv => !sp.types.includes(mv.type) && !tipiNoti.has(mv.type))); if (cop) out.push(cop);
  const stato = pesca(tutte.filter(mv => STATO_UTILI.includes(mv.id) && !out.includes(mv))); if (stato) out.push(stato);
  while (out.length < 3) { const x = migliore(attacchi.length ? attacchi : tutte); if (!x) break; out.push(x); }
  return out;
}
function nodoMosse(dopo, annulla) {
  caricaMosse().then(() => sceltaPokemon('Chi impara una nuova mossa?', m => {
    const prop = proposteMosse(m);
    if (!prop.length) { toast('Non ha nuove mosse da imparare'); return nodoMosse(dopo, annulla); }
    const desc = mv => `${tipoHTML(mv.type)} ${mv.category === 'Status' ? 'Stato' : (mv.category === 'Physical' ? 'Fisico ' : 'Speciale ') + mv.basePower}${mv.accuracy === true ? '' : ' · Prec ' + mv.accuracy}<br><span class="mu">${esc(dMossa(mv.id))}</span>`;
    let scelta = null;
    const disegna = () => {
      app.innerHTML = `${testata(esc(m.set.name) + ' può imparare…')}
        <div class="griglia">${prop.map((mv, i) => `<div class="card click ${scelta === i ? 'sel' : ''}" data-mn="${i}"><div class="nome">${esc(nMossa(mv.id))}</div><div>${desc(mv)}</div></div>`).join('')}</div>
        ${scelta === null ? '' : `<h2>Quale mossa dimentica?</h2><div class="griglia">${m.set.moves.map((x, i) => { const mv = Dex.moves.get(x); return `<div class="card click" data-dim="${i}"><div class="nome">${esc(nMossa(mv.id))}</div><div>${desc(mv)}</div></div>`; }).join('')}</div>`}
        <p><button id="ann">Lascia perdere</button></p>`;
      app.querySelectorAll('[data-mn]').forEach(c => c.addEventListener('click', () => { scelta = +c.dataset.mn; disegna(); }));
      app.querySelectorAll('[data-dim]').forEach(c => c.addEventListener('click', () => {
        const nuova = prop[scelta]; m.set.moves[+c.dataset.dim] = nuova.id; toast(`${m.set.name} ha imparato ${nMossa(nuova.id)}!`); salvaRun(); dopo();
      }));
      $('#ann').addEventListener('click', annulla);
    };
    disegna();
  }, annulla)).catch(() => { toast('Impossibile caricare le mosse'); annulla(); });
}
// ---------- fine scalata ----------
function fine(vetta) {
  const med = run.medaglie.length, consiglio = run.mappa >= 8 ? (vetta ? 5 : run.boss || 0) : 0;
  const punti = med * 3 + consiglio * 4 + (vetta ? 20 : 0) + Math.max(0, run.strato + 1);
  const valore = med * 10 + consiglio;
  meta.punti += punti; if (vetta) meta.vittorie++;
  if (valore >= (meta.recordValore || 0)) { meta.recordValore = valore; meta.recordTesto = vetta ? 'Vetta conquistata' : consiglio ? `Vetta, ${consiglio}/5` : `${med} medaglie`; }
  salvaMeta();
  const squadra = run.squadra; run = null; salvaRun();
  app.innerHTML = `${testata(vetta ? 'Hai conquistato la Vetta!' : 'Scalata finita')}
    <p>${vetta ? 'Hai battuto il Consiglio e la Campionessa.' : `Medaglie ottenute: ${med}${consiglio ? `, membri del Consiglio battuti: ${consiglio}` : ''}.`} Guadagni <b>${punti} ${punti === 1 ? 'punto' : 'punti'}</b>.</p>
    <div class="griglia">${squadra.map(m => `<div class="card"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">Lv ${m.set.level}</div></div></div></div>`).join('')}</div>
    <p><button class="pri" id="ok">Torna al menu</button></p>`;
  $('#ok').addEventListener('click', home);
}

// ---------- avvio ----------
home();
