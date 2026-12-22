// Scalata — roguelite di lotte Pokémon. Le lotte usano il motore di Pokémon Showdown (engine/showdown.js).
// Struttura: 8 mappe a rami, una per palestra, poi la mappa dei Superquattro e quella del Campione.
import { Battle, Dex } from './engine/showdown.js';
import { formaBase, evoluzioni, livelloEvoluzione, stadio, forza, BASI, LINEE } from './linee.js';
import { testataCon, FORMATO, gen, $, app, TIPI, STRUMENTI_BASE, STRUMENTI_FORTI, STRUMENTI_TIPO, STATO_UTILI, NOMI_ALLEN, CLASSI, rnd, pesca, mischia, esc, toast, tipoHTML, nMossa, nStrum, nAbil, dMossa, dStrum, bst, sprite, miniatura, iconaPoke, daFoglio, iconaStrum, png, ritratto, BALL, POOL, leggendario, sceltaIA, apriLotta, conduci } from './comune.js';

const N_MAPPE = 10, SUPER = 8, FINALE = 9;   // 8 palestre, i Superquattro, il Campione
const CHIAVE_RUN = 'scalata2-run', CHIAVE_META = 'scalata-meta';
// ---------- dati e utilità ----------
const SBLOCCHI = [
  { id: 'starter', nome: 'Una scelta in più del primo Pokémon', costo: 15, max: 2 },
  { id: 'pozioni', nome: '+1 Pozione a inizio scalata', costo: 10, max: 3 },
  { id: 'revive', nome: '+1 Revitalizzante a inizio scalata', costo: 20, max: 2 },
  { id: 'strum', nome: 'Il primo Pokémon parte con uno strumento', costo: 25, max: 1 },
  { id: 'cambio', nome: '+1 nuova estrazione delle ricompense per scalata', costo: 20, max: 2 },
];

const luogo = m => m === FINALE ? ['Cima del Campione', 'skypillar'] : m === SUPER ? ['Via dei Superquattro', 'elite4drake'] : AMBIENTI[run?.ambienti?.[m] ?? m];
const sfondoMappa = (m = run ? run.mappa : FINALE) => luogo(m)[1];
const testata = (...a) => testataCon(sfondoMappa(), ...a);

