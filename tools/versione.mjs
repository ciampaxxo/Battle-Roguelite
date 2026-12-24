// Da lanciare prima di ogni pubblicazione: node tools/versione.mjs
// Scrive in index.html e sw.js l'impronta dei file, così il browser non mescola mai versioni diverse, e aumenta il numero di versione
// se qualcosa è cambiato rispetto a quella pubblicata (rilanciarlo prima di pubblicare non lo aumenta di nuovo).
import fs from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
const leggi = f => fs.readFileSync(f, 'utf8'), sha = x => createHash('sha1').update(x).digest('hex').slice(0, 8), v = f => f + '?v=' + sha(fs.readFileSync(f));
const pubblicato = f => { try { return execFileSync('git', ['show', 'origin/main:' + f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }); } catch { return ''; } };
const albero = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? albero(`${d}/${x.name}`) : [`${d}/${x.name}`]);
const SPRITE = ['ani', 'ani-back', 'gen5', 'gen5-back'].map(d => 'img/sprites/' + d), PESANTI = /^img\/sprites\/(ani|gen5|pokedex)/;

// elenco degli sprite per "Scarica tutti gli sprite" (gli shiny si salvano quando si vedono)
const elenco = Object.fromEntries([...SPRITE, 'audio', 'audio/cries'].map(d => [d, fs.readdirSync(d).filter(x => x.includes('.'))])), nomi = Object.entries(elenco).flatMap(([d, l]) => l.map(x => `${d}/${x}`));
fs.writeFileSync('engine/grafica.json', JSON.stringify({ byte: nomi.reduce((t, f) => t + fs.statSync(f).size, 0), file: elenco }));

const js = [...fs.readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js'), ...fs.readdirSync('engine').filter(f => f.endsWith('.js')).map(f => 'engine/' + f)];
const mappa = JSON.stringify({ imports: Object.fromEntries(js.filter(f => f !== 'avvio.js').map(f => ['./' + f, './' + v(f)])) });
let s = leggi('index.html').replace(/<script type="importmap">.*<\/script>\n/, '').replace(/stile\.css[^"]*/, v('stile.css')).replace(/<script type="module" src="[^"]*">/, `<script type="module" src="${v('avvio.js')}">`)
  .replace('<link rel="preload"', () => `<script type="importmap">${mappa}</script>\n<link rel="preload"`);

// i file che l'app installata tiene sempre con sé: tutto tranne gli sprite, più quelli della pagina iniziale e il Sostituto
const INSIEME = [...js, ...fs.readdirSync('engine').filter(f => f.endsWith('.json')).map(f => 'engine/' + f), 'stile.css', 'manifest.webmanifest', ...fs.readdirSync('.').filter(f => f.endsWith('.png')),
  ...albero('img').filter(f => !PESANTI.test(f) && !f.endsWith('.txt')), ...['venusaur', 'charizard', 'blastoise', 'regirock', 'garchomp', 'slaking', 'substitute'].map(x => `img/sprites/ani/${x}.gif`), 'img/sprites/ani-back/substitute.gif'].sort();
const file = Object.fromEntries(INSIEME.map(f => [f, sha(fs.readFileSync(f))]));

const META = /<meta name="versione" content="([^"]*)" data-del="([^"]*)">/, RIGA = /const VERSIONE = .*;/;
const ossatura = (html, sw) => html.replace(META, '').replace(/<script type="importmap">.*<\/script>\n/, '') + sw.replace(RIGA, '') + (/FILE = (\{.*\});/.exec(sw)?.[1] || '').replace(/"index\.html":"\w+",?/, '');
const prima = pubblicato('index.html'), [, num, del] = META.exec(prima) || [, '1.17', ''];      // le prime 17 pubblicazioni non avevano un numero
const sw = (n, f) => leggi('sw.js').replace(RIGA, () => `const VERSIONE = '${n}', FILE = ${JSON.stringify(f)};`);
const uguale = del && ossatura(prima, pubblicato('sw.js')) === ossatura(s, sw(num, file));
const numero = uguale ? num : num.replace(/\d+$/, n => +n + 1), data = uguale ? del : new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
s = s.replace(META, `<meta name="versione" content="${numero}" data-del="${data}">`);
fs.writeFileSync('index.html', s);
fs.writeFileSync('sw.js', sw(numero, { 'index.html': sha(s), ...file }));
console.log(`v${numero} del ${data}: ${INSIEME.length + 1} file sempre salvati (${(INSIEME.reduce((t, f) => t + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB), ${nomi.length} sprite a richiesta`);
if (!uguale && !leggi('novita.js').includes(`v: '${numero}'`)) console.log(`Se c'è qualcosa da raccontare a chi gioca, aggiungi la v${numero} in novita.js e rilancia.`);
