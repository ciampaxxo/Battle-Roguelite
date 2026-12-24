// Controlla nel motore, senza browser, che ogni reliquia faccia ciò che promette: stessa lotta con e senza.
import { Battle, Dex } from '../engine/showdown.js';
import { RELIQUIE, agganciaReliquie } from '../reliquie.js';
const t0 = Date.now(), male = [], fatte = new Set(); let ora = '';
const vero = (x, t) => { if (!x) male.push(`${ora}: ${t}`); }, circa = (a, b, t) => vero(Math.abs(a - b) <= .03 * b + .01, `${t}: atteso ${b}, trovato ${Number(a).toFixed(3)}`);
const pk = (species, moves, altro = {}) => ({ name: species, species, moves, ability: 'No Ability', item: '', nature: 'Hardy', level: 50, evs: { hp: 252, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, ...altro });
/** Una lotta decisa: danni sempre al massimo, e riesce solo ciò che è sicuro (con b.sempre riesce tutto). */
function lotta(ids, io, lui, doppio) {
  const base = Dex.formats.get('gen9roguelitesingles', true), b = new Battle({ formatid: base.id, seed: '1,2,3,4', format: doppio ? Object.assign(Object.create(Object.getPrototypeOf(base)), base, { gameType: 'doubles', activePerSide: 2 }) : base }), critici = b.randomChance.bind(b);
  b.randomizer = d => Math.trunc(d); b.randomChance = (n, d) => b.sempre === undefined ? critici(n, d) : b.sempre || n >= d; b.sempre = false;
  agganciaReliquie(b, ids, io.map(set => ({ set }))); b.setPlayer('p1', { name: 'A', team: io }); b.setPlayer('p2', { name: 'B', team: lui });
  return b;
}
const vita = (b, s) => b[s].active[0].hp / b[s].active[0].maxhp, persi = (b, s) => b[s].active[0].maxhp - b[s].active[0].hp;
const prova = (id, f) => { ora = id; fatte.add(id); try { f(id); } catch (e) { male.push(`${id}: ${e.stack.slice(0, 300)}`); } };
/** Rapporto tra i danni inflitti (o subiti) con e senza la reliquia, turno per turno. */
const rapporto = (id, io, lui, mosse, lato, prepara = () => {}) => { const f = ids => { const b = lotta(ids, io, lui); prepara(b); return mosse.map(([x, y]) => { const p = b[lato].active[0].hp; b.makeChoices(x, y); return p - b[lato].active[0].hp; }); }; const [a, c] = [f([id]), f([])]; return a.map((x, i) => x / c[i]); };
const MURO = pk('Snorlax', ['splash', 'tackle', 'willowisp', 'confuseray']), IO = pk('Mew', ['tackle', 'splash', 'dynamicpunch', 'thunder']), TURNI = [['move 1', 'move 1'], ['move 1', 'move 1']], SUBISCO = [['move 2', 'move 2'], ['move 2', 'move 2']];

prova('mirino', id => {
  const [a, b] = rapporto(id, [IO], [MURO], TURNI, 'p2'); circa(a, 1.5, 'primo attacco'); circa(b, 1, 'secondo attacco');
  const l = lotta([id], [IO], [MURO]); l.makeChoices('move 3', 'move 1'); vero(persi(l, 'p2') > 0, 'il primo attacco va a vuoto'); const h = l.p2.active[0].hp; l.makeChoices('move 3', 'move 1'); vero(l.p2.active[0].hp === h, 'non va a vuoto nemmeno il secondo');
});
prova('guscio', id => { const [a, b] = rapporto(id, [MURO], [IO], [['move 1', 'move 1'], ['move 1', 'move 1']], 'p1'); circa(a, .5, 'primo colpo'); circa(b, 1, 'secondo colpo'); });
prova('grazia', id => { circa(rapporto(id, [IO], [MURO], TURNI.slice(1), 'p2')[0], 1, 'sopra metà PS'); circa(rapporto(id, [IO], [MURO], TURNI.slice(1), 'p2', b => { b.p2.active[0].hp = Math.floor(b.p2.active[0].maxhp * .4); })[0], 1.25, 'sotto metà PS'); });
prova('linfa', id => { const b = lotta([id], [IO], [MURO, MURO]); b.p1.active[0].hp = 50; b.p2.active[0].hp = 1; b.makeChoices('move 1', 'move 1'); vero(b.p1.active[0].hp === 50 + Math.floor(b.p1.active[0].maxhp / 5), `dopo il KO ha ${b.p1.active[0].hp} PS`); });
prova('rugiada', id => { const b = lotta([id], [IO], [MURO]); b.p1.active[0].hp = 50; b.p2.active[0].hp = 50; b.makeChoices('move 2', 'move 1'); vero(b.p1.active[0].hp === 50 + Math.floor(b.p1.active[0].maxhp / 20), 'non cura a fine turno'); vero(b.p2.active[0].hp === 50, 'cura anche il nemico'); });
prova('respiro', id => { const b = lotta([id], [IO], [MURO]); b.p1.active[0].hp = 2; b.makeChoices('move 2', 'move 2'); vero(b.p1.active[0].hp === 1, 'non resiste'); vero(b.log.some(x => x.startsWith('|-message|Ultimo respiro')), 'manca il messaggio'); b.p1.active[0].hp = 2; b.makeChoices('move 2', 'move 2'); vero(b.p1.active[0].fainted, 'resiste due volte'); });
prova('campana', id => { for (const [ids, atteso] of [[[id], false], [[], true]]) { const b = lotta(ids, [IO], [MURO]); b.sempre = true; b.makeChoices('move 2', 'move 4'); vero(!!b.p1.active[0].volatiles.confusion === atteso, `confusione ${atteso ? 'assente senza' : 'presente con'} la reliquia`); } });
prova('velo', id => { const b = lotta([id], [IO], [MURO]); b.sempre = true; b.makeChoices('move 2', 'move 3'); vero(!b.p1.active[0].status, 'il primo stato ha effetto'); b.makeChoices('move 2', 'move 3'); vero(b.p1.active[0].status === 'brn', 'anche il secondo è annullato'); });
prova('lente', id => { const conta = ids => { let n = 0; for (let k = 0; k < 400; k++) { const b = lotta(ids, [IO], [MURO]); b.sempre = undefined; b.prng.setSeed(`${k},7,9,${k * 3}`); b.makeChoices('move 1', 'move 1'); n += b.log.some(x => x.startsWith('|-crit|p2')); } return n / 400; }; const a = conta([id]), c = conta([]); vero(a > .08 && a < .18 && c < .08, `brutti colpi ${a} con, ${c} senza`); });
prova('rivalsa', id => { const b = lotta([id], [IO, IO, IO], [MURO]); b.p1.active[0].hp = 1; b.makeChoices('move 2', 'move 2'); b.choose('p1', 'switch 2'); vero(b.p1.active[0].boosts.atk === 1 && b.p1.active[0].boosts.spa === 1, 'chi entra dopo un KO non è potenziato'); b.makeChoices('switch 3', 'move 1'); vero(b.p1.active[0].boosts.atk === 0, 'il potenziamento vale due volte'); });
prova('scudo', id => { const lotta4 = pk('Mew', ['brickbreak', 'tackle']); circa(rapporto(id, [MURO], [lotta4], [['move 1', 'move 1']], 'p1')[0], .75, 'superefficace'); circa(rapporto(id, [MURO], [lotta4], [['move 1', 'move 2']], 'p1')[0], 1, 'normale'); });
prova('mani', id => { circa(rapporto(id, [IO], [MURO], TURNI.slice(1), 'p2')[0], 1.2, 'senza strumento'); circa(rapporto(id, [{ ...IO, item: 'Leftovers' }], [MURO], TURNI.slice(1), 'p2')[0], 1, 'con lo strumento'); });
prova('branco', id => { circa(rapporto(id, [IO], [MURO], TURNI.slice(1), 'p2')[0], 1.25, 'danni fatti'); circa(rapporto(id, [IO], [MURO], SUBISCO.slice(1), 'p1')[0], .85, 'danni subiti'); circa(rapporto(id, [IO, IO, IO, IO], [MURO], TURNI.slice(1), 'p2')[0], 1, 'in quattro'); });
prova('tavolozza', id => { circa(rapporto(id, [IO, pk('Charizard', ['tackle']), pk('Gyarados', ['tackle'])], [MURO], TURNI.slice(1), 'p2')[0], 1.08, 'quattro tipi'); });
prova('scatto', id => { const b = lotta([id], [IO], [MURO]), v = b.p1.active[0].getStat('spe', false, false); b.makeChoices('move 2', 'move 1'); circa(v / b.p1.active[0].getStat('spe', false, false), 1.5, 'Velocità al primo turno'); });
// quelle della mappa non toccano la lotta
for (const [id, r] of Object.entries(RELIQUIE)) if (!r.lotta) prova(id, () => { const [a] = rapporto(id, [IO], [MURO], TURNI.slice(1), 'p2'); vero(a === 1, 'cambia la lotta'); });
ora = 'elenco'; for (const [id, r] of Object.entries(RELIQUIE)) { vero(fatte.has(id), `manca la prova di ${id}`); vero(r.nome && r.testo && r.ic, `${id} incompleta`); }
// tutte insieme, in doppio: nessun errore
prova('tutte', () => { for (let k = 0; k < 30; k++) { const sq = () => Array.from({ length: 4 }, (_, i) => pk(['Mew', 'Snorlax', 'Garchomp', 'Gengar', 'Lapras', 'Raichu'][(i + k) % 6], ['earthquake', 'surf', 'willowisp', 'dynamicpunch'])), b = lotta(Object.keys(RELIQUIE), sq(), sq(), true); b.sempre = undefined; for (let t = 0; t < 200 && !b.ended; t++) b.makeChoices(); vero(b.ended, 'la lotta non finisce'); } });
console.log(`${male.length ? 'NO' : 'ok'}  reliquie (${Math.round((Date.now() - t0) / 1000)} s): ${fatte.size - 1} controllate`); for (const x of male) console.log('    ERRORE ' + x); process.exit(male.length ? 1 : 0);