// ---------- salvataggi ----------
const meta = Object.assign({ punti: 0, record: 0, scalate: 0, vittorie: 0, sb: {}, dex: {}, compagni: [] }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
let run = JSON.parse(localStorage.getItem(CHIAVE_RUN) || 'null');
if (run?.mappa === SUPER && run.grafo?.strati.at(-1)[0].boss === 4) {      // partite iniziate quando il Campione era nella stessa mappa
  run.grafo.strati.pop(); run.grafo.archi.pop();
  if (run.strato >= run.grafo.strati.length) Object.assign(run, { mappa: FINALE, strato: -1, pos: null, grafo: null, percorso: [], boss: 0, inCorso: null, premio: null });
}
const salvaRun = () => { if (!run) return localStorage.removeItem(CHIAVE_RUN); segna(run.squadra.map(m => m.set.species), 2); localStorage.setItem(CHIAVE_RUN, JSON.stringify(run)); };
// ---------- Pokédex e compagni conservati ----------
const NEL_DEX = LINEE.filter(id => !Dex.species.get(id).tags.includes('Restricted Legendary')), IN_DEX = new Set(NEL_DEX);
/** Registra nel Pokédex: 1 = visto, 2 = catturato. Le forme solo estetiche valgono come la specie. */
function segna(specie, stato) {
  let nuovo = false;
  for (const nome of specie) {
    const s = Dex.species.get(nome), id = IN_DEX.has(s.id) ? s.id : Dex.species.get(s.baseSpecies).id;
    if (IN_DEX.has(id) && (meta.dex[id] || 0) < stato) { meta.dex[id] = stato; nuovo = true; }
  }
  if (nuovo) salvaMeta();
}
/** Conserva la forma base dei Pokémon in squadra per le prossime scalate; i leggendari solo a Lega vinta. Restituisce i nuovi. */
function conserva(squadra, vetta) {
  const nuovi = [];
  for (const m of squadra) {
    const s = Dex.species.get(m.set.species), id = formaBase(IN_DEX.has(s.id) ? s.id : s.baseSpecies);
    if (leggendario(Dex.species.get(id)) && !vetta || meta.compagni.includes(id)) continue;
    meta.compagni.push(id); nuovi.push(id);
  }
  if (nuovi.length) { segna(nuovi, 2); salvaMeta(); }
  return nuovi;
}
const nomi = l => l.map(id => Dex.species.get(id).name).join(', ');
const sb = id => meta.sb[id] || 0;
// ---------- palestre e Lega ----------
const CAPI = [
  { nome: 'Ardesia', sprite: 'hiker' }, { nome: 'Corallo', sprite: 'swimmerf' }, { nome: 'Fulvio', sprite: 'blackbelt' }, { nome: 'Selene', sprite: 'psychicf' },
  { nome: 'Rovo', sprite: 'camper' }, { nome: 'Ginestra', sprite: 'beauty' }, { nome: 'Ottone', sprite: 'worker' }, { nome: 'Brina', sprite: 'skier' },
  { nome: 'Ettore', sprite: 'scientist' }, { nome: 'Nevio', sprite: 'guitarist' }, { nome: 'Marina', sprite: 'parasollady' }, { nome: 'Tino', sprite: 'sailor' },
  { nome: 'Falco', sprite: 'birdkeeper' }, { nome: 'Vera', sprite: 'battlegirl' }, { nome: 'Bruno', sprite: 'roughneck' }, { nome: 'Lilla', sprite: 'gardener' },
];
const LEGA = [
  { nome: 'Oberon', titolo: 'Superquattro', sprite: 'gentleman' }, { nome: 'Morgana', titolo: 'Superquattro', sprite: 'madame' },
  { nome: 'Tancredi', titolo: 'Superquattro', sprite: 'dragontamer' }, { nome: 'Isotta', titolo: 'Superquattro', sprite: 'lady' },
  { nome: 'Aurora', titolo: 'Campionessa', sprite: 'acetrainerf' },
];
// nome e sfondo; a ogni scalata se ne estraggono 8 in ordine casuale
const AMBIENTI = [['Sentiero del Muschio', 'forest'], ['Costa Ventosa', 'beach'], ['Gole Rosse', 'earthycave'], ['Bosco Lunare', 'darkmeadow'], ['Altopiano', 'meadow'], ['Valle delle Rovine', 'orasdesert'], ['Città d\'Acciaio', 'city'], ['Ghiacciaio', 'icecave'],
  ['Borgo sul Canale', 'aquacordetown'], ['Grotta Umida', 'dampcave'], ['Porto Notturno', 'darkcity'], ['Baia delle Stelle', 'darkbeach'], ['Dune Dorate', 'desert'], ['Mare Aperto', 'orassea'], ['Biblioteca Antica', 'library']];
const capoDi = m => CAPI[run.capi?.[m] ?? m];
const BOSS_LV = 6;   // quanto salgono i livelli dentro una mappa

// ---------- specie, livelli e squadre ----------
// Tutti partono dallo stadio base e si evolvono con i livelli, tu e gli avversari: per ogni mappa la forza minima e massima delle specie
const FORZA = [[0, 350], [0, 430], [270, 470], [300, 500], [340, 520], [400, 545], [430, 600], [450, 600], [470, 999], [480, 999]];
/** Le specie che si incontrano a un certo livello, ognuna allo stadio giusto. Nella Lega anche i leggendari. */
function incontri(lv = livRif(), m = run.mappa) {
  const [da, a] = FORZA[m], l = BASI.map(b => stadio(b, lv)).filter(id => forza(id) >= da && forza(id) <= a);
  return m >= SUPER ? l.concat(POOL.filter(id => { const s = Dex.species.get(id); return leggendario(s) && !s.tags.includes('Restricted Legendary'); })) : l;
}
const poolLeggendari = () => POOL.filter(id => { const s = Dex.species.get(id); return leggendario(s) && !s.tags.includes('Restricted Legendary') && !s.tags.includes('Mythical'); });
// ---------- set: le mosse crescono con il livello ----------
const GRADI = [18, 28, 40, 55], TETTI = [60, 75, 90, 100, 130];      // a questi livelli sale la potenza massima delle mosse
const grado = lv => GRADI.filter(x => lv >= x).length;
const usabile = mv => mv.category !== 'Status' && mv.basePower >= 20 && !mv.flags.charge && !mv.flags.recharge && !mv.selfdestruct && !mv.ohko && !mv.mindBlownRecoil && !['focuspunch', 'dreameater', 'belch', 'steelroller', 'lastresort', 'synchronoise', 'fakeout', 'firstimpression', 'suckerpunch', 'upperhand'].includes(mv.id);
const mosseDi = specie => { const s = Dex.species.get(specie); return (MOSSE[s.id] || MOSSE[Dex.species.get(s.baseSpecies).id] || []).map(x => Dex.moves.get(x)).filter(mv => mv.exists && !mv.isNonstandard && !mv.isZ && !mv.isMax); };
const colpi = mv => mv.multihit ? (Array.isArray(mv.multihit) ? 3 : mv.multihit) : 1;
const valoreMossa = (mv, s) => mv.basePower * colpi(mv) * (s.types.includes(mv.type) ? 1.5 : 1) * ((mv.category === 'Physical') === (s.baseStats.atk >= s.baseStats.spa) ? 1.2 : .7) * (mv.accuracy === true ? 1 : mv.accuracy / 100);
function creaSet(specie, livello) {
  const lv = Math.max(1, Math.min(100, Math.round(livello))); let s = Dex.species.get(specie);
  if (lv >= GRADI[3] && gen.randomSets[s.id]) {      // squadre mature: i set delle Random Battle
    const set = gen.randomSet(s.id); set.level = lv; set.name = Dex.species.get(set.species).name;
    delete set.shiny; delete set.role; delete set.speciesId; return set;
  }
  const mosse = mosseDi(s.id), tetto = TETTI[grado(lv)], scelte = [], st = v => ({ hp: v, atk: v, def: v, spa: v, spd: v, spe: v });
  const attacchi = mosse.filter(mv => usabile(mv) && mv.basePower * colpi(mv) <= tetto);
  for (let i = 0; i < 3; i++) {
    const v = attacchi.filter(x => !scelte.includes(x)).map(x => [valoreMossa(x, s) * (scelte.some(y => y.type === x.type) ? .45 : 1) * (.75 + Math.random() * .5), x]).sort((a, b) => b[0] - a[0])[0];
    if (v) scelte.push(v[1]);
  }
  for (const l of [mosse.filter(mv => STATO_UTILI.includes(mv.id)), attacchi, mosse.filter(mv => mv.category !== 'Status'), mosse]) while (scelte.length < 4) { const mv = pesca(l.filter(x => !scelte.includes(x))); if (!mv) break; scelte.push(mv); }
  return { name: s.name, species: s.name, gender: '', level: lv, moves: scelte.map(x => x.id), ability: pesca([s.abilities[0], s.abilities[1]].filter(Boolean)), evs: st(84), ivs: st(31), nature: 'Serious', teraType: s.types[0], item: '' };
}
/** Ai livelli di GRADI le mosse d'attacco deboli diventano da sole una mossa più forte dello stesso tipo. Restituisce i cambi. */
function potenzia(m) {
  const g = grado(m.set.level), cambi = [];
  if (g <= (m.grado ?? grado(m.set.level))) { m.grado = g; return cambi; }
  m.grado = g; const s = Dex.species.get(m.set.species), tetto = TETTI[g];
  m.set.moves.forEach((x, i) => {
    const mv = Dex.moves.get(x);
    if (!usabile(mv) || mv.priority > 0 || mv.selfSwitch || mv.drain || mv.basePower * colpi(mv) >= tetto * .85) return;
    const note = m.set.moves.map(y => Dex.moves.get(y).id);
    const n = mosseDi(s.id).filter(y => usabile(y) && y.type === mv.type && !note.includes(y.id) && !(y.priority < 0) && y.basePower * colpi(y) <= tetto && valoreMossa(y, s) > valoreMossa(mv, s) * 1.15).sort((a, b) => valoreMossa(b, s) - valoreMossa(a, s))[0];
    if (n) { m.set.moves[i] = n.id; cambi.push([mv.id, n.id]); }
  });
  return cambi;
}
function nuovoMembro(specie, livello, item = '') {
  const set = creaSet(specie, livello); set.item = item; segna([set.species], 2);   // i tuoi Pokémon partono senza strumento: li trovi lungo la strada
  return { set, hp: 1, uid: Math.random().toString(36).slice(2), grado: grado(set.level) };
}
/** Il primo compagno parte dallo stadio base: le specie deboli un po' più in alto, quelle forti più in basso. */
const livelloCompagno = id => Math.max(8, Math.min(16, Math.round(14 - (forza(id) - 310) / 45)));
// Curva dei livelli: +8 per mappa; dentro la mappa salgono in modo regolare fino al capopalestra, qualunque sia il numero di strati
const livRif = (m = run.mappa, s = Math.max(0, run.strato)) => { const n = (run.grafo?.strati.length || 7) - 1; return Math.min(100, 10 + m * 8 + Math.round(Math.min(s, n) / n * BOSS_LV)); };
const SCARTO = { selvatico: -2, allenatore: 0, elite: 2, leggendario: 3, sfida: 4, boss: 0 };
const livelloNemico = tipo => Math.min(100, livRif() + (SCARTO[tipo] || 0));
function quantiNemici(tipo) {
  const m = run.mappa;
  if (tipo === 'selvatico' || tipo === 'leggendario') return 1;
  if (tipo === 'sfida') return 6;
  if (tipo === 'boss') return m < SUPER ? [2, 3, 3, 4, 4, 5, 5, 6][m] : m === SUPER ? [5, 5, 6, 6][run.boss || 0] : 6;
  return Math.min(6, [1, 2, 2, 3, 3, 4, 4, 5, 5, 5][m] + (tipo === 'elite' ? 1 : 0) + (m >= 2 && rnd(3) === 0 ? 1 : 0));
}
const livelloMedio = () => { const v = run.squadra.map(m => m.set.level); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const livelloCattura = () => Math.max(3, livRif() - 1);   // come in Pokelike: dipende dalla posizione sulla mappa

// ---------- schermata iniziale ----------
const avanzamento = r => r.mappa === FINALE ? 'sfida al Campione' : r.mappa === SUPER ? `Superquattro (${r.boss || 0}/4)` : `${r.medaglie.length} medaglie`;
export function home() {
  app.innerHTML = `
    ${testata('Scalata', 'Otto palestre, i Superquattro, il Campione', `<div class="eroi">${(run ? run.squadra.map(m => m.set.species) : ['venusaur', 'charizard', 'blastoise']).slice(0, 3).map(x => `<img src="${sprite(x)}" alt="">`).join('')}</div><button id="modi">Modalità</button>`)}
    <p>Roguelite di lotte Pokémon. Parti con un Pokémon allo stadio base: con i livelli si evolve e le sue mosse si potenziano, e lo stesso vale per gli avversari. Ogni mappa finisce con una palestra; dopo otto medaglie ti aspettano i Superquattro e il Campione. Se tutta la squadra va KO la scalata finisce, ma i punti restano.</p>
    <div class="riga"><span class="chip">Record: ${meta.recordTesto || '—'}</span><span class="chip">Scalate: ${meta.scalate}</span><span class="chip">Leghe vinte: ${meta.vittorie}</span><span class="chip">Punti: ${meta.punti}</span></div>
    <h2>${run ? 'Scalata in corso' : 'Nuova scalata'}</h2>
    <div class="riga">${run ? `<button class="pri" id="cont">Continua (${esc(luogo(run.mappa)[0])}, ${avanzamento(run)})</button><button id="abb">Abbandona</button>` : '<button class="pri" id="nuova">Inizia</button>'}<button id="dex">Pokédex (${NEL_DEX.filter(id => meta.dex[id] === 2).length}/${NEL_DEX.length})</button></div>
    <h2>Potenziamenti permanenti</h2>
    <div class="griglia">${SBLOCCHI.map(s => `<div class="card"><div>${s.nome}</div><div class="mu">Livello ${sb(s.id)}/${s.max}</div>
      <button data-sb="${s.id}" ${sb(s.id) >= s.max || meta.punti < s.costo ? 'disabled' : ''}>${sb(s.id) >= s.max ? 'Completo' : `Compra (${s.costo} punti)`}</button></div>`).join('')}</div>
    <p class="mu" style="margin-top:18px">Motore di lotta: <a href="https://github.com/smogon/pokemon-showdown" style="color:var(--ac)">Pokémon Showdown</a> (licenza MIT). Sprite, icone e animazioni: Pokémon Showdown. Gioco amatoriale non ufficiale. <a href="https://ciampaxxo.github.io/Pokerole-Companion-app/" style="color:var(--ac)">Master Pokérole</a></p>`;
  $('#modi').addEventListener('click', () => dispatchEvent(new Event('modalita')));
  $('#dex').addEventListener('click', pokedex);
  $('#cont')?.addEventListener('click', riprendi);
  $('#abb')?.addEventListener('click', () => { if (confirm('Abbandonare la scalata? Ricevi comunque i punti guadagnati.')) fine(false); });
  $('#nuova')?.addEventListener('click', sceltaStarter);
  app.querySelectorAll('[data-sb]').forEach(b => b.addEventListener('click', () => {
    const s = SBLOCCHI.find(x => x.id === b.dataset.sb); meta.punti -= s.costo; meta.sb[s.id] = sb(s.id) + 1; salvaMeta(); home();
  }));
}
function pokedex() {
  const TAB = [['tutti', 'Tutti', () => true], ['visti', 'Visti', id => meta.dex[id]], ['presi', 'Catturati', id => meta.dex[id] === 2], ['comp', 'Conservati', id => meta.compagni.includes(id)]];
  let tab = 'tutti';
  const disegna = () => {
    const l = NEL_DEX.filter(TAB.find(t => t[0] === tab)[2]);
    app.innerHTML = `${testata('Pokédex', `Visti ${NEL_DEX.filter(TAB[1][2]).length}, catturati ${NEL_DEX.filter(TAB[2][2]).length} su ${NEL_DEX.length}`, '<button id="esci">Indietro</button>')}
      <div class="riga">${TAB.map(([id, n]) => `<button data-tab="${id}" class="${id === tab ? 'pri' : ''}" aria-pressed="${id === tab}">${n}</button>`).join('')}</div>
      <div class="dex">${l.map(id => { const st = meta.dex[id] || 0, s = Dex.species.get(id); return `<button class="voce s${st}" ${st ? `data-d="${id}"` : 'disabled'} aria-label="${st ? esc(s.name) : 'Non ancora visto'}">${iconaPoke(id)}<small>${st ? esc(s.name) : '?'}</small>${st === 2 ? BALL : ''}</button>`; }).join('') || '<p class="mu">Ancora nessuno.</p>'}</div><dialog id="voce"></dialog>`;
    $('#esci').addEventListener('click', home);
    app.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; disegna(); }));
    app.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.d, d = $('#voce'), evo = evoluzioni(id);
      d.innerHTML = `${schedaSpecie(id).replace('card click', 'card')}<p class="mu">${meta.dex[id] === 2 ? 'Catturato.' : 'Visto, non ancora catturato.'} ${meta.compagni.includes(id) ? `Conservato: puoi iniziare una scalata con lui.${evo.length ? ` Si evolve al livello ${livelloEvoluzione(id)}.` : ''}` : ''}</p><button class="pri">Chiudi</button>`;
      d.onclick = e => { if (e.target === d || e.target.matches('button')) d.close(); };
      d.showModal();
    }));
  };
  disegna(); scrollTo(0, 0);
}
async function sceltaStarter() {
  if (!await mossePronte()) return;
  const n = 3 + sb('starter');
  // stadi base che si evolvono, di forza simile e capaci di attaccare
  const cand = mischia(BASI.filter(id => evoluzioni(id).length && forza(id) >= 285 && forza(id) <= 345 && mosseDi(id).filter(mv => usabile(mv) && mv.basePower <= 60 && Dex.species.get(id).types.includes(mv.type)).length));
  const opz = [];
  for (const id of cand) { const t = Dex.species.get(id).types[0]; if (!opz.some(o => Dex.species.get(o).types[0] === t)) opz.push(id); if (opz.length >= n) break; }
  app.innerHTML = `${testata('Scegli il primo compagno', 'Stadio base, si evolverà con i livelli')}<p class="mu">Il resto della squadra lo catturerai per strada (massimo 6).</p>
    <div class="griglia">${opz.map(id => schedaSpecie(id, `<div><b>Lv ${livelloCompagno(id)}</b></div>`)).join('')}</div>
    <h2>I tuoi compagni conservati</h2><p class="mu">${meta.compagni.length ? 'Ripartono dallo stadio base.' : 'A ogni medaglia conservi la forma base di tutta la squadra e potrai iniziare con uno di loro. I leggendari si conservano solo vincendo la Lega.'}</p>
    <div class="griglia">${meta.compagni.slice().sort((a, b) => Dex.species.get(a).num - Dex.species.get(b).num).map(id => schedaSpecie(id, `<div><b>Lv ${livelloCompagno(id)}</b></div>`).replace('data-sp=', 'data-mio data-sp=')).join('')}</div><p><button id="ind">Indietro</button></p>`;
  segna(opz, 1);
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => {
    const m = nuovoMembro(c.dataset.sp, livelloCompagno(c.dataset.sp), sb('strum') ? pesca(STRUMENTI_BASE) : '');
    run = { mappa: 0, strato: -1, pos: null, grafo: null, medaglie: [], boss: 0, squadra: [m], borsa: { pozione: 2 + sb('pozioni'), revive: sb('revive') }, cambi: sb('cambio'), tipiBoss: tipiCapi(), ambienti: mischia([...AMBIENTI.keys()]).slice(0, 8), capi: mischia([...CAPI.keys()]).slice(0, 8) };
    meta.scalate++; salvaMeta(); salvaRun(); mappa();
  }));
  $('#ind').addEventListener('click', home);
}
function tipiCapi() {   // un tipo diverso per ogni capopalestra e per ogni Superquattro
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
  tesoro: [png('focus-band'), 'Tesoro', 'Uno strumento a scelta tra i più forti.'],
  dojo: [ritratto('blackbelt'), 'Allenamento speciale', 'Tutta la squadra sale di 3 livelli.'],
  sfida: [ritratto('veteran'), 'Rivale', 'Sei Pokémon scelti bene, tutti con uno strumento. Premio grande, ma poi arrivi dal Campione così come sei.'],
  boss: ['', 'Palestra', 'Vincendo ottieni la medaglia e la squadra viene curata.'],
};
const LOTTE = ['selvatico', 'allenatore', 'elite', 'leggendario', 'sfida'];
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
  if (m === FINALE) {      // due vie separate: a sinistra premi ricchi, una lotta dura e niente cure; a destra solo ricompense normali
    const q = mischia(['oggetti', 'mosse', 'scambio']);
    return { strati: [[{ tipo: 'tesoro' }, { tipo: q[0] }], [{ tipo: 'dojo' }, { tipo: q[1] }], [{ tipo: 'sfida' }, { tipo: q[2] }], [{ tipo: 'boss', boss: 4 }]], archi: [[[0, 0], [1, 1]], [[0, 0], [1, 1]], [[0, 0], [1, 0]]] };
  }
  // ogni mappa è diversa: numero di strati, larghezze e abbondanza dei vari nodi cambiano a ogni partita
  const larg = [];
  for (let n = m === SUPER ? 3 : 5 + rnd(3); larg.length < n;) { const w = pesca([2, 3, 3, 4, 4]); if (w !== larg.at(-1) || w === 3 && rnd(3) === 0) larg.push(w); }
  larg[0] = Math.max(3, larg[0]); if (m < SUPER) larg[larg.length - 1] = 2;
  const pesi = Object.fromEntries(Object.entries(PESI[Math.min(m, PESI.length - 1)]).map(([t, w]) => [t, w * (.5 + Math.random() * 1.2)]));
  const strati = larg.map((w, s) => {
    const fila = [];
    for (let i = 0; i < w; i++) fila.push({ tipo: estrai(pesi, fila.length >= 2 ? fila.map(n => n.tipo).filter(t => t !== 'allenatore') : []) });
    if (w >= 3 && !fila.some(n => LOTTE.includes(n.tipo))) fila[rnd(w)].tipo = 'allenatore';     // ogni strato largo ha almeno una lotta
    fila.forEach(n => { n.dx = Math.round((Math.random() - .5) * 26 / w * 10) / 10; n.dy = Math.round((Math.random() - .5) * 22); });      // piccoli scarti: la strada non è una griglia
    return fila;
  });
  if (m === 0) strati[0][rnd(strati[0].length)].tipo = 'cattura';                                               // si parte con una cattura a portata di mano
  if (m < SUPER) strati[strati.length - 1][rnd(2)].tipo = 'centro';                                 // un Centro Pokémon prima della palestra
  else strati[strati.length - 1][rnd(strati[strati.length - 1].length)].tipo = 'centro';
  for (const b of m === SUPER ? [0, 1, 2, 3] : [0]) strati.push([{ tipo: 'boss', boss: b }]);      // boss: posizione in LEGA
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
  const [ic, nome, desc] = n.tipo === 'boss' && run.mappa >= SUPER ? [ritratto(LEGA[n.boss].sprite), LEGA[n.boss].titolo + ' · ' + LEGA[n.boss].nome, n.boss === 4 ? 'Sei Pokémon di tipi diversi: è l\'ultima lotta.' : `Specialista ${TIPI[run.tipiBoss[8 + n.boss]][0]}. Vincendo la squadra viene curata.`]
    : n.tipo === 'boss' ? [ritratto(capoDi(run.mappa).sprite), 'Capopalestra ' + capoDi(run.mappa).nome, `Specialista ${TIPI[run.tipiBoss[run.mappa]][0]}. ${NODI.boss[2]}`] : NODI[n.tipo];
  return { ic, nome, desc };
}
const BREVI = { selvatico: 'Selvatico', allenatore: 'Allenatore', elite: 'Esperto', cattura: 'Cattura', oggetti: 'Strumenti', mosse: 'Mosse', scambio: 'Scambio', evento: 'Evento', leggendario: 'Leggendario', centro: 'Centro', tesoro: 'Tesoro', dojo: 'Allenamento', sfida: 'Rivale' };
/** Toccare un nodo illuminato lo sceglie subito. inquadra: porta in vista i nodi raggiungibili. */
function mappa(inquadra = true) {
  if (!run.grafo) { run.grafo = generaGrafo(run.mappa); salvaRun(); }
  const g = run.grafo, L = g.strati.length, H = 72, alt = (L + 1) * H;
  const prossimi = raggiungibili();
  const y = (s, i = 0) => alt - (s + 1) * H + (g.strati[s][i].dy || 0), x = (s, i) => (i + 0.5) / g.strati[s].length * 100 + (g.strati[s][i].dx || 0);
  const linee = g.archi.map((arr, s) => arr.map(([i, j]) => {
    const fatto = run.percorso?.[s] === i && run.percorso?.[s + 1] === j;
    return `<line x1="${x(s, i)}" y1="${y(s, i)}" x2="${x(s + 1, j)}" y2="${y(s + 1, j)}" class="${fatto ? 'fatto' : ''}"/>`;
  }).join('')).join('') + (run.strato < 0 ? g.strati[0].map((_, i) => `<line x1="50" y1="${alt - H / 2}" x2="${x(0, i)}" y2="${y(0, i)}"/>`).join('') : `<line x1="50" y1="${alt - H / 2}" x2="${x(0, run.percorso[0])}" y2="${y(0, run.percorso[0])}" class="fatto"/>`);
  const nodi = g.strati.map((fila, s) => fila.map((n, i) => {
    const inf = infoNodo(n), vis = run.percorso?.[s] === i && s <= run.strato, qui = s === run.strato + 1 && prossimi.includes(i);
    return `<button class="mnodo ${n.tipo === 'boss' ? 'mboss' : ''} ${vis ? 'vis' : ''} ${qui ? 'qui' : ''}" style="left:${x(s, i)}%;top:${y(s, i)}px" ${qui ? `data-n="${i}"` : 'tabindex="-1"'} title="${esc(inf.nome)}" aria-label="${esc(inf.nome + '. ' + inf.desc)}">${inf.ic}</button>${qui ? `<span class="mnome" style="left:${x(s, i)}%;top:${y(s, i) + (n.tipo === 'boss' ? 33 : 27)}px">${n.tipo === 'boss' ? esc((run.mappa >= SUPER ? LEGA[n.boss] : capoDi(run.mappa)).nome) : BREVI[n.tipo]}</span>` : ''}`;
  }).join('')).join('');
  const capo = g.strati.slice(run.strato + 1).flat().find(n => n.tipo === 'boss'), infC = capo && infoNodo(capo);
  app.innerHTML = `
    ${testata(esc(luogo(run.mappa)[0]), `Mappa ${run.mappa + 1} di ${N_MAPPE}, nemici intorno al livello ${livRif(run.mappa, run.strato + 1)}`, '<button id="esci">Menu</button>')}
    <div class="medaglie">${[...Array(8).keys()].map(i => `<img src="img/medaglie/m${i + 1}.png" alt="" class="${run.medaglie.includes(i) ? '' : 'spenta'}" title="${run.medaglie.includes(i) ? 'Medaglia di ' + capoDi(i).nome : 'Medaglia non ancora ottenuta'}">`).join('')}</div>
    <div class="mappa" style="height:${alt}px;--sf:url(img/sprites/gen6bgs/bg-${sfondoMappa()}.jpg)"><svg viewBox="0 0 100 ${alt}" preserveAspectRatio="none">${linee}</svg>${nodi}<span class="mstart" style="${run.strato < 0 ? `left:50%;top:${alt - H / 2}px` : `left:${x(run.strato, run.pos)}%;top:${y(run.strato, run.pos) - 26}px`}">${iconaPoke(run.squadra[0].set.species)}</span></div>
    ${run.mappa === FINALE ? `<p>${run.strato < 0 ? '<b>Due vie, da qui non si torna indietro.</b> A sinistra premi più ricchi, ma prima del Campione c\'è il Rivale e fino alla fine non potrai curarti. A destra ricompense normali e nessuna lotta.' : run.viaDura ? 'Via della sfida: niente cure fino al Campione.' : 'Via tranquilla: nessuna lotta prima del Campione.'}</p>` : ''}
    ${infC ? `<p class="mu">${esc(infC.nome)}: ${esc(infC.desc)}</p>` : ''}
    <details class="legenda"><summary>Che cosa trovi sulla mappa</summary>${Object.entries(NODI).filter(([t]) => !['boss', 'tesoro', 'dojo', 'sfida'].includes(t) || run.mappa === FINALE && t !== 'boss').map(([, [ic, n, d]]) => `<div class="riga"><span class="icnodo">${ic}</span><span style="flex:1"><b>${n}</b><br><span class="mu">${d}</span></span></div>`).join('')}</details>
    <h2>Squadra</h2>${squadraHTML(true)}
    <div class="riga" style="margin-top:8px"><span class="chip">${png('potion')} Pozioni: ${run.borsa.pozione}</span><span class="chip">${png('revive')} Revitalizzanti: ${run.borsa.revive}</span></div>`;
  $('#esci').addEventListener('click', home);
  app.querySelectorAll('[data-n]').forEach(c => c.addEventListener('click', () => entra(+c.dataset.n)));
  collegaSquadra(() => mappa(false));
  if (inquadra) app.querySelector('.mnodo.qui')?.scrollIntoView({ block: 'center' });
}
function squadraHTML(azioni) {
  return `<div class="griglia">${run.squadra.map((m, i) => {
    const sp = Dex.species.get(m.set.species), pct = Math.round(m.hp * 100);
    return `<div class="card"><div class="poke">${miniatura(sp.id)}<div style="flex:1"><div class="nome">${esc(sp.name)} <span class="mu">Lv ${m.set.level}</span></div>${sp.types.map(tipoHTML).join('')}
      <div class="barra" style="margin-top:4px"><i class="${pct < 25 ? 'b' : pct < 50 ? 'm' : ''}" style="width:${pct}%"></i></div></div></div>
      <div class="mu">${m.set.moves.map(id => esc(nMossa(id))).join(' · ')}<br>${m.set.item ? iconaStrum(m.set.item) + esc(nStrum(m.set.item)) : 'Nessuno strumento'} · ${esc(nAbil(m.set.ability))}</div>
      ${azioni ? `<div class="riga">${m.hp <= 0 ? `<button data-rev="${i}" ${run.borsa.revive && !run.viaDura ? '' : 'disabled'}>Revitalizza</button>` : `<button data-poz="${i}" ${run.borsa.pozione && m.hp < 1 && !run.viaDura ? '' : 'disabled'}>Pozione</button>`}${i ? `<button data-cap="${i}" title="Metti in testa alla squadra">In testa</button>` : ''}</div>` : ''}</div>`;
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
  run.percorso = run.percorso || []; run.percorso[s] = i; run.strato = s; run.pos = i; run.inCorso = nodo.tipo;
  if (run.mappa === FINALE && s === 0) run.viaDura = i === 0;
  salvaRun();
  esegui(nodo);
}
async function riprendi() {
  if (!await mossePronte()) return;
  if (run.inCorso === 'premio') return ricompense();
  if (run.inCorso === 'evoluzione') return avanza();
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
  if (nodo.tipo === 'tesoro') return sceltaStrumento(offertaFissa(() => mischia([...STRUMENTI_FORTI, 'Leftovers']).slice(0, 3)), 'Tesoro: scegli cosa prendere e a chi darlo', avanza, avanza);
  if (nodo.tipo === 'dojo') { run.squadra.forEach(m => { m.set.level = Math.min(100, m.set.level + 3); potenzia(m); }); toast('Tutta la squadra sale di 3 livelli!'); return avanza(); }
  if (nodo.tipo === 'boss') run.boss = nodo.boss;
  if (!run.squadra.some(m => m.hp > 0)) return fine(false);
  lotta(nodo.tipo);
}
/** Un Pokémon della squadra si evolve: se ci sono più strade si sceglie, poi può imparare una mossa. */
function evolvi(m) {
  const prima = Dex.species.get(m.set.species), opz = evoluzioni(prima.id);
  run.inCorso = 'evoluzione'; salvaRun();
  app.innerHTML = `${testata(`${esc(prima.name)} si evolve!`, opz.length > 1 ? 'Scegli in chi' : '')}<div class="griglia">${opz.map(id => schedaSpecie(id)).join('')}</div>`;
  scrollTo(0, 0);
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => {
    const s = Dex.species.get(c.dataset.sp), slot = Object.keys(prima.abilities).find(k => prima.abilities[k] === m.set.ability);
    Object.assign(m.set, { name: s.name, species: s.name, ability: s.abilities[slot] || s.abilities[0], teraType: s.types[0] });
    salvaRun(); toast(`${prima.name} si è evoluto in ${s.name}!`);
    nodoMosse(avanza, avanza, m);
  }, { once: true }));
}
function avanza() {
  // chi è rimasto indietro si allena lungo la strada: mai più di 2 livelli sotto la mappa, così le vie senza lotte restano giocabili
  const minimo = livRif() - 2;
  run.squadra.forEach(m => { if (m.set.level < minimo) { m.set.level = Math.min(minimo, m.set.level + 2); potenzia(m); } });
  const pronto = run.squadra.find(m => m.set.level >= livelloEvoluzione(m.set.species));
  if (pronto) return evolvi(pronto);
  run.inCorso = null; run.offerta = null;
  const g = run.grafo;
  if (run.strato + 1 >= g.strati.length) {                // finito l'ultimo strato: mappa successiva
    if (run.mappa >= FINALE) return fine(true);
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
    const id = pesca(incontri(livelloCattura())); const m = nuovoMembro(id, livelloCattura()); run.squadra.push(m);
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
  let pool = tipo === 'leggendario' ? poolLeggendari() : incontri(lv), info;
  if (tipo === 'boss') {
    const vetta = run.mappa >= SUPER, d = vetta ? LEGA[run.boss] : capoDi(run.mappa);
    const tipoBoss = vetta && run.boss === 4 ? null : run.tipiBoss[vetta ? 8 + run.boss : run.mappa];
    const conTipo = tipoBoss ? pool.filter(id => Dex.species.get(id).types.includes(tipoBoss)) : pool;
    if (conTipo.length >= n) pool = conTipo; else pool = conTipo.concat(mischia(pool).slice(0, n));
    info = { nome: d.nome, titolo: vetta ? d.titolo : 'Capopalestra', sprite: d.sprite, tipoBoss };
  } else if (tipo === 'selvatico' || tipo === 'leggendario') info = { nome: '', selvatico: true };
  else info = { nome: pesca(NOMI_ALLEN), titolo: tipo === 'elite' ? 'Allenatore esperto' : 'Allenatore', sprite: pesca(CLASSI) };
  if (tipo === 'sfida') {      // il Rivale: specie forti, tutte di tipo diverso
    pool = pool.filter(id => forza(id) >= 500); info = { nome: 'Leandro', titolo: 'Rivale', sprite: 'veteran' };
    const tipi = new Set(), scelti = []; for (const id of mischia(pool)) { const t = Dex.species.get(id).types; if (!t.some(x => tipi.has(x))) { t.forEach(x => tipi.add(x)); scelti.push(id); } }
    if (scelti.length >= n) pool = scelti;
  }
  const specie = [];
  for (const id of mischia(pool)) { if (!specie.some(x => Dex.species.get(x).baseSpecies === Dex.species.get(id).baseSpecies)) specie.push(id); if (specie.length >= n) break; }
  const team = specie.map((id, i) => {
    const capo = tipo === 'boss' && i === specie.length - 1;
    const s = creaSet(id, tipo === 'boss' ? lv - 2 + (capo ? run.mappa ? 2 : 1 : rnd(2)) : lv - rnd(2));
    // strumenti: pochi all'inizio, sempre più frequenti; il capo del capopalestra ne ha sempre uno
    if (tipo === 'selvatico' || tipo === 'leggendario') s.item = '';
    else if (capo || tipo === 'sfida' || Math.random() < (run.mappa - 1) * .12 + (tipo === 'boss' || tipo === 'elite' ? .2 : 0)) s.item ||= pesca([STRUMENTI_TIPO[Dex.species.get(s.species).types[0]], 'Sitrus Berry', 'Leftovers', ...(run.mappa >= 4 ? ['Life Orb', 'Expert Belt'] : [])]);
    else s.item = '';
    return s;
  });
  return { tipo, info, team };
}

// ---------- lotta ----------
async function lotta(tipo) {
  const avv = creaAvversario(tipo);
  const inCampo = run.squadra.filter(m => m.hp > 0);
  const battle = new Battle({ formatid: FORMATO });
  battle.setPlayer('p1', { name: 'Tu', team: inCampo.map(m => m.set) });
  battle.p1.pokemon.forEach((p, i) => p.sethp(Math.max(1, Math.round(inCampo[i].hp * p.maxhp))));
  battle.setPlayer('p2', { name: avv.info.selvatico ? 'Selvatico' : avv.info.nome, team: avv.team });
  const campo = apriLotta({
    ritratto: avv.info.sprite, titolo: avv.info.selvatico ? NODI[tipo][1] : avv.info.titolo + ' ' + avv.info.nome, sotto: luogo(run.mappa)[0],
    nome: avv.info.nome, selvatico: avv.info.selvatico, quanti: avv.team.length, sfondo: tipo === 'boss' && run.mappa < SUPER ? 'leaderwallace' : sfondoMappa(),
    intro: avv.info.selvatico ? `Appare un ${esc(avv.team[0].name)} selvatico!` : `${esc(avv.info.titolo)} ${esc(avv.info.nome)} ti sfida!`,
  });
  const { scrivi } = campo;
  function fineLotta() {
    const vinto = battle.winner === 'Tu';
    segna(battle.p2.pokemon.filter(p => p.isActive || p.previouslySwitchedIn > 0).map(p => p.set.species), 1);
    battle.p1.pokemon.forEach(p => { const m = inCampo.find(x => x.set === p.set); if (m) m.hp = p.fainted ? 0 : p.hp / p.maxhp; });
    if (!vinto) { scrivi('<b>Tutta la tua squadra è esausta…</b>'); salvaRun(); return setTimeout(() => { campo.chiudi(); fine(false); }, 1500); }
    // esperienza: livelli fissi per tipo di lotta, più un recupero per chi è indietro rispetto alla mappa
    const base = { selvatico: 1, allenatore: 2, elite: 3, leggendario: 2, sfida: 3, boss: 3 }[tipo], rif = livRif();
    const su = [];
    inCampo.forEach(m => { if (m.hp > 0) {
      const g = Math.max(0, Math.min(base + 4, base + Math.round((rif + 1 - m.set.level) / 2)));
      m.set.level = Math.min(100, m.set.level + g); if (g) su.push(`${esc(m.set.name)} +${g}`);
      if (!run.viaDura) m.hp = tipo === 'boss' ? 1 : Math.min(1, m.hp + 0.4);
    } });
    if (tipo === 'boss') run.squadra.forEach(m => m.hp = 1);       // dopo una palestra la squadra viene curata
    else if (!run.viaDura) inCampo.forEach(m => { if (m.hp <= 0) m.hp = 0.3; });      // chi è andato KO si rialza a fatica
    scrivi(`<b>Hai vinto!</b> ${su.length ? 'Livelli: ' + su.join(', ') + '.' : ''} ${tipo === 'boss' ? 'La squadra viene curata.' : run.viaDura ? 'Su questa via nessuno recupera PS.' : 'Chi era esausto si rialza con pochi PS, gli altri recuperano qualche PS.'}`);
    for (const m of inCampo) { const c = potenzia(m); if (c.length) scrivi(`Le mosse di ${esc(m.set.name)} si potenziano: ${c.map(([a, b]) => `${esc(nMossa(a))} diventa <b>${esc(nMossa(b))}</b>`).join(', ')}.`); }
    if (tipo === 'boss' && run.mappa < SUPER) { run.medaglie.push(run.mappa); scrivi(`Ottieni la medaglia di ${esc(capoDi(run.mappa).nome)}!`); const c = conserva(run.squadra, false); if (c.length) scrivi(`Compagni conservati per le prossime scalate: ${esc(nomi(c))}.`); }
    // il premio resta salvato: ricaricando la pagina non si rigioca la lotta
    const unisce = tipo === 'leggendario' || tipo === 'selvatico' && Math.random() < 0.4;
    run.premio = { tipo, set: unisce ? Object.assign(JSON.parse(JSON.stringify(avv.team[0])), { item: '' }) : null };
    run.inCorso = 'premio';
    if (tipo === 'boss' && run.mappa === FINALE) { salvaRun(); $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>'; return $('#avanti').addEventListener('click', () => { campo.chiudi(); fine(true); }); }
    salvaRun();
    $('#comandi').innerHTML = '<button class="pri" id="avanti">Avanti</button>';
    $('#avanti').addEventListener('click', () => { campo.chiudi(); ricompense(); });
  }

  await conduci(battle, campo, async () => sceltaIA(battle));
  fineLotta();
}
// ---------- ricompense ----------
// selvatico: a volte si unisce a te · allenatore: premio piccolo · esperto e capopalestra: premio grande · leggendario: si unisce a te
function ricompense() {
  const pr = run.premio; if (!pr) return avanza();
  const chiudi = () => { run.premio = null; salvaRun(); avanza(); };
  if (pr.tipo === 'selvatico' || pr.tipo === 'leggendario') {
    if (!pr.set) return chiudi();
    return catturaDa([pr.set], pr.tipo === 'leggendario' ? `${pr.set.name} ti ha riconosciuto: vuole unirsi a te!` : `${pr.set.name} vuole unirsi alla tua squadra!`, chiudi);
  }
  if (run.mappa === FINALE && pr.tipo === 'boss') return chiudi();
  const grande = pr.tipo !== 'allenatore';
  if (!pr.opz) {
    pr.opz = grande
      ? mischia([{ k: 'strumento', items: offertaStrumenti() }, { k: 'mossa' }, { k: 'caramelle', n: 3 }, pesca([{ k: 'revive', n: 2 }, { k: 'pozioni', n: 3 }])].filter(o => !run.viaDura || !['pozioni', 'revive'].includes(o.k))).slice(0, 3)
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
    for (const id of mischia(incontri(lv).filter(id => !inSquadra.includes(Dex.species.get(id).baseSpecies)))) {
      if (!out.some(s => Dex.species.get(s.species).baseSpecies === Dex.species.get(id).baseSpecies)) out.push(creaSet(id, lv));
      if (out.length >= 3) break;
    }
    return out;
  });
  segna(sets.map(s => s.species), 1);
  catturaDa(sets, 'Zona di cattura', avanza);
}
function catturaDa(sets, titolo, dopo) {
  app.innerHTML = `${testata(esc(titolo))}<p class="mu">${sets.length > 1 ? 'Scegli chi catturare.' : ''} ${run.squadra.length >= 6 ? 'Squadra piena: dovrai lasciarne andare uno.' : ''}</p>
    <div class="griglia">${sets.map((set, i) => schedaSpecie(set.species, `<div><b>Lv ${set.level}</b></div><div class="mu">${set.moves.map(x => esc(nMossa(x))).join(' · ')}<br>${esc(nAbil(set.ability))}</div>`).replace('data-sp=', `data-k="${i}" data-sp=`)).join('')}</div>
    <p><button id="salta">Non catturare</button></p>`;
  app.querySelectorAll('[data-k]').forEach(c => c.addEventListener('click', () => {
    const set = JSON.parse(JSON.stringify(sets[+c.dataset.k])); set.item = '';
    const nuovo = { grado: grado(set.level), set, hp: 1, uid: Math.random().toString(36).slice(2) };
    if (run.squadra.length < 6) { run.squadra.push(nuovo); toast(`${set.name} si unisce alla squadra!`); return dopo(); }
    sceltaPokemon(`Squadra piena: chi lasci andare per far posto a ${set.name}?`, m => { run.squadra[run.squadra.indexOf(m)] = nuovo; toast(`${set.name} si unisce alla squadra!`); dopo(); }, () => catturaDa(sets, titolo, dopo));
  }));
  $('#salta').addEventListener('click', dopo);
}
function nodoScambio() {
  // per ognuno dei tuoi Pokémon un'offerta misteriosa: 3 livelli in più
  const offerte = offertaFissa(() => run.squadra.map(m => { const s = creaSet(pesca(incontri(m.set.level + 3)), m.set.level + 3); return { uid: m.uid, set: s, tipo: pesca(Dex.species.get(s.species).types) }; }));
  app.innerHTML = `${testata('Scambio')}<p class="mu">Un allenatore ti offre un Pokémon misterioso, 3 livelli più alto di quello che cedi. Vedi solo uno dei suoi tipi. Lo strumento resta al nuovo arrivato.</p>
    <div class="griglia">${run.squadra.map((m, i) => { const o = offerte.find(x => x.uid === m.uid); return o ? `<div class="card click" data-sc="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)} <span class="mu">Lv ${m.set.level}</span></div><div class="mu">in cambio di</div></div></div><div class="riga">${iconaPoke('', 'grande')} ${tipoHTML(o.tipo)} <b>Lv ${o.set.level}</b></div></div>` : ''; }).join('')}</div>
    <p><button id="salta">Rifiuta</button></p>`;
  app.querySelectorAll('[data-sc]').forEach(c => c.addEventListener('click', () => {
    const m = run.squadra[+c.dataset.sc], o = offerte.find(x => x.uid === m.uid);
    o.set.item = m.set.item; run.squadra[+c.dataset.sc] = { grado: grado(o.set.level), set: o.set, hp: 1, uid: Math.random().toString(36).slice(2) };
    salvaRun();
    app.innerHTML = `${testata('Scambio fatto!')}<div class="card"><div class="poke">${miniatura(o.set.species)}<div><div class="nome">${esc(o.set.name)} <span class="mu">Lv ${o.set.level}</span></div>${Dex.species.get(o.set.species).types.map(tipoHTML).join('')}</div></div><div class="mu">${o.set.moves.map(x => esc(nMossa(x))).join(' · ')}</div></div><p><button class="pri" id="ok">Prosegui</button></p>`;
    $('#ok').addEventListener('click', avanza);
  }));
  $('#salta').addEventListener('click', avanza);
}
let MOSSE = null;
const mossePronte = () => caricaMosse().then(() => true, () => { toast('Impossibile caricare le mosse: controlla la connessione'); return false; });
const caricaMosse = () => MOSSE ? Promise.resolve(MOSSE) : fetch('engine/mosse.json').then(r => r.json()).then(d => (MOSSE = d));
function proposteMosse(m) {
  const sp = Dex.species.get(m.set.species);
  const note = new Set(m.set.moves.map(x => Dex.moves.get(x).id));
  const tetto = Math.max(75, TETTI[Math.min(4, grado(m.set.level) + 1)]), basso = Math.min(50, tetto - 25);      // un grado sopra quello del suo livello
  const fisico = sp.baseStats.atk >= sp.baseStats.spa;
  const tutte = mosseDi(sp.id).filter(mv => !note.has(mv.id));
  const attacchi = tutte.filter(mv => mv.category !== 'Status' && (mv.basePower >= basso || mv.priority > 0) && mv.basePower <= tetto && !mv.flags.charge && !mv.selfdestruct && !mv.ohko);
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
function nodoMosse(dopo, annulla, chi) {      // chi: il Pokémon, se è già deciso
  const scegli = f => chi ? f(chi) : sceltaPokemon('Chi impara una nuova mossa?', f, annulla);
  caricaMosse().then(() => scegli(m => {
    const prop = proposteMosse(m);
    if (!prop.length) { toast('Non ha nuove mosse da imparare'); return chi ? dopo() : nodoMosse(dopo, annulla); }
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
  })).catch(() => { toast('Impossibile caricare le mosse'); annulla(); });
}
// ---------- fine scalata ----------
function fine(vetta) {
  const med = run.medaglie.length, consiglio = vetta ? 5 : run.mappa === FINALE ? 4 : run.mappa === SUPER ? run.boss || 0 : 0;
  const punti = med * 3 + consiglio * 4 + (vetta ? 20 : 0) + Math.max(0, run.strato + 1);
  const valore = med * 10 + consiglio;
  meta.punti += punti; if (vetta) meta.vittorie++;
  if (valore >= (meta.recordValore || 0)) { meta.recordValore = valore; meta.recordTesto = vetta ? 'Lega vinta' : consiglio === 4 ? 'Finale con il Campione' : consiglio ? `Superquattro, ${consiglio}/4` : `${med} medaglie`; }
  salvaMeta();
  const squadra = run.squadra, nuovi = vetta ? conserva(squadra, true) : []; run = null; salvaRun();
  app.innerHTML = `${testata(vetta ? 'Hai vinto la Lega!' : 'Scalata finita')}
    <p>${vetta ? 'Hai battuto i Superquattro e la Campionessa.' : `Medaglie ottenute: ${med}${consiglio ? `, Superquattro battuti: ${consiglio}` : ''}.`} Guadagni <b>${punti} ${punti === 1 ? 'punto' : 'punti'}</b>.</p>${nuovi.length ? `<p>Compagni conservati per le prossime scalate: ${esc(nomi(nuovi))}.</p>` : ''}
    <div class="griglia">${squadra.map(m => `<div class="card"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">Lv ${m.set.level}</div></div></div></div>`).join('')}</div>
    <p><button class="pri" id="ok">Torna al menu</button></p>`;
  $('#ok').addEventListener('click', home);
}
