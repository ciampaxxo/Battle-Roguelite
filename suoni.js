// Versi dei Pokémon e musica di lotta di Pokémon Showdown. I versi li chiede la scena animata, la musica parte con la lotta.
// Si usa Web Audio: la musica si ripete senza stacchi e il volume si regola anche su iPhone.
const CHIAVE = 'suoni';
export const suoni = Object.assign({ attivi: true, musica: .4, versi: .5 }, JSON.parse(localStorage.getItem(CHIAVE) || '{}'));
// brano: secondi di inizio e fine della parte che si ripete (gli stessi punti usati da Showdown)
const BRANI = {
  'dpp-trainer': [13.44, 96.959], 'hgss-johto-trainer': [23.731, 125.086], 'bw-trainer': [14.629, 110.109], 'xy-trainer': [7.802, 82.469], 'oras-trainer': [13.579, 91.548], 'sm-trainer': [8.323, 89.23],
  'dpp-rival': [13.888, 66.352], 'bw2-rival': [7.152, 68.708], 'oras-rival': [14.303, 69.149], 'sm-rival': [11.389, 62.158],
  'bw2-kanto-gym-leader': [14.626, 58.986], 'spl-elite4': [3.962, 152.509], 'bw-subway-trainer': [15.503, 110.984],
};
export const TEMI = {
  allenatore: ['dpp-trainer', 'hgss-johto-trainer', 'bw-trainer', 'xy-trainer', 'oras-trainer', 'sm-trainer'], rivale: ['dpp-rival', 'bw2-rival', 'oras-rival', 'sm-rival'],
  palestra: ['bw2-kanto-gym-leader'], superquattro: ['spl-elite4'], campione: ['bw-subway-trainer'],
};
let ctx = null, vMusica, vVersi, inCorso = null, giro = 0;
const curva = v => Math.max(0, Math.min(1, v)) ** 2;      // l'orecchio sente così: a metà cursore, metà volume
function pronto() {
  if (ctx) return true;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* solo su iPhone: non interrompe la musica di altre app */ }
  ctx = new C(); vMusica = ctx.createGain(); vVersi = ctx.createGain(); vMusica.connect(ctx.destination); vVersi.connect(ctx.destination); volumi();
  return true;
}
const volumi = () => { if (ctx) { vMusica.gain.value = curva(suoni.musica); vVersi.gain.value = curva(suoni.versi); } };
const sveglia = () => { if (suoni.attivi && !document.hidden && pronto() && ctx.state !== 'running') ctx.resume().catch(() => {}); };
// i browser permettono l'audio solo dopo un tocco; con la pagina nascosta tace
for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, sveglia, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend().catch(() => {}); else sveglia(); });
const carica = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return ctx.decodeAudioData(await r.arrayBuffer()); };

const versi = new Map();
/** Il verso di un Pokémon. url: audio/cries/nome.mp3. Le forme senza un verso loro usano quello della specie. */
export async function verso(url) {
  if (!suoni.attivi || !suoni.versi || document.hidden || !pronto()) return;
  const quando = Date.now(); url = url.replace('ursaluna-bloodmoon', 'ursaluna');
  if (!versi.has(url)) { if (versi.size > 40) versi.delete(versi.keys().next().value); versi.set(url, carica(url).catch(() => { versi.delete(url); })); }
  const b = await versi.get(url); if (!b || Date.now() - quando > 1200 || !suoni.attivi) return;      // arrivato troppo tardi: il Pokémon è già in campo da un po'
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(vVersi); s.start();
}
/** Musica di una lotta. tema: una voce di TEMI. */
export function musica(tema) {
  zitto(); if (!TEMI[tema]) return;
  const l = TEMI[tema]; inCorso = { nome: l[Math.floor(Math.random() * l.length)] }; suona();
}
async function suona() {
  const io = inCorso, k = ++giro; if (!io || io.s || !suoni.attivi || !suoni.musica || !pronto()) return;
  let b; try { b = await carica(`audio/${io.nome}.mp3`); } catch { return; }      // senza connessione, se non è mai stata sentita, si gioca in silenzio
  if (io !== inCorso || k !== giro || !suoni.attivi || !suoni.musica) return;
  const s = io.s = ctx.createBufferSource(); io.g = ctx.createGain(); s.buffer = b; s.loop = true; [s.loopStart, s.loopEnd] = BRANI[io.nome]; s.connect(io.g).connect(vMusica); s.start();
}
const ferma = x => { if (!x?.s) return; const t = ctx.currentTime; x.g.gain.setValueAtTime(1, t); x.g.gain.linearRampToValueAtTime(0, t + .6); x.s.stop(t + .7); x.s = null; };
export function zitto() { giro++; ferma(inCorso); inCorso = null; }
/** Cambia una regolazione: la musica della lotta in corso si adegua subito. */
export function regola(x) {
  Object.assign(suoni, x); localStorage.setItem(CHIAVE, JSON.stringify(suoni)); volumi();
  if (!suoni.attivi || !suoni.musica) { giro++; ferma(inCorso); } else { sveglia(); suona(); }
}
export const stato = () => ({ ctx: ctx?.state, brano: inCorso?.nome, suona: !!inCorso?.s });      // per le prove
