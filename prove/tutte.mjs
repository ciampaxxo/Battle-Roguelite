// Lancia tutte le prove, due alla volta, e finisce con un errore se una non passa. Uso: node prove/tutte.mjs [veloci]
import { spawn } from 'child_process';
import path from 'path';
const VELOCI = [['dati.mjs'], ['reliquie.mjs'], ['limite.mjs'], ['pagine.mjs'], ['lotte.mjs', '8'], ['obiettivi.mjs'], ['effetti.mjs'], ['schede.mjs'], ['orizzontale.mjs']];
const ALTRE = [
  ['eventi.mjs'], ['draft.mjs'], ['schede-online.mjs', 'draft'], ['schede-online.mjs', 'coop', 'tera'], ['scalata.mjs', 'normale', '3'], ['scalata.mjs', 'difficile', '3'], ['scalata.mjs', 'facile', '2'],
  ['online.mjs', 'draft'], ['online.mjs', 'metro'], ['online.mjs', 'coop', { FACILE: '1' }], ['online.mjs', 'draft', { PONTE: '1', REGOLE: 'doppio,tera,mega' }],
  ['online.mjs', 'draft', 'guasti', '3'], ['online.mjs', 'draft', { REGOLE: 'alterna,tera', SERIE: '5' }], ['online.mjs', 'draft', 'guasti', '11', { REGOLE: 'alterna' }], ['online.mjs', 'metro', 'guasti', '7'], ['online.mjs', 'coop', 'guasti', '5', { FACILE: '1', REGOLE: 'tera,dyn' }],
];
const coda = process.argv[2] === 'veloci' ? VELOCI : [...VELOCI, ...ALTRE], t0 = Date.now(), rotte = [];
const lancia = ([file, ...resto]) => new Promise(ok => {
  const env = typeof resto.at(-1) === 'object' ? resto.pop() : {}, p = spawn(process.execPath, [path.join(import.meta.dirname, file), ...resto], { env: { ...process.env, ...env } }); let testo = '';
  p.stdout.on('data', x => { testo += x; }); p.stderr.on('data', x => { testo += x; });
  const basta = setTimeout(() => { testo += 'ERRORE: ferma dopo 3 minuti'; p.kill('SIGKILL'); }, 180000);
  p.on('close', c => { clearTimeout(basta); console.log(testo.trimEnd()); if (c !== 0) rotte.push([file, ...resto].join(' ')); ok(); });
});
await Promise.all([0, 1].map(async () => { for (let x; (x = coda.shift());) await lancia(x); }));
console.log(`\n${rotte.length ? `Non passate: ${rotte.join('; ')}` : 'Tutte le prove sono passate'} (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(rotte.length ? 1 : 0);
