// Reliquie della Scalata: oggetti passivi che valgono per tutta la partita.
// lotta(battle, mem, squadra) aggancia l'effetto agli eventi del motore di Showdown; quelle senza "lotta" agiscono sulla mappa e le legge gioco.js.
const mio = p => p?.side?.n === 0;
const attacco = m => !!m && m.category !== 'Status';
const dice = (b, t) => b.add('-message', t);
/** Moltiplica i danni quando la condizione è vera. f(chi colpisce, chi è colpito, mossa) restituisce il fattore, o niente. */
const danni = (b, f) => b.onEvent('ModifyDamage', b.format, function (_, da, a, mossa) { const x = f(da, a, mossa); return x ? this.chainModify(x) : undefined; });
/** Vero solo per la prima mossa d'attacco che lo chiede (anche se colpisce più volte o più bersagli). */
const prima = (b, mem, k, chi, mossa) => { const io = `${b.turn}/${chi.name}/${mossa.id}`; mem[k] ??= io; return mem[k] === io; };

export const RELIQUIE = {
  mirino: { nome: 'Mirino d\'esordio', ic: 'Scope Lens', testo: 'Il tuo primo attacco di ogni lotta non sbaglia mai e fa il 50% di danni in più.', lotta(b, mem) {
    // fuori dal turno (activeMove vuoto) si sta solo calcolando la precisione da mostrare sui pulsanti
    b.onEvent('Accuracy', b.format, function (prec, a, da, mossa) { if (!mio(da) || !attacco(mossa)) return; if (this.activeMove ? prima(this, mem, 'mirino', da, mossa) : !mem.mirino) return true; });
    danni(b, (da, a, mossa) => mio(da) && prima(b, mem, 'mirino', da, mossa) && 1.5);
  } },
  guscio: { nome: 'Guscio antico', ic: 'Shell Bell', testo: 'Il primo attacco che subisci in ogni lotta fa la metà dei danni.', lotta(b, mem) { danni(b, (da, a, mossa) => mio(a) && !mio(da) && prima(b, mem, 'guscio', da, mossa) && .5); } },
  grazia: { nome: 'Colpo di grazia', ic: 'Razor Claw', testo: 'Fai il 25% di danni in più a chi ha meno di metà dei PS.', lotta(b) { danni(b, (da, a) => mio(da) && !mio(a) && a.hp < a.maxhp / 2 && 1.25); } },
  linfa: { nome: 'Radice vitale', ic: 'Big Root', testo: 'Chi manda KO un avversario recupera il 20% dei suoi PS.', lotta(b) { b.onEvent('Faint', b.format, function (a, da) { if (mio(da) && !mio(a) && da.hp && da.hp < da.maxhp) this.heal(da.maxhp / 5, da, da); }); } },
  rugiada: { nome: 'Rugiada', ic: 'Fresh Water', testo: 'A fine turno i tuoi Pokémon in campo recuperano un ventesimo dei PS.', lotta(b) { b.onEvent('Residual', b.format, { order: 5, subOrder: 4 }, function (p) { if (mio(p) && p.hp && p.hp < p.maxhp) this.heal(p.maxhp / 20, p, p); }); } },
  respiro: { nome: 'Ultimo respiro', ic: 'Focus Sash', testo: 'Una volta per lotta, un tuo Pokémon che andrebbe KO per un attacco resiste con 1 PS.', lotta(b, mem) {
    b.onEvent('Damage', b.format, { priority: -40 }, function (quanti, a, da, effetto) { if (!mio(a) || mem.respiro || effetto?.effectType !== 'Move' || quanti < a.hp || a.hp <= 1) return; mem.respiro = true; dice(this, `Ultimo respiro: ${a.name} resiste con 1 PS!`); return a.hp - 1; });
  } },
  campana: { nome: 'Campana serena', ic: 'Soothe Bell', testo: 'I tuoi Pokémon non possono tentennare né essere confusi.', lotta(b) { b.onEvent('TryAddVolatile', b.format, (stato, a) => mio(a) && ['flinch', 'confusion'].includes(stato.id) ? null : undefined); } },
  velo: { nome: 'Velo protettivo', ic: 'Lum Berry', testo: 'Il primo problema di stato inflitto dagli avversari in ogni lotta non ha effetto.', lotta(b, mem) {
    b.onEvent('SetStatus', b.format, function (stato, a, da) { if (!mio(a) || mio(da) || mem.velo) return; mem.velo = true; dice(this, `Il Velo protettivo difende ${a.name}!`); return null; });
  } },
  lente: { nome: 'Lente del cacciatore', ic: 'Razor Fang', testo: 'I tuoi brutti colpi sono più frequenti di un livello.', lotta(b) { b.onEvent('ModifyCritRatio', b.format, (n, da) => mio(da) ? n + 1 : undefined); } },
  rivalsa: { nome: 'Spirito di rivalsa', ic: 'Muscle Band', testo: 'Quando un tuo Pokémon va KO, il prossimo che entra ha Attacco e Attacco Speciale più alti di un livello.', lotta(b, mem) {
    b.onEvent('Faint', b.format, a => { if (mio(a)) mem.rivalsa = (mem.rivalsa || 0) + 1; });
    b.onEvent('SwitchIn', b.format, { priority: -5 }, function (p) { if (!mio(p) || !mem.rivalsa) return; mem.rivalsa--; dice(this, `Spirito di rivalsa: ${p.name} entra con più grinta!`); this.boost({ atk: 1, spa: 1 }, p, p); });
  } },
  scudo: { nome: 'Scudo temprato', ic: 'Assault Vest', testo: 'Gli attacchi superefficaci che subisci fanno il 25% di danni in meno.', lotta(b) { danni(b, (da, a, mossa) => mio(a) && !mio(da) && a.getMoveHitData(mossa).typeMod > 0 && .75); } },
  mani: { nome: 'Mani libere', ic: 'Black Belt', testo: 'I tuoi Pokémon senza strumento fanno il 20% di danni in più.', lotta(b) { danni(b, da => mio(da) && !da.item && 1.2); } },
  branco: { nome: 'Piccolo branco', ic: 'Soul Dew', testo: 'Con al massimo 3 Pokémon in squadra fai il 25% di danni in più e ne subisci il 15% in meno.', lotta(b, mem, squadra) { if (squadra.length <= 3) danni(b, (da, a) => mio(da) && !mio(a) ? 1.25 : mio(a) && !mio(da) && .85); } },
  tavolozza: { nome: 'Tavolozza', ic: 'Prism Scale', testo: 'Fai il 2% di danni in più per ogni tipo diverso che c\'è in squadra.', lotta(b, mem, squadra) { const n = new Set(squadra.flatMap(m => b.dex.species.get(m.set.species).types)).size; danni(b, da => mio(da) && 1 + n * .02); } },
  scatto: { nome: 'Scatto iniziale', ic: 'Quick Claw', testo: 'Nel primo turno di ogni lotta la tua Velocità aumenta del 50%.', lotta(b) { b.onEvent('ModifySpe', b.format, function (_, p) { return mio(p) && this.turn <= 1 ? this.chainModify(1.5) : undefined; }); } },
  borsone: { nome: 'Borsone', ic: 'Potion', testo: 'Subito e all\'inizio di ogni mappa ricevi una Pozione e un Revitalizzante.' },
  erbe: { nome: 'Erboristeria', ic: 'Energy Root', testo: 'Le Pozioni curano tutti i PS invece di metà.' },
  campo: { nome: 'Campo base', ic: 'Moomoo Milk', testo: 'Dopo ogni vittoria recuperi il 20% di PS in più, e chi era esausto si rialza con il 50%.' },
  allenatore: { nome: 'Fischietto', ic: 'Lucky Egg', testo: 'Dopo ogni vittoria il Pokémon di livello più basso sale di 2 livelli in più.' },
  vetrina: { nome: 'Occhio da mercante', ic: 'Amulet Coin', testo: 'Quando scegli uno strumento hai una proposta in più.' },
  richiamo: { nome: 'Richiamo', ic: 'Lure Ball', testo: 'I selvatici battuti si uniscono a te 8 volte su 10, e nelle zone di cattura trovi una proposta in più.' },
  stivali: { nome: 'Stivali alati', ic: 'Heavy-Duty Boots', testo: 'Tre volte per scalata puoi raggiungere una tappa successiva anche senza una strada che ci porti.' },
  dado: { nome: 'Dado truccato', ic: 'Loaded Dice', testo: 'Subito e all\'inizio di ogni mappa ricevi una nuova estrazione dei premi.' },
};
/** Aggancia alla lotta gli effetti delle reliquie possedute: va chiamata prima di dare le squadre al motore. */
export function agganciaReliquie(battle, ids, squadra) { const mem = {}; for (const id of ids || []) RELIQUIE[id]?.lotta?.(battle, mem, squadra); }
