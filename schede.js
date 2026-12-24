// Schede dei Pokémon durante la lotta: si aprono tenendo premuto, o passando il mouse, come su Pokémon Showdown.
// Statistiche modificate e Velocità possibile sono calcolate dalle funzioni di Showdown (battle-tooltips.ts, dentro engine/scena.js).
// Dell'avversario si usa solo ciò che la scena ha già mostrato: mai i dati veri della lotta, che possono essere segreti.
import { Calcoli } from './engine/scena.js';
import { Dex } from './engine/showdown.js';
import { STATI, STAT_BREVI, TIPI, esc, tipoIco, tipoHTML, barraPS, catMossa, nMossa, nAbil, nStrum, dAbil, dStrum, coloreTipo, nomeDa } from './comune.js';      // comune.js importa questo file: qui sopra non si usa niente di suo

const STATS = ['atk', 'def', 'spa', 'spd', 'spe'];

// ---------- calcoli ----------
/** Le funzioni di Showdown guardano la lotta da un lato solo (Ventoincoda, alleati): qui il lato si sceglie. */
const calcoli = (vista, lato, miei = null, livelloFisso = false) => new Calcoli(Object.create(vista, { mySide: { value: lato }, myPokemon: { value: miei }, tier: { value: livelloFisso ? 'Random' : '' } }));
/** Un Pokémon della richiesta di Showdown, nella forma che serve ai suoi calcoli. Nella scena il proprio lato è sempre p1, anche per chi è entrato in una stanza (nel motore è p2). */
export function daRichiesta(p) {
  const det = p.details.split(', '), [ps, stato] = p.condition.split(' '), [hp, max] = ps.split('/').map(Number), lv = det.find(x => /^L\d/.test(x));
  return { ...p, ident: 'p1' + p.ident.slice(2), name: nomeDa(p.ident), speciesForme: det[0], level: lv ? +lv.slice(1) : 100, gender: det.includes('M') ? 'M' : det.includes('F') ? 'F' : '', shiny: det.includes('shiny'), hp, maxhp: max || 100, fainted: stato === 'fnt', status: stato === 'fnt' ? '' : stato || '' };
}
/** L'abilità è annullata, per esempio da Gastroacido: la scena al suo posto scrive "(suppressed)". */
const sospesa = vivo => !!vivo?.ability.startsWith('(');
/** Statistiche di un proprio Pokémon dopo aumenti, abilità, strumento, stato e campo. vivo: il Pokémon nella scena, se è in campo. */
export const statVere = (vista, vivo, p, miei) => vista ? calcoli(vista, vista.nearSide, miei).calculateModifiedStats(vivo, sospesa(vivo) ? { ...p, ability: '' } : p) : p.stats;
/** Velocità possibile di un avversario. info.ev84: ha 84 EV e natura neutra, come nella Scalata; dal livello info.lentiDa può averne 0. */
export function velocita(vista, vivo, info = {}) {
  const c = calcoli(vista, vivo.side, null, info.ev84), r = c.getSpeedRange(vivo), ora = v => c.calculateModifiedStats(vivo, { stats: { atk: 1, def: 1, spa: 1, spd: 1, spe: v }, speciesForme: vivo.getSpeciesForme(), ability: '', baseAbility: '', item: vivo.item, hp: vivo.hp, maxhp: vivo.maxhp }).spe;
  const valori = info.ev84 ? info.lentiDa && vivo.level >= info.lentiDa ? [r.min, r.max] : [r.max] : [r.min, r.max];
  return { valori, ora: valori.map(ora), ev0: r.ev0, ev252: r.ev252 };
}

const STRAVOLGE = { 'Speed Swap': ['spe'], 'Power Split': ['atk', 'spa'], 'Guard Split': ['def', 'spd'] };
/** Mosse che hanno mescolato le statistiche base con quelle dell'altro Pokémon da quando è in campo: i numeri veri li sa solo il motore, e svelarli direbbe qualcosa di segreto. */
export function stravolte(vista, vivo) {
  const io = vivo.ident, uno = x => x.replace(/^\[of\] /, '').replace(/^(p\d)[a-z]: /, '$1: ') === io, l = new Set();
  for (let i = Math.min(vista.currentStep, vista.stepQueue.length - 1); i >= 0; i--) {
    const a = vista.stepQueue[i].split('|');
    if (['switch', 'drag'].includes(a[1]) && uno(a[2])) break;
    if (a[1] === '-activate' && a[3]?.startsWith('move: ') && STRAVOLGE[a[3].slice(6)] && a.slice(2).some(uno)) l.add(a[3].slice(6));
  }
  return [...l];
}

