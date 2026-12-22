// Costruisce engine/showdown.js (motore di lotta di Pokémon Showdown per browser).
// Uso: node roguelite/tools/build-engine.mjs /percorso/clone/pokemon-showdown
// Usa l'esbuild installato nel clone (npm ci dentro pokemon-showdown).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PS = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(PS, 'sim/battle.ts'))) { console.error('Indica la cartella del clone di pokemon-showdown'); process.exit(1); }
const out = path.resolve(here, '../engine');
const { build } = createRequire(path.join(PS, 'package.json'))('esbuild');

// File caricati dal Dex con require dinamici: li importiamo staticamente e li
// esponiamo con lo stesso percorso che il Dex calcola (radice finta "/ps").
const dataFiles = ['abilities','rulesets','formats-data','items','moves','natures','pokedex','conditions','typechart','scripts','aliases'];
const textFiles = ['abilities','items','moves','pokedex','default','names','tags','it/abilities','it/items','it/moves','it/pokedex','it/default','it/names','it/tags'];
let shim = '';
const map = [];
dataFiles.forEach((f, i) => { shim += `import * as d${i} from ${JSON.stringify(path.join(PS, 'data', f))};\n`; map.push(`'/data/${f}': d${i}`); });
textFiles.forEach((f, i) => { shim += `import * as t${i} from ${JSON.stringify(path.join(PS, 'data/text', f))};\n`; map.push(`'/data/text/${f}': t${i}`); });
shim += `import * as fmt from ${JSON.stringify(path.join(here, 'formats.ts'))};\n`; map.push(`'/config/formats': fmt`);
shim += `import * as g9 from ${JSON.stringify(path.join(PS, 'data/random-battles/gen9/teams'))};\n`; map.push(`'/data/random-battles/gen9/teams': g9`);
shim += `const M = {${map.join(',')}};
export function psRequire(p) { const o = []; for (const x of p.split('/')) { if (x === '..') o.pop(); else if (x && x !== '.') o.push(x); } if (o[0] === 'ps') o.shift(); p = ('/' + o.join('/')).replace(/\\.(ts|js)$/, ''); if (M[p]) return M[p]; const e = new Error('Cannot find module ' + p); e.code = 'MODULE_NOT_FOUND'; throw e; }
psRequire.resolve = p => { psRequire(p); return p; };
`;
fs.writeFileSync(path.join(here, '.shim.ts'), shim);

