// Campo di lotta: la scena animata di Pokémon Showdown (engine/scena.js) con testi italiani e barre dei PS del gioco.
import { Battle, BattleScene, PokemonSprite, BattleSound, Dex as DexVista } from './engine/scena.js';
import { verso } from './suoni.js';
import { Dex, toID } from './engine/showdown.js';
import { MISURE } from './engine/sprite.js';

// dati per il motore grafico: copie superficiali, perché la scena sostituisce le voci con oggetti suoi
window.BattlePokedex = { ...Dex.data.Pokedex };
window.BattleMovedex = { ...Dex.data.Moves };
window.BattleItems = { ...Dex.data.Items };
window.BattleAbilities = { ...Dex.data.Abilities };
window.BattlePokemonSprites = MISURE;
window.BattlePokemonIconIndexes = window.BattlePokemonIconIndexesLeft = {};
window.BattleText = { en: {} };
DexVista.prefs = () => undefined;
BattleSound.verso = verso;

const VOCI = {
  'Super-effective': 'Superefficace', Resisted: 'Poco efficace', 'Critical hit': 'Brutto colpo', Immune: 'Immune', Missed: 'Mancato', Failed: 'Fallita', Protected: 'Protetto', Blocked: 'Bloccato',
  'Protection broken': 'Protezione rotta', Paralyzed: 'Paralizzato', Frozen: 'Congelato', Asleep: 'Addormentato', Poisoned: 'Avvelenato', 'Toxic poison': 'Iperavvelenato', Burned: 'Scottato', Drowsy: 'Assonnato', Confused: 'Confuso',
  'Woke up': 'Sveglio', Thawed: 'Scongelato', Cured: 'Guarito', 'Poison cured': 'Veleno curato', 'Paralysis cured': 'Paralisi curata', 'Burn cured': 'Scottatura curata', 'Team Cured': 'Squadra curata',
  Flinched: 'Tentenna', 'Must recharge': 'Deve ricaricarsi', 'Lost focus': 'Deconcentrato', Immobilized: 'Immobilizzato', 'Loafing around': 'Ozia', 'Stats reset': 'Statistiche azzerate', 'Stats inverted': 'Statistiche invertite',
  'Stats swapped': 'Statistiche scambiate', 'Stats copied': 'Statistiche copiate', 'Boosts lost': 'Aumenti persi', 'Stat drop blocked': 'Calo bloccato', 'Item Stolen': 'Strumento rubato', 'Item knocked off': 'Strumento perso',
  'Balloon popped': 'Palloncino scoppiato', Balloon: 'Palloncino', Taunted: 'Provocato', Encored: 'Ripete', Disabled: 'Mossa inibita', Tormented: 'Attaccalite', Attracted: 'Infatuato', Cursed: 'Maledetto', Nightmare: 'Incubo',
  'De-seeded': 'Semi rimossi', Ingrained: 'Radicato', Enduring: 'Resiste', Focusing: 'Si concentra', Transformed: 'Trasformato', 'Illusion ended': 'Illusione svanita', Landed: 'A terra', 'Smacked Down': 'Abbattuto', Lightened: 'Alleggerito',
  Dynamaxed: 'Dynamax', '+Crit rate': '+Brutti colpi', Restored: 'Ripristinato', Damage: 'Danno', 'Trap set': 'Trappola pronta', 'Trap failed': 'Trappola fallita', 'Already poisoned': 'Già avvelenato', 'Already paralyzed': 'Già paralizzato',
  'Already frozen': 'Già congelato', 'Already burned': 'Già scottato', 'Already asleep': 'Già addormentato', 'Perish in 3': 'Ultimocanto: 3', 'Perish in 2': 'Ultimocanto: 2', 'Perish next turn': 'Ultimocanto: 1', 'Perish now': 'Ultimocanto: 0',
  'Taunt ended': 'Provocazione finita', 'Encore ended': 'Ripeti finito', 'Disable ended': 'Inibizione finita', 'Confusion ended': 'Confusione finita', 'Torment ended': 'Attaccalite finito', 'Attract ended': 'Infatuazione finita',
  'Slow Start ended': 'Lentoinizio finito', Infatuation: 'Infatuato', 'Critical Hit Boost': '+Brutti colpi', Faded: 'Svanito', Sash: 'Focalnastro', Syrupy: 'Sciroppo', Flinch: 'Tentenna',
};
const SIGLE = { brn: 'SCT', psn: 'VEL', slp: 'SON', par: 'PAR', frz: 'CON' };
let nomeIt = x => x, SFONDO = 'forest', TIPI = {};
const stat = s => s.replace(/already /, 'già ').replace(/\bAtk\b/, 'Att').replace(/\bDef\b/, 'Dif').replace(/\bSpA\b/, 'AtS').replace(/\bSpD\b/, 'DiS').replace(/\bSpe\b/, 'Vel').replace('Accuracy', 'Precisione').replace('Evasion', 'Elusione');
function traduci(t) {
  const s = String(t).replace(/&nbsp;|\u00a0/g, ' ').replace(/&times;/g, '×');
  if (s.startsWith('<') || /^(&minus;|−|\+)?[\d.]+(%|×)/.test(s) || s.startsWith('already')) return stat(s);
  if (VOCI[s]) return VOCI[s];
  const [a, b] = s.split(': ');
  return b ? nomeIt(a) + ': ' + stat(b) : nomeIt(s);
}

