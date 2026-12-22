// Descrizioni italiane di mosse, abilità e strumenti (dati di PokeAPI) in engine/testi.json, e icone dei tipi in img/tipi.
// Uso: node tools/testi-italiani.mjs   (scarica da raw.githubusercontent.com)
import fs from 'fs';
import { Dex } from '../engine/showdown.js';
const API = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/', ICONE = 'https://raw.githubusercontent.com/partywhale/pokemon-type-icons/main/icons/';
const testo = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
function csv(t) {
  const righe = []; let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const k = t[i];
    if (q) { if (k !== '"') c += k; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; }
    else if (k === '"') q = true; else if (k === ',') { r.push(c); c = ''; } else if (k === '\n') { r.push(c); righe.push(r); r = []; c = ''; } else if (k !== '\r') c += k;
  }
  return righe.slice(1);
}
// mosse senza testo ufficiale italiano su PokeAPI
const A_MANO = { bloodmoon: 'Il Pokémon scarica tutta la sua forza vitale da una luna rosso sangue. Non si può usare due volte di seguito.', visegrip: 'Il bersaglio viene stretto con forza da due grosse chele.' };
const out = {};
for (const [k, nomi, testi, elenco] of [['m', 'moves', 'move_flavor_text', Dex.moves.all()], ['a', 'abilities', 'ability_flavor_text', Dex.abilities.all()], ['i', 'items', 'item_flavor_text', Dex.items.all()]]) {
  const [a, b] = await Promise.all([testo(API + nomi + '.csv'), testo(API + testi + '.csv')]), id = {}, ultimo = {};
  for (const r of csv(a)) id[r[0]] = r[1].replace(/[^a-z0-9]/g, '');
  for (const [x, versione, lingua, t] of csv(b)) if (lingua === '8' && id[x] && !(ultimo[id[x]]?.[0] > +versione)) ultimo[id[x]] = [+versione, t];
  out[k] = k === 'm' ? { ...A_MANO } : {};
  for (const x of elenco) {
    const s = ultimo[x.id]?.[1].replace(/\u00ad\s*/g, '').replace(/\s+/g, ' ').replace(/^Strumento (monouso )?da dare a un Pokémon\. /, (_, m) => m ? 'Si usa una volta sola. ' : '').trim();
    if (s && !/non può essere usata|consigliabile dimenticarla/i.test(s)) out[k][x.id] = s;
  }
}
fs.writeFileSync('engine/testi.json', JSON.stringify(out));
// icone dei tipi (partywhale/pokemon-type-icons, licenza MIT) con i colori del gioco
const TIPI = Object.fromEntries([...fs.readFileSync('comune.js', 'utf8').matchAll(/(\w+): \['[^']+', '(#[0-9a-f]{6})'\]/g)].map(m => [m[1], m[2]]));
fs.mkdirSync('img/tipi', { recursive: true });
await Promise.all(Dex.types.names().filter(t => TIPI[t] && t !== 'Stellar').map(async t => {
  let s = await testo(ICONE + t.toLowerCase() + '.svg');
  const classe = s.match(/<circle class="(cls-\d)"/)?.[1]; s = s.replace(new RegExp(`(\\.${classe} \\{\\s*fill: )#[0-9a-f]+`), '$1' + TIPI[t]);
  fs.writeFileSync(`img/tipi/${t.toLowerCase()}.svg`, s.replace(/\s*\n\s*/g, ' '));
}));
console.log('testi.json', Object.values(out).map(o => Object.keys(o).length).join('/'), Math.round(fs.statSync('engine/testi.json').size / 1024) + ' kB; icone', fs.readdirSync('img/tipi').length);
