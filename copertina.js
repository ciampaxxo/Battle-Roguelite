// I tre Pokémon di ogni modalità nella pagina iniziale: si scelgono dalle Impostazioni tra tutti quelli del Pokédex.
import { Dex } from './engine/showdown.js';
import { NEL_DEX } from './linee.js';
import { $, esc, sprite, iconaPoke } from './comune.js';

const CHIAVE = 'copertina', DI_SERIE = { scalata: ['venusaur', 'charizard', 'blastoise'], draft: ['regirock', 'garchomp', 'slaking'] };
const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } };      // valore rovinato: tornano quelli di serie
/** I tre Pokémon di una modalità: 'scalata' o 'draft'. */
export function copertina(modo) { const l = leggi()[modo]; return Array.isArray(l) && l.length === 3 && l.every(x => NEL_DEX.includes(x)) ? l : DI_SERIE[modo].slice(); }
const salva = (modo, l) => localStorage.setItem(CHIAVE, JSON.stringify({ scalata: copertina('scalata'), draft: copertina('draft'), [modo]: l }));
const nome = id => Dex.species.get(id).name;
const semplice = x => x.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

export const sezioneCopertina = () => '<section><h2>Pokémon della pagina iniziale</h2><p class="mu">Tocca un Pokémon per cambiarlo.</p><div id="copertina"></div><dialog id="scegli-cop" aria-label="Scegli un Pokémon"></dialog></section>';
/** Riempie la sezione delle Impostazioni. fuoco: il posto appena cambiato, dove torna la tastiera. */
export function ascoltaCopertina(fuoco = '') {
  const e = $('#copertina'), diversi = Object.keys(DI_SERIE).some(m => copertina(m).join() !== DI_SERIE[m].join());
  e.innerHTML = [['scalata', 'Scalata'], ['draft', 'Draft']].map(([m, t]) => `<h3>${t}</h3><div class="terna">${copertina(m).map((id, i) => `<button data-posto="${m}-${i}" aria-label="${t}: ${esc(nome(id))}, cambia"><img src="${sprite(id)}" alt=""><small>${esc(nome(id))}</small></button>`).join('')}</div>`).join('')
    + (diversi ? '<div class="riga"><button id="cop-serie">Rimetti quelli originali</button></div>' : '');
  e.querySelectorAll('[data-posto]').forEach(b => b.addEventListener('click', () => { const [m, i] = b.dataset.posto.split('-'); scegli(m, +i); }));
  $('#cop-serie')?.addEventListener('click', () => { localStorage.removeItem(CHIAVE); ascoltaCopertina('scalata-0'); });
  if (fuoco) e.querySelector(`[data-posto="${fuoco}"]`).focus({ preventScroll: true });
}
function scegli(modo, posto) {
  const d = $('#scegli-cop'), l = copertina(modo);
  d.innerHTML = `<div class="cerca"><input type="search" id="cop-cerca" placeholder="Cerca per nome o numero" aria-label="Cerca per nome o numero" autocomplete="off" spellcheck="false"><button id="cop-chiudi">Chiudi</button></div>
    <div class="dex">${NEL_DEX.map(id => `<button class="voce s2${id === l[posto] ? ' sel' : ''}" data-cop="${id}" ${id === l[posto] ? 'aria-current="true"' : ''}>${iconaPoke(id)}<small>${esc(nome(id))}</small></button>`).join('')}</div><p class="mu" id="cop-nessuno" role="status" hidden>Nessun Pokémon con questo nome.</p>`;
  const voci = [...d.querySelectorAll('[data-cop]')].map(b => [b, semplice(nome(b.dataset.cop)), String(Dex.species.get(b.dataset.cop).num)]);
  $('#cop-cerca').addEventListener('input', e => {
    const q = semplice(e.target.value); let n = 0;
    for (const [b, x, num] of voci) { b.hidden = !(/^\d+$/.test(q) ? num === String(+q) : x.includes(q)); if (!b.hidden) n++; }
    $('#cop-nessuno').hidden = n > 0; d.scrollTop = 0;
  });
  d.onclick = e => {
    const b = e.target.closest('[data-cop]');
    if (b) {
      const id = b.dataset.cop, altro = l.indexOf(id); if (altro >= 0) l[altro] = l[posto];      // già presente: i due si scambiano di posto
      l[posto] = id; salva(modo, l); d.close(); ascoltaCopertina(`${modo}-${posto}`);
    } else if (e.target === d || e.target.id === 'cop-chiudi') d.close();
  };
  d.showModal(); d.scrollTop = 0;
}
