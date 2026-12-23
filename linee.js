// Linee evolutive delle specie del gioco: stadio base, evoluzioni e livelli a cui avvengono.
// Lo usano la Scalata (incontri, evoluzioni, Pokédex) e gli script in tools/.
import { Dex, Teams } from './engine/showdown.js';
const sp = id => Dex.species.get(id);
export const forza = id => Object.values(sp(id).baseStats).reduce((a, b) => a + b, 0);
const speciale = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox', 'Ultra Beast'].includes(t));
const baby = s => s.eggGroups[0] === 'Undiscovered' && s.evos.length > 0 && !s.prevo;
export const evoluzioni = id => sp(id).evos.map(sp).filter(x => !x.isNonstandard && !x.battleOnly).map(x => x.id);
/** Stadio base. I baby contano solo se senza di loro la linea non avrebbe evoluzioni: Pikachu e non Pichu, ma Riolu e non Lucario. */
export function formaBase(id) {
  let s = sp(id);
  if (speciale(s)) return s.id;
  while (s.prevo) { const p = sp(s.prevo); if (p.isNonstandard || baby(p) && evoluzioni(s.id).length) break; s = p; }
  return s.id;
}
/** Livello di evoluzione: quello dei giochi quando esiste; per pietre, scambi e affetto un livello fisso. */
export function livelloEvoluzione(id) {
  const evo = evoluzioni(id); if (!evo.length) return Infinity;
  const veri = evo.map(x => sp(x).evoLevel).filter(Boolean), secondo = formaBase(id) !== sp(id).id;
  const lv = veri.length ? Math.min(...veri) : baby(sp(id)) ? 20 : secondo ? 36 : 26;
  return Math.max(secondo ? 24 : 14, Math.min(55, Math.max(...evo.map(forza)) >= 600 ? Math.max(45, lv) : lv));
}
/** Lo stadio di una linea a un certo livello; se le strade sono più d'una ne sceglie una a caso. */
export function stadio(base, livello) {
  let id = base;
  while (livello >= livelloEvoluzione(id)) { const e = evoluzioni(id); id = e[Math.floor(Math.random() * e.length)]; }
  return id;
}
const NEI_SET = Object.keys(Teams.getGenerator('gen9randombattle').randomSets).filter(id => sp(id).exists && !sp(id).battleOnly);
/** Gli stadi base di tutte le linee, senza leggendari. */
export const BASI = [...new Set(NEI_SET.filter(id => !speciale(sp(id)) && id !== 'ditto').map(formaBase))];
/** Tutte le specie che si possono incontrare o far evolvere, in ordine di Pokédex. */
export const LINEE = (() => {
  const out = new Set(NEI_SET), giu = id => { out.add(id); evoluzioni(id).forEach(giu); };
  BASI.forEach(giu);
  return [...out].sort((a, b) => sp(a).num - sp(b).num || sp(a).name.length - sp(b).name.length);
})();
/** Le voci del Pokédex del gioco: tutte le specie che si possono incontrare nella Scalata. */
export const NEL_DEX = LINEE.filter(id => !Dex.species.get(id).tags.includes('Restricted Legendary'));
