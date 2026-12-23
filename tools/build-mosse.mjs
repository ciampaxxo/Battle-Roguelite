// Mosse di tutte le specie della Scalata, dai dati di Pokémon Showdown. Scrive in engine/:
// mosse.json: tutto quello che una specie impara · livelli.json: [livello, mossa], 0 = evolvendosi · set.json: set maturi delle specie che non sono in Gen 9
// Uso: node tools/build-mosse.mjs /percorso/clone/pokemon-showdown (con l'esbuild installato lì)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Dex, Teams } from '../engine/showdown.js';
import { LINEE } from '../linee.js';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../engine'), PS = path.resolve(process.argv[2] || '');
const { build } = createRequire(path.join(PS, 'package.json'))('esbuild'), tmp = path.join(here, '.learnsets.cjs');
await build({ entryPoints: [path.join(PS, 'data/learnsets.ts')], bundle: false, format: 'cjs', platform: 'node', outfile: tmp, logLevel: 'warning' });
const { Learnsets } = createRequire(import.meta.url)(tmp); fs.rmSync(tmp);
const randoms = Teams.getGenerator('gen9randombattle').randomSets, vecchi = [8, 7].map(g => JSON.parse(fs.readFileSync(path.join(PS, `data/random-battles/gen${g}/sets.json`))));
const sp = x => Dex.species.get(x), scrivi = (f, x) => { fs.writeFileSync(path.join(out, f), JSON.stringify(x)); console.log(f, Object.keys(x).length, (fs.statSync(path.join(out, f)).size / 1e3).toFixed(0), 'kB'); };
// Unown sa solo Introforza, che dalla nona generazione non c'è più: resta la sua
const buona = (m, id) => !Dex.moves.get(m).isNonstandard || m === 'hiddenpower' && id === 'unown';
/** La generazione da cui prendere le mosse: la nona, o l'ultima in cui la specie c'era. */
const gen = sid => { const g = Object.values(Learnsets[sid]?.learnset || {}).flat().filter(x => /^\dL/.test(x)).map(x => +x[0]); return g.length ? Math.max(...g) : 9; };
const fonti = s => { const l = [s.id, s.changesFrom && sp(s.changesFrom).id, sp(s.baseSpecies).id].filter(x => x && Learnsets[x]?.learnset && (!s.isNonstandard || x === sp(s.baseSpecies).id || Object.values(Learnsets[x].learnset).flat().some(y => /^\dL/.test(y)))); return s.isNonstandard ? l.slice(0, 1) : [...new Set(l)]; };

const mosse = {}, livelli = {}, set = {};
for (const id of new Set([...Object.keys(randoms), ...LINEE])) {
  const l = new Set();
  for (let s = sp(id); s?.exists; s = s.prevo ? sp(s.prevo) : null) for (const sid of fonti(s)) { const g = String(gen(sid)); for (const [m, src] of Object.entries(Learnsets[sid].learnset)) if (src.some(x => x.startsWith(g)) && buona(m, id)) l.add(m); }
  for (const x of randoms[id]?.sets || []) for (const m of x.movepool) l.add(Dex.moves.get(m).id);
  mosse[id] = [...l].sort();
}
// Se una mossa risulta al livello 1 ma lo stadio precedente la impara più avanti vale quel livello, così anche chi si evolve con una pietra continua a imparare.
const proprie = id => {
  for (const sid of fonti(sp(id))) {
    const o = new Map(), re = new RegExp(`^${gen(sid)}L(\\d+)`);
    for (const [m, src] of Object.entries(Learnsets[sid].learnset)) for (const x of src) { const l = re.exec(x)?.[1]; if (l && buona(m, id)) o.set(m, Math.max(+l, o.get(m) ?? 0)); }
    if (o.size) return o;
  }
  return new Map();
};
const conStadi = id => {
  const s = sp(id), mie = proprie(id); if (!s.prevo) return mie;
  const prima = conStadi(s.prevo), o = new Map(prima);
  for (const [m, l] of mie) o.set(m, l > 1 ? l : prima.get(m) ?? 0);
  return o;
};
for (const id of Object.keys(mosse)) livelli[id] = [...conStadi(id)].map(([m, l]) => [l, m]).sort((a, b) => a[0] - b[0]);
// ai livelli alti chi è in Gen 9 usa i set delle Random Battle; per gli altri valgono quelli dell'ultima generazione in cui c'erano: [mosse, abilità]
for (const id of LINEE) if (!randoms[id]) {
  const v = vecchi.map(x => x[id]?.sets).find(x => x?.length); if (!v) continue;
  const l = v.map(x => [x.movepool.map(m => Dex.moves.get(m).id).filter(m => buona(m, id)), x.abilities.filter(a => Object.values(sp(id).abilities).includes(a))]).filter(([m, a]) => m.length >= 4 && a.length);
  if (l.length) set[id] = l;
}
scrivi('mosse.json', mosse); scrivi('livelli.json', livelli); scrivi('set.json', set);
