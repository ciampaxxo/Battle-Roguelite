// Scalata — roguelite di lotte Pokémon. Le lotte usano il motore di Pokémon Showdown (engine/showdown.js).
// Struttura: 8 mappe a rami, una per palestra, poi la mappa dei Superquattro e quella del Campione.
import { Dex } from './engine/showdown.js';
import { PIETRE, CRISTALLI, creaLotta } from './draft.js';
import { formaBase, evoluzioni, livelloEvoluzione, stadio, forza, BASI, PICCOLI, SPECIALI as LEGGENDARI, NEL_DEX } from './linee.js';
import { copertina, spriteCopertina } from './copertina.js';
import { POKEDEX } from './engine/pokedex.js';
import { RELIQUIE, agganciaReliquie } from './reliquie.js';
import { OBIETTIVI, testoPremio } from './obiettivi.js';
import { eventi } from './eventi.js';
import { testataCon, gen, $, app, TIPI, STRUMENTI_BASE, STRUMENTI_FORTI, STRUMENTI_TIPO, STATO_UTILI, MOSSE_INUTILI, MOSSE_DOPPIO, PER_ABILITA, SHINY, NOMI_ALLEN, CLASSI, rnd, pesca, mischia, esc, toast, tipoHTML, nMossa, nStrum, nAbil, dMossa, dStrum, bst, sprite, volto, iconaPoke, iconaFoglio, tipoIco, coloreTipo, dAbil, cartaPoke, cartaMossa, barraPS, statHTML, TOCCO, daFoglio, iconaStrum, png, ritratto, BALL, leggendario, sceltaIA, apriLotta, conduci, bilancio, oggetto } from './comune.js';

const N_MAPPE = 10, SUPER = 8, FINALE = 9;   // 8 palestre, i Superquattro, il Campione
const CHIAVE_RUN = 'scalata2-run', CHIAVE_GIORNO = 'scalata2-giorno', CHIAVE_META = 'scalata-meta';
// ---------- dati e utilità ----------
const SBLOCCHI = [
  { id: 'starter', ic: 'poke-ball', nome: 'Un compagno in più tra cui scegliere', costo: 15, max: 2 },
  { id: 'pozioni', ic: 'potion', nome: 'Una Pozione in più alla partenza', costo: 10, max: 3 },
  { id: 'revive', ic: 'revive', nome: 'Un Revitalizzante in più alla partenza', costo: 20, max: 2 },
  { id: 'strum', ic: 'focus-band', nome: 'Il primo compagno ha uno strumento', costo: 25, max: 1 },
  { id: 'cambio', ic: 'rare-candy', nome: 'Una nuova estrazione dei premi', costo: 20, max: 2 },
];

// livelli dei nemici, PS che si recuperano dopo una vittoria, strumenti in più ai nemici, punti guadagnati
const DIFFICOLTA = {
  facile: { nome: 'Facile', lv: -2, cura: .6, strum: 0, punti: .7, testo: 'Nemici più bassi di 2 livelli e più PS recuperati dopo ogni vittoria. Meno punti.' },
  normale: { nome: 'Normale', lv: 0, cura: .4, strum: 0, punti: 1, testo: 'Nemici al livello della mappa.' },
  difficile: { nome: 'Difficile', lv: 2, cura: .25, strum: .25, punti: 1.5, testo: 'Lotte in doppio: due Pokémon per parte, e parti con due compagni. Nemici più alti di 2 livelli, più strumenti e meno PS recuperati. Metà punti in più.' },
};
/** Mosse senza utilità in questa scalata: quelle che aiutano il compagno servono solo in doppio. */
const inutile = x => MOSSE_INUTILI.has(x) && !(run?.doppio && MOSSE_DOPPIO.has(x));
const diff = () => DIFFICOLTA[run?.diff] || DIFFICOLTA.normale;

const luogo = m => m === FINALE ? ['Cima del Campione', 'skypillar'] : m === SUPER ? ['Via dei Superquattro', 'elite4drake'] : AMBIENTI[run?.ambienti?.[m] ?? m];
const sfondoMappa = (m = run ? run.mappa : FINALE) => luogo(m)[1];
const testata = (...a) => testataCon(sfondoMappa(), ...a);

