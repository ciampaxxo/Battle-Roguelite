// Quali strumenti servono davvero a un Pokémon della draft: si guardano mosse, abilità, statistiche, debolezze e regole attive.
import { Dex } from './engine/showdown.js';
import { STRUMENTI_TIPO, IMMUNE_ABIL } from './comune.js';

// bacche che dimezzano una mossa superefficace, dal tipo più comune tra gli attacchi
const BACCHE = { Ground: 'Shuca Berry', Ice: 'Yache Berry', Fighting: 'Chople Berry', Rock: 'Charti Berry', Fairy: 'Roseli Berry', Fire: 'Occa Berry', Water: 'Passho Berry', Electric: 'Wacan Berry', Dark: 'Colbur Berry', Ghost: 'Kasib Berry', Flying: 'Coba Berry', Psychic: 'Payapa Berry', Steel: 'Babiri Berry', Grass: 'Rindo Berry', Dragon: 'Haban Berry', Poison: 'Kebia Berry', Bug: 'Tanga Berry' };
const PELLI = { aerilate: 'Flying', pixilate: 'Fairy', refrigerate: 'Ice', galvanize: 'Electric' };
const cala = mv => [mv.self?.boosts, mv.selfBoost?.boosts, mv.target === 'self' && mv.boosts].some(b => b && Object.values(b).some(v => v < 0));