// Solo simulatore e Dex: niente server, chat o database.
const ENTRY = `
export { Battle } from './battle';
export { BattleStream, getPlayerStreams } from './battle-stream';
export { Dex, toID } from './dex';
export { Teams } from './teams';
export { PRNG } from './prng';
`;
const empty = { contents: 'export default {};', loader: 'js' };
const plugin = {
  name: 'ps-browser',
  setup(b) {
    b.onResolve({ filter: /^(node:)?fs$/ }, () => ({ path: 'fs', namespace: 'stub' }));
    b.onResolve({ filter: /^(node:)?path$/ }, () => ({ path: 'path', namespace: 'stub' }));
    b.onResolve({ filter: /^(node:)?util$/ }, () => ({ path: 'util', namespace: 'stub' }));
    b.onResolve({ filter: /^\.\.\/lib$|^\.\.\/\.\.\/\.\.\/lib$/ }, () => ({ path: 'lib', namespace: 'stub' }));
    b.onResolve({ filter: /factory-sets\.json$|draft-factory-matchups\.json$|doubles-sets\.json$/ }, () => ({ path: 'emptyjson', namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, a => {
      if (a.path === 'fs') return { contents: 'export function readdirSync(){return []} export function existsSync(){return false} export default {readdirSync,existsSync};', loader: 'js' };
      if (a.path === 'path') return { contents: `
        export function resolve(...a){let s=a.join('/').replace(/\\/+/g,'/');const out=[];for(const p of s.split('/')){if(p==='..')out.pop();else if(p&&p!=='.')out.push(p)}return '/'+out.join('/')}
        export function join(...a){return resolve(...a)}
        export default {resolve,join};`, loader: 'js' };
      if (a.path === 'util') return { contents: `
        export function isDeepStrictEqual(a,b){return JSON.stringify(a)===JSON.stringify(b)}
        export default {isDeepStrictEqual};`, loader: 'js' };
      if (a.path === 'lib') return { contents: `export * as Streams from ${JSON.stringify(path.join(PS, 'lib/streams'))}; export * as Utils from ${JSON.stringify(path.join(PS, 'lib/utils'))};`, loader: 'ts', resolveDir: PS };
      if (a.path === 'emptyjson') return { contents: '{}', loader: 'json' };
      return empty;
    });
    // ogni require() dinamico passa dal nostro psRequire
    b.onLoad({ filter: /\.ts$/ }, async a => {
      if (a.path.includes('.shim.ts')) return;
      let src = await fs.promises.readFile(a.path, 'utf8');
      const rel = path.relative(PS, path.dirname(a.path)).split(path.sep).join('/');
      const dir = '/ps/' + rel;
      if (/\brequire[.(]/.test(src) && !/random-battles/.test(a.path)) {
        src = `import { psRequire as __psreq } from ${JSON.stringify(path.join(here, '.shim.ts'))};\n` +
          src.replace(/\brequire\.resolve\(/g, '__psreq.resolve(').replace(/(?<![.\w])require\(/g, '__psreq(');
      }
      src = src.replace(/\b__dirname\b/g, JSON.stringify(dir));
      return { contents: src, loader: 'ts' };
    });
  },
};

await build({
  stdin: { contents: ENTRY, resolveDir: path.join(PS, 'sim'), loader: 'ts', sourcefile: 'entry.ts' },
  bundle: true, format: 'esm', platform: 'browser', target: 'es2020',
  outfile: path.join(out, 'showdown.js'), minify: !process.env.NOMIN, legalComments: 'none',
  nodePaths: [path.join(PS, 'node_modules')], absWorkingDir: PS,
  alias: {}, plugins: [plugin], logLevel: 'warning',
  banner: { js: `// Motore di lotta di Pokémon Showdown (https://github.com/smogon/pokemon-showdown), licenza MIT, vedi LICENSE.\n// Generato da roguelite/tools/build-engine.mjs: non modificare a mano.` },
});
fs.copyFileSync(path.join(PS, 'LICENSE'), path.join(out, 'LICENSE'));
fs.rmSync(path.join(here, '.shim.ts'));
console.log('ok', (fs.statSync(path.join(out, 'showdown.js')).size / 1e6).toFixed(2), 'MB');

// Mosse imparabili in Gen 9 per ogni specie delle Random Battle (compresi i pre-evoluti):
// servono al nodo Insegnante di mosse. Vanno in engine/mosse.json, caricato solo quando serve.
{
  const tmp = path.join(here, '.learnsets.cjs');
  await build({ entryPoints: [path.join(PS, 'data/learnsets.ts')], bundle: false, format: 'cjs', platform: 'node', outfile: tmp, logLevel: 'warning' });
  const { Learnsets } = createRequire(import.meta.url)(tmp);
  fs.rmSync(tmp);
  const { Dex, Teams } = await import(path.join(out, 'showdown.js'));
  const sets = Teams.getGenerator('gen9randombattle').randomSets;
  const res = {};
  const { LINEE } = await import(path.join(here, '../linee.js'));
  for (const id of new Set([...Object.keys(sets), ...LINEE])) {
    let sp = Dex.species.get(id); const mosse = new Set();
    for (let s = sp; s && s.exists; s = s.prevo ? Dex.species.get(s.prevo) : null) {
      for (const sid of [s.id, Dex.species.get(s.baseSpecies).id, s.changesFrom && Dex.species.get(s.changesFrom).id].filter(Boolean)) {
        const l = Learnsets[sid]?.learnset; if (!l) continue;
        for (const [m, src] of Object.entries(l)) if (src.some(x => x.startsWith('9')) && !Dex.moves.get(m).isNonstandard) mosse.add(m);
      }
    }
    for (const set of sets[id]?.sets || []) for (const m of set.movepool) mosse.add(Dex.moves.get(m).id);
    res[id] = [...mosse].sort();
  }
  fs.writeFileSync(path.join(out, 'mosse.json'), JSON.stringify(res));
  // Mosse per livello, in engine/livelli.json: [livello, mossa], 0 = le impara evolvendosi. Se una mossa risulta al livello 1
  // ma lo stadio precedente la impara più avanti vale quel livello, così anche chi si evolve con una pietra continua a imparare.
  const livelli = {}, proprie = id => {
    const s = Dex.species.get(id);
    for (const sid of [s.id, s.changesFrom && Dex.species.get(s.changesFrom).id, Dex.species.get(s.baseSpecies).id].filter(Boolean)) {
      const o = new Map();
      for (const [m, src] of Object.entries(Learnsets[sid]?.learnset || {})) for (const x of src) {
        const l = /^9L(\d+)/.exec(x)?.[1]; if (l && !Dex.moves.get(m).isNonstandard) o.set(m, Math.max(+l, o.get(m) ?? 0));
      }
      if (o.size) return o;
    }
    return new Map();
  };
  const conStadi = id => {
    const s = Dex.species.get(id), mie = proprie(id); if (!s.prevo) return mie;
    const prima = conStadi(s.prevo), out = new Map(prima);
    for (const [m, l] of mie) out.set(m, l > 1 ? l : prima.get(m) ?? 0);
    return out;
  };
  for (const id of Object.keys(res)) livelli[id] = [...conStadi(id)].map(([m, l]) => [l, m]).sort((a, b) => a[0] - b[0]);
  fs.writeFileSync(path.join(out, 'livelli.json'), JSON.stringify(livelli));
  console.log('mosse.json', (fs.statSync(path.join(out, 'mosse.json')).size / 1e3).toFixed(0), 'kB');
}
