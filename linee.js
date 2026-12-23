// Linee evolutive di tutte le specie ufficiali: stadio base, evoluzioni e livelli a cui avvengono.
// Lo usano la Scalata (incontri, evoluzioni, Pokédex) e gli script in tools/.
import { Dex, Teams } from './engine/showdown.js';
const sp = id => Dex.species.get(id);
export const forza = id => Object.values(sp(id).baseStats).reduce((a, b) => a + b, 0);
const speciale = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox', 'Ultra Beast'].includes(t));
const baby = s => s.eggGroups[0] === 'Undiscovered' && s.evos.length > 0 && !s.prevo;
// Meltan si evolve solo con Pokémon GO e nei dati di Showdown non ha evoluzioni
export const evoluzioni = id => (sp(id).id === 'meltan' ? ['Melmetal'] : sp(id).evos).map(sp).filter(x => [null, 'Past'].includes(x.isNonstandard) && !x.battleOnly).map(x => x.id);
/** Stadio base. I baby contano solo se senza di loro la linea non avrebbe evoluzioni: Pikachu e non Pichu, ma Riolu e non Lucario. */
export function formaBase(id) {
  let s = sp(id);
  if (speciale(s)) return s.id;
  while (s.prevo) { const p = sp(s.prevo); if (baby(p) && evoluzioni(s.id).length) break; s = p; }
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
const IN_GEN9 = new Set(Object.keys(Teams.getGenerator('gen9randombattle').randomSets));
// tutte le 1025 specie, più le forme che cambiano tipi o statistiche; quelle solo estetiche, le Mega e le Gigamax stanno nella scheda della specie
const diversa = s => { const b = sp(s.baseSpecies); return s.types.join() !== b.types.join() || Object.keys(s.baseStats).some(k => s.baseStats[k] !== b.baseStats[k]); };
const inLinea = s => s.prevo && sp(s.prevo).evos.includes(s.name) || s.evos.some(e => sp(e).prevo === s.name);
const TUTTE = Dex.species.all().filter(s => s.num > 0 && s.num <= 1025 && [null, 'Past'].includes(s.isNonstandard) && !s.battleOnly && !s.isMega && !s.isPrimal && !/Gmax|Totem|Starter|Eternamax/.test(s.forme)
  && (s.name === s.baseSpecies || IN_GEN9.has(s.id) && (!s.requiredItem && !s.requiredItems || s.baseSpecies === 'Ogerpon') || inLinea(s) || !s.requiredItem && !s.requiredItems && diversa(s))).map(s => s.id);
export const SPECIALI = TUTTE.filter(id => speciale(sp(id)));
const piccolo = id => baby(sp(id)) && !speciale(sp(id)) && evoluzioni(id).every(e => formaBase(e) !== id);
/** Gli stadi base di tutte le linee, senza leggendari. */
export const BASI = [...new Set(TUTTE.filter(id => !speciale(sp(id))).map(formaBase))].filter(id => !piccolo(id));
/** I baby che non fanno da stadio base (Pichu, Azurill…): si incontrano solo nelle prime mappe. */
export const PICCOLI = TUTTE.filter(piccolo);
/** Le voci del Pokédex: tutte le specie che si possono incontrare o far evolvere, in ordine di numero. */
export const LINEE = TUTTE.sort((a, b) => sp(a).num - sp(b).num || sp(a).name.length - sp(b).name.length);
export const NEL_DEX = LINEE;