const B = BattleScene.prototype, P = PokemonSprite.prototype;
B.updateGen = function () {
  this.gen = 9; this.activeCount = this.battle.nearSide?.active.length || 1;
  this.backdropImage = `sprites/gen6bgs/bg-${SFONDO}.jpg`;
  if (this.$bg) this.$bg.css('background-image', `url(img/${this.backdropImage})`);
};
// la musica la sceglie il gioco (suoni.js), non la scena
B.setBgm = B.updateBgm = B.rollBgm = B.resetBgm = () => {};
B.getSidebarHTML = () => '';
B.weatherLeft = B.sideConditionsLeft = () => '';
const risultato = B.resultAnim, abilita = B.abilityActivateAnim;
B.resultAnim = function (p, t, tipo) { return risultato.call(this, p, traduci(t), tipo); };
B.abilityActivateAnim = function (p, t) { return abilita.call(this, p, traduci(t)); };
P.getStatbarHTML = function (p) {
  const g = p.gender === 'M' || p.gender === 'F' ? ` <img src="img/fx/gender-${p.gender.toLowerCase()}.png" alt="${p.gender === 'M' ? 'maschio' : 'femmina'}" class="pixelated gen">` : '';
  const nome = String(p.name).replace(/[&<>]/g, '');
  return `<div class="statbar ${this.isFrontSprite ? 'lstatbar' : 'rstatbar'}${this.scene.activeCount > 1 ? ' doppio' : ''}" style="display:none"><strong><span class="nm">${nome}</span>${g}<small>Lv ${p.level}</small></strong>
    <div class="hpbar"><div class="prevhp"><div class="hp"></div></div></div><div class="hptext"></div><div class="status"></div></div>`;
};
P.updateHPText = function (p) {
  this.$statbar?.find('.hptext').html(this.isFrontSprite ? p.hpWidth(100) + '%' : `${p.hp}/${p.maxhp}`);
};
const barra = P.updateStatbar;
P.updateStatbar = function (...a) {
  barra.apply(this, a);
  if (this.scene.activeCount > 1) this.$statbar?.toggleClass('posto0', a[0].slot === 0).toggleClass('posto1', a[0].slot === 1);
  this.$statbar?.find('.status span').each((_, e) => {
    if (e.dataset.it) return; e.dataset.it = 1;
    e.innerHTML = SIGLE[e.className] || traduci(e.innerHTML);
  });
  this.$statbar?.find('.status img').each((_, e) => { const [n, c] = TIPI[e.alt] || [e.alt, '#777']; e.outerHTML = `<span class="tp" style="background:${c}">${n}</span>`; });
};

/** Crea il campo. `alTesto(riga)` viene chiamata per ogni riga, quando la scena la mostra, e restituisce il testo italiano. */
export function creaCampo({ cornice, sfondo, nome, tipi, alTesto, veloce }) {
  SFONDO = sfondo; nomeIt = nome; TIPI = tipi;
  const $ = window.$, finto = document.createElement('div');
  let fatto = null;
  const vista = new Battle({ $frame: $(cornice), $logFrame: $(finto), id: 'scalata', subscription: s => { if (s === 'atqueueend' && fatto) { const f = fatto; fatto = null; f(); } } });
  const scena = vista.scene;
  scena.log.add = args => { if (args[0] === 'majorerror' || args[0] === 'error') console.error('scena:', args[1]); };
  scena.log.turnText = n => 'Turno ' + n;
  const chiudi = scena.maybeCloseMessagebar;
  scena.maybeCloseMessagebar = function (args, kw) {
    if (chiudi.call(this, args, kw)) return true;            // prima si chiude il messaggio precedente, poi la riga viene riletta
    const t = alTesto(vista.stepQueue[vista.currentStep]);
    if (t) this.message(t);
    return false;
  };
  const adatta = () => { const k = cornice.parentElement.clientWidth / 640; cornice.style.transform = `scale(${k})`; cornice.parentElement.style.height = 360 * k + 'px'; };
  adatta(); window.addEventListener('resize', adatta);
  const velocita = v => { vista.messageFadeTime = v ? 60 : 160;      /* sotto 50 la scena usa animazioni generiche al posto di quelle delle mosse */ vista.messageShownTime = v ? 1 : 120; scena.updateAcceleration(); };
  velocita(veloce);
  return {
    vista,
    velocita,
    /** subito: niente animazioni, si arriva dritti all'ultima riga (serve a chi rientra in una lotta già iniziata). */
    mostra: (righe, subito) => new Promise(ok => {
      if (!righe.length) return ok();
      fatto = ok;
      if (subito) { scena.animationOff(); vista.seeking = Infinity; }
      vista.stepQueue.push(...righe.slice(0, -1)); vista.add(righe[righe.length - 1]);
    }),
    chiudi() { window.removeEventListener('resize', adatta); scena.stopAnimation(); vista.destroy(); },
  };
}
