// Pokédex completo per la scelta dei Pokémon della pagina iniziale: tutte le specie ufficiali e le loro forme.
// Scarica in img/sprites/pokedex/ gli sprite frontali che la lotta non usa e scrive engine/pokedex.js.
// Uso: node tools/scarica-pokedex.mjs
import fs from 'fs';
import vm from 'vm';
import { Dex } from '../engine/showdown.js';
const BASE = 'https://play.pokemonshowdown.com/', DIR = 'img/sprites/pokedex/', id = Dex.toID;
fs.mkdirSync(DIR, { recursive: true });
const testo = async u => { const r = await fetch(BASE + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
const elenco = async d => new Set([...(await testo(`sprites/${d}/`)).matchAll(/href="(?:\.\/)?([^"\/]+\.(?:gif|png))"/g)].map(m => m[1]));
const [ani, gen5, bd] = await Promise.all([elenco('ani'), elenco('gen5'), testo('js/battledata.js')]);
const POSTI = vm.runInNewContext('(' + bd.match(/BattlePokemonIconIndexes\s*=\s*(\{[\s\S]*?\});?/)[1] + ')');
// Megaevoluzioni che Showdown non disegna ancora: da PokeAPI/sprites, dove il file ha il numero della forma
const API = 'https://raw.githubusercontent.com/PokeAPI/', ALTRI = { zygardemega: 'zygarde-mega', darkraimega: 'darkrai-mega', magearnamega: 'magearna-mega', magearnaoriginalmega: 'magearna-original-mega', zeraoramega: 'zeraora-mega' };
const righe = (await (await fetch(API + 'pokeapi/master/data/v2/csv/pokemon.csv')).text()).split('\n').map(r => r.split(','));
// le forme Dominante e "Starter", Rockruff di Lycanroc Crepuscolo e la Gigamax di Toxtricity Basso hanno lo stesso aspetto di altre: non si ripetono
const viste = new Map(), base = Dex.species.all().filter(s => s.num > 0 && s.num <= 1025 && !['CAP', 'Custom'].includes(s.isNonstandard) && !/Totem|Starter/.test(s.forme) && !['rockruffdusk', 'toxtricitylowkeygmax'].includes(s.id));
for (const s of base) for (const n of [s.name, ...(s.cosmeticFormes || [])]) { const x = Dex.species.get(n); if (x.exists && !viste.has(x.id)) viste.set(x.id, x); }
const nomeFile = s => { const b = id(s.baseSpecies); return b === id(s.name) ? b : `${b}-${id(s.forme)}`; };
const voci = [], senza = [], lavori = [];
for (const s of [...viste.values()].sort((a, b) => a.num - b.num)) {      // l'ordinamento è stabile: prima la specie, poi le sue forme
  const n = nomeFile(s), f = ani.has(n + '.gif') ? ['ani', n + '.gif'] : gen5.has(n + '.png') ? ['gen5', n + '.png'] : ALTRI[s.id] ? ['pokeapi', n + '.png', `${API}sprites/master/sprites/pokemon/${righe.find(r => r[1] === ALTRI[s.id])[0]}.png`] : null;
  if (!f) { senza.push(`${s.name} (${n})`); continue; }
  const qui = `img/sprites/${f[0]}/${f[1]}`, gia = fs.existsSync(qui);
  if (!gia && !fs.existsSync(DIR + f[1])) lavori.push([f[2] || `${BASE}sprites/${f[0]}/${f[1]}`, DIR + f[1]]);
  voci.push([s.id, s.name, s.num, POSTI[s.id] ?? s.num, gia ? `${f[0]}/${f[1]}` : `pokedex/${f[1]}`]);
}
let i = 0; await Promise.all([...Array(10)].map(async () => { while (i < lavori.length) { const [u, f] = lavori[i++]; for (let k = 0; ; k++) try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); break; } catch (e) { if (k > 3) throw e; await new Promise(s => setTimeout(s, 500 * (k + 1))); } } }));
fs.writeFileSync('engine/pokedex.js', '// Generato da tools/scarica-pokedex.mjs. Ogni voce: id, nome, numero, posto nel foglio delle icone, sprite.\nexport const POKEDEX = [\n' + voci.map(v => JSON.stringify(v)).join(',\n') + '\n];\n');
for (const f of fs.readdirSync(DIR)) if (!voci.some(v => v[4] === 'pokedex/' + f)) fs.unlinkSync(DIR + f);      // ora li usa anche la lotta: stanno già in ani o gen5
console.log('voci', voci.length, 'specie', new Set(voci.map(v => v[2])).size, 'scaricati', lavori.length, 'senza sprite', senza.length, senza.join(', '));
