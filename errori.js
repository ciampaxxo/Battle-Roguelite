// Quando qualcosa si blocca: una barra con i dettagli da copiare e mandare a chi sviluppa il gioco. index.html raccoglie gli errori fin dal primo momento in window.guasti.
const INNOCUI = /ResizeObserver|AbortError|NotAllowedError|^Script error\.?$|(chrome|moz|safari(-web)?)-extension:/;
const guasti = window.guasti ||= [], VERSIONE = document.querySelector('meta[name=versione]').content;
const barra = () => document.querySelector('#guasto'), leggi = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
let zitti = new Set();      // già visti e chiusi in questa visita

/** I nomi dei giocatori non escono mai: si tolgono da tutto il testo. */
function senzaNomi(t) {
  const nomi = [leggi('draft-meta')?.nome, ...(leggi('draft-ospito')?.nomi || []), leggi('draft-ospite')?.nome, leggi('draft-ospite')?.altro, ...(leggi('draft-storico') || []).map(x => x.altro)].filter(x => typeof x === 'string' && x.length > 1);
  return nomi.reduce((s, n) => s.split(n).join('(nome)'), t);
}
/** Tutto ciò che serve per capire un problema, in testo semplice. */
export function dettagli() {
  const s = leggi('scalata2-run'), g = leggi('scalata2-giorno'), d = leggi('draft-ospito') || leggi('draft2-partita'), testo = q => [...document.querySelectorAll(q)].map(e => e.textContent.trim()).filter(Boolean).join(' / ').slice(0, 200);
  const scalata = (n, r) => r && `${n}: mappa ${r.mappa}, tappa ${r.strato}, ${r.diff || 'normale'}, squadra ${(r.squadra || []).map(m => `${m.set?.species} Lv ${m.set?.level}`).join(', ')}${r.reliquie?.length ? `, reliquie ${r.reliquie.join(', ')}` : ''}${r.coda?.length ? `, in coda ${r.coda.map(c => c.t).join(', ')}` : ''}`;
  const righe = [`Battle Roguelite v${VERSIONE}`, `Quando: ${new Date().toISOString()}`, `Browser: ${navigator.userAgent}`, `Schermo: ${innerWidth}×${innerHeight}, ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'app installata' : 'browser'}, ${navigator.onLine ? 'in linea' : 'senza connessione'}`,
    `Schermata: ${testo('.testa h1, .testa .tit p, .sfida .chi') || 'nessuna'}${document.querySelector('#rete')?.hidden === false ? ` (avviso: ${testo('#rete span')})` : ''}`,
    scalata('Scalata', s), scalata('Sfida del giorno', g), d && `Draft: ${d.coop ? 'cooperativa' : d.modo}, scelte ${d.k ?? '-'}, regole ${Object.keys(d.regole || {}).filter(k => d.regole[k]).join(', ') || 'nessuna'}, ${d.lotta ? `lotta con ${d.lotta.scelte?.length || 0} scelte fatte` : 'nessuna lotta aperta'}`,
    '', guasti.length ? 'Errori:' : 'Nessun errore registrato.', ...guasti.slice(-5).map(x => `[${x.quando}] ${x.testo}`), ...(window.diario?.length ? ['', 'Ultime righe di lotta:', ...window.diario] : [])];
  return senzaNomi(righe.filter(x => x || x === '').join('\n')).slice(0, 12000);
}
/** Copia i dettagli; risolve con false se il browser non lo permette e li ha mostrati da copiare a mano. */
export async function copiaDettagli() {
  const t = dettagli();
  try { await navigator.clipboard.writeText(t); return true; } catch { prompt('Copia i dettagli:', t); return false; }
}
function mostra() {
  const e = barra(), nuovo = guasti.findLast(x => !INNOCUI.test(x.testo) && !zitti.has(x.testo)); if (!e || !nuovo) return;
  e.innerHTML = '<span><b>Qualcosa si è bloccato</b><small>I progressi sono salvati. Copia i dettagli e mandali a chi sviluppa il gioco: non contengono nomi.</small></span><button class="pri" data-g="copia">Copia i dettagli</button><button data-g="ricarica">Ricarica</button><button data-g="chiudi" aria-label="Chiudi">Chiudi</button>';
  e.hidden = false;
  e.querySelector('[data-g=copia]').addEventListener('click', async b => { const x = b.currentTarget; if (await copiaDettagli()) x.textContent = 'Copiati'; });
  e.querySelector('[data-g=ricarica]').addEventListener('click', () => location.reload());
  e.querySelector('[data-g=chiudi]').addEventListener('click', () => { guasti.forEach(x => zitti.add(x.testo)); e.hidden = true; });
}
/** Segnala un errore che il gioco ha intercettato da solo. */
export function segnala(e) { console.error(e); window.annota(e); }
addEventListener('guasto', mostra); mostra();
