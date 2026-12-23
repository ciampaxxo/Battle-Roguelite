// Scarica da play.pokemonshowdown.com la grafica usata dal gioco (in img/) e scrive engine/sprite.js con le misure.
// Uso: node tools/scarica-grafica.mjs /percorso/di/pokemon-showdown-client
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { Dex, Teams } from '../engine/showdown.js';
import { LINEE } from '../linee.js';
const BASE = 'https://play.pokemonshowdown.com/', client = process.argv[2];
const mancanti = [];
async function prendi(url, file, facoltativo) {
  if (fs.existsSync(file) && fs.statSync(file).size) return true;
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(BASE + url);
      if (r.status === 404) { if (!facoltativo) mancanti.push(url); return false; }
      if (!r.ok) throw new Error(r.status);
      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return true;
    } catch (e) { await new Promise(f => setTimeout(f, 500 * (t + 1))); }
  }
  mancanti.push(url); return false;
}
async function tutti(lavori) { let i = 0; await Promise.all([...Array(10)].map(async () => { while (i < lavori.length) await lavori[i++](); })); }
const leggi = async (url, nomi) => { const c = { exports: {} }; c.window = c; vm.runInNewContext(await (await fetch(BASE + url)).text() + ';' + nomi.map(n => `try{exports.${n}??=${n}}catch(e){}`).join(';'), c); return c.exports; };

