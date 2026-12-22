// Da lanciare prima di ogni pubblicazione: node tools/versione.mjs
// Scrive in index.html l'impronta dei file, così il browser non mescola mai versioni diverse rimaste nella cache.
import fs from 'fs';
import { createHash } from 'crypto';
const file = [...fs.readdirSync('.').filter(f => f.endsWith('.js')), ...fs.readdirSync('engine').filter(f => f.endsWith('.js')).map(f => 'engine/' + f)];
const v = f => f + '?v=' + createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const mappa = JSON.stringify({ imports: Object.fromEntries(file.filter(f => f !== 'avvio.js').map(f => ['./' + f, './' + v(f)])) });
let s = fs.readFileSync('index.html', 'utf8').replace(/<script type="importmap">.*<\/script>\n/, '').replace(/stile\.css[^"]*/, v('stile.css')).replace(/<script type="module" src="[^"]*">/, `<script type="module" src="${v('avvio.js')}">`);
s = s.replace('<link rel="preload"', () => `<script type="importmap">${mappa}</script>\n<link rel="preload"`);
fs.writeFileSync('index.html', s);