// ---------- salvataggi ----------
const meta = Object.assign({ punti: 0, record: 0, scalate: 0, vittorie: 0, sb: {}, dex: {}, compagni: [], shiny: {}, compagniShiny: [], diff: 'normale', giorni: {}, obiettivi: {}, omaggi: {}, storia: [] }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
const leggiRun = k => JSON.parse(localStorage.getItem(k) || 'null');
let run = leggiRun(CHIAVE_RUN), chiaveRun = CHIAVE_RUN;      // la sfida del giorno è una scalata a parte: non tocca quella in corso
const apriRun = k => { chiaveRun = k; run = leggiRun(k); };
if (run?.mappa === SUPER && run.grafo?.strati.at(-1)[0].boss === 4) {      // partite iniziate quando il Campione era nella stessa mappa
  run.grafo.strati.pop(); run.grafo.archi.pop();
  if (run.strato >= run.grafo.strati.length) Object.assign(run, { mappa: FINALE, strato: -1, pos: null, grafo: null, percorso: [], boss: 0, inCorso: null, premio: null });
  localStorage.setItem(CHIAVE_RUN, JSON.stringify(run));
}
const salvaRun = () => { if (!run) return localStorage.removeItem(chiaveRun); segnaSet(run.squadra.map(m => m.set), 2); localStorage.setItem(chiaveRun, JSON.stringify(run)); };
// ---------- sfida del giorno ----------
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });      // 2026-12-23: cambia a mezzanotte, ora italiana, per tutti
const dataIt = g => new Date(g + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
/** Nella sfida del giorno tutto ciò che si trova dipende solo dalla data e dal punto della mappa: è uguale per tutti e non dipende da quello che si è fatto prima. */
function conSeme(che, f, giorno = run?.giorno) {
  if (!giorno) return f();
  let h = 2166136261; for (const c of `${giorno}/${run ? `${run.mappa}/${run.strato}/${run.pos}/` : ''}${che}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const vero = Math.random, semi = () => Math.floor(Math.random() * 65536);
  Math.random = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { gen.setSeed([semi(), semi(), semi(), semi()]); return f(); } finally { Math.random = vero; gen.setSeed([semi(), semi(), semi(), semi()]); }
}
// ---------- Pokédex e compagni conservati ----------
const IN_DEX = new Set(NEL_DEX);
const nelDex = nome => { const s = Dex.species.get(nome); return IN_DEX.has(s.id) ? s.id : Dex.species.get(s.baseSpecies).id; };
/** Registra nel Pokédex: 1 = visto, 2 = catturato. Le forme solo estetiche valgono come la specie; gli shiny hanno un registro a parte. */
function segna(specie, stato, dex = meta.dex) {
  let nuovo = false;
  for (const nome of specie) { const id = nelDex(nome); if (IN_DEX.has(id) && (dex[id] || 0) < stato) { dex[id] = stato; nuovo = true; } }
  if (nuovo) salvaMeta();
}
const segnaSet = (sets, stato) => { segna(sets.map(s => s.species), stato); segna(sets.filter(s => s.shiny).map(s => s.species), stato, meta.shiny); };
/** Selvatici, catture, uova, scambi e primi compagni possono essere shiny. Si decide quando compaiono la prima volta: ricaricare la pagina non cambia niente. */
const forseShiny = () => rnd(SHINY) === 0;
/** Conserva la forma base dei Pokémon in squadra per le prossime scalate; i leggendari solo a Lega vinta. Restituisce i nuovi. */
function conserva(squadra, vetta) {
  const nuovi = [];
  for (const m of squadra) {
    const s = Dex.species.get(m.set.species), id = s.baseSpecies === 'Rotom' ? 'rotom' : formaBase(IN_DEX.has(s.id) ? s.id : s.baseSpecies);
    if (leggendario(Dex.species.get(id)) && !vetta) continue;
    const gia = meta.compagni.includes(id), brilla = m.set.shiny && !meta.compagniShiny.includes(id);
    if (brilla) { meta.compagniShiny.push(id); segna([id], 2, meta.shiny); }      // da qui in poi quel compagno parte shiny
    if (!gia) meta.compagni.push(id);
    if (!gia || brilla) nuovi.push(id);
  }
  if (nuovi.length) { segna(nuovi, 2); salvaMeta(); }
  return nuovi;
}
const nomi = l => l.map(id => Dex.species.get(id).name).join(', ');
const sb = id => meta.sb[id] || 0;
// ---------- reliquie, cose da scegliere e obiettivi ----------
const ha = id => !!run?.reliquie?.includes(id);
const MAX_RELIQUIE = 5, piene = () => (run.reliquie?.length || 0) >= MAX_RELIQUIE;      // da piene, una nuova prende il posto di un'altra
/** Tre reliquie che non si hanno ancora (gli Stivali solo se resta qualche volo). */
const offertaReliquie = () => mischia(Object.keys(RELIQUIE).filter(id => !ha(id) && !(id === 'stivali' && run.stivali === 0))).slice(0, 3);
/** Ciò che resta da scegliere prima di tornare alla mappa. È salvato nella partita: ricaricando la pagina lo si ritrova. */
const inCoda = x => { if (x.t !== 'reliquia' || x.opz.length) (run.coda ||= []).push(x); };
/** Segna gli obiettivi raggiunti e consegna i premi: ognuno vale una volta sola. Restituisce quelli nuovi. */
function raggiungi(...ids) {
  const nuovi = OBIETTIVI.filter(o => ids.includes(o.id) && !meta.obiettivi[o.id]); if (!nuovi.length) return nuovi;
  for (const o of nuovi) { meta.obiettivi[o.id] = oggi(); if (o.premio.punti) meta.punti += o.premio.punti; else meta.omaggi[o.premio.uovo] = (meta.omaggi[o.premio.uovo] || 0) + 1; if (run) (run.fatti ||= []).push(o.id); }
  salvaMeta(); toast(nuovi.length > 1 ? `${nuovi.length} obiettivi raggiunti!` : `Obiettivo raggiunto: ${nuovi[0].nome}`);
  return nuovi;
}
const altrove = () => [JSON.parse(localStorage.getItem('draft-meta') || '{}'), JSON.parse(localStorage.getItem('draft-storico') || '[]')];
/** Gli obiettivi che si leggono dai progressi: Pokédex, draft, partite online. */
const controllaObiettivi = () => { const a = altrove(); return raggiungi(...OBIETTIVI.filter(o => o.stato && !meta.obiettivi[o.id] && (([n, su]) => n >= su)(o.stato(meta, ...a))).map(o => o.id)); };
const rigaObiettivo = o => `<div class="voce-s ${meta.obiettivi[o.id] ? 'fatto' : ''}">${o.premio.punti ? '' : png(o.premio.uovo === 'raro' ? 'rare-egg' : 'mystery-egg')}<span class="chi"><b>${o.nome}</b><small>${o.testo}</small></span><b class="valore">${testoPremio(o.premio)}</b></div>`;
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
const SPEC = { supremi: [], misteriosi: [], altri: [] };
for (const id of LEGGENDARI) { const t = Dex.species.get(id).tags; SPEC[t.includes('Restricted Legendary') ? 'supremi' : t.includes('Mythical') ? 'misteriosi' : 'altri'].push(id); }
/** Le specie che si incontrano a un certo livello, ognuna allo stadio giusto. All'inizio anche i baby, nella Lega anche i leggendari. */
function incontri(lv = livRif(), m = run.mappa) {
  const [da, a] = FORZA[m], l = [...BASI, ...(lv < 20 ? PICCOLI : [])].map(b => stadio(b, lv)).filter(id => forza(id) >= da && forza(id) <= a);
  return m >= SUPER ? l.concat(SPEC.altri.concat(SPEC.misteriosi).filter(id => forza(id) >= da)) : l;
}
/** Il leggendario di una tappa: dalla sesta mappa anche i misteriosi (Mew, Celebi) e quelli più forti (Mewtwo, Rayquaza). */
const poolLeggendari = () => { const x = run.mappa < 5 ? 1 : Math.random(); return x < .3 ? SPEC.supremi : x < .5 ? SPEC.misteriosi : SPEC.altri; };
// ---------- set: le mosse crescono con il livello ----------
const GRADI = [18, 28, 40, 55], TETTI = [60, 75, 90, 100, 130];      // a questi livelli sale la potenza massima delle mosse
const grado = lv => GRADI.filter(x => lv >= x).length;
const usabile = mv => mv.category !== 'Status' && mv.basePower >= 20 && !mv.flags.charge && !mv.flags.recharge && !mv.selfdestruct && !mv.ohko && !mv.mindBlownRecoil && !['focuspunch', 'dreameater', 'belch', 'steelroller', 'lastresort', 'synchronoise', 'fakeout', 'firstimpression', 'suckerpunch', 'upperhand'].includes(mv.id);
const mosseDi = specie => { const s = Dex.species.get(specie); return (MOSSE[s.id] || MOSSE[Dex.species.get(s.baseSpecies).id] || []).map(x => Dex.moves.get(x)).filter(mv => mv.exists && (!mv.isNonstandard || mv.id === 'hiddenpower') && !mv.isZ && !mv.isMax); };
const colpi = mv => mv.multihit ? (Array.isArray(mv.multihit) ? 3 : mv.multihit) : 1;
const valoreMossa = (mv, s) => mv.basePower * colpi(mv) * (s.types.includes(mv.type) ? 1.5 : 1) * ((mv.category === 'Physical') === (s.baseStats.atk >= s.baseStats.spa) ? 1.2 : .7) * (mv.accuracy === true ? 1 : mv.accuracy / 100);
const tutte = v => ({ hp: v, atk: v, def: v, spa: v, spd: v, spe: v });
function creaSet(specie, livello) {
  const lv = Math.max(1, Math.min(100, Math.round(livello))); let s = Dex.species.get(specie);
  if (lv >= GRADI[3] && gen.randomSets[s.id]) {      // squadre mature: i set delle Random Battle
    const set = gen.randomSet(s.id); set.level = lv; set.name = Dex.species.get(set.species).name;
    delete set.shiny; delete set.role; delete set.speciesId; return set;
  }
  if (lv >= GRADI[3] && SETS[s.id]) {      // chi non è in Gen 9: i set dell'ultima generazione in cui c'era
    const [pool, abil] = pesca(SETS[s.id]), l = mischia(pool.map(x => Dex.moves.get(x))), prime = [];
    for (const ok of [mv => mv.category !== 'Status' && s.types.includes(mv.type), mv => mv.category !== 'Status']) { const mv = l.find(x => ok(x) && !prime.includes(x) && !prime.some(y => y.type === x.type)); if (mv) prime.push(mv); }
    const moves = [...new Set([...prime, ...l])].slice(0, 4).map(x => x.id);
    return { name: s.name, species: s.name, gender: '', level: lv, moves, ability: pesca(abil), evs: tutte(84), ivs: tutte(31), nature: 'Serious', teraType: pesca(s.types), item: pesca(s.evos.length ? ['Eviolite'] : ['Leftovers', 'Sitrus Berry', 'Life Orb', STRUMENTI_TIPO[s.types[0]]]) };
  }
  const mosse = mosseDi(s.id), sue = livelliDi(s.id).filter(([l]) => l <= lv).map(([, x]) => Dex.moves.get(x)), tetto = TETTI[grado(lv)], scelte = [];
  // prima le mosse che la specie impara fino a quel livello; quelle da MT solo se le mancano attacchi
  const attacchi = sue.filter(usabile), daMT = mosse.filter(mv => usabile(mv) && mv.basePower * colpi(mv) <= tetto);
  const scegli = (l, quanti) => { while (scelte.length < quanti) {
    const v = l.filter(x => !scelte.includes(x)).map(x => [valoreMossa(x, s) * (scelte.some(y => y.type === x.type) ? .45 : 1) * (.75 + Math.random() * .5), x]).sort((a, b) => b[0] - a[0])[0];
    if (!v) break; scelte.push(v[1]);
  } };
  scegli(attacchi, 3); scegli(daMT, 2);
  for (const l of [sue.filter(mv => STATO_UTILI.includes(mv.id)), attacchi, sue, mosse.filter(mv => STATO_UTILI.includes(mv.id)), mosse]) while (scelte.length < 4) { const mv = pesca(l.filter(x => !scelte.includes(x))); if (!mv) break; scelte.push(mv); }
  return { name: s.name, species: s.name, gender: '', level: lv, moves: scelte.map(x => x.id), ability: pesca([s.abilities[0], s.abilities[1]].filter(Boolean)), evs: tutte(84), ivs: tutte(31), nature: 'Serious', teraType: s.types[0], item: '' };
}
/** Un Pokémon della squadra sale di n livelli: le mosse che impara restano in attesa finché il giocatore non decide. */
function sali(m, n) {
  const da = m.set.level; m.set.level = Math.min(100, da + n);
  inAttesa(m, livelliDi(m.set.species).filter(([l]) => l > da && l <= m.set.level));
}
const note = m => m.set.moves.map(x => Dex.moves.get(x).id);
function inAttesa(m, l) { m.nuove ||= []; for (const [, id] of l) if (!note(m).includes(id) && !m.nuove.includes(id)) m.nuove.push(id); }
function nuovoMembro(specie, livello, item = '', shiny = false) {
  const set = creaSet(specie, livello); set.item = item; set.shiny = shiny; segnaSet([set], 2);   // i tuoi Pokémon partono senza strumento: li trovi lungo la strada
  return { set, hp: 1, uid: Math.random().toString(36).slice(2) };
}
/** Il primo compagno parte dallo stadio base: le specie deboli un po' più in alto, quelle forti più in basso. */
const livelloCompagno = id => Math.max(8, Math.min(16, Math.round(14 - (forza(id) - 310) / 45)));
// Curva dei livelli: +8 per mappa; dentro la mappa salgono in modo regolare fino al capopalestra, qualunque sia il numero di strati
const livRif = (m = run.mappa, s = Math.max(0, run.strato)) => { const n = (run.grafo?.strati.length || 7) - 1; return Math.min(100, 10 + m * 8 + Math.round(Math.min(s, n) / n * BOSS_LV)); };
const SCARTO = { selvatico: -2, allenatore: 0, elite: 2, leggendario: 3, sfida: 4, boss: 0 };
const patto = () => run.patto >= run.mappa ? 2 : 0;      // evento della figura incappucciata
const livelloNemico = tipo => Math.max(2, Math.min(100, livRif() + diff().lv + patto() + (SCARTO[tipo] || 0)));
function quantiNemici(tipo) {
  const m = run.mappa;
  if (tipo === 'selvatico' || tipo === 'leggendario') return run.doppio ? 2 : 1;
  if (tipo === 'sfida') return 6;
  if (tipo === 'boss') return m < SUPER ? [2, 3, 3, 4, 4, 5, 5, 6][m] : m === SUPER ? [5, 5, 6, 6][run.boss || 0] : 6;
  return Math.max(run.doppio ? 2 : 1, Math.min(6, [1, 2, 2, 3, 3, 4, 4, 5, 5, 5][m] + (tipo === 'elite' ? 1 : 0) + (m >= 2 && rnd(3) === 0 ? 1 : 0)));
}
const livelloMedio = () => { const v = run.squadra.map(m => m.set.level); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const livelloCattura = () => Math.max(3, livRif() - 1);   // come in Pokelike: dipende dalla posizione sulla mappa

// ---------- schermata iniziale ----------
const avanzamento = r => r.mappa === FINALE ? 'sfida al Campione' : r.mappa === SUPER ? `Superquattro (${r.boss || 0}/4)` : `${r.medaglie.length} medaglie`;
function cartaGiorno() {
  const g = oggi(), incorso = leggiRun(CHIAVE_GIORNO), fatto = meta.giorni[g], altri = Object.entries(meta.giorni).filter(([d]) => d !== g).sort().reverse().slice(0, 5);
  return `<div class="ripresa giorno"><span class="chi"><b>Sfida del ${dataIt(incorso?.giorno || g)}</b><small>${incorso ? `In corso: mappa ${incorso.mappa + 1}, ${avanzamento(incorso)}` : fatto ? `Fatta: ${esc(fatto)}. La prossima arriva domani.` : 'Stesse mappe e stessi incontri per tutti, un solo tentativo al giorno. Senza compagni conservati né potenziamenti.'}</small></span>${incorso ? '<button class="pri" id="g-cont">Continua</button><button id="g-abb">Abbandona</button>' : fatto ? '<button id="g-cond">Condividi</button>' : '<button class="pri" id="g-via">Gioca</button>'}</div>${altri.length ? `<details><summary>Sfide passate</summary>${altri.map(([d, t]) => `<p class="mu">${dataIt(d)}: ${esc(t)}</p>`).join('')}</details>` : ''}`;
}
const testoGiorno = g => `Battle Roguelite, sfida del ${dataIt(g)}: ${meta.giorni[g]}. Riesci a fare meglio? ${location.origin}${location.pathname}`;
async function condividi(testo) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share({ text: testo }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(testo); toast('Risultato copiato: incollalo in chat'); } catch { prompt('Copia il risultato:', testo); }
}
export function home() {
  apriRun(CHIAVE_RUN); controllaObiettivi();
  const presi = NEL_DEX.filter(id => meta.dex[id] === 2).length, dato = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  app.innerHTML = `
    ${testata('Scalata', run ? `In corso: ${esc(luogo(run.mappa)[0])}, ${avanzamento(run)}` : 'Otto palestre, i Superquattro, il Campione', `<div class="eroi">${(run ? run.squadra.map(m => [m.set.species, m.set.shiny]) : copertina('scalata')).slice(0, 3).map(x => `<img src="${run ? sprite(...x) : spriteCopertina(x)}" alt="">`).join('')}</div><button id="modi" class="ind">Modalità</button>`)}
    <div class="due">
      <section class="stretta">
        <div class="avvia">${run ? '<button class="pri grande" id="cont">Continua</button><button id="abb">Abbandona</button>' : '<button class="pri grande" id="nuova">Inizia la scalata</button>'}<button id="dex">${BALL} Pokédex <span class="mu">${presi} su ${NEL_DEX.length}</span></button><button id="obiettivi">Obiettivi <span class="mu">${Object.keys(meta.obiettivi).length} su ${OBIETTIVI.length}</span></button>${meta.storia.length ? '<button id="storia">Le tue scalate</button>' : ''}</div>
        <div class="dati-r">${dato(meta.recordTesto || 'Nessuno', 'Record')}${dato(meta.scalate, 'Scalate')}${dato(meta.vittorie, 'Leghe vinte')}</div>
        ${cartaGiorno()}
        <p class="mu">Parti con un Pokémon allo stadio base. Salendo di livello impara nuove mosse e si evolve, e lo stesso vale per gli avversari. Se tutta la squadra va KO la scalata finisce, ma punti, Pokédex e compagni restano.</p>
      </section>
      <section><h2>Potenziamenti <span class="punti">${meta.punti} punti</span></h2>
        <div class="elenco">${SBLOCCHI.map(x => { const n = sb(x.id), pieno = n >= x.max; return `<div class="voce-s">${png(x.ic)}<span class="chi"><b>${x.nome}</b><span class="tacche">${[...Array(x.max)].map((_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</span></span><button data-sb="${x.id}" ${pieno || meta.punti < x.costo ? 'disabled' : ''}>${pieno ? 'Completo' : `${x.costo} punti`}</button></div>`; }).join('')}
          ${Object.entries(UOVA).map(([k, u]) => { const n = daUovo(k).length; return `<div class="voce-s">${png(u.ic)}<span class="chi"><b>${u.nome}</b><small>${n ? `${u.testo} Te ne mancano ${n}, i più forti sono i più rari.` : 'Li hai già tutti.'}</small></span><button data-uovo="${k}" class="${n && meta.omaggi[k] ? 'pri' : ''}" ${!n || !meta.omaggi[k] && meta.punti < u.costo ? 'disabled' : ''}>${!n ? 'Completo' : meta.omaggi[k] ? `Gratis${meta.omaggi[k] > 1 ? ` (${+meta.omaggi[k]})` : ''}` : `${u.costo} punti`}</button></div>`; }).join('')}</div></section>
    </div>
    <p class="mu crediti">Gioco amatoriale non ufficiale. Motore di lotta, sprite e animazioni di <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a>.</p>`;
  $('#modi').addEventListener('click', () => dispatchEvent(new Event('modalita')));
  $('#dex').addEventListener('click', pokedex); $('#obiettivi').addEventListener('click', obiettivi); $('#storia')?.addEventListener('click', storia);
  $('#cont')?.addEventListener('click', riprendi);
  $('#abb')?.addEventListener('click', () => { if (confirm('Abbandonare la scalata? Ricevi comunque i punti guadagnati.')) fine(false); });
  $('#nuova')?.addEventListener('click', () => sceltaStarter());
  $('#g-via')?.addEventListener('click', () => { apriRun(CHIAVE_GIORNO); sceltaStarter(oggi()); });
  $('#g-cont')?.addEventListener('click', () => { apriRun(CHIAVE_GIORNO); riprendi(); });
  $('#g-abb')?.addEventListener('click', () => { if (confirm('Abbandonare la sfida del giorno? Vale il risultato raggiunto finora.')) { apriRun(CHIAVE_GIORNO); fine(false); } });
  $('#g-cond')?.addEventListener('click', () => condividi(testoGiorno(oggi())));
  app.querySelectorAll('[data-uovo]').forEach(b => b.addEventListener('click', () => apriUovo(b.dataset.uovo)));
  app.querySelectorAll('[data-sb]').forEach(b => b.addEventListener('click', () => {
    const x = SBLOCCHI.find(y => y.id === b.dataset.sb); meta.punti -= x.costo; meta.sb[x.id] = sb(x.id) + 1; salvaMeta(); home();
  }));
}
/** Il primo stadio di una linea, nella forma normale o regionale: Pichu e non Pikachu, Rotom e non Rotom-Wash. */
const formaIniziale = id => { const s = Dex.species.get(id); return !s.prevo && !Dex.species.get(s.baseSpecies).prevo && (!s.forme || /^(Alola|Galar|Hisui|Paldea|White-Striped)/.test(s.forme)); };
// Uova: danno un compagno conservato che non si ha ancora. dimezza: ogni quanti punti di forza in più la probabilità si dimezza
const UOVA = {
  comune: { nome: 'Uovo', ic: 'mystery-egg', fig: 'egg', costo: 30, dimezza: 80, testo: 'Un nuovo compagno conservato, allo stadio base.', pool: [...BASI, ...PICCOLI].filter(formaIniziale) },
  raro: { nome: 'Uovo raro', ic: 'rare-egg', fig: 'egg-rare', costo: 200, dimezza: 40, testo: 'Un leggendario, misterioso, Paradosso o Ultracreatura.', pool: LEGGENDARI.filter(id => !LEGGENDARI.some(x => evoluzioni(x).includes(id))) },
};
/** Chi può nascere da un uovo: gli stadi base che non sono ancora tra i compagni conservati. */
const daUovo = k => { const miei = new Set(meta.compagni.flatMap(id => [id, formaBase(id)])); return UOVA[k].pool.filter(id => !miei.has(id)); };
/** Conta la forza dell'ultimo stadio e delle forme prese in lotta: Dratini vale quanto Dragonite, Wishiwashi quanto il suo banco. */
const inLotta = id => (Dex.species.get(id).otherFormes || []).map(x => Dex.species.get(x)).filter(x => x.battleOnly && !x.isMega && !x.requiredItem && !x.requiredItems && !/Gmax|Stellar|Eternamax/.test(x.forme)).map(x => forza(x.id));
const potenziale = id => Math.max(forza(id), ...inLotta(id), ...evoluzioni(id).map(potenziale));
const pesoUovo = (id, k) => 2 ** (-potenziale(id) / UOVA[k].dimezza);
function apriUovo(k) {
  const u = UOVA[k], l = daUovo(k), gratis = meta.omaggi[k] > 0; if (!l.length || !gratis && meta.punti < u.costo) return home();
  const pesi = l.map(id => pesoUovo(id, k)), somma = pesi.reduce((a, b) => a + b, 0); let x = Math.random() * somma, i = 0; while (i < l.length - 1 && (x -= pesi[i]) >= 0) i++;
  const id = l[i], s = Dex.species.get(id), brilla = forseShiny(), prob = pesi[i] / somma * 100;
  if (gratis) meta.omaggi[k]--; else meta.punti -= u.costo;
  meta.compagni.push(id); if (brilla) { meta.compagniShiny.push(id); segna([id], 2, meta.shiny); }
  segna([id], 2); salvaMeta();
  const ancora = l.length > 1 && (meta.omaggi[k] > 0 || meta.punti >= u.costo);
  app.innerHTML = `${testata('L\'uovo si schiude!', `Ti restano ${meta.punti} punti`)}<div class="centro"><div class="evo"><img class="da" src="img/fx/${u.fig}.png" alt=""><img class="a" src="${sprite(id, brilla)}" alt=""></div>
    <p class="annuncio">È nato <b>${esc(s.name)}</b>${brilla ? ', ed è shiny' : ''}!</p><div class="tipi">${s.types.map(tipoHTML).join('')}</div>${statHTML(s.baseStats)}<p class="mu">Probabilità di uscire: ${prob.toLocaleString('it-IT', { maximumSignificantDigits: 2 })}%. Ora è tra i compagni conservati: può iniziare una scalata.</p>
    <div class="riga"><button class="pri" id="ok">Torna al menu</button>${ancora ? `<button id="altro">Un altro (${meta.omaggi[k] > 0 ? 'gratis' : `${u.costo} punti`})</button>` : ''}</div></div>`;
  scrollTo(0, 0); $('#ok').addEventListener('click', home); $('#altro')?.addEventListener('click', () => apriUovo(k));
}
/** Le forme che non sono una voce a sé: Megaevoluzioni, Gigamax e quelle solo estetiche. */
function altreForme(sp) {
  const l = sp.name === sp.baseSpecies ? POKEDEX.filter(v => v[2] === sp.num && !IN_DEX.has(v[0])) : [];
  return l.length ? `<details class="forme" ${l.length < 9 ? 'open' : ''}><summary>Altre forme (${l.length})</summary><div class="dex">${l.map(v => `<div class="voce s2">${iconaFoglio(v[3])}<small>${esc(v[1])}</small></div>`).join('')}</div></details>` : '';
}
function obiettivi() {
  const a = altrove(), l = [...OBIETTIVI].sort((x, y) => !!meta.obiettivi[x.id] - !!meta.obiettivi[y.id]);
  app.innerHTML = `${testata('Obiettivi', `Raggiunti ${Object.keys(meta.obiettivi).length} su ${OBIETTIVI.length}`, '<button id="esci" class="ind">Menu</button>')}
    <p class="mu">Ognuno si raggiunge una volta sola. Le uova in premio si aprono gratis dai potenziamenti.</p>
    <div class="elenco obiettivi">${l.map(o => { const [n, su] = o.stato && !meta.obiettivi[o.id] ? o.stato(meta, ...a) : [0, 0]; return rigaObiettivo(o).replace('</small>', su > 1 ? `</small><span class="barra"><i style="width:${Math.min(100, n / su * 100)}%"></i></span><small>${Math.min(n, su)} su ${su}</small>` : '</small>'); }).join('')}</div>`;
  $('#esci').addEventListener('click', home); scrollTo(0, 0);
}
// ---------- scalate passate ----------
const dove = x => x.vetta ? 'Lega vinta' : x.mappa === FINALE ? 'Mappa del Campione' : x.mappa === SUPER ? `Superquattro, ${x.consiglio} su 4` : `Mappa ${x.mappa + 1}, tappa ${x.tappa}`;
const giornoIt = q => new Date(q).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
const comeFinita = x => x.vetta ? 'Vittoria' : x.da ? `Battuto da ${x.da}` : 'Abbandonata';
/** Le scalate in testo semplice, da incollare in un messaggio: servono a regolare la difficoltà. */
const testoStoria = () => meta.storia.map(x => `${giornoIt(x.quando)}, ${x.giorno ? 'sfida del giorno' : DIFFICOLTA[x.diff]?.nome.toLowerCase()}: ${dove(x)}, ${x.med} medaglie. ${comeFinita(x)}${x.lv ? ` (livello ${x.lv})` : ''}. ${x.lotte} lotte, ${x.turni} turni. Squadra: ${x.squadra.map(([s, lv, ko]) => `${Dex.species.get(s).name} ${lv} (${ko} KO)`).join(', ')}.${x.reliquie.length ? ` Reliquie: ${x.reliquie.map(id => RELIQUIE[id]?.nome).join(', ')}.` : ''}`).join('\n');
function storia() {
  const l = meta.storia, media = f => (l.reduce((t, x) => t + f(x), 0) / l.length).toLocaleString('it-IT', { maximumFractionDigits: 1 }), dato = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  const fermate = [...Array(N_MAPPE).keys()].map(m => l.filter(x => !x.vetta && x.mappa === m).length), max = Math.max(1, ...fermate);
  app.innerHTML = `${testata('Le tue scalate', `Le ultime ${l.length}`, '<button id="esci" class="ind">Menu</button>')}
    <div class="dati-r">${dato(media(x => x.med), 'Medaglie in media')}${dato(media(x => x.lotte), 'Lotte in media')}${dato(l.filter(x => x.vetta).length, 'Leghe vinte')}</div>
    <h2>Dove finiscono</h2><div class="fermate">${fermate.map((n, m) => `<div><span>${m === FINALE ? 'Campione' : m === SUPER ? 'Superquattro' : 'Mappa ' + (m + 1)}</span><span class="barra"><i style="width:${n / max * 100}%"></i></span><b>${n}</b></div>`).join('')}</div>
    <h2>Una per una</h2><div class="elenco storico">${l.map(x => `<details><summary><b>${dove(x)}</b><span>${giornoIt(x.quando)}, ${x.giorno ? 'sfida del giorno' : DIFFICOLTA[x.diff]?.nome.toLowerCase() || ''}</span></summary>${statistiche(x)}</details>`).join('')}</div>
    <div class="riga"><button id="copia">Copia i dati</button></div><p class="mu">I dati copiati dicono dove si fermano le tue scalate: utili a chi regola la difficoltà del gioco.</p>`;
  $('#esci').addEventListener('click', home); $('#copia').addEventListener('click', async () => { const t = testoStoria(); try { await navigator.clipboard.writeText(t); toast('Dati copiati'); } catch { prompt('Copia i dati:', t); } }); scrollTo(0, 0);
}
/** Il riepilogo di una scalata: come è finita, la squadra con KO e danni, le reliquie. */
function statistiche(x) {
  const top = Math.max(1, ...x.squadra.map(p => p[3]));
  return `<div class="resoconto"><p>${esc(comeFinita(x))}${x.lv ? ` <span class="mu">livello ${+x.lv}${x.con ? `, ultimo colpo di ${esc(x.con)}` : ''}</span>` : ''}</p>
    <div class="dati-r">${[[x.lotte, 'Lotte'], [x.turni, 'Turni'], [x.squadra.reduce((t, p) => t + p[2], 0), 'KO inflitti']].map(([n, t]) => `<div><b>${+n}</b><small>${t}</small></div>`).join('')}</div>
    <div class="conti">${x.squadra.map(([s, lv, ko, danni]) => `<div>${iconaPoke(s)}<span class="chi"><b>${esc(Dex.species.get(s).name)} <span class="lv">Lv ${+lv}</span></b><span class="barra"><i style="width:${danni / top * 100}%"></i></span></span><small><b>${+ko} KO</b> ${+danni}% danni</small></div>`).join('')}</div>
    ${x.reliquie.length ? `<p class="mu">Reliquie: ${x.reliquie.map(id => esc(RELIQUIE[id]?.nome || id)).join(', ')}.</p>` : ''}</div>`;
}
function pokedex() {
  const TAB = [['tutti', 'Tutti', () => true], ['visti', 'Visti', id => meta.dex[id]], ['presi', 'Catturati', id => meta.dex[id] === 2], ['comp', 'Conservati', id => meta.compagni.includes(id)], ['shiny', 'Shiny', id => meta.shiny[id]]];
  let tab = 'tutti', cerca = '';
  const semplice = x => x.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
  const trova = () => { const q = semplice(cerca); let n = 0; app.querySelectorAll('.dex .voce').forEach(b => { b.hidden = !!q && !(/^\d+$/.test(q) ? b.dataset.num === String(+q) : !b.disabled && semplice(b.dataset.nome).includes(q)); if (!b.hidden) n++; }); $('#vuoto').hidden = n > 0; };
  const disegna = () => {
    const l = NEL_DEX.filter(TAB.find(t => t[0] === tab)[2]);
    app.innerHTML = `${testata('Pokédex', `Visti ${NEL_DEX.filter(TAB[1][2]).length}, catturati ${NEL_DEX.filter(TAB[2][2]).length} su ${NEL_DEX.length}`, '<button id="esci" class="ind">Menu</button>')}
      <div class="schede">${TAB.map(([id, n]) => `<button data-tab="${id}" aria-pressed="${id === tab}">${n}</button>`).join('')}</div>
      <div class="cerca-dex"><input type="search" id="cerca" value="${esc(cerca)}" placeholder="Cerca per nome o numero" aria-label="Cerca per nome o numero" autocomplete="off" spellcheck="false"></div>
      <div class="dex">${l.map(id => { const st = meta.dex[id] || 0, s = Dex.species.get(id); return `<button class="voce s${st}${meta.shiny[id] ? ' shiny' : ''}" data-num="${s.num}" data-nome="${st ? esc(s.name) : ''}" ${st ? `data-d="${id}"` : 'disabled'} aria-label="${st ? esc(s.name) + (meta.shiny[id] ? ', shiny' : '') : `Numero ${s.num}, non ancora visto`}">${iconaPoke(id)}<small>${st ? esc(s.name) : `n. ${s.num}`}</small>${st === 2 ? BALL : ''}</button>`; }).join('') }</div><p class="mu" id="vuoto" role="status" hidden>${l.length ? 'Nessun Pokémon tra quelli già visti.' : 'Ancora nessuno.'}</p><dialog id="voce"></dialog>`;
    $('#esci').addEventListener('click', home); trova(); $('#cerca').addEventListener('input', e => { cerca = e.target.value; trova(); });
    app.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; disegna(); }));
    app.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.d, d = $('#voce'), evo = evoluzioni(id), sp = Dex.species.get(id), brilla = meta.shiny[id];
      d.innerHTML = `${cartaPoke({ specie: id, shiny: brilla, stat: sp.baseStats, abil: sp.abilities[0] })}<p class="mu">${meta.dex[id] === 2 ? 'Catturato.' : 'Visto, non ancora catturato.'} ${brilla ? brilla === 2 ? 'Hai catturato anche la versione shiny.' : 'Hai visto la versione shiny, ma non l\'hai catturata.' : ''} ${meta.compagni.includes(id) ? `Conservato: puoi iniziare una scalata con lui.${evo.length ? ` Si evolve al livello ${livelloEvoluzione(id)}.` : ''}` : ''}</p>${altreForme(sp)}<div class="riga"><button class="pri">Chiudi</button></div>`;
      d.onclick = e => { if (e.target === d || e.target.matches('button')) d.close(); };
      d.showModal();
    }));
  };
  disegna(); scrollTo(0, 0);
}
async function sceltaStarter(giorno = '') {
  if (!await mossePronte()) return;
  const n = 3 + (giorno ? 0 : sb('starter'));
  // stadi base che si evolvono, di forza simile e capaci di attaccare
  const cand = conSeme('compagni', () => mischia(BASI.filter(id => evoluzioni(id).length && forza(id) >= 285 && forza(id) <= 345 && livelliDi(id).some(([l, x]) => l <= livelloCompagno(id) && usabile(Dex.moves.get(x)) && Dex.species.get(id).types.includes(Dex.moves.get(x).type)))), giorno);
  const opz = [];
  for (const id of cand) { const t = Dex.species.get(id).types[0]; if (!opz.some(o => Dex.species.get(o).types[0] === t)) opz.push(id); if (opz.length >= n) break; }
  const brilla = new Set(conSeme('shiny', () => opz.filter(forseShiny), giorno));
  const miei = meta.compagni.slice().sort((a, b) => Dex.species.get(a).num - Dex.species.get(b).num);
  app.innerHTML = `${testata('Scegli il primo compagno', 'Gli altri li catturerai per strada, fino a sei', '<button id="ind" class="ind">Menu</button>')}
    ${giorno ? `<p class="mu">Sfida del ${dataIt(giorno)}: questi tre compagni sono gli stessi per tutti.</p>` : `<div class="diffic"><div class="schede" role="group" aria-label="Difficoltà">${Object.entries(DIFFICOLTA).map(([k, d]) => `<button data-diff="${k}" aria-pressed="${meta.diff === k}">${d.nome}</button>`).join('')}</div><p class="mu" id="dtesto">${DIFFICOLTA[meta.diff].testo}</p></div>`}
    <div class="scelte">${opz.map(id => schedaSpecie(id, brilla.has(id))).join('')}</div>
    ${giorno ? '' : '<h2>Compagni conservati</h2>'}
    ${giorno ? '' : miei.length ? `<div class="box">${miei.map(id => `<button class="voce s2${meta.compagniShiny.includes(id) ? ' shiny' : ''}" data-sp="${id}" ${meta.compagniShiny.includes(id) ? 'data-shiny="1"' : ''}>${iconaPoke(id)}<small>${esc(Dex.species.get(id).name)}</small></button>`).join('')}</div>` : '<p class="mu">A ogni medaglia conservi lo stadio base di tutta la squadra, e da qui potrai iniziare con uno di loro. I leggendari si conservano solo vincendo la Lega.</p>'}
    <div class="piede"><button class="pri grande" id="parti" disabled>Scegli un Pokémon</button></div>`;
  segna(opz, 1); segna(opz.filter(id => brilla.has(id)), 1, meta.shiny);
  const scelti = [], quanti = () => giorno || meta.diff !== 'difficile' ? 1 : 2;      // a difficile si lotta in doppio: si parte in due
  const aggiorna = () => {
    const n = quanti(), b = $('#parti'); while (scelti.length > n) scelti.shift();
    app.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('sel', scelti.includes(x)));
    $('.tit h1').textContent = n > 1 ? 'Scegli due compagni' : 'Scegli il primo compagno';
    b.disabled = scelti.length < n; b.textContent = scelti.length < n ? n === 1 ? 'Scegli un Pokémon' : scelti.length ? 'Scegline un altro' : 'Scegli due Pokémon' : `Parti con ${scelti.map(x => `${Dex.species.get(x.dataset.sp).name}, livello ${livelloCompagno(x.dataset.sp)}`).join(' e ')}`;
  };
  app.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { meta.diff = b.dataset.diff; salvaMeta(); $('#dtesto').textContent = DIFFICOLTA[meta.diff].testo; app.querySelectorAll('[data-diff]').forEach(x => x.setAttribute('aria-pressed', x === b)); aggiorna(); }));
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => {
    // lo stesso Pokémon può stare sia tra le proposte sia tra i conservati: se ne prende uno solo
    const k = scelti.findIndex(x => x.dataset.sp === c.dataset.sp), gia = scelti[k] === c; if (k >= 0) scelti.splice(k, 1);
    if (!gia || quanti() === 1) scelti.push(c); aggiorna();
  }));
  $('#parti').addEventListener('click', () => {
    const sbl = x => giorno ? 0 : sb(x), sq = scelti.map((c, i) => { const id = c.dataset.sp; return conSeme('primo' + id, () => nuovoMembro(id, livelloCompagno(id), sbl('strum') && !i ? pesca(STRUMENTI_BASE) : '', !!c.dataset.shiny), giorno); });
    run = conSeme('scalata', () => ({ ...(giorno ? { giorno } : {}), diff: giorno ? 'normale' : meta.diff, ...(sq.length > 1 ? { doppio: true } : {}), mappa: 0, strato: -1, pos: null, grafo: null, medaglie: [], boss: 0, squadra: sq, borsa: { pozione: 2 + sbl('pozioni'), revive: sbl('revive') }, cambi: sbl('cambio'), reliquie: [], coda: [], cure: 0, stat: { lotte: 0, turni: 0, conti: {} }, tipiBoss: tipiCapi(), ambienti: mischia([...AMBIENTI.keys()]).slice(0, 8), capi: mischia([...CAPI.keys()]).slice(0, 8) }), giorno);
    meta.scalate++; salvaMeta(); salvaRun(); mappa();
  });
  $('#ind').addEventListener('click', home); scrollTo(0, 0);
}
function tipiCapi() {   // un tipo diverso per ogni capopalestra e per ogni Superquattro
  const tipi = mischia(Object.keys(TIPI).filter(t => t !== 'Stellar'));
  return tipi.slice(0, 12);
}
const schedaSpecie = (id, shiny = false) => { const x = Dex.species.get(id), e = livelloEvoluzione(id); return cartaPoke({ specie: id, shiny, stat: x.baseStats, attr: `data-sp="${x.id}"${shiny ? ' data-shiny="1"' : ''}`, extra: e < 100 ? `<div class="mu">Si evolve al livello ${e}</div>` : '' }); };

// ---------- mappa a rami ----------
const NODI = {
  selvatico: [png('leaf-stone'), 'Pokémon selvatico', 'Lotta contro un Pokémon selvatico. Vincendo sali di livello e a volte puoi catturarlo.'],
  allenatore: [volto('youngster'), 'Allenatore', 'Lotta contro un allenatore: più livelli e un piccolo premio.'],
  elite: [volto('acetrainer'), 'Allenatore esperto', 'Squadra più numerosa e più forte. Premio grande.'],
  cattura: [BALL, 'Zona di cattura', 'Scegli un Pokémon tra tre e aggiungilo alla squadra, senza lottare.'],
  oggetti: [daFoglio(714), 'Strumenti', 'Prendi uno strumento tra tre. A volte c\'è una Capsula o un Cerotto per cambiare abilità.'],
  mosse: [png('tm-normal'), 'Disco raro', 'Un disco raro: un tuo Pokémon impara una mossa che di norma non potrebbe imparare.'],
  scambio: [volto('pokemonbreederf'), 'Scambio', 'Cedi un Pokémon per uno misterioso, 3 livelli più alto. Vedi solo uno dei suoi tipi.'],
  evento: [daFoglio(0), 'Evento', 'Un incontro inatteso: decidi tu se rischiare per un premio migliore.'],
  leggendario: [png('master-ball'), 'Pokémon leggendario', 'Un avversario leggendario, molto forte. Se vinci si unisce a te.'],
  centro: [volto('nurse'), 'Centro Pokémon', 'Cura tutta la squadra, KO compresi.'],
  tesoro: [png('focus-band'), 'Tesoro', 'Uno strumento a scelta tra i più forti.'],
  dojo: [volto('blackbelt'), 'Allenamento speciale', 'Tutta la squadra sale di 3 livelli.'],
  sfida: [volto('veteran'), 'Rivale', 'Sei Pokémon scelti bene, tutti con uno strumento. Premio grande, ma poi arrivi dal Campione così come sei.'],
  boss: ['', 'Palestra', 'Vincendo ottieni la medaglia e una reliquia, e la squadra viene curata.'],
};
const TONO = { selvatico: 'lotta', allenatore: 'lotta', elite: 'lotta', sfida: 'lotta', boss: 'lotta', leggendario: 'oro', cattura: 'premio', oggetti: 'premio', mosse: 'premio', tesoro: 'oro', dojo: 'premio', scambio: 'caso', evento: 'caso', centro: 'cura' };
const ESPERTI = ['acetrainer', 'acetrainerf', 'gentleman', 'lady', 'madame', 'dragontamer'];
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
    fila.forEach(n => { n.dx = Math.round((Math.random() - .5) * 26 / w * 10) / 10; n.dy = Math.round((Math.random() - .5) * 20) / 100; });      // piccoli scarti: la strada non è una griglia
    return fila;
  });
  if (m === 0) strati[0][rnd(strati[0].length)].tipo = 'cattura';                                               // si parte con una cattura a portata di mano
  if (m < SUPER) strati[strati.length - 1][rnd(2)].tipo = 'centro';                                 // un Centro Pokémon prima della palestra
  else strati[strati.length - 1][rnd(strati[strati.length - 1].length)].tipo = 'centro';
  // chi si incontra è già deciso: allenatori diversi e, per i selvatici, la sagoma sulla mappa
  strati.forEach((fila, s) => fila.forEach(n => {
    if (n.tipo === 'allenatore') n.spr = pesca(CLASSI); if (n.tipo === 'elite') n.spr = pesca(ESPERTI);
    if (n.tipo === 'selvatico') n.sp = pesca(incontri(10 + m * 8 + Math.round(s / strati.length * BOSS_LV) - 2, m)); if (n.tipo === 'leggendario') n.sp = pesca(poolLeggendari());
    if (n.sp && forseShiny()) n.shiny = true;
  }));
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
/** Con gli Stivali alati si può andare anche dove non porta nessuna strada. */
const voli = () => ha('stivali') && run.stivali > 0 && run.mappa !== FINALE && run.strato >= 0 && run.strato + 1 < run.grafo.strati.length ? run.grafo.strati[run.strato + 1].map((_, i) => i).filter(i => !raggiungibili().includes(i)) : [];
function infoNodo(n) {
  const [ic, nome, desc] = n.tipo === 'boss' && run.mappa >= SUPER ? [volto(LEGA[n.boss].sprite), LEGA[n.boss].titolo + ' · ' + LEGA[n.boss].nome, n.boss === 4 ? 'Sei Pokémon di tipi diversi: è l\'ultima lotta.' : `Specialista ${TIPI[run.tipiBoss[8 + n.boss]][0]}. Vincendo la squadra viene curata.`]
    : n.tipo === 'boss' ? [volto(capoDi(run.mappa).sprite), 'Capopalestra ' + capoDi(run.mappa).nome, `Specialista ${TIPI[run.tipiBoss[run.mappa]][0]}. ${NODI.boss[2]}`] : NODI[n.tipo];
  return { ic: n.spr ? volto(n.spr) : n.sp ? iconaPoke(n.sp, 'ombra') : ic, nome, desc, tipo: n.tipo === 'boss' ? run.tipiBoss[run.mappa >= SUPER ? 8 + n.boss : run.mappa] : null };
}
const BREVI = { selvatico: 'Selvatico', allenatore: 'Allenatore', elite: 'Esperto', cattura: 'Cattura', oggetti: 'Strumenti', mosse: 'Disco raro', scambio: 'Scambio', evento: 'Evento', leggendario: 'Leggendario', centro: 'Centro', tesoro: 'Tesoro', dojo: 'Allenamento', sfida: 'Rivale' };
/** Toccare un nodo illuminato lo sceglie subito; toccarne un altro dice che cos'è. */
function mappa() {
  if (!run.grafo) { run.grafo = conSeme('mappa', () => generaGrafo(run.mappa)); salvaRun(); }
  const g = run.grafo, L = g.strati.length, U = L + .72, prossimi = raggiungibili(), volo = voli(), partenza = run.strato < 0;
  // posizioni in percentuale: la mappa riempie lo spazio che c'è. Si sale dal basso; con il telefono in orizzontale il foglio di stile la gira, e si va da sinistra a destra
  const y = (s, i = 0) => (.58 + L - 1 - s + ((Math.abs(g.strati[s][i].dy || 0) < 1 && g.strati[s][i].dy) || 0)) / U * 100, x = (s, i) => (i + 0.5) / g.strati[s].length * 100 + (g.strati[s][i].dx || 0), y0 = (U - .2) / U * 100;
  const via = (x1, y1, x2, y2, c) => `<path d="M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}" class="${c}"/>`;
  const strade = (partenza ? g.strati[0].map((_, i) => via(50, y0, x(0, i), y(0, i), 'ora')) : [via(50, y0, x(0, run.percorso[0]), y(0, run.percorso[0]), 'fatto')])
    .concat(g.archi.flatMap((arr, s) => arr.map(([i, j]) => via(x(s, i), y(s, i), x(s + 1, j), y(s + 1, j), run.percorso?.[s] === i && run.percorso?.[s + 1] === j ? 'fatto' : s === run.strato && i === run.pos ? 'ora' : ''))));
  const nodi = g.strati.flatMap((fila, s) => fila.map((n, i) => {
    const inf = infoNodo(n), vis = run.percorso?.[s] === i && s <= run.strato, qui = s === run.strato + 1 && prossimi.includes(i), vola = s === run.strato + 1 && volo.includes(i), boss = n.tipo === 'boss';
    const nome = boss ? (run.mappa >= SUPER ? LEGA[n.boss] : capoDi(run.mappa)).nome : BREVI[n.tipo];
    return `<button class="mnodo t-${TONO[n.tipo]} ${boss ? run.mappa === SUPER ? 'mlega' : 'mboss' : ''} ${vis ? 'vis' : ''} ${qui ? 'qui' : ''} ${vola ? 'vola' : ''} ${s <= run.strato && !vis ? 'perso' : ''}" style="--x:${x(s, i)}%;--y:${y(s, i)}%" ${qui ? `data-n="${i}"` : vola ? `data-v="${i}"` : ''} data-s="${s}" data-j="${i}" data-tipo="${n.tipo}" aria-label="${esc(inf.nome + '. ' + inf.desc)}"><span class="tondo">${inf.ic}</span>${qui || vola || boss ? `<span class="mnome">${inf.tipo ? tipoIco(inf.tipo) : ''}${esc(nome)}</span>` : ''}</button>`;
  })).join('');
  const med = `<div class="medaglie">${[...Array(8).keys()].map(i => `<img src="img/medaglie/m${i + 1}.png" alt="" class="${run.medaglie.includes(i) ? '' : 'spenta'}" title="${run.medaglie.includes(i) ? 'Medaglia di ' + capoDi(i).nome : 'Medaglia non ancora ottenuta'}">`).join('')}</div>`;
  app.innerHTML = `
    ${testata(esc(luogo(run.mappa)[0]), `Mappa ${run.mappa + 1} di ${N_MAPPE} · nemici al livello ${Math.min(100, livRif(run.mappa, run.strato + 1) + diff().lv + patto())}${run.giorno ? ` · sfida del ${dataIt(run.giorno)}` : run.diff && run.diff !== 'normale' ? ` · ${diff().nome.toLowerCase()}` : ''}`, `<button id="esci" class="ind">Menu</button>${med}`)}
    ${run.mappa === FINALE ? `<p class="bivio">${partenza ? '<b>Da qui non si torna indietro.</b> <span class="in-piedi">A sinistra</span><span class="sdraiato">In alto</span> premi ricchi, ma dopo il Rivale arrivi dal Campione senza poterti curare. <span class="in-piedi">A destra</span><span class="sdraiato">In basso</span> ricompense normali e nessuna lotta.' : run.viaDura ? 'Via della sfida: niente cure fino al Campione.' : 'Via tranquilla: nessuna lotta prima del Campione.'}</p>` : ''}
    <section class="mappa" style="--u:${U}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>${strade.join('')}</g></svg>${nodi}
      ${partenza ? `<span class="mstart" style="--x:50%;--y:${y0}%">${iconaPoke(run.squadra[0].set.species)}</span>` : `<span class="mstart su" style="--x:${x(run.strato, run.pos)}%;--y:${y(run.strato, run.pos)}%">${iconaPoke(run.squadra[0].set.species)}</span>`}
      <div class="fumetto" id="fum" hidden></div><button class="aiuto" id="aiuto" aria-label="Che cosa trovi sulla mappa">?</button></section>
    <aside class="lato" id="lato"></aside><dialog id="finestra"></dialog>`;
  app.className = 'p-mappa';
  $('#esci').addEventListener('click', home);
  const fum = $('#fum'), spiega = b => { const n = g.strati[+b.dataset.s][+b.dataset.j], inf = infoNodo(n), q = b.offsetParent, px = b.offsetLeft / q.clientWidth * 100, py = b.offsetTop / q.clientHeight * 100;
    fum.innerHTML = `<b>${esc(inf.nome)}</b> ${esc(inf.desc)}`; fum.hidden = false; fum.className = 'fumetto ' + (py > 45 ? 'sopra' : 'sotto'); fum.style.left = `clamp(122px, ${px}%, calc(100% - 122px))`; fum.style.top = py + '%'; };
  app.querySelectorAll('.mnodo').forEach(b => {
    b.addEventListener('click', () => b.dataset.n ? entra(+b.dataset.n) : b.dataset.v ? confirm(`Usi gli Stivali alati per arrivare qui? Ti ${run.stivali === 1 ? 'resta 1 volo' : `restano ${run.stivali} voli`}.`) && entra(+b.dataset.v) : spiega(b));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') spiega(b); }); b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fum.hidden = true; });
  });
  $('.mappa').addEventListener('click', e => { if (!e.target.closest('.mnodo')) fum.hidden = true; });
  $('#aiuto').addEventListener('click', () => finestra(`<h2>Che cosa trovi sulla mappa</h2><div class="legenda">${Object.entries(NODI).filter(([t]) => !['boss', 'tesoro', 'dojo', 'sfida'].includes(t) || run.mappa === FINALE && t !== 'boss').map(([t, [ic, n, d]]) => `<div><span class="mnodo t-${TONO[t]}"><span class="tondo">${ic}</span></span><span><b>${n}</b><br><span class="mu">${d}</span></span></div>`).join('')}</div>`));
  lato();
  $('.mnodo.qui')?.scrollIntoView({ block: 'center' });      // serve solo se lo schermo è troppo basso per tutta la mappa
}
/** Finestra sopra la schermata; si chiude con il pulsante o toccando fuori. */
function finestra(html) {
  const d = $('#finestra'); d.innerHTML = html + (html.includes('id="chiudi"') ? '' : '<div class="riga azioni"><button id="chiudi">Chiudi</button></div>');
  d.onclick = e => { if (e.target === d || e.target.id === 'chiudi') d.close(); };
  if (!d.open) d.showModal();
  return d;
}
/** Borsa e squadra, sempre visibili accanto alla mappa. Si tocca una medicina e poi il Pokémon, oppure il Pokémon per i dettagli. */
let inMano = '';
const puoi = (k, m) => !run.viaDura && (k === 'pozione' ? run.borsa.pozione > 0 && m.hp > 0 && m.hp < 1 : run.borsa.revive > 0 && m.hp <= 0);
function cura(k, m) { if (k === 'pozione') m.hp = Math.min(1, m.hp + (ha('erbe') ? 1 : .5)); else m.hp = 0.5; run.borsa[k]--; if (run.cure !== undefined) run.cure++; salvaRun(); }
function lato() {
  if (inMano && !run.squadra.some(m => puoi(inMano, m))) inMano = '';
  $('#lato').innerHTML = `<div class="borsa">${[['pozione', 'potion', 'Pozioni'], ['revive', 'revive', 'Revitalizzanti']].map(([k, ic, n]) => `<button data-uso="${k}" aria-pressed="${inMano === k}" ${run.squadra.some(m => puoi(k, m)) ? '' : 'disabled'} aria-label="${n}: ${run.borsa[k]}">${png(ic)}<span>${n}</span><b>${run.borsa[k]}</b></button>`).join('')}${run.catalogo ? `<button id="catalogo" class="solo-ico" ${run.squadra.some(formaRotom) ? '' : 'disabled'} aria-label="Catalogo Rotom" title="Catalogo Rotom">${png('rotom-catalog')}</button>` : ''}</div>
    ${run.reliquie?.length ? `<button class="reliquie" id="reliquie" aria-label="Le tue reliquie: ${run.reliquie.map(id => esc(RELIQUIE[id].nome)).join(', ')}">${run.reliquie.map(id => oggetto(RELIQUIE[id].ic)).join('')}<span>Reliquie ${run.reliquie.length} di ${MAX_RELIQUIE}</span></button>` : ''}
    <div class="sq">${run.squadra.map((m, i) => { const sp = Dex.species.get(m.set.species); return `<button class="membro ${m.set.shiny ? 'shiny' : ''} ${m.hp <= 0 ? 'ko' : ''} ${inMano ? puoi(inMano, m) ? 'cura' : 'no' : ''}" data-m="${i}" data-lv="${m.set.level}" data-hp="${Math.round(m.hp * 100)}" style="--t:${coloreTipo(sp.types[0])}" aria-label="${esc(sp.name)}${m.set.shiny ? ' shiny' : ''}, livello ${m.set.level}, PS ${Math.round(m.hp * 100)}%">${iconaPoke(sp.id)}<b class="nome">${esc(sp.name)}</b><small>Lv ${m.set.level}</small><span class="tt">${sp.types.map(tipoIco).join('')}${iconaStrum(m.set.item)}</span>${barraPS(m.hp)}</button>`; }).join('')}${[...Array(6 - run.squadra.length)].map(() => '<span class="membro vuoto"></span>').join('')}</div>
    <p class="mu suggerimento">${inMano ? 'Tocca il Pokémon da curare.' : run.viaDura ? 'Su questa via non puoi curare la squadra.' : 'Il primo Pokémon è quello che entra in campo.'}</p>`;
  $('#catalogo')?.addEventListener('click', () => { const l = run.squadra.filter(formaRotom); if (l.length > 1) toast('Tocca il Rotom che deve cambiare forma'); else cambiaForma(l[0], prosegui); });
  $('#reliquie')?.addEventListener('click', () => finestra(`<h2>Le tue reliquie</h2><p class="mu">Valgono fino alla fine della scalata. Ne puoi tenere ${MAX_RELIQUIE}: quando ne scegli una in più, decidi quale lasciare.</p><div class="legenda">${run.reliquie.map(id => `<div><span class="figura">${oggetto(RELIQUIE[id].ic)}</span><span><b>${RELIQUIE[id].nome}</b><br><span class="mu">${testoReliquia(id)}</span></span></div>`).join('')}</div>`));
  $('#lato').querySelectorAll('[data-uso]').forEach(b => b.addEventListener('click', () => { inMano = inMano === b.dataset.uso ? '' : b.dataset.uso; lato(); }));
  $('#lato').querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { const m = run.squadra[+b.dataset.m]; if (!inMano) return dettaglio(m); if (puoi(inMano, m)) { cura(inMano, m); inMano = ''; lato(); } }));
}
function dettaglio(m) {
  const evo = livelloEvoluzione(m.set.species), pross = livelliDi(m.set.species).find(([l, x]) => l > m.set.level && !note(m).includes(x)), i = run.squadra.indexOf(m), k = m.hp <= 0 ? 'revive' : 'pozione';
  const d = finestra(`${cartaPoke({ specie: m.set.species, shiny: m.set.shiny, lv: m.set.level, hp: m.hp, stat: Dex.species.get(m.set.species).baseStats })}
    <div class="mie">${m.set.moves.map(x => cartaMossa(x)).join('')}</div>
    <dl><dt>Abilità: ${esc(nAbil(m.set.ability))}</dt><dd>${esc(dAbil(m.set.ability))}</dd><dt>${m.set.item ? iconaStrum(m.set.item) + ' ' + esc(nStrum(m.set.item)) : 'Nessuno strumento'}</dt>${m.set.item ? `<dd>${esc(dStrum(m.set.item))}</dd>` : ''}${pross ? `<dt>Al livello ${pross[0]} può imparare ${esc(nMossa(pross[1]))}</dt>` : ''}${evo < 100 ? `<dt>Si evolve al livello ${evo}</dt>` : ''}</dl>
    <div class="riga azioni">${i ? '<button class="pri" id="testa">Metti in testa</button>' : ''}<button id="cura" ${puoi(k, m) ? '' : 'disabled'}>${k === 'revive' ? 'Revitalizza' : 'Usa Pozione'}</button>${run.catalogo && formaRotom(m) ? '<button id="forma">Cambia forma</button>' : ''}<button id="chiudi">Chiudi</button></div>`);
  d.querySelector('#testa')?.addEventListener('click', () => { run.squadra.splice(i, 1); run.squadra.unshift(m); salvaRun(); d.close(); mappa(); });
  d.querySelector('#forma')?.addEventListener('click', () => { d.close(); cambiaForma(m, prosegui); });
  d.querySelector('#cura').addEventListener('click', () => { cura(k, m); lato(); dettaglio(m); });
}

function entra(i) {
  const s = run.strato + 1, nodo = run.grafo.strati[s][i];
  if ((LOTTE.includes(nodo.tipo) || nodo.tipo === 'boss') && !run.squadra.some(m => m.hp > 0)) return toast('Non hai Pokémon in grado di lottare: usa un Revitalizzante.');
  // il passo è fatto: se ricarichi la pagina riprendi da questo nodo, non puoi cambiare strada
  if (run.strato >= 0 && !raggiungibili().includes(i)) run.stivali--;
  run.percorso = run.percorso || []; run.percorso[s] = i; run.strato = s; run.pos = i; run.inCorso = nodo.tipo;
  if (run.mappa === FINALE && s === 0) run.viaDura = i === 0;
  salvaRun();
  esegui(nodo);
}
async function riprendi() {
  if (!await mossePronte()) return;
  if (run.inCorso === 'premio') return ricompense();
  if (run.inCorso === 'evoluzione') return prosegui();
  if (!run.inCorso || run.strato < 0) return mappa();
  esegui(run.grafo.strati[run.strato][run.pos]);
}
function esegui(nodo) {
  if (nodo.tipo === 'centro') { run.squadra.forEach(m => m.hp = 1); toast('Squadra curata!'); return avanza(); }
  if (nodo.tipo === 'evento') return evento();
  if (nodo.tipo === 'cattura') return nodoCattura();
  if (nodo.tipo === 'mosse') return insegna(offertaFissa(() => propostePer(true)), 'Disco raro', 'Mosse che di norma non potrebbero imparare. Chi ne prende una?', avanza, avanza);
  if (nodo.tipo === 'oggetti') return sceltaStrumento(offertaFissa(offertaStrumenti), 'Prendi uno strumento', avanza, avanza);
  if (nodo.tipo === 'scambio') return nodoScambio();
  if (nodo.tipo === 'tesoro') return sceltaStrumento(offertaFissa(() => [...speciali(), ...mischia([...STRUMENTI_FORTI, 'Leftovers', ...perAbilita()])].slice(0, ha('vetrina') ? 4 : 3)), 'Il tesoro', avanza, avanza);
  if (nodo.tipo === 'dojo') { run.squadra.forEach(m => sali(m, 3)); toast('Tutta la squadra sale di 3 livelli!'); return avanza(); }
  if (nodo.tipo === 'boss') run.boss = nodo.boss;
  if (!run.squadra.some(m => m.hp > 0)) return fine(false);
  lotta(nodo);
}
/** Un Pokémon della squadra si evolve: se ci sono più strade si sceglie. */
function evolvi(m) {
  const prima = Dex.species.get(m.set.species), opz = evoluzioni(prima.id);
  run.inCorso = 'evoluzione'; salvaRun();
  const fai = id => {
    const s = Dex.species.get(id), slot = Object.keys(prima.abilities).find(k => prima.abilities[k] === m.set.ability);
    Object.assign(m.set, { name: s.name, species: s.name, ability: s.abilities[slot] || s.abilities[0], teraType: s.types[0] }); inAttesa(m, livelliDi(id).filter(([l]) => !l)); salvaRun();
    app.innerHTML = `${testata(`${esc(prima.name)} si evolve!`)}<div class="centro"><div class="evo"><img class="da" src="${sprite(prima.id, m.set.shiny)}" alt=""><img class="a" src="${sprite(s.id, m.set.shiny)}" alt=""></div>
      <p class="annuncio"><b>${esc(prima.name)}</b> è diventato <b>${esc(s.name)}</b>!</p><div class="tipi">${s.types.map(tipoHTML).join('')}</div>${statHTML(s.baseStats)}<button class="pri grande" id="ok">Prosegui</button></div>`;
    $('#ok').addEventListener('click', prosegui);
  };
  if (opz.length === 1) return fai(opz[0]);
  app.innerHTML = `${testata(`${esc(prima.name)} si evolve!`, 'Scegli in chi')}<div class="scelte">${opz.map(id => schedaSpecie(id, m.set.shiny)).join('')}</div>`; scrollTo(0, 0);
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => fai(c.dataset.sp), { once: true }));
}
function avanza() {
  // chi è rimasto indietro si allena lungo la strada: mai più di 2 livelli sotto la mappa, così le vie senza lotte restano giocabili
  const minimo = livRif() - 2;
  run.squadra.forEach(m => { if (m.set.level < minimo) sali(m, Math.min(2, minimo - m.set.level)); });
  prosegui();
}
/** Una scelta rimasta in sospeso: reliquia di una palestra o premio di un evento. */
function svolgi(c) {
  run.inCorso = 'evoluzione'; salvaRun();
  const fatto = () => { run.coda.shift(); salvaRun(); prosegui(); };
  if (c.t === 'reliquia') return sceltaReliquia(c.opz, fatto);
  if (c.t === 'strumento') return sceltaStrumento(c.items, 'Scegli uno strumento', fatto, fatto);
  if (c.t === 'mossa') return insegna(c.v, 'Lezione rara', 'Mosse che di norma non potrebbero imparare. Chi ne prende una?', fatto, fatto);
  if (c.t === 'caramelle') return sceltaPokemon(`Chi mangia le Caramelle Rare? (+${c.n} livelli)`, m => { sali(m, c.n); fatto(); }, () => svolgi(c));
  if (c.t === 'cattura') { segnaSet(c.sets, 1); return catturaDa(c.sets, c.titolo, fatto); }
  fatto();
}
const testoReliquia = id => `${RELIQUIE[id].testo}${id === 'stivali' && run.stivali >= 0 ? ` Voli rimasti: ${run.stivali}.` : ''}`;
/** Si prende una reliquia nuova. Se se ne hanno già MAX_RELIQUIE si tocca anche quella da lasciare, oppure si rinuncia. */
function sceltaReliquia(opz, dopo) {
  const mie = run.reliquie ||= [], cambio = piene(); let nuova = null;
  const carta = (id, dati, cls = '') => `<div class="card click premio ${cls}" ${dati} ${TOCCO}><span class="figura">${oggetto(RELIQUIE[id].ic)}</span><span class="chi"><b class="nome">${RELIQUIE[id].nome}</b><span class="mu">${testoReliquia(id)}</span></span></div>`;
  const prendi = (id, via) => {
    if (ha(id)) return dopo();
    if (via) mie[mie.indexOf(via)] = id; else mie.push(id);
    if (id === 'stivali') run.stivali ??= 3; if (['borsone', 'dado'].includes(id)) scorta(id);
    toast(via ? `Lasci ${RELIQUIE[via].nome} e prendi ${RELIQUIE[id].nome}` : `Ora hai: ${RELIQUIE[id].nome}`); if (piene()) raggiungi('rel6'); dopo();
  };
  const disegna = () => {
    app.innerHTML = `${testata('Scegli una reliquia', cambio ? `Ne hai già ${mie.length}: la nuova prende il posto di un'altra` : 'Il suo effetto dura fino alla fine della scalata')}
      <div class="scelte">${opz.map(id => carta(id, `data-rel="${id}"`, id === nuova ? 'sel' : '')).join('')}</div>
      ${cambio ? `<h2 id="qui">${nuova ? `Quale lasci per ${RELIQUIE[nuova].nome}?` : 'Le tue reliquie'}</h2><div class="scelte lasciabili">${mie.map(id => carta(id, `data-lascia="${id}" ${nuova ? '' : 'disabled aria-disabled="true"'}`)).join('')}</div>
      <div class="piede"><button id="ann">Tieni le tue reliquie</button></div>` : ''}`;
    app.querySelectorAll('[data-rel]').forEach(c => c.addEventListener('click', () => {
      if (!cambio) return prendi(c.dataset.rel);
      const y = scrollY; nuova = c.dataset.rel; disegna(); scrollTo(0, y); $('#qui').scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, { once: true }));
    app.querySelectorAll('[data-lascia]:not([disabled])').forEach(c => c.addEventListener('click', () => prendi(nuova, c.dataset.lascia), { once: true }));
    $('#ann')?.addEventListener('click', dopo, { once: true });
  };
  disegna(); scrollTo(0, 0);
}
/** Quello che Borsone e Dado truccato danno subito e all'inizio di ogni mappa. */
function scorta(id) { if (id === 'borsone') { run.borsa.pozione++; run.borsa.revive++; } if (id === 'dado') run.cambi = (run.cambi || 0) + 1; }
/** Prima di tornare alla mappa: scelte in sospeso, mosse da imparare, poi evoluzioni (che possono portarne altre). */
function prosegui() {
  if (run.coda?.length) return svolgi(run.coda[0]);
  const chi = run.squadra.find(m => m.nuove?.length); if (chi) return impara(chi);
  const pronto = run.squadra.find(m => m.set.level >= livelloEvoluzione(m.set.species));
  if (pronto) return evolvi(pronto);
  run.inCorso = null; run.offerta = null;
  const g = run.grafo;
  if (run.strato + 1 >= g.strati.length) {                // finito l'ultimo strato: mappa successiva
    if (run.mappa >= FINALE) return fine(true);
    run.mappa++; run.strato = -1; run.pos = null; run.grafo = null; run.percorso = []; run.boss = 0;
    run.reliquie?.forEach(scorta);
  }
  salvaRun(); mappa();
}

const nuovoSet = su => { const lv = livelloCattura() + su, mie = run.squadra.map(m => Dex.species.get(m.set.species).baseSpecies); return { ...creaSet(pesca(incontri(lv).filter(id => !mie.includes(Dex.species.get(id).baseSpecies))), lv), item: '', shiny: forseShiny() }; };
const EVENTI = eventi({
  get run() { return run; }, sali, inCoda, ritratto, oggetto, nuovoSet, caso: p => Math.random() < p, figura: set => `<img src="${sprite(set.species, set.shiny)}" alt="">`,
  reliquie: () => offertaReliquie(), strumenti: () => offertaStrumenti(), mosseRare: () => propostePer(true),
  strumentiForti: () => mischia([...STRUMENTI_FORTI, 'Leftovers']).slice(0, ha('vetrina') ? 4 : 3),
});
/** Un incontro con una scelta. L'evento e ciò che contiene restano gli stessi anche ricaricando la pagina. */
function evento() {
  const o = offertaFissa(() => {
    const visti = run.giorno ? [] : run.visti || [], pesi = Object.fromEntries(Object.entries(EVENTI).filter(([, x]) => run.mappa >= (x.da || 0) && run.mappa <= (x.a ?? 99)).map(([k]) => [k, visti.includes(k) ? .1 : 1])), e = estrai(pesi);
    run.visti = [...(run.visti || []), e].slice(-9); return { e, d: EVENTI[e].dati?.() || {} };
  });
  const id = EVENTI[o.e] ? o.e : 'zaino', x = EVENTI[id], d = o.d || {}, val = v => typeof v === 'function' ? v(d) : v;
  if (d.set) segnaSet([d.set], 1);
  app.innerHTML = `${testata(x.nome, esc(luogo(run.mappa)[0]))}<div class="centro larga"><div class="figura">${val(x.fig)}</div><p class="annuncio">${esc(val(x.testo))}</p>
    <div class="bivi">${x.scelte.map((c, i) => { const si = !c.se || c.se(); return `<button data-ev="${i}" ${si ? '' : 'disabled'}><b>${c.t}</b><small>${si ? c.d + (c.reliquia && piene() ? ` Ne hai già ${run.reliquie.length}: potrai sostituirne una.` : '') : c.no}</small></button>`; }).join('')}</div></div>`;
  scrollTo(0, 0);
  app.querySelectorAll('[data-ev]').forEach(b => b.addEventListener('click', () => {
    const c = x.scelte[+b.dataset.ev];
    if (c.lotta) { const nodo = Object.assign(run.grafo.strati[run.strato][run.pos], c.lotta); run.offerta = null; run.inCorso = nodo.tipo; salvaRun(); return esegui(nodo); }
    const fai = m => {
      const esito = conSeme('esito' + b.dataset.ev, () => c.fai({ m, d }));
      run.inCorso = 'evoluzione'; salvaRun();      // effetto già applicato: ricaricando la pagina non si ripete
      app.innerHTML = `${testata(x.nome, esc(luogo(run.mappa)[0]))}<div class="centro"><div class="figura">${val(x.fig)}</div><p class="annuncio">${esc(esito)}</p><button class="pri grande" id="ok">Prosegui</button></div>`;
      scrollTo(0, 0); $('#ok').addEventListener('click', avanza);
    };
    if (!c.chi) return fai();
    sceltaPokemon(c.chi, m => c.puo(m) ? fai(m) : toast('Deve restare almeno un Pokémon in forze'), evento);
  }));
}

// ---------- avversari ----------
function creaAvversario(tipo, nodo = {}) {
  const lv = livelloNemico(tipo), n = quantiNemici(tipo);
  let pool = tipo === 'leggendario' ? poolLeggendari() : incontri(lv), info;
  if (tipo === 'boss') {
    const vetta = run.mappa >= SUPER, d = vetta ? LEGA[run.boss] : capoDi(run.mappa);
    const tipoBoss = vetta && run.boss === 4 ? null : run.tipiBoss[vetta ? 8 + run.boss : run.mappa];
    const conTipo = tipoBoss ? pool.filter(id => Dex.species.get(id).types.includes(tipoBoss)) : pool;
    if (conTipo.length >= n) pool = conTipo; else pool = conTipo.concat(mischia(pool).slice(0, n));
    info = { nome: d.nome, titolo: vetta ? d.titolo : 'Capopalestra', sprite: d.sprite, tipoBoss };
  } else if (tipo === 'selvatico' || tipo === 'leggendario') info = { nome: '', selvatico: true };
  else info = { nome: pesca(NOMI_ALLEN), titolo: tipo === 'elite' ? 'Allenatore esperto' : 'Allenatore', sprite: nodo.spr || pesca(CLASSI) };
  if (tipo === 'sfida') {      // il Rivale: specie forti, tutte di tipo diverso
    pool = pool.filter(id => forza(id) >= 500); info = { nome: 'Leandro', titolo: 'Rivale', sprite: 'veteran' };
    const tipi = new Set(), scelti = []; for (const id of mischia(pool)) { const t = Dex.species.get(id).types; if (!t.some(x => tipi.has(x))) { t.forEach(x => tipi.add(x)); scelti.push(id); } }
    if (scelti.length >= n) pool = scelti;
  }
  const specie = nodo.sp ? [nodo.sp] : []; if (nodo.sp) pool = incontri(lv);      // in doppio accanto al selvatico della mappa ce n'è un altro
  for (const id of mischia(pool)) { if (specie.length >= n) break; if (!specie.some(x => Dex.species.get(x).baseSpecies === Dex.species.get(id).baseSpecies)) specie.push(id); }
  if (tipo === 'boss' && run.mappa >= SUPER) {      // se qualcuno può megaevolversi, entra per ultimo
    let k = specie.findIndex(id => PIETRE[id]); const altro = k < 0 && pool.find(id => PIETRE[id] && !specie.some(x => Dex.species.get(x).baseSpecies === Dex.species.get(id).baseSpecies));
    if (altro) specie[k = 0] = altro; if (k >= 0) specie.push(specie.splice(k, 1)[0]);
  }
  const team = specie.map((id, i) => {
    const capo = tipo === 'boss' && i === specie.length - 1;
    const s = creaSet(id, tipo === 'boss' ? lv - 2 + (capo ? run.mappa ? 2 : 1 : rnd(2)) : lv - rnd(2));
    // strumenti: pochi all'inizio, sempre più frequenti; il capo del capopalestra ne ha sempre uno
    if (tipo === 'selvatico' || tipo === 'leggendario') { s.item = ''; s.shiny = !i && !!nodo.shiny; }
    else if (capo || tipo === 'sfida' || Math.random() < (run.mappa - 1) * .12 + (tipo === 'boss' || tipo === 'elite' ? .2 : 0) + diff().strum) s.item ||= pesca([STRUMENTI_TIPO[Dex.species.get(s.species).types[0]], 'Sitrus Berry', 'Leftovers', ...(run.mappa >= 4 ? ['Life Orb', 'Expert Belt'] : [])]);
    else s.item = '';
    if (capo && run.mappa >= SUPER && PIETRE[Dex.species.get(s.species).id]) s.item = pesca(PIETRE[Dex.species.get(s.species).id]);      // nella Lega l'ultimo Pokémon può megaevolversi
    return s;
  });
  return { tipo, info, team };
}

// ---------- lotta ----------
async function lotta(nodo) {
  const tipo = nodo.tipo, avv = conSeme('nemico', () => creaAvversario(tipo, nodo));
  const inCampo = run.squadra.filter(m => m.hp > 0);
  const battle = creaLotta({ tera: true, doppio: run.doppio, dyn: run.dyn && 'p1' });      // il Dynamax lo usa solo chi ha trovato il Polsino
  agganciaReliquie(battle, run.reliquie, run.squadra);
  if (run.cure !== undefined) run.mono = (run.mono || Object.keys(TIPI)).filter(t => run.squadra.every(m => Dex.species.get(m.set.species).types.includes(t)));
  battle.setPlayer('p1', { name: 'Tu', team: inCampo.map(m => m.set) });
  battle.p1.pokemon.forEach((p, i) => p.sethp(Math.max(1, Math.round(inCampo[i].hp * p.maxhp))));
  battle.setPlayer('p2', { name: avv.info.selvatico ? 'Selvatico' : avv.info.nome, team: avv.team });
  const campo = apriLotta({
    ritratto: avv.info.sprite, titolo: avv.info.selvatico ? NODI[tipo][1] : avv.info.titolo + ' ' + avv.info.nome, sotto: luogo(run.mappa)[0],
    musica: tipo === 'boss' ? run.mappa < SUPER ? 'palestra' : run.boss === 4 ? 'campione' : 'superquattro' : ['elite', 'sfida', 'leggendario'].includes(tipo) ? 'rivale' : 'allenatore',
    nome: avv.info.nome, selvatico: avv.info.selvatico, quanti: avv.team.length, doppio: run.doppio, schede: { ev84: true, lentiDa: GRADI[3], abilNote: true, tera: true, scatto: ha('scatto') }, sfondo: tipo === 'boss' && run.mappa < SUPER ? 'leaderwallace' : sfondoMappa(),
    intro: avv.info.selvatico ? avv.team[1] ? `Appaiono ${esc(avv.team[0].name)}${avv.team[0].shiny ? ' <b>shiny</b>' : ''} e ${esc(avv.team[1].name)} selvatici!` : `Appare un ${esc(avv.team[0].name)} selvatico${avv.team[0].shiny ? ', ed è <b>shiny</b>' : ''}!` : `${esc(avv.info.titolo)} ${esc(avv.info.nome)} ti sfida!`,
  });
  const { scrivi } = campo;
  function fineLotta() {
    const vinto = battle.winner === 'Tu';
    segnaSet(battle.p2.pokemon.filter(p => p.isActive || p.previouslySwitchedIn > 0).map(p => p.set), 1);
    battle.p1.pokemon.forEach(p => { const m = inCampo.find(x => x.set === p.set); if (m) m.hp = p.fainted ? 0 : p.hp / p.maxhp; });
    const stat = run.stat ||= { lotte: 0, turni: 0, conti: {} }; stat.lotte++; stat.turni += battle.turn;
    for (const [nome, c] of Object.entries(bilancio(battle.log)[0])) { const m = inCampo.find(x => x.set.name === nome); if (!m) continue; const t = stat.conti[m.uid] ||= [0, 0]; t[0] += c.ko; t[1] += Math.round(c.danni); }
    if (!vinto) run.caduta = { da: avv.info.selvatico ? avv.team.map(x => x.name).join(' e ') + ' selvatic' + (avv.team[1] ? 'i' : 'o') : `${avv.info.titolo} ${avv.info.nome}`, lv: Math.max(...avv.team.map(x => x.level)), con: battle.p2.active.find(p => p && !p.fainted)?.name || '' };
    if (!vinto) { scrivi('<b>Tutta la tua squadra è esausta…</b>'); salvaRun(); return setTimeout(() => { campo.chiudi(); fine(false); }, 1500); }
    // esperienza: livelli fissi per tipo di lotta, più un recupero per chi è indietro rispetto alla mappa
    const base = { selvatico: 1, allenatore: 2, elite: 3, leggendario: 2, sfida: 3, boss: 3 }[tipo], rif = livRif();
    const su = [];
    inCampo.forEach(m => { if (m.hp > 0) {
      const g = Math.max(0, Math.min(base + 4, base + Math.round((rif + 1 - m.set.level) / 2)));
      sali(m, g); if (g) su.push(`${esc(m.set.name)} +${g}`);
      if (!run.viaDura) m.hp = tipo === 'boss' ? 1 : Math.min(1, m.hp + diff().cura + (ha('campo') ? .2 : 0));
    } });
    if (tipo === 'boss') run.squadra.forEach(m => m.hp = 1);       // dopo una palestra la squadra viene curata
    else if (!run.viaDura) inCampo.forEach(m => { if (m.hp <= 0) m.hp = ha('campo') ? .5 : .3; });      // chi è andato KO si rialza a fatica
    if (ha('allenatore')) { const m = run.squadra.reduce((a, b) => a.set.level <= b.set.level ? a : b); sali(m, 2); su.push(`${esc(m.set.name)} +2 con il Fischietto`); }
    scrivi(`<b>Hai vinto!</b> ${su.length ? 'Livelli: ' + su.join(', ') + '.' : ''} ${tipo === 'boss' ? 'La squadra viene curata.' : run.viaDura ? 'Su questa via nessuno recupera PS.' : 'Chi era esausto si rialza con pochi PS, gli altri recuperano qualche PS.'}`);
    const imparano = inCampo.filter(m => m.nuove?.length); if (imparano.length) scrivi(`${imparano.map(m => esc(m.set.name)).join(', ')}: ${imparano.length > 1 ? 'possono' : 'può'} imparare nuove mosse.`);
    if (tipo === 'boss' && run.mappa < SUPER) { run.medaglie.push(run.mappa); scrivi(`Ottieni la medaglia di ${esc(capoDi(run.mappa).nome)}!`); const c = conserva(run.squadra, false); if (c.length) scrivi(`Compagni conservati per le prossime scalate: ${esc(nomi(c))}.`); inCoda({ t: 'reliquia', opz: conSeme('reliquia', offertaReliquie) }); }
    // obiettivi legati a questa lotta
    const med = run.medaglie.length, nuovo = run.cure !== undefined, ob = [];
    if (tipo === 'leggendario') ob.push('legg'); if (tipo === 'sfida') ob.push('rivale');
    if (tipo === 'boss' && run.mappa < SUPER) {
      ob.push('m1', ...(med >= 4 ? ['m4'] : []), ...(med >= 8 ? ['m8'] : [])); if (battle.p1.pokemon.every(p => !p.fainted)) ob.push('intatti');
      if (run.mappa >= 3 && run.squadra.length <= 3) ob.push('pochi'); if (nuovo && med >= 3 && !run.cure) ob.push('cure3'); if (nuovo && med >= 3 && run.squadra.length >= 3 && run.mono?.length) ob.push('mono3');
    }
    raggiungi(...ob).forEach(o => scrivi(`<b>Obiettivo raggiunto: ${o.nome}.</b> Premio: ${testoPremio(o.premio)}.`));
    // il premio resta salvato: ricaricando la pagina non si rigioca la lotta
    const unisce = tipo === 'leggendario' || tipo === 'selvatico' && (avv.team[0].shiny || conSeme('unisce', () => Math.random() < (ha('richiamo') ? .8 : .4)));      // uno shiny battuto si unisce sempre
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
    return catturaDa([pr.set], pr.tipo === 'leggendario' ? `${pr.set.name} ti ha riconosciuto: vuole unirsi a te!` : `${pr.set.name}${pr.set.shiny ? ' shiny' : ''} vuole unirsi alla tua squadra!`, chiudi);
  }
  if (run.mappa === FINALE && pr.tipo === 'boss') return chiudi();
  const grande = pr.tipo !== 'allenatore';
  if (!pr.opz) {
    pr.opz = conSeme('premio', () => grande
      ? mischia([{ k: 'strumento', items: offertaStrumenti() }, { k: 'mossa' }, { k: 'caramelle', n: 3 }, pesca([{ k: 'revive', n: 2 }, { k: 'pozioni', n: 3 }])].filter(o => !run.viaDura || !['pozioni', 'revive'].includes(o.k))).slice(0, 3)
      : mischia([{ k: 'pozioni', n: 2 }, { k: 'revive', n: 1 }, { k: 'caramelle', n: 2 }, { k: 'pozioni', n: 1, revive: 1 }]).slice(0, 2));
    // il Polsino Dynamax: a volte dagli esperti, sempre dagli ultimi capipalestra finché non lo prendi
    if (grande && !run.dyn && run.mappa >= SPECIALI && (pr.tipo === 'boss' && run.mappa > SPECIALI || conSeme('polsino', () => Math.random() < .3))) pr.opz[0] = { k: 'dyn' };
    salvaRun();
  }
  const ICONE = { strumento: daFoglio(714), caramelle: png('rare-candy'), pozioni: png('potion'), revive: png('revive'), mossa: png('tm-normal'), dyn: png('dynamax-band') };
  const nome = o => ({ strumento: 'Strumento', caramelle: `Caramelle Rare (+${o.n})`, pozioni: o.revive ? 'Pozione e Revitalizzante' : `${o.n} Pozion${o.n > 1 ? 'i' : 'e'}`, revive: `${o.n} Revitalizzant${o.n > 1 ? 'i' : 'e'}`, mossa: 'Nuova mossa', dyn: 'Polsino Dynamax' }[o.k]);
  const desc = o => ({ strumento: 'Scegli tra ' + (o.items || []).map(x => esc(nStrum(x))).join(', ') + '.', caramelle: `Un Pokémon a scelta sale di ${o.n} livelli.`, pozioni: 'Una Pozione cura metà dei PS fuori dalla lotta.', revive: 'Rianima un Pokémon esausto con metà dei PS.', mossa: 'Un Pokémon a scelta impara una mossa adatta alla sua specie, tra tre proposte.', dyn: 'Per il resto della scalata, una volta per lotta un tuo Pokémon può usare il Dynamax: tre turni con PS doppi e mosse più forti.' }[o.k]);
  const disegna = () => {
    app.innerHTML = `${testata('Premio', 'Scegline uno')}
      <div class="scelte">${pr.opz.map((o, i) => `<div class="card click premio" data-r="${i}" ${TOCCO}><span class="figura">${ICONE[o.k]}</span><span class="chi"><b class="nome">${nome(o)}</b><span class="mu">${desc(o)}</span></span></div>`).join('')}</div>
      <div class="piede">${run.cambi && grande ? `<button id="rer">Estrai di nuovo (${run.cambi})</button>` : ''}<button id="salta">Rinuncia al premio</button></div>`;
    app.querySelectorAll('[data-r]').forEach(c => c.addEventListener('click', () => prendi(pr.opz[+c.dataset.r])));
    $('#rer')?.addEventListener('click', () => { run.cambi--; pr.opz = null; ricompense(); });
    $('#salta').addEventListener('click', chiudi);
  };
  const prendi = o => {
    if (o.k === 'strumento') return sceltaStrumento(o.items, 'Prendi uno strumento', chiudi, disegna);
    if (o.k === 'caramelle') return sceltaPokemon(`Chi mangia le Caramelle Rare? (+${o.n} livelli)`, m => { sali(m, o.n); chiudi(); }, disegna);
    if (o.k === 'mossa') { o.v ||= conSeme('mossa', () => propostePer(false)); salvaRun(); return insegna(o.v, 'Nuova mossa', 'Chi la impara?', chiudi, disegna); }
    if (o.k === 'pozioni') { run.borsa.pozione += o.n; if (o.revive) run.borsa.revive += o.revive; }
    if (o.k === 'revive') run.borsa.revive += o.n;
    if (o.k === 'dyn') { run.dyn = true; toast('Ora puoi usare il Dynamax'); }
    chiudi();
  };
  disegna();
}
/** Riga compatta di un Pokémon della squadra, da toccare. */
const rigaMembro = (m, i, sotto = '', spento = false) => `<button class="riga-pk" data-i="${i}" ${spento ? 'disabled' : ''} style="--t:${coloreTipo(Dex.species.get(m.set.species).types[0])}">${iconaPoke(m.set.species)}<span class="chi"><b>${esc(m.set.name)}${m.set.shiny ? ' <span class="et-shiny">Shiny</span>' : ''} <span class="lv">Lv ${m.set.level}</span></b>${barraPS(m.hp)}<small>${sotto || (m.set.item ? iconaStrum(m.set.item) + esc(nStrum(m.set.item)) : 'Nessuno strumento')}</small></span><span class="tt">${Dex.species.get(m.set.species).types.map(tipoIco).join('')}</span></button>`;
function sceltaPokemon(titolo, fatto, annulla) {
  app.innerHTML = `${testata(esc(titolo))}<div class="righe-pk">${run.squadra.map((m, i) => rigaMembro(m, i)).join('')}</div>
    <div class="piede"><button id="ann">Indietro</button></div>`;
  scrollTo(0, 0);
  app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => fatto(run.squadra[+c.dataset.i])));
  $('#ann').addEventListener('click', () => annulla ? annulla() : mappa());
}
/** L'abilità che un Pokémon otterrebbe da Capsula o Cerotto, come nei giochi; '' se non ha effetto. */
function nuovaAbilita(item, m) {
  if (item === 'Rotom Catalog') return '';
  const a = Dex.species.get(m.set.species).abilities, ora = Dex.abilities.get(m.set.ability).name, nascosta = a.H === ora && a[0] !== ora && a[1] !== ora;
  if (item === 'Ability Patch') return nascosta ? a[0] : a.H && a.H !== ora ? a.H : '';
  return nascosta || !a[1] || a[0] === a[1] ? '' : ora === a[0] ? a[1] : a[0];
}
// dalla sesta mappa in poi: megapietre e Cristalli Z, solo se in squadra c'è chi può usarli
const SPECIALI = 5;
const speciale = item => { const x = Dex.items.get(item); return x.megaStone ? 'mega' : x.zMoveType ? 'z' : ''; };
const sfrutta = (item, m) => { const x = Dex.items.get(item); return x.megaStone ? !!PIETRE[Dex.species.get(m.set.species).id]?.includes(x.name) : m.set.moves.some(y => { const mv = Dex.moves.get(y); return mv.type === x.zMoveType && mv.category !== 'Status'; }); };
function speciali() {
  if (run.mappa < SPECIALI) return [];
  const presi = run.squadra.map(m => m.set.item), nuovo = x => !presi.includes(x);
  const pietre = run.squadra.flatMap(m => PIETRE[Dex.species.get(m.set.species).id] || []).filter(nuovo), z = Object.values(CRISTALLI).filter(x => nuovo(x) && run.squadra.some(m => sfrutta(x, m) && Dex.species.get(m.set.species).types.includes(Dex.items.get(x).zMoveType)));
  return [pietre, z].filter(l => l.length).map(pesca);
}
// Catalogo Rotom: ogni forma ha un elettrodomestico, un tipo e una mossa che perde cambiando ancora
const FORME_ROTOM = { rotom: ['Rotom'], rotomheat: ['Rotom Calore', 'overheat'], rotomwash: ['Rotom Lavaggio', 'hydropump'], rotomfrost: ['Rotom Gelo', 'blizzard'], rotomfan: ['Rotom Vortice', 'airslash'], rotommow: ['Rotom Taglio', 'leafstorm'] };
const formaRotom = m => { const id = Dex.species.get(m.set.species).id; return FORME_ROTOM[id] ? id : ''; };
function cambiaForma(m, annulla) {
  const ora = formaRotom(m), sua = FORME_ROTOM[ora][1];
  app.innerHTML = `${testata('Catalogo Rotom', `Scegli la nuova forma di ${esc(m.set.name)}`)}<div class="scelte">${Object.entries(FORME_ROTOM).filter(([id]) => id !== ora).map(([id, [nome, x]]) => cartaPoke({ specie: id, shiny: m.set.shiny, stat: Dex.species.get(id).baseStats, attr: `data-forma="${id}"`, extra: `<div class="mu">${nome}${x ? `: impara ${esc(nMossa(x))}` : ''}${sua && !x ? `: dimentica ${esc(nMossa(sua))}` : ''}</div>` })).join('')}</div>
    <div class="piede"><button id="ann">Tieni questa forma</button></div>`;
  scrollTo(0, 0); $('#ann').addEventListener('click', annulla);
  app.querySelectorAll('[data-forma]').forEach(c => c.addEventListener('click', () => {
    const s = Dex.species.get(c.dataset.forma), nuova = FORME_ROTOM[s.id][1], l = note(m), k = l.indexOf(sua);
    Object.assign(m.set, { name: s.name, species: s.name });
    m.nuove = (m.nuove || []).filter(x => x !== sua);
    if (k >= 0 && nuova && !l.includes(nuova)) m.set.moves[k] = nuova;      // la mossa speciale prende il posto di quella della forma di prima
    else { if (k >= 0 && l.length > 1) m.set.moves.splice(k, 1); if (nuova) inAttesa(m, [[0, nuova]]); }
    segnaSet([m.set], 2); run.inCorso = 'evoluzione'; salvaRun(); toast(`Ora è ${FORME_ROTOM[s.id][0]}!`); annulla();
  }, { once: true }));
}
const perAbilita = () => Object.keys(PER_ABILITA).filter(x => run.squadra.some(m => nuovaAbilita(x, m)));
function sceltaStrumento(items, titolo, dopo, annulla) {
  let item = items[0];
  const disegna = () => {
    const usa = !!PER_ABILITA[item], riga = (m, i) => {
      const sp = speciale(item);
      if (sp && !sfrutta(item, m)) return rigaMembro(m, i, sp === 'mega' ? 'Non può usarla' : 'Non ha attacchi di quel tipo', true);
      if (!usa) return rigaMembro(m, i, m.set.item ? `${iconaStrum(m.set.item)}Sostituisce ${esc(nStrum(m.set.item))}` : 'Mani libere');
      if (item === 'Rotom Catalog') return rigaMembro(m, i, formaRotom(m) ? 'Può cambiare forma' : 'Non è un Rotom', !formaRotom(m));
      const n = nuovaAbilita(item, m); return rigaMembro(m, i, n ? `<span>${esc(nAbil(m.set.ability))} diventa <b>${esc(nAbil(n))}</b>. ${esc(dAbil(n))}</span>` : 'Non ha effetto', !n);
    };
    app.innerHTML = `${testata(esc(titolo), usa ? `Scegli lo strumento, poi tocca chi cambia ${item === 'Rotom Catalog' ? 'forma' : 'abilità'}` : 'Scegli lo strumento, poi tocca chi lo terrà')}<div class="scelte">${items.map(i => `<div class="card click premio ${i === item ? 'sel' : ''}" data-it="${esc(i)}" ${TOCCO} aria-pressed="${i === item}"><span class="figura">${iconaStrum(i)}</span><span class="chi"><b class="nome">${esc(nStrum(i))}</b><span class="mu">${esc(dStrum(i))}</span></span></div>`).join('')}</div>
      <h2>${usa ? 'Su chi lo usi?' : 'A chi lo dai?'}</h2><div class="righe-pk ${usa ? 'larghe' : ''}">${run.squadra.map(riga).join('')}</div>
      ${annulla ? '<div class="piede"><button id="ann">Lascia perdere</button></div>' : ''}`;
    $('#ann')?.addEventListener('click', annulla);
    app.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', () => { const y = scrollY; item = b.dataset.it; disegna(); scrollTo(0, y); }));
    app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => { 
      const m = run.squadra[+c.dataset.i], n = PER_ABILITA[item] && nuovaAbilita(item, m);
      if (item === 'Rotom Catalog') { run.catalogo = true; run.premio = null; run.inCorso = 'evoluzione'; salvaRun(); return cambiaForma(m, dopo); }      // preso: ricaricando la pagina non si può scegliere altro
      if (n) { m.set.ability = n; toast(`Ora ${m.set.name} ha ${nAbil(n)}`); } else { m.set.item = item; toast(`${m.set.name} tiene ${nStrum(item)}`); }
      dopo();
    }));
  };
  disegna(); scrollTo(0, 0);
}
// ---------- nodi senza lotta ----------
function offertaStrumenti() {
  const m = run.mappa, out = new Set();
  const tipiSquadra = [...new Set(run.squadra.flatMap(x => Dex.species.get(x.set.species).types))];
  out.add(STRUMENTI_TIPO[pesca(tipiSquadra)] || pesca(STRUMENTI_BASE));            // uno legato ai tuoi tipi
  const quanti = ha('vetrina') ? 4 : 3;
  while (out.size < quanti) out.add(pesca(m >= 2 && Math.random() < Math.min(0.6, 0.1 + m * 0.07) ? STRUMENTI_FORTI : STRUMENTI_BASE));
  const l = mischia([...out]), ab = perAbilita();
  if (ab.length && Math.random() < .4) l[rnd(quanti)] = ab.length > 1 && rnd(5) < 2 ? 'Ability Patch' : ab[0];
  const sp = speciali(); if (sp.length && Math.random() < .45) { const k = l.findIndex(x => !PER_ABILITA[x]); l[k] = pesca(sp); }
  if (m >= 2 && !run.catalogo && run.squadra.some(formaRotom) && Math.random() < .6) l[rnd(quanti)] = 'Rotom Catalog';
  return l;
}
// Le offerte restano salvate nel nodo: tornare indietro o ricaricare non ne estrae di nuove
function offertaFissa(gen) { if (!run.offerta || run.offerta.strato !== run.strato || run.offerta.mappa !== run.mappa) { run.offerta = { mappa: run.mappa, strato: run.strato, v: conSeme('offerta', gen) }; salvaRun(); } return run.offerta.v; }
function nodoCattura() {
  const lv = livelloCattura(), inSquadra = run.squadra.map(m => Dex.species.get(m.set.species).baseSpecies);
  const sets = offertaFissa(() => {
    const out = [];
    for (const id of mischia(incontri(lv).filter(id => !inSquadra.includes(Dex.species.get(id).baseSpecies)))) {
      if (!out.some(s => Dex.species.get(s.species).baseSpecies === Dex.species.get(id).baseSpecies)) out.push({ ...creaSet(id, lv), shiny: forseShiny() });
      if (out.length >= (ha('richiamo') ? 4 : 3)) break;
    }
    return out;
  });
  segnaSet(sets, 1);
  catturaDa(sets, 'Zona di cattura', avanza);
}
function catturaDa(sets, titolo, dopo) {
  const piena = run.squadra.length >= 6;
  app.innerHTML = `${testata(esc(titolo), `${sets.length > 1 ? 'Scegli chi catturare' : ''}${piena ? `${sets.length > 1 ? '. ' : ''}Squadra piena: dovrai lasciarne andare uno` : ''}`)}
    <div class="scelte">${sets.map((set, i) => cartaPoke({ specie: set.species, shiny: set.shiny, lv: set.level, stat: Dex.species.get(set.species).baseStats, mosse: set.moves, abil: set.ability, attr: `data-k="${i}"` })).join('')}</div>
    <div class="piede"><button id="salta">Non catturare</button></div>`;
  scrollTo(0, 0);
  app.querySelectorAll('[data-k]').forEach(c => c.addEventListener('click', () => {
    const set = JSON.parse(JSON.stringify(sets[+c.dataset.k])); set.item = '';
    const nuovo = { set, hp: 1, uid: Math.random().toString(36).slice(2) };
    if (run.squadra.length < 6) { run.squadra.push(nuovo); toast(`${set.name} si unisce alla squadra!`); return dopo(); }
    sceltaPokemon(`Chi lasci andare per far posto a ${set.name}?`, m => { run.squadra[run.squadra.indexOf(m)] = nuovo; toast(`${set.name} si unisce alla squadra!`); dopo(); }, () => catturaDa(sets, titolo, dopo));
  }));
  $('#salta').addEventListener('click', dopo);
}
function nodoScambio() {
  // per ognuno dei tuoi Pokémon un'offerta misteriosa: 3 livelli in più
  const offerte = offertaFissa(() => run.squadra.map(m => { const s = creaSet(pesca(incontri(m.set.level + 3)), m.set.level + 3); s.shiny = forseShiny(); return { uid: m.uid, set: s, tipo: pesca(Dex.species.get(s.species).types) }; }));
  app.innerHTML = `${testata('Scambio', 'Cedi un Pokémon per uno misterioso, più alto di 3 livelli: vedi solo un suo tipo')}
    <div class="righe-pk">${run.squadra.map((m, i) => { const o = offerte.find(x => x.uid === m.uid); return o ? `<button class="riga-pk scambio" data-sc="${i}" style="--t:${coloreTipo(o.tipo)}">${iconaPoke(m.set.species)}<span class="chi"><b>${esc(m.set.name)}</b><small>Lv ${m.set.level}</small></span><span class="freccia" aria-label="in cambio di"></span><span class="chi">${tipoHTML(o.tipo)}<small>Lv ${o.set.level}</small></span></button>` : ''; }).join('')}</div>
    <div class="piede"><button id="salta">Rifiuta</button></div>`;
  app.querySelectorAll('[data-sc]').forEach(c => c.addEventListener('click', () => {
    const m = run.squadra[+c.dataset.sc], o = offerte.find(x => x.uid === m.uid);
    o.set.item = m.set.item; run.squadra[+c.dataset.sc] = { set: o.set, hp: 1, uid: Math.random().toString(36).slice(2) };
    run.inCorso = 'evoluzione'; salvaRun();
    app.innerHTML = `${testata('Scambio fatto!')}<div class="centro larga">${cartaPoke({ specie: o.set.species, shiny: o.set.shiny, lv: o.set.level, stat: Dex.species.get(o.set.species).baseStats, mosse: o.set.moves, abil: o.set.ability })}<button class="pri grande" id="ok">Prosegui</button></div>`;
    $('#ok').addEventListener('click', avanza);
  }));
  $('#salta').addEventListener('click', avanza);
}
let MOSSE = null, LIVELLI = null, SETS = {};
const mossePronte = () => caricaMosse().then(() => true, () => { toast('Impossibile caricare le mosse: controlla la connessione'); return false; });
const caricaMosse = () => LIVELLI ? Promise.resolve() : Promise.all(['mosse', 'livelli', 'set'].map(x => fetch(`engine/${x}.json`).then(r => r.json()))).then(([a, b, c]) => { MOSSE = a; LIVELLI = b; SETS = c; });
/** Mosse per livello della specie: [livello, mossa], livello 0 = quando si evolve. */
const livelliDi = specie => { const s = Dex.species.get(specie); return (LIVELLI[s.id] || LIVELLI[Dex.species.get(s.baseSpecies).id] || []).filter(([, x]) => !inutile(x)); };
const SCOMODE = ['focuspunch', 'dreameater', 'belch', 'steelroller', 'lastresort', 'synchronoise', 'burnup', 'doubleshock'];
const FISICHE = ['swordsdance', 'honeclaws', 'bellydrum', 'bulkup', 'coil', 'curse', 'dragondance', 'tidyup', 'victorydance'], MENTALI = ['nastyplot', 'calmmind', 'quiverdance'];
/** Tutto ciò che una specie, o una sua evoluzione, può imparare normalmente. */
const imparabili = specie => new Set([...mosseDi(specie).map(mv => mv.id), ...livelliDi(specie).map(l => l[1]), ...evoluzioni(specie).flatMap(x => [...imparabili(x)])]);
/** Tre mosse utili a quel Pokémon: del suo repertorio oppure, con il disco raro, solo mosse che non potrebbe mai imparare. */
function proposteMosse(m, rare) {
  const sp = Dex.species.get(m.set.species), sa = new Set([...note(m), ...(m.nuove || [])]), sue = rare && imparabili(sp.id);
  const tetto = Math.max(75, TETTI[Math.min(4, grado(m.set.level) + 1)]), basso = Math.min(50, tetto - 25);      // un grado sopra quello del suo livello
  const fisico = sp.baseStats.atk >= sp.baseStats.spa, inadatte = fisico ? MENTALI : FISICHE;
  const tutte = (rare ? Dex.moves.all().filter(mv => mv.exists && !mv.isNonstandard && !mv.isZ && !mv.isMax && !sue.has(mv.id)) : mosseDi(sp.id)).filter(mv => !sa.has(mv.id) && !inutile(mv.id));
  const attacchi = tutte.filter(mv => mv.category !== 'Status' && (mv.basePower >= basso || mv.priority > 0 && mv.basePower) && mv.basePower * colpi(mv) <= tetto && !mv.flags.charge && !mv.flags.recharge && !mv.selfdestruct && !mv.ohko && !SCOMODE.includes(mv.id));
  const valore = mv => valoreMossa(mv, sp) * (0.7 + Math.random() * 0.6);
  const tipiNoti = new Set(m.set.moves.map(x => Dex.moves.get(x)).filter(mv => mv.category !== 'Status').map(mv => mv.type));
  const out = [], migliore = l => l.filter(mv => !out.includes(mv)).map(mv => [valore(mv), mv]).sort((a, b) => b[0] - a[0])[0]?.[1], metti = mv => { if (mv) out.push(mv); };
  metti(migliore(attacchi.filter(mv => sp.types.includes(mv.type))));
  metti(migliore(attacchi.filter(mv => !sp.types.includes(mv.type) && !tipiNoti.has(mv.type))));
  metti(pesca(tutte.filter(mv => STATO_UTILI.includes(mv.id) && !inadatte.includes(mv.id))));
  while (out.length < 3) { const x = migliore(attacchi) || migliore(tutte); if (!x) break; out.push(x); }
  return out.map(mv => mv.id);
}
const propostePer = rare => Object.fromEntries(run.squadra.map(m => [m.uid, proposteMosse(m, rare)]));
/** Un Pokémon a scelta impara una mossa: accanto a ognuno si vedono già le sue tre proposte. */
function insegna(offerte, titolo, sotto, dopo, annulla) {
  const elenco = () => {
    app.innerHTML = `${testata(titolo, sotto)}<div class="righe-pk larghe">${run.squadra.map((m, i) => { const o = offerte[m.uid] || []; return rigaMembro(m, i, o.length ? `<span class="prop">${o.map(x => `<span>${tipoIco(Dex.moves.get(x).type)}${esc(nMossa(x))}</span>`).join('')}</span>` : 'Nessuna mossa nuova', !o.length); }).join('')}</div>
      <div class="piede"><button id="ann">Lascia perdere</button></div>`;
    app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => { const m = run.squadra[+c.dataset.i]; cambiaMossa(m, offerte[m.uid], { sotto: 'Può imparare una di queste mosse', lascia: 'Indietro', annulla: elenco, dopo }); }));
    $('#ann').addEventListener('click', annulla); scrollTo(0, 0);
  };
  elenco();
}
/** Le mosse imparate salendo di livello o evolvendosi: per ognuna si decide quale dimenticare, o si rinuncia. */
function impara(m) {
  run.inCorso = 'evoluzione'; m.nuove = m.nuove.filter(x => !note(m).includes(x));
  while (m.nuove.length && m.set.moves.length < 4) { const x = m.nuove.shift(); m.set.moves.push(x); toast(`${m.set.name} ha imparato ${nMossa(x)}!`); }
  salvaRun(); if (!m.nuove.length) return prosegui();
  cambiaMossa(m, m.nuove, { sotto: m.nuove.length > 1 ? 'Può imparare nuove mosse' : 'Può imparare una nuova mossa', lascia: 'Tieni le mosse attuali', annulla: () => { m.nuove = []; salvaRun(); prosegui(); }, dopo: () => impara(m) });
}
/** Schermata comune: si sceglie la mossa nuova (se è una sola è già scelta), poi si tocca quella da dimenticare. */
function cambiaMossa(m, prop, { sotto, lascia, annulla, dopo }) {
  let scelta = prop.length === 1 ? 0 : null;
  const disegna = () => {
    app.innerHTML = `${testata(`${esc(m.set.name)}, livello ${m.set.level}`, sotto, `<img class="chi-impara" src="${sprite(m.set.species, m.set.shiny)}" alt="">`)}
      <div class="scelte">${prop.map((x, i) => cartaMossa(x, `data-mn="${i}"`, { cls: scelta === i ? 'sel' : '' })).join('')}</div>
      <h2 id="qui">${scelta === null ? 'Mosse che conosce' : `Quale dimentica per ${esc(nMossa(prop[scelta]))}?`}</h2><div class="mie">${m.set.moves.map((x, i) => cartaMossa(x, `data-dim="${i}" ${scelta === null ? 'disabled' : ''}`, { corta: true })).join('')}</div>
      <div class="piede"><button id="ann">${lascia}</button></div>`;
    app.querySelectorAll('[data-mn]').forEach(c => c.addEventListener('click', () => { const y = scrollY; scelta = +c.dataset.mn; disegna(); scrollTo(0, y); $('.mie').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
    app.querySelectorAll('[data-dim]:not([disabled])').forEach(c => c.addEventListener('click', () => {
      const x = prop[scelta], via = m.set.moves[+c.dataset.dim]; m.set.moves[+c.dataset.dim] = x; toast(`${m.set.name} dimentica ${nMossa(via)} e impara ${nMossa(x)}!`); salvaRun(); dopo();
    }));
    $('#ann').addEventListener('click', annulla);
  };
  disegna(); scrollTo(0, 0);
}
// ---------- fine scalata ----------
function fine(vetta) {
  const med = run.medaglie.length, consiglio = vetta ? 5 : run.mappa === FINALE ? 4 : run.mappa === SUPER ? run.boss || 0 : 0;
  const punti = Math.round((med * 3 + consiglio * 4 + (vetta ? 20 : 0) + Math.max(0, run.strato + 1)) * diff().punti);
  const valore = med * 10 + consiglio, giorno = run.giorno, livello = run.diff && run.diff !== 'normale' ? ` (${diff().nome.toLowerCase()})` : '';
  const ob = vetta ? raggiungi('lega', ...(run.diff === 'difficile' ? ['dura'] : []), ...(run.cure === 0 ? ['cure'] : []), ...(run.cure !== undefined && run.mono?.length ? ['mono'] : [])) : [], fatti = OBIETTIVI.filter(o => (run.fatti || []).includes(o.id) || ob.includes(o));
  meta.punti += punti; if (vetta) meta.vittorie++;
  if (valore >= (meta.recordValore || 0)) { meta.recordValore = valore; meta.recordTesto = vetta ? 'Lega vinta' : consiglio === 4 ? 'Finale con il Campione' : consiglio ? `Superquattro, ${consiglio}/4` : `${med} medaglie`; meta.recordTesto += livello; }
  if (giorno) {      // un risultato al giorno, da confrontare con gli amici
    if (!meta.giorni[giorno]) meta.sfideGiorno = Math.max(meta.sfideGiorno || 0, Object.keys(meta.giorni).length) + 1;
    meta.giorni[giorno] ??= vetta ? 'Lega vinta' : consiglio === 4 ? 'finale con la Campionessa' : consiglio ? `Superquattro, ${consiglio} su 4` : `${med} ${med === 1 ? 'medaglia' : 'medaglie'}, tappa ${Math.max(0, run.strato + 1)} della mappa ${run.mappa + 1}`;
    meta.giorni = Object.fromEntries(Object.entries(meta.giorni).sort().slice(-30));
  }
  const scheda = { quando: Date.now(), diff: run.diff || 'normale', ...(giorno ? { giorno } : {}), vetta: !!vetta, med, consiglio, mappa: run.mappa, tappa: Math.max(0, run.strato + 1), ...(vetta ? {} : run.caduta || {}), lotte: run.stat?.lotte || 0, turni: run.stat?.turni || 0, punti, reliquie: run.reliquie || [],
    squadra: run.squadra.map(m => [Dex.species.get(m.set.species).id, m.set.level, ...(run.stat?.conti[m.uid] || [0, 0])]) };
  meta.storia = [scheda, ...meta.storia].slice(0, 40); salvaMeta();
  const nuovi = vetta ? conserva(run.squadra, true) : []; run = null; salvaRun();
  app.innerHTML = `${testata(vetta ? 'Hai vinto la Lega!' : 'Scalata finita')}
    <div class="centro larga"><p class="annuncio">${vetta ? 'Hai battuto i Superquattro e la Campionessa.' : `${med} ${med === 1 ? 'medaglia ottenuta' : 'medaglie ottenute'}${consiglio ? `, Superquattro battuti: ${consiglio}` : ''}.`} Guadagni <b>${punti} ${punti === 1 ? 'punto' : 'punti'}</b>.</p>${nuovi.length ? `<p>Compagni conservati per le prossime scalate: ${esc(nomi(nuovi))}.</p>` : ''}
    ${fatti.length ? `<div class="elenco obiettivi">${fatti.map(rigaObiettivo).join('')}</div>` : ''}${statistiche(scheda)}
    ${giorno ? `<p>Sfida del ${dataIt(giorno)}: <b>${esc(meta.giorni[giorno])}</b>.</p><div class="riga"><button id="cond">Condividi il risultato</button></div>` : ''}
    <button class="pri grande" id="ok">Torna al menu</button></div>`;
  $('#cond')?.addEventListener('click', () => condividi(testoGiorno(giorno)));
  $('#ok').addEventListener('click', home);
}