// ---- Pokémon: tutte le specie del gioco e le loro forme di lotta
const gen = Teams.getGenerator('gen9randombattle'), specie = new Set();
for (const id of Object.keys(gen.randomSets)) {
  const s = Dex.species.get(id), b = Dex.species.get(s.baseSpecies);
  for (const n of [s.name, b.name, ...(b.otherFormes || [])]) { const x = Dex.species.get(n); if (!x.isMega && !x.isPrimal && !/Gmax|Totem|Starter|Eternamax|^Pikachu-/.test(x.name)) specie.add(x); }
}
for (const id of LINEE) specie.add(Dex.species.get(id));      // Scalata: forme base ed evoluzioni dei compagni conservati
// Draft: Ultracreature e Megaevoluzioni classiche con le loro specie
for (const x of Dex.species.all()) if (x.isNonstandard === 'Past' && (x.isMega && !x.tags.includes('Restricted Legendary') || x.tags.includes('Ultra Beast') && !/^Necrozma/.test(x.name))) { specie.add(x); specie.add(Dex.species.get(x.changesFrom || x.baseSpecies)); }
const spriteid = s => { const b = Dex.toID(s.baseSpecies), f = b === s.id ? '' : '-' + Dex.toID(s.forme); return ({ 'greninja-bond': 'greninja', 'rockruff-dusk': 'rockruff' })[b + f] || b + f; };
const mini = (await leggi('data/pokedex-mini.js', [])).BattlePokemonSprites;
const misure = { substitute: mini.substitute }, lavori = [];
for (const s of specie) {
  const d = mini[s.id], id = spriteid(s), m = misure[s.id] = { num: s.num };
  for (const [lato, dir] of [['front', ''], ['back', '-back']]) for (const f of ['', 'f']) {
    const v = d?.[lato + f], nome = id + (f ? '-f' : '');
    if (v) lavori.push(async () => { if (await prendi(`sprites/ani${dir}/${nome}.gif`, `img/sprites/ani${dir}/${nome}.gif`)) m[lato + f] = { w: v.w, h: v.h }; else if (!f) await prendi(`sprites/gen5${dir}/${nome}.png`, `img/sprites/gen5${dir}/${nome}.png`); });
    else if (!f) lavori.push(() => prendi(`sprites/gen5${dir}/${nome}.png`, `img/sprites/gen5${dir}/${nome}.png`));
    const cr = v ? `ani${dir}-shiny/${nome}.gif` : `gen5${dir}-shiny/${nome}.png`;
    if (v || !f) lavori.push(() => prendi('sprites/' + cr, 'img/sprites/' + cr));
  }
}
lavori.push(() => prendi('sprites/ani/substitute.gif', 'img/sprites/ani/substitute.gif'), () => prendi('sprites/ani-back/substitute.gif', 'img/sprites/ani-back/substitute.gif'));
// ---- allenatori, icone, sfondi
const gioco = ['comune.js', 'gioco.js', 'draft.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n'), lista = n => eval(gioco.match(new RegExp(`const ${n} = (\\[[^\\]]*\\])`))[1]);
const allen = new Set([...lista('CLASSI'), ...lista('RITRATTI'), ...[...gioco.matchAll(/sprite: '([a-z0-9]+)'/g)].map(m => m[1])]);
for (const a of allen) lavori.push(() => prendi(`sprites/trainers/${a}.png`, `img/sprites/trainers/${a}.png`));
for (const i of lista('ICONE_PNG')) lavori.push(() => prendi(`sprites/itemicons/${i}.png`, `img/sprites/itemicons/${i}.png`));
for (const b of lista('SFONDI')) lavori.push(() => prendi(`sprites/gen6bgs/bg-${b}.jpg`, `img/sprites/gen6bgs/bg-${b}.jpg`));
for (const f of ['pokemonicons-sheet', 'itemicons-sheet']) lavori.push(() => prendi(`sprites/${f}.png`, `img/sprites/${f}.png`));
for (const t of [...Dex.types.names(), 'Stellar']) lavori.push(() => prendi(`sprites/types/${t}.png`, `img/sprites/types/${t}.png`), () => prendi(`sprites/types/Tera${t}.png`, `img/sprites/types/Tera${t}.png`));
for (const c of ['Physical', 'Special', 'Status']) lavori.push(() => prendi(`sprites/categories/${c}.png`, `img/sprites/categories/${c}.png`));
await tutti(lavori);
// ---- effetti delle mosse (dalla repo del client): solo quelli usati dalle animazioni
const anim = ['battle-animations.ts', 'battle-animations-moves.ts'].map(f => fs.readFileSync(path.join(client, 'play.pokemonshowdown.com/src', f), 'utf8')).join('');
fs.mkdirSync('img/fx', { recursive: true });
for (const f of new Set([...anim.matchAll(/([a-z0-9-]+\.(?:png|jpg|gif))/g)].map(m => m[1]).concat('gender-m.png', 'gender-f.png', 'weather-raindance.jpg'))) {
  const da = path.join(client, 'play.pokemonshowdown.com/fx', f); if (fs.existsSync(da) && (!/^bg-/.test(f) || f === 'bg-space.jpg')) fs.copyFileSync(da, 'img/fx/' + f);
}
for (const f of fs.readdirSync(path.join(client, 'play.pokemonshowdown.com/fx'))) if (/^weather-/.test(f)) fs.copyFileSync(path.join(client, 'play.pokemonshowdown.com/fx', f), 'img/fx/' + f);
// ---- misure degli sprite e posizione delle icone nel foglio
const testo = await (await fetch(BASE + 'js/battledata.js')).text();
const bd = { BattlePokemonIconIndexes: vm.runInNewContext('(' + testo.match(/BattlePokemonIconIndexes\s*=\s*(\{[\s\S]*?\});?/)[1] + ')') };
const icone = {}; for (const s of specie) if (bd.BattlePokemonIconIndexes?.[s.id]) icone[s.id] = bd.BattlePokemonIconIndexes[s.id];
fs.writeFileSync('engine/sprite.js', '// Generato da tools/scarica-grafica.mjs\nexport const MISURE = ' + JSON.stringify(misure) + ';\nexport const ICONE = ' + JSON.stringify(icone) + ';\n');
// ---- suoni: un verso per specie o forma (come li cerca la scena) e la musica di lotta elencata in suoni.js
const nomiVersi = new Set((await (await fetch(BASE + 'audio/cries/')).text()).match(/[a-z0-9-]+\.mp3/g)), versi = new Set();
for (const s of specie) { const b = Dex.toID(s.baseSpecies), f = b === s.id ? b : `${b}-${Dex.toID(s.forme)}`; for (const x of [b, f]) if (nomiVersi.has(x + '.mp3')) versi.add(x); }
const brani = [...fs.readFileSync('suoni.js', 'utf8').matchAll(/'([a-z0-9-]+)': \[/g)].map(m => m[1]);
await tutti([...[...versi].map(x => 'cries/' + x), ...brani].map(x => () => prendi(`audio/${x}.mp3`, `audio/${x}.mp3`)));
console.log('specie', specie.size, 'icone forme', Object.keys(icone).length, 'senza animazione', [...specie].filter(s => !misure[s.id].front).map(s => s.id).join(' '));
console.log('mancanti', mancanti.join('\n'));