// ---------- contenuto ----------
const riga = (etichetta, valore, sotto = '') => `<div class="s-riga"><small>${etichetta}</small><div>${valore}${sotto ? `<small>${sotto}</small>` : ''}</div></div>`;
const moltiplica = (k, n) => { const b = k === 'accuracy' || k === 'evasion' ? 3 : 2, x = n > 0 ? (b + n) / b : b / (b - n); return '×' + String(+x.toFixed(2)).replace('.', ','); };
/** Gli aumenti e i cali in corso, per esempio "Att +2 ×2". */
const livelli = vivo => { const l = Object.entries(vivo?.boosts || {}).filter(([k, n]) => n && STAT_BREVI[k]); return l.length ? `<div class="s-livelli">${l.map(([k, n]) => `<span class="${n > 0 ? 'su' : 'giu'}">${STAT_BREVI[k]} ${n > 0 ? '+' : '−'}${Math.abs(n)} <small>${moltiplica(k, n)}</small></span>`).join('')}</div>` : ''; };
const statoHTML = s => STATI[s] ? `<span class="s-stato" style="background:${STATI[s][1]}">${STATI[s][0]}</span>` : '';
/** PP di una mossa, dal registro di quelle usate: [rimasti, massimi]; rimasti è una coppia se Pressione rende il conto incerto. */
export function ppDi([nome, usati]) {
  const mv = Dex.moves.get(nome.replace('*', '')), max = nome.startsWith('*') ? 5 : mv.pp === 1 || mv.noPPBoosts ? mv.pp : mv.pp * 8 / 5;
  return [usati === Infinity ? 0 : Array.isArray(usati) ? usati.map(x => Math.max(0, max - x)) : Math.max(0, max - usati), max];
}
const ppTesto = pp => pp ? `${Array.isArray(pp[0]) ? pp[0].join('–') : pp[0]}/${pp[1]} PP` : '';
const mossa = (id, pp) => { const mv = Dex.moves.get(id); return `<div class="s-mossa" style="--t:${coloreTipo(mv.type)}"><span class="mv">${tipoIco(mv.type)}<b>${esc(nMossa(id))}</b></span><small>${[catMossa(mv), mv.accuracy === true ? '' : 'Prec ' + mv.accuracy, ppTesto(pp)].filter(Boolean).map(x => `<span>${x}</span>`).join(' ')}</small></div>`; };

/**
 * Scheda di un Pokémon. vivo: come lo mostra la scena, se è in campo; p: i suoi dati dalla richiesta (daRichiesta), solo per i propri.
 * info: { ev84, lentiDa } per la Velocità, abilNote (abilità naturali: si possono elencare quelle possibili), tera, scatto (reliquia: Velocità +50% nel primo turno), pp (PP veri delle mosse di chi è in campo).
 */
