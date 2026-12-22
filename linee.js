// Linee evolutive delle specie del gioco: forma base (esclusi i Pokémon baby), evoluzioni e livelli a cui avvengono.
// Lo usano la Scalata (compagni conservati, Pokédex) e gli script in tools/.
import { Dex, Teams } from './engine/showdown.js';
const sp = id => Dex.species.get(id);
const bst = s => Object.values(s.baseStats).reduce((a, b) => a + b, 0);
const speciale = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox', 'Ultra Beast'].includes(t));
const baby = s => s.eggGroups[0] === 'Undiscovered' && s.evos.length > 0 && !s.prevo;
export function formaBase(id) {
  let s = sp(id);
  if (speciale(s)) return s.id;
  while (s.prevo) { const p = sp(s.prevo); if (p.isNonstandard || baby(p)) break; s = p; }
  return s.id;
}
export const evoluzioni = id => sp(id).evos.map(sp).filter(x => !x.isNonstandard && !x.battleOnly).map(x => x.id);
/** Livello di evoluzione, adattato ai livelli della Scalata: prima di quello dei giochi, ma tardi per le specie più forti. */
export function livelloEvoluzione(id) {
  const evo = evoluzioni(id); if (!evo.length) return Infinity;
  if (Math.max(...evo.map(x => bst(sp(x)))) >= 600) return 44;
  return formaBase(id) !== sp(id).id ? 32 : evo.some(x => evoluzioni(x).length) ? 18 : 24;
}
/** Tutte le specie che si possono incontrare o far evolvere, in ordine di Pokédex. */
export const LINEE = (() => {
  const out = new Set(), giu = id => { if (!out.has(id)) { out.add(id); evoluzioni(id).forEach(giu); } };
  for (const id of Object.keys(Teams.getGenerator('gen9randombattle').randomSets)) if (sp(id).exists && !sp(id).battleOnly) { out.add(id); giu(formaBase(id)); }
  return [...out].sort((a, b) => sp(a).num - sp(b).num || sp(a).name.length - sp(b).name.length);
})();
