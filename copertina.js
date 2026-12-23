// I tre Pokémon di ogni modalità nella pagina iniziale: si scelgono dalle Impostazioni tra tutte le specie ufficiali e le loro forme.
import { POKEDEX } from './engine/pokedex.js';
import { $, esc, iconaFoglio } from './comune.js';

const VOCI = new Map(POKEDEX.map(([id, nome, num, posto, file]) => [id, { nome, num, posto, file }]));
const CHIAVE = 'copertina', DI_SERIE = { scalata: ['venusaur', 'charizard', 'blastoise'], draft: ['regirock', 'garchomp', 'slaking'], online: ['clefable', 'mew', 'togekiss'] };
const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { return {}; } };      // valore rovinato: tornano quelli di serie
/** I tre Pokémon di una modalità: 'scalata', 'draft' o 'online'. */
export function copertina(modo) { const l = leggi()[modo]; return Array.isArray(l) && l.length === 3 && l.every(x => VOCI.has(x)) ? l : DI_SERIE[modo].slice(); }
const salva = (modo, l) => localStorage.setItem(CHIAVE, JSON.stringify({ ...Object.fromEntries(Object.keys(DI_SERIE).map(m => [m, copertina(m)])), [modo]: l }));
const nome = id => VOCI.get(id).nome;
/** Lo sprite di un Pokémon qualsiasi del Pokédex completo, anche di quelli che non compaiono nelle lotte. */
export const spriteCopertina = id => `img/sprites/${VOCI.get(id).file}`;
const semplice = x => x.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

export const sezioneCopertina = () => '<section><h2>Pokémon della pagina iniziale</h2><p class="mu">Tocca un Pokémon per cambiarlo.</p><div id="copertina"></div><dialog id="scegli-cop" tabindex="-1" aria-label="Scegli un Pokémon"></dialog></section>';
/** Riempie la sezione delle Impostazioni. fuoco: il posto appena cambiato, dove torna la tastiera. */
export function ascoltaCopertina(fuoco = '') {
  const e = $('#copertina'), diversi = Object.keys(DI_SERIE).some(m => copertina(m).join() !== DI_SERIE[m].join());
  e.innerHTML = [['scalata', 'Scalata'], ['draft', 'Draft'], ['online', 'Online']].map(([m, t]) => `<h3>${t}</h3><div class="terna">${copertina(m).map((id, i) => `<button data-posto="${m}-${i}" aria-label="${t}: ${esc(nome(id))}, cambia"><img src="${spriteCopertina(id)}" alt=""><small>${esc(nome(id))}</small></button>`).join('')}</div>`).join('')
    + (diversi ? '<div class="riga"><button id="cop-serie">Rimetti quelli originali</button></div>' : '');
  e.querySelectorAll('[data-posto]').forEach(b => b.addEventListener('click', () => { const [m, i] = b.dataset.posto.split('-'); scegli(m, +i); }));
  $('#cop-serie')?.addEventListener('click', () => { localStorage.removeItem(CHIAVE); ascoltaCopertina('scalata-0'); });
  if (fuoco) e.querySelector(`[data-posto="${fuoco}"]`).focus({ preventScroll: true });
}
const BLOCCO = 90;      // quante voci si disegnano per volta: la finestra si apre subito e il resto arriva scorrendo
function scegli(modo, posto) {
  const d = $('#scegli-cop'), l = copertina(modo), ora = l[posto]; if (d.open) return;
  d.innerHTML = `<div class="cerca"><input type="search" id="cop-cerca" placeholder="Cerca per nome o numero" aria-label="Cerca per nome o numero" autocomplete="off" spellcheck="false"><button id="cop-chiudi">Chiudi</button></div>
    <p class="mu ora">Al posto di ${esc(nome(ora))}</p><div class="dex"></div><p class="mu" id="cop-nessuno" role="status" hidden>Nessun Pokémon con questo nome.</p><i id="cop-fondo"></i>`;
  const griglia = d.querySelector('.dex'), fondo = $('#cop-fondo'); let lista = [], messi = 0;
  const altri = () => { griglia.insertAdjacentHTML('beforeend', lista.slice(messi, messi += BLOCCO).map(id => `<button class="voce s2${id === ora ? ' sel' : ''}" data-cop="${id}" ${id === ora ? 'aria-current="true"' : ''}>${iconaFoglio(VOCI.get(id).posto)}<small>${esc(nome(id))}</small></button>`).join('')); };
  const mostra = q => {
    lista = [...VOCI.keys()].filter(id => !q || (/^\d+$/.test(q) ? VOCI.get(id).num === +q : semplice(nome(id)).includes(q)));
    griglia.innerHTML = ''; messi = 0; altri(); $('#cop-nessuno').hidden = lista.length > 0; d.scrollTop = 0;
  };
  $('#cop-cerca').addEventListener('input', e => mostra(semplice(e.target.value)));
  // un secondo tocco dato mentre la finestra si apre non deve scegliere il Pokémon che gli capita sotto: vale solo ciò che si preme a finestra ferma
  let pronta = Infinity, valido = false;
  d.onpointerdown = e => { valido = e.timeStamp > pronta; };
  d.onclick = e => {
    if (e.target.id === 'cop-chiudi') return d.close();
    if (e.detail && !valido) return;      // detail 0: tastiera e lettori di schermo
    const b = e.target.closest('[data-cop]');
    if (b) {
      const id = b.dataset.cop, altro = l.indexOf(id); if (altro >= 0) l[altro] = l[posto];      // già presente: i due si scambiano di posto
      l[posto] = id; salva(modo, l); d.close(); ascoltaCopertina(`${modo}-${posto}`);
    } else if (e.target === d) d.close();
  };
  const vista = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) while (messi < lista.length && fondo.getBoundingClientRect().top < innerHeight + 600) altri(); }, { root: d, rootMargin: '600px' });
  d.addEventListener('close', () => { vista.disconnect(); d.innerHTML = ''; }, { once: true });
  mostra(''); d.showModal(); d.focus(); vista.observe(fondo);
  requestAnimationFrame(() => setTimeout(() => { pronta = performance.now() + 250; }));
}