export function scheda({ vista, vivo, p, miei, info = {}, fresca = true }) {
  const chi = vivo || p, travestito = p && vivo && fresca && p.ident !== vivo.ident, base = travestito ? p : chi;
  const specie = Dex.species.get(vivo && !travestito ? vivo.getSpeciesForme() : p.speciesForme), nome = travestito || !vivo ? p.name : vivo.name, trasformato = vivo?.volatiles.transform;
  const tera = vivo?.terastallized || p?.terastallized, tipi = tera ? [tera] : vivo && !travestito ? vivo.getTypeList() : specie.types;
  const nota = [specie.name !== nome && !trasformato ? specie.name : '', trasformato ? `Trasformato in ${specie.name}` : '', travestito ? `Illusione: l'avversario vede ${vivo.name}` : '', vivo?.volatiles.dynamax ? 'Dynamax' : ''].filter(Boolean);
  const hp = vivo ? vivo.hp : p.hp, max = vivo ? vivo.maxhp : p.maxhp, ko = chi.fainted || hp <= 0, stato = vivo ? vivo.status : p.status, q = ko ? 0 : hp / max;
  const dettagli = [];
  if (vivo && stato === 'tox') dettagli.push(`prossimo danno ${Math.floor(100 / (vivo.volatiles.dynamax ? 32 : 16) * Math.min(vivo.statusData.toxicTurns + 1, 15))}%`);
  if (vivo && stato === 'slp') dettagli.push(vivo.statusData.sleepTurns ? `dorme da ${vivo.statusData.sleepTurns} ${vivo.statusData.sleepTurns === 1 ? 'turno' : 'turni'}` : 'appena addormentato');
  const sesso = (vivo && !travestito ? vivo.gender : p.gender), shiny = vivo && !travestito ? vivo.shiny : p?.shiny;
  let t = `<div class="s-testa"><div><h3>${esc(nome)}${sesso === 'M' || sesso === 'F' ? ` <img src="img/fx/gender-${sesso.toLowerCase()}.png" alt="${sesso === 'M' ? 'maschio' : 'femmina'}" class="pixelated">` : ''} <span class="lv">Lv ${base.level}</span>${shiny ? ' <span class="et-shiny">Shiny</span>' : ''}</h3>${nota.length ? `<p>${esc(nota.join(' · '))}</p>` : ''}</div><div class="tipi">${tipi.map(tipoHTML).join('')}</div></div>
    <div class="s-ps">${barraPS(q)}<span>${ko ? 'KO' : p ? `${hp}/${max} PS` : `${Math.ceil(q * 100)}% PS`}</span>${ko ? '' : statoHTML(stato)}${dettagli.length ? `<small>${dettagli.join(', ')}</small>` : ''}</div>`;
  t += '<div class="s-corpo">';
  if (tera) t += riga('Teracristal', `Tipo ${TIPI[tera]?.[0] || tera}`, `prima ${specie.types.map(x => TIPI[x][0]).join(' e ')}`);
  else if (p && info.tera && p.teraType) t += riga('Teratipo', `<span class="s-tera">${tipoIco(p.teraType)}${TIPI[p.teraType]?.[0] || p.teraType}</span>`);
  // abilità
  const ab = p && fresca ? p.ability || p.baseAbility : vivo?.ability || p?.ability || '', prima = p && fresca ? p.baseAbility : vivo?.baseAbility;
  if (sospesa(vivo)) t += riga('Abilità', 'Annullata', prima ? `Era ${esc(nAbil(prima))}` : '');
  else if (ab) t += riga('Abilità', esc(nAbil(ab)) + (prima && Dex.abilities.get(prima).id !== Dex.abilities.get(ab).id ? ` <small class="qui">(prima ${esc(nAbil(prima))})</small>` : ''), esc(dAbil(ab)));
  else { const l = info.abilNote ? [...new Set(Object.values(specie.abilities))] : []; t += riga('Abilità', l.length === 1 ? esc(nAbil(l[0])) : 'Non ancora vista', l.length > 1 ? 'Può avere ' + esc(l.map(nAbil).join(', ').replace(/, ([^,]*)$/, ' o $1')) : l.length ? esc(dAbil(l[0])) : ''); }
  // strumento
  const perso = vivo?.prevItem && vivo.prevItem !== vivo.item ? vivo.prevItem : '', st = (p ? fresca || !perso ? p.item : vivo.item : vivo.item).replace(/^\(.*/, '');
  t += st ? riga('Strumento', esc(nStrum(st)), esc(dStrum(st))) : perso ? riga('Strumento', 'Nessuno', `Aveva ${esc(nStrum(perso))}`) : riga('Strumento', p ? 'Nessuno' : 'Non ancora visto');
  const strane = vivo ? stravolte(vista, vivo) : [];
  // statistiche: esatte per i propri, Velocità possibile per gli altri
  if (p && !trasformato) {
    const vere = { ...statVere(vista, vivo, p, miei) }; if (info.scatto && vivo && vista.turn <= 1) vere.spe = Math.floor(vere.spe * 1.5);
    const cambia = STATS.some(k => vere[k] !== p.stats[k]);
    t += `<table class="evt s-stat"><thead><tr><td></td>${STATS.map(k => `<th scope="col">${STAT_BREVI[k]}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Base</th>${STATS.map(k => `<td>${p.stats[k]}</td>`).join('')}</tr>${cambia ? `<tr class="ora"><th scope="row">${vivo ? 'Adesso' : 'In campo'}</th>${STATS.map(k => `<td class="${vere[k] > p.stats[k] ? 'su' : vere[k] < p.stats[k] ? 'giu' : ''}">${vere[k]}</td>`).join('')}</tr>` : ''}</tbody></table>${strane.length ? `<small>Questi numeri non contano ${esc(strane.map(nMossa).join(' e '))}.</small>` : ''}${livelli(vivo)}`;
  } else {
    const v = velocita(vista, vivo, info), cambia = v.ora.some((x, i) => x !== v.valori[i]), unite = l => l.length > 1 && l[0] !== l[1] ? l.join(info.ev84 ? ' o ' : '–') : String(l[0]);
    t += riga('Velocità', `<b class="${cambia ? 's-prima' : ''}">${unite(v.valori)}</b>${cambia ? ` <b class="${v.ora.at(-1) > v.valori.at(-1) ? 'su' : 'giu'}">${unite(v.ora)}</b> <small class="qui">adesso</small>` : ''}`,
      [info.ev84 ? v.valori.length > 1 ? 'Quasi sempre la più alta.' : '' : `Con natura neutra ${v.ev0} senza EV, ${v.ev252} con il massimo.`, strane.includes('Speed Swap') ? `Ma ${esc(nMossa('Speed Swap'))} l'ha cambiata: ora ha quella dell'altro Pokémon.` : '', p || vivo.ability && vivo.item ? '' : 'Non conta abilità e strumento finché non li vedi.'].filter(Boolean).join(' ')) + livelli(vivo);
  }
  // mosse: tutte per i propri, solo quelle già viste per gli altri
  // PP dei propri: quelli della richiesta se ci sono, altrimenti contati dalle mosse viste. Mimica e Schizzo copiano mosse con PP diversi: in quel caso non si scrivono
  const viste = vivo?.moveTrack || [], segnate = p && (p.scena === null ? null : (vivo || p.scena)?.moveTrack), contati = segnate?.some(x => ['Mimic', 'Sketch'].includes(x[0])) ? null : segnate, ppMio = id => { const vero = info.pp?.find(x => x.id === Dex.moves.get(id).id); if (vero) return [vero.pp, vero.maxpp]; if (!contati) return null; const r = contati.find(x => Dex.moves.get(x[0].replace('*', '')).id === Dex.moves.get(id).id); return ppDi(r || [id, 0]); };
  if (p) t += `<div class="s-mosse">${p.moves.map(id => mossa(id, ppMio(id))).join('')}</div>`;
  else if (viste.length) t += `<p class="s-titolo">Mosse viste</p><div class="s-mosse">${viste.map(r => mossa(r[0].replace('*', ''), Dex.moves.get(r[0]).isZ || Dex.moves.get(r[0]).isMax ? null : ppDi(r))).join('')}</div>`;
  else t += riga('Mosse', 'Nessuna ancora vista');
  return t + '</div>';
}

// ---------- gesti ----------
const TENUTO = 450, CLIC_LUNGO = 700, SOPRA = 180;      // millisecondi: dito, pulsante del mouse, solo passaggio del mouse
let crea = null, aperta = null, ancora = null, ferma = false, attesa = 0, inizio = null, mangia = false, torna = null;
/** Da quale Pokémon viene un tocco: un elemento con data-info, oppure la barra dei PS disegnata dalla scena. */
function trova(e) {
  if (!crea || !e.target.closest) return null;
  const el = e.target.closest('[data-info],.statbar'); if (!el) return null;
  return { el, chiave: el.dataset.info || `campo ${el.classList.contains('lstatbar') ? 'suo' : 'mio'} ${el.classList.contains('posto1') ? 1 : 0}` };
}
export function chiudiScheda() {
  clearTimeout(attesa); attesa = 0; inizio = null; if (!aperta) return;
  aperta.remove(); aperta = ancora = null; ferma = false; torna?.isConnected && torna.focus(); torna = null;
}
/** resta: rimane aperta finché non si tocca altrove; altrimenti segue il mouse. */
function apri({ el, chiave }, resta) {
  const html = el.isConnected && crea?.(chiave); chiudiScheda(); if (!html) return false;
  aperta = document.createElement('div'); aperta.className = 'scheda' + (resta ? ' ferma' : ''); aperta.setAttribute('role', resta ? 'dialog' : 'tooltip'); aperta.setAttribute('aria-label', 'Dettagli del Pokémon');
  aperta.innerHTML = html + (resta ? '<button class="s-chiudi" aria-label="Chiudi"></button>' : ''); document.body.append(aperta); ancora = el; ferma = resta;
  aperta.querySelector('.s-chiudi')?.addEventListener('click', chiudiScheda);
  // sopra al Pokémon se c'è posto, altrimenti sotto, altrimenti dove ci sta
  const r = el.getBoundingClientRect(), { offsetWidth: l, offsetHeight: a } = aperta, M = 8, giu = document.documentElement.clientWidth;
  aperta.style.left = Math.max(M, Math.min(giu - l - M, r.left + r.width / 2 - l / 2)) + 'px';
  aperta.style.top = (r.top - a - M >= M ? r.top - a - M : r.bottom + a + 2 * M <= innerHeight ? r.bottom + M : Math.max(M, Math.min(innerHeight - a - M, r.top + r.height / 2 - a / 2))) + 'px';
  if (resta) localStorage.setItem(USATE, '1'); return true;
}
const USATE = 'schede-usate';
/** Il suggerimento si mostra finché non si è aperta la prima scheda. */
export const suggerimento = () => localStorage.getItem(USATE) ? '' : matchMedia('(hover:hover)').matches ? 'Passa il mouse su un Pokémon, o tienilo premuto, per vederne i dettagli.' : 'Tieni premuto un Pokémon per vederne i dettagli.';
/** f(chiave) restituisce l'HTML della scheda, o niente. null: la lotta è finita. */
export function ascoltaSchede(f) { chiudiScheda(); crea = f; }

const mouse = e => e.pointerType === 'mouse';
document.addEventListener('pointerdown', e => {
  mangia = false;
  if (aperta && ferma) { if (aperta.contains(e.target)) return; torna = null; chiudiScheda(); mangia = true; }      // il tocco che chiude la scheda non deve anche scegliere una mossa
  const q = !e.button && trova(e); if (!q) return;
  clearTimeout(attesa); inizio = [e.clientX, e.clientY];
  attesa = setTimeout(() => { inizio = null; mangia = apri(q, true) || mangia; }, mouse(e) && q.el.tagName === 'BUTTON' ? CLIC_LUNGO : TENUTO);
}, true);
document.addEventListener('pointermove', e => { if (inizio && Math.hypot(e.clientX - inizio[0], e.clientY - inizio[1]) > 12) { clearTimeout(attesa); inizio = null; } }, true);
for (const tipo of ['pointerup', 'pointercancel']) document.addEventListener(tipo, () => { if (inizio) { clearTimeout(attesa); inizio = null; } }, true);
document.addEventListener('click', e => {
  if (mangia && e.detail) { mangia = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
  const q = e.target.closest?.('.tocca,.statbar') && trova(e); if (q && !ferma) { const daTastiera = !e.detail, prima = document.activeElement; if (apri(q, true) && daTastiera) { torna = prima; aperta.querySelector('.s-chiudi').focus(); } }      // sul campo basta un tocco: lì non c'è altro da scegliere
}, true);
document.addEventListener('contextmenu', e => {      // tasto destro, tasto Menu della tastiera, dito tenuto fermo su Android
  const q = trova(e); if (!q) return; e.preventDefault(); if (ferma) return;
  const tasto = e.button < 0 || !e.pointerType && !e.clientX, prima = document.activeElement; if (apri(q, true)) { mangia = !tasto; if (tasto) { torna = prima; aperta.querySelector('.s-chiudi').focus(); } }
}, true);
document.addEventListener('pointerover', e => {
  if (!mouse(e) || ferma || e.buttons) return;
  const q = trova(e); if (q && q.el === ancora) return;
  if (aperta || attesa) chiudiScheda(); if (q) attesa = setTimeout(() => { attesa = 0; apri(q, false); }, SOPRA);
}, true);
document.documentElement.addEventListener('pointerleave', () => { if (!ferma) chiudiScheda(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && aperta) { e.preventDefault(); chiudiScheda(); } });
