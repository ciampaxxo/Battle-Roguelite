// Compila il motore grafico di Pokémon Showdown (i file battle-*.ts del client, licenza MIT/CC0) in engine/scena.js.
// Uso: node tools/build-scena.mjs /percorso/di/pokemon-showdown-client /percorso/di/node_modules (con esbuild e jquery@2.2.4)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const [client, moduli] = process.argv.slice(2);
if (!client || !moduli) { console.error('Uso: node tools/build-scena.mjs <pokemon-showdown-client> <node_modules>'); process.exit(1); }
const esbuild = createRequire(path.resolve(moduli) + '/')('esbuild');
const src = path.resolve(client, 'play.pokemonshowdown.com/src');
// parti del client che non servono (chat, suggerimenti, editor delle squadre): sostituite da oggetti vuoti
const VUOTI = {
  'client-main': 'export const Config = { routes: {} }; export const PS = undefined;',
  'battle-tooltips': 'export class BattleTooltips { constructor(){} listen(){} hideTooltip(){} tooltipAttrs(){ return ""; } }',
  'battle-teams': 'export const Teams = { unpack(){ return []; }, pack(){ return ""; } };',
  'battle-sound': 'export const BattleSound = { setMute(){}, verso: null, playEffect(url){ this.verso?.(url); }, loadBgm(){ return null; }, deleteBgm(){} };',
};
await esbuild.build({
  stdin: {
    contents: `import './prima';
import './battle-animations-moves.ts'; // per prima: usa le tabelle di battle-animations
export { Battle, Pokemon } from './battle.ts';
export { BattleScene, PokemonSprite, BattleOtherAnims, BattleStatusAnims } from './battle-animations.ts';
export { BattleMoveAnims } from './battle-animations-moves.ts';
export { BattleSound } from './battle-sound.ts';
export { Dex } from './battle-dex.ts';
export { BattleTooltips as Calcoli } from './battle-tooltips.ts'; // statistiche modificate e Velocità possibile`,
    resolveDir: src, loader: 'ts',
  },
  outfile: 'engine/scena.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2020', minify: true, define: { global: 'window' },
  legalComments: 'none',
  banner: { js: '/* Motore grafico delle lotte di Pokémon Showdown (Guangcong Luo e collaboratori): MIT, animazioni CC0. Include jQuery 2.2.4 (MIT). Vedi LICENZE.md */' },
  plugins: [{ name: 'scalata', setup(b) {
    b.onResolve({ filter: /^\.\/prima$/ }, () => ({ path: 'prima', namespace: 'finto' }));
    b.onResolve({ filter: /\/(client-main|battle-tooltips|battle-teams|battle-sound)(\.ts)?$/ }, a => a.importer.startsWith(src) ? { path: path.basename(a.path, '.ts'), namespace: 'finto' } : undefined);      // chi le chiede da qui ha quelle vere
    // percorsi locali: sprite in img/sprites/, effetti in img/fx/
    const cambia = (file, coppie) => b.onLoad({ filter: new RegExp(file + '\\.ts$') }, () => {
      let t = fs.readFileSync(path.join(src, file + '.ts'), 'utf8');
      for (const [da, a] of coppie) { if (!da.test(t)) throw new Error('Client cambiato, da aggiornare: ' + da); t = t.replace(da, a); }
      return { contents: t, loader: 'ts', resolveDir: src };
    });
    cambia('battle-dex', [[/resourcePrefix = \(\(\) => \{[\s\S]*?\}\)\(\);/, "resourcePrefix = 'img/';"], [/fxPrefix = \(\(\) => \{[\s\S]*?\}\)\(\);/, "fxPrefix = 'img/fx/';"]]);
    // gli sfondi lampo di alcune mosse (Forza Lunare, Dragobolide…) sono scritti con l'indirizzo completo del sito
    cambia('battle-animations-moves', [[/https:\/\/\$\{Config\.routes\.client\}\//g, 'img/']]);
    cambia('battle-tooltips', [[/export class BattleStatGuesser[\s\S]*$/, '']]);      // indovina i set: qui non serve
    cambia('battle-animations', [[/if \(!window\.Dex \|\| !Dex\.resourcePrefix\) return;/, '']]);
    b.onLoad({ filter: /.*/, namespace: 'finto' }, a => ({ contents: a.path === 'prima' ? "import $ from 'jquery'; window.$ = window.jQuery = $;" : VUOTI[a.path], loader: 'js', resolveDir: path.resolve(moduli, '..') }));
  } }],
});