/** Strumenti utili con un voto da 3 a 10, dal migliore. m: Pokémon della draft; st: le sue statistiche finali; R: regole attive. */
export function strumentiUtili(m, st, R = {}) {
  const sp = Dex.species.get(m.specie), mv = m.mosse.map(x => Dex.moves.get(x)), voti = {};
  const att = mv.filter(x => x.category !== 'Status'), fis = att.filter(x => x.category === 'Physical').length, spec = att.length - fis, stato = mv.length - att.length;
  const ha = (...l) => l.some(x => m.mosse.includes(x)), ab = (...l) => l.includes(m.abil), conta = f => mv.filter(f).length;
  const da = (nome, v) => { const it = Dex.items.get(nome); if (it.exists && v >= 3) voti[it.name] = Math.max(voti[it.name] || 0, v); };
  const debole = t => IMMUNE_ABIL[m.abil] === t || !Dex.getImmunity(t, sp) ? 0 : 2 ** Dex.getEffectiveness(t, sp);
  const tipo = x => x.id === 'terablast' && R.tera && m.tera ? m.tera : m.abil === 'normalize' ? 'Normal' : m.abil === 'liquidvoice' && x.flags.sound ? 'Water' : x.type === 'Normal' && PELLI[m.abil] || x.type;
  const resiste = st.hp * (st.def + st.spd) / 2, robusto = resiste > 66000, fragile = resiste < 50000, scambio = ha('trick', 'switcheroo');
  const bacche = (ha('belch', 'stuffcheeks', 'teatime', 'recycle') ? 3 : 0) + (ab('harvest', 'cudchew', 'ripen', 'cheekpouch', 'unburden') ? 2 : 0);

  // recupero e protezione, vanno bene a tutti
  const avanzi = 5 + (stato > 1 ? 1 : 0) + (robusto ? 1.5 : 0);
  da('Leftovers', avanzi);
  if (sp.types.includes('Poison') && !(R.tera && m.tera !== 'Poison')) da('Black Sludge', avanzi + .5);
  da('Sitrus Berry', 4.5 + bacche + (ha('substitute', 'bellydrum', 'filletaway') ? 1 : 0));
  if (!ab('comatose', 'purifyingsalt')) da('Lum Berry', 4 + bacche + (ha('rest') ? 3 : ha('outrage', 'petaldance', 'thrash', 'ragingfury') ? 2 : 0));
  const roccia = debole('Rock');
  if (!ab('magicguard')) da('Heavy-Duty Boots', roccia >= 4 ? 7 : roccia >= 2 ? 5.5 : ab('regenerator') || conta(x => x.selfSwitch) ? 4 : 0);
  if (debole('Ground') >= 2 && !ab('levitate')) da('Air Balloon', debole('Ground') >= 4 ? 6.5 : 4.5);
  let doppie = 0;
  for (const t in BACCHE) { const d = debole(t); if (d >= 4) da(BACCHE[t], 6 + bacche / 2); else if (d >= 2 && doppie++ < 2) da(BACCHE[t], 3.3 + bacche / 2); }
  if (sp.nfe) da('Eviolite', 9);
  if (fragile && !ab('sturdy')) da('Focus Sash', 6);
  else if (ha('stealthrock', 'spikes', 'toxicspikes', 'stickyweb') && !ab('sturdy')) da('Focus Sash', 4.5);
  if (robusto) {
    if (st.def >= 220) da('Rocky Helmet', 4.5 + (ab('roughskin', 'ironbarbs') ? 1 : 0));
    da('Eject Button', 3 + (ab('regenerator', 'intimidate') ? 2 : 0)); da('Red Card', 3); da('Bright Powder', 3);
    if (!ab('shielddust')) da('Covert Cloak', 3.2);
    if (att.length > 1 && Object.keys(BACCHE).filter(t => debole(t) >= 2).length > 1) da('Weakness Policy', 5);
  }
  if (stato > 1) da('Mental Herb', 3.2);

  // attacco
  if (att.length > 1) da('Life Orb', (att.length > 2 ? 6.5 : 5) + (ab('sheerforce', 'magicguard') ? 1.5 : 0));
  if (att.length === 4 || att.length === 3 && scambio) {
    da('Choice Band', fis > 2 ? 7 : 0); da('Choice Specs', spec > 2 ? 7 : 0);
    if (!ab('speedboost')) da('Choice Scarf', st.spe >= 160 && st.spe <= 340 ? 6.5 : 0);
  }
  if (att.length === 4) da('Assault Vest', st.hp * st.spd > 60000 ? 6.5 : 4.5);
  if (fis > 1 && fis >= spec) da('Muscle Band', 3.5); if (spec > 1 && spec >= fis) da('Wise Glasses', 3.5);
  const tipi = new Set(att.filter(x => x.basePower > 1).map(tipo)); da('Expert Belt', tipi.size > 3 ? 5.5 : tipi.size > 2 ? 4.5 : 0);
  for (const t of tipi) { const n = att.filter(x => tipo(x) === t && x.basePower >= 50).length; if (n && STRUMENTI_TIPO[t]) da(STRUMENTI_TIPO[t], 3 + n + (sp.types.includes(t) ? .8 : 0)); }
  if (att.length > 2) { da('Shell Bell', 3); if (st.spe < 200) da('Quick Claw', 3.6); }
  if (fis > 2 && !ab('clearbody', 'whitesmoke', 'fullmetalbody', 'hypercutter', 'contrary', 'defiant', 'competitive', 'guarddog')) da('Clear Amulet', 3.5);
  if (att.filter(x => x.flags.contact).length > 2) da('Protective Pads', 3);
  const crit = conta(x => x.critRatio > 1 && !x.willCrit) + (ab('superluck', 'sniper') ? 2 : 0) + (ha('focusenergy') ? 2 : 0);
  if (crit && att.length > 1) { da('Scope Lens', 4 + crit / 2); da('Razor Claw', 3.9 + crit / 2); }
  if (ab('serenegrace', 'skilllink') && att.length > 1 || att.length > 2 && st.spe > 310) da('King\'s Rock', ab('skilllink') && conta(x => Array.isArray(x.multihit)) ? 6 : 3.5);
  if (att.length > 2) {
    const golosa = ab('gluttony') ? 2.5 : 0;
    if (fis > 2) da('Liechi Berry', 3 + golosa + bacche / 2); if (spec > 2) da('Petaya Berry', 3 + golosa + bacche / 2);
    if (st.spe > 180 && st.spe < 300) da('Salac Berry', 3 + golosa + bacche / 2);
  }

  // mosse e abilità che chiedono uno strumento preciso
  const imprecise = mv.filter(x => x.accuracy !== true && x.accuracy <= 90 && !x.ohko);
  if (imprecise.length && !ab('noguard')) { da('Wide Lens', 3 + imprecise.length * .7 + (imprecise.some(x => x.accuracy <= 75) ? 1 : 0)); if (st.spe < 170) da('Zoom Lens', 3.5); if (imprecise.some(x => x.accuracy <= 80)) da('Blunder Policy', 3.5); }
  if (mv.some(x => Array.isArray(x.multihit) && x.multihit[1] === 5 || x.multiaccuracy) && !ab('skilllink')) da('Loaded Dice', 7);
  if (mv.some(x => x.flags.charge)) da('Power Herb', ha('meteorbeam', 'electroshot') ? 8 : 6);
  const pugni = conta(x => x.flags.punch); if (pugni) da('Punching Glove', 3 + pugni + (ab('ironfist') ? 1 : 0));
  if (spec > 1 && mv.some(x => x.flags.sound)) da('Throat Spray', 5);
  if (mv.some(cala) && !ab('contrary')) { da('White Herb', 4.5 + (ab('unburden') ? 2 : 0)); if (att.some(cala)) da('Eject Pack', 3.8); }
  const assorbe = conta(x => x.drain) + (ha('leechseed', 'strengthsap', 'ingrain', 'aquaring') ? 1 : 0); if (assorbe) da('Big Root', 4 + assorbe);
  if (ha('reflect', 'lightscreen', 'auroraveil')) da('Light Clay', ha('auroraveil') || ha('reflect') && ha('lightscreen') ? 7 : 5.5);
  if (ha('rollout', 'iceball', 'outrage', 'petaldance', 'thrash', 'ragingfury', 'uproar', 'furycutter', 'echoedvoice')) da('Metronome', 4.5);
  if (mv.some(x => x.volatileStatus === 'partiallytrapped')) { da('Binding Band', 4.5); da('Grip Claw', 4); }
  if (ha('raindance') || ab('drizzle')) da('Damp Rock', 6);
  if (ha('sunnyday') || ab('drought', 'orichalcumpulse')) da('Heat Rock', 6);
  if (ha('sandstorm') || ab('sandstream', 'sandspit')) da('Smooth Rock', 6);
  if (ha('snowscape', 'chillyreception') || ab('snowwarning')) da('Icy Rock', 6);
  for (const [n, campo, abil, seme] of [['electricterrain', 0, ['electricsurge', 'hadronengine'], 'Electric Seed'], ['grassyterrain', 0, ['grassysurge', 'seedsower'], 'Grassy Seed'], ['mistyterrain', 0, ['mistysurge'], 'Misty Seed'], ['psychicterrain', 0, ['psychicsurge'], 'Psychic Seed']]) if (ha(n) || ab(...abil)) { da('Terrain Extender', 5.5); da(seme, ab(...abil) ? 5.5 : 4.5); }
  if (ha('trickroom')) { da('Room Service', 4.5); if (st.spe < 200) da('Iron Ball', 3.5); }
  if (ab('protosynthesis', 'quarkdrive')) da('Booster Energy', 9);
  // problemi di stato cercati apposta
  const protetto = ab('comatose', 'purifyingsalt', 'leafguard'), facciata = ha('facade') && fis;
  if (!sp.types.includes('Fire') && !protetto && !ab('waterveil', 'waterbubble', 'thermalexchange', 'poisonheal')) da('Flame Orb', ab('guts') && fis ? 8.5 : ab('flareboost') && spec ? 8 : facciata ? 6 : ab('marvelscale') || ab('quickfeet') && att.length ? 5 : ha('psychoshift', 'fling') || scambio ? 4.5 : 0);
  if (!sp.types.includes('Poison') && !sp.types.includes('Steel') && !protetto && !ab('immunity', 'pastelveil')) da('Toxic Orb', ab('poisonheal') ? 10 : ab('toxicboost') && fis ? 8.5 : ab('guts') && fis ? 6 : facciata ? 5.5 : ab('marvelscale') || ab('quickfeet') && att.length ? 4.5 : ha('psychoshift', 'fling') || scambio ? 4.5 : 0);
  // strumenti nati per quella specie (maschere di Ogerpon, Cuorugiada…)
  for (const it of Dex.items.all()) if (it.itemUser?.includes(sp.name) && !it.isNonstandard) da(it.name, 8.5);
  return Object.entries(voti).sort((a, b) => b[1] - a[1]);
}
