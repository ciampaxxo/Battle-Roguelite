// Controlli veloci, senza browser: sintassi, versione aggiornata, immagini e nomi citati nel codice che esistono davvero.
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { spawnSync } from 'child_process';
import { RELIQUIE } from '../reliquie.js';
import { OBIETTIVI } from '../obiettivi.js';
process.chdir(path.join(import.meta.dirname, '..'));
const t0 = Date.now(), male = [], leggi = f => fs.readFileSync(f, 'utf8'), sha = f => createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8), ci = f => fs.existsSync(f);
const nostri = fs.readdirSync('.').filter(f => f.endsWith('.js')), codice = Object.fromEntries(nostri.map(f => [f, leggi(f)])), tutto = Object.values(codice).join('\n');
for (const f of [...nostri, ...['prove', 'tools'].flatMap(d => fs.readdirSync(d).filter(x => x.endsWith('.mjs')).map(x => `${d}/${x}`))]) { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); if (r.status) male.push(`${f}: ${r.stderr.slice(0, 300)}`); }
for (const f of fs.readdirSync('engine').filter(f => f.endsWith('.json'))) try { JSON.parse(leggi('engine/' + f)); } catch (e) { male.push(`engine/${f}: ${e.message}`); }
// il gioco pubblicato carica i file con la loro impronta: se non è aggiornata il browser mescola versioni diverse
const html = leggi('index.html'), mappa = JSON.parse(/<script type="importmap">(.*)<\/script>/.exec(html)[1]).imports, file = JSON.parse(/FILE = (\{.*\});/.exec(leggi('sw.js'))[1]), vecchi = new Set();
for (const f of nostri.filter(f => !['sw.js', 'avvio.js'].includes(f))) if (!mappa['./' + f]) vecchi.add(f);
for (const v of [...Object.values(mappa), /stile\.css\?v=\w+/.exec(html)[0], /avvio\.js\?v=\w+/.exec(html)[0]]) { const [f, h] = v.replace('./', '').split('?v='); if (sha(f) !== h) vecchi.add(f); }
for (const [f, h] of Object.entries(file)) if (!ci(f) || sha(f) !== h) vecchi.add(f);
if (vecchi.size) male.push(`versione non aggiornata, lancia "node tools/versione.mjs": ${[...vecchi].slice(0, 8).join(', ')}`);
if (/<meta name="versione" content="([^"]*)"/.exec(html)[1] !== /VERSIONE = '([^']*)'/.exec(leggi('sw.js'))[1]) male.push('index.html e sw.js hanno due versioni diverse');
// immagini
const cita = (re, f) => { for (const m of tutto.matchAll(re)) if (!m[1].includes('$') && !ci(f(m[1]))) male.push(`manca ${f(m[1])}`); }, lista = n => JSON.parse(new RegExp(`${n} = (\\[[^\\]]*\\])`).exec(tutto)[1].replace(/'/g, '"'));
cita(/["'(`](img\/[^"'`)$]+\.(?:png|gif|jpg|svg))/g, x => x); cita(/\britratto\('([^']+)'\)/g, x => `img/sprites/trainers/${x}.png`); cita(/\bpng\('([^']+)'\)/g, x => `img/sprites/itemicons/${x}.png`);
for (const x of [...lista('RITRATTI'), ...lista('CLASSI')]) if (!ci(`img/sprites/trainers/${x}.png`)) male.push(`manca il ritratto ${x}`);
for (const x of lista('ICONE_PNG')) if (!ci(`img/sprites/itemicons/${x}.png`)) male.push(`manca l'icona ${x}`);
for (const x of lista('SFONDI')) if (!ci(`img/sprites/gen6bgs/bg-${x}.jpg`)) male.push(`manca lo sfondo ${x}`);
// novità: dalla più recente, mai più avanti del gioco, con icone che esistono
const novita = [...codice['novita.js'].matchAll(/\{ v: '([\d.]+)'/g)].map(m => m[1]), num = v => { const [a, b] = v.split('.').map(Number); return a * 1e4 + b; }, ora = /<meta name="versione" content="([^"]*)"/.exec(html)[1];
if (!novita.length || novita.some((v, i) => num(v) > num(novita[i - 1] || ora))) male.push(`novita.js: versioni fuori ordine o più avanti della ${ora}: ${novita.join(', ')}`);
const { Dex } = await import('../engine/showdown.js'); for (const m of codice['novita.js'].split('const CHIAVE')[0].matchAll(/\['([^']+)', '(?:[^'\\]|\\.)+', '/g)) if (!Dex.items.get(m[1]).exists && !ci(`img/sprites/itemicons/${m[1].toLowerCase().replace(/ /g, '-')}.png`)) male.push(`novita.js: manca l'icona ${m[1]}`);
// reliquie e obiettivi citati per nome
const ob = OBIETTIVI.map(o => o.id), usati = new Set([...codice['gioco.js'].matchAll(/\bha\('(\w+)'\)/g)].map(m => m[1]));
if (new Set(ob).size !== ob.length) male.push('due obiettivi con lo stesso nome');
for (const x of usati) if (!RELIQUIE[x]) male.push(`gioco.js usa la reliquia "${x}", che non esiste`);
for (const [id, r] of Object.entries(RELIQUIE)) if (!r.lotta && !codice['gioco.js'].includes(`'${id}'`)) male.push(`la reliquia "${id}" non fa niente`);
for (const o of OBIETTIVI) if (!o.stato && !codice['gioco.js'].includes(`'${o.id}'`)) male.push(`l'obiettivo "${o.id}" non si può raggiungere`);
console.log(`${male.length ? 'NO' : 'ok'}  dati (${Math.round((Date.now() - t0) / 1000)} s): ${nostri.length} file, ${Object.keys(file).length} impronte`); for (const x of new Set(male)) console.log('    ERRORE ' + x);
process.exit(male.length ? 1 : 0);
