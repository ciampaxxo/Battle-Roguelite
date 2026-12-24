// App installabile, aggiornamenti e pagina Impostazioni.
import { provaPonte } from './ponte.js';
import { suoni, regola, verso } from './suoni.js';
import { esportaProgressi, leggiProgressi, applicaProgressi, riassunto } from './salvataggio.js';
import { sezioneCopertina, ascoltaCopertina } from './copertina.js';
import { copiaDettagli } from './errori.js';
import { mostraNovita } from './novita.js';
import { $, app, esc, toast, testataCon, CHIAVE_RAPIDA } from './comune.js';

const META = document.querySelector('meta[name=versione]');
export const VERSIONE = META.content;
const GRAFICA = 'battle-roguelite-grafica-1';      // la stessa di sw.js
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const aperta = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;      // stiamo già usando l'app installata
let uscita = '';      // versione più nuova già pubblicata mentre il gioco era aperto

// ---------- installazione ----------
/** Il browser dice se il gioco si può installare: l'evento arriva presto, lo tiene da parte index.html. */
async function installa() {
  const invito = window.invitoApp; if (!invito) return impostazioni();
  invito.prompt(); const { outcome } = await invito.userChoice; window.invitoApp = null;
  if (outcome === 'accepted') toast('Installazione avviata: tra poco trovi Roguelite tra le tue app'); ridisegna();
}
const INVITO = 'Si apre a schermo intero, come le altre app, e funziona anche senza connessione.';
/** Striscia della pagina iniziale: una nuova versione da caricare, una copia dei progressi da rifare, altrimenti l'invito a installare. */
export const strisciaApp = () => uscita ? striscia(`È uscita la versione ${esc(uscita)}`, 'Stai ancora usando la ' + VERSIONE, 'aggiorna', 'Aggiorna')
  : daCopiare() ? striscia('Salva una copia dei progressi', 'Stanno solo in questo browser: se ne cancelli i dati vanno persi. Bastano pochi secondi.', 'copia-ora', 'Salva il file', '<button id="copia-poi">Più tardi</button>')
  : aperta() || !window.invitoApp && !IOS ? '' : striscia('Installa l\'app', INVITO, 'installa', IOS ? 'Come si fa' : 'Installa');
const striscia = (titolo, testo, id, pulsante, altro = '') => `<div class="ripresa app"><img src="icon-192.png" alt="" width="48" height="48"><span class="chi"><b>${titolo}</b><small>${testo}</small></span><button class="pri" id="${id}">${pulsante}</button>${altro}</div>`;
export function ascoltaApp() {
  $('#installa')?.addEventListener('click', installa); $('#aggiorna')?.addEventListener('click', () => location.reload());
  $('#copia-ora')?.addEventListener('click', async () => { await salvaCopia(); ridisegna(); }); $('#copia-poi')?.addEventListener('click', () => { localStorage.setItem(COPIA, JSON.stringify({ ...leggiCopia(), rinvio: Date.now() + 7 * GIORNO })); ridisegna(); });
}
function ridisegna() { if ($('#m-rogue')) dispatchEvent(new Event('modalita')); else if ($('#imp')) impostazioni(); }
addEventListener('installabile', ridisegna);
addEventListener('appinstalled', () => { window.invitoApp = null; ridisegna(); });

// ---------- copia dei progressi ----------
const COPIA = 'copia', GIORNO = 864e5;      // { fatta, rinvio }: resta su questo dispositivo, non si sposta con i progressi
const leggiCopia = () => JSON.parse(localStorage.getItem(COPIA) || '{}');
const segnaCopia = () => localStorage.setItem(COPIA, JSON.stringify({ fatta: Date.now() }));
/** Si ricorda la copia solo a chi ha qualcosa da perdere, ogni due settimane. */
function daCopiare() {
  const m = JSON.parse(localStorage.getItem('scalata-meta') || '{}'), c = leggiCopia();
  return (Object.values(m.dex || {}).filter(x => x === 2).length >= 10 || (m.compagni || []).length >= 3) && Date.now() - (c.fatta || 0) > 14 * GIORNO && Date.now() > (c.rinvio || 0);
}
async function salvaCopia() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await esportaProgressi()], { type: 'text/plain' })); a.download = `roguelite-progressi-${new Date().toISOString().slice(0, 10)}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  segnaCopia(); toast('Copia salvata: la ricarichi da Impostazioni, Sposta i progressi');
}
const ultimaCopia = () => { const { fatta } = leggiCopia(); return fatta ? `Ultima copia: ${new Date(fatta).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Non hai ancora fatto una copia da questo dispositivo.'; };

// ---------- aggiornamenti ----------
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {      // su localhost no: durante lo sviluppo i file cambiano di continuo
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.versione) nuova(e.data.versione); });
  // chi arriva da un invito si collega prima, e solo dopo si salvano i file per giocare senza connessione
  new Promise(f => setTimeout(f, location.search.includes('stanza=') ? 30000 : 0)).then(() => navigator.serviceWorker.register('sw.js')).then(reg => {
    let ultima = Date.now();      // l'app può restare aperta per giorni: tornandoci si guarda se è uscito qualcosa
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultima > 18e5) { ultima = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
}
const numero = v => { const [a, b] = v.split('.').map(Number); return a * 1e4 + b; };
function nuova(v) {
  if (numero(v) <= numero(uscita || VERSIONE)) return;
  uscita = v; ridisegna(); if (!$('#m-rogue') && !$('#imp')) toast(`È uscita la versione ${v}: la carichi dalla pagina iniziale`);
}
async function controlla() {
  try {
    const v = /name="versione" content="([^"]*)"/.exec(await (await fetch('./?diretto', { cache: 'no-store' })).text())?.[1];
    if (v && numero(v) > numero(VERSIONE)) nuova(v); else toast('Hai già l\'ultima versione');
  } catch { toast('Sei senza connessione: riprova più tardi'); }
}

// ---------- sprite per giocare senza connessione ----------
let scarico = null;      // { fatti } mentre si scaricano: si va avanti anche cambiando pagina
const daAvere = async () => { const { byte, file } = await (await fetch('engine/grafica.json')).json(); return { byte, tutti: Object.entries(file).flatMap(([d, l]) => l.map(x => `${d}/${x}`)) }; };
async function mancanti() {
  const { byte, tutti } = await daAvere(), base = new URL('./', location).href, ho = new Set((await (await caches.open(GRAFICA)).keys()).map(r => r.url.slice(base.length)));
  return { byte, tutti, no: tutti.filter(f => !ho.has(f)) };
}
async function scarica() {
  const io = scarico = { fatti: 0, stop: false }; navigator.storage?.persist?.().catch(() => {});      // chiede al browser di non cancellarli da solo
  let errore = '';
  try {
    const { tutti, no } = await mancanti(), c = await caches.open(GRAFICA); io.totale = tutti.length; io.fatti = tutti.length - no.length; mostraSprite();
    const uno = async f => { for (let k = 0; ; k++) try { const r = await fetch(f + '?diretto'); if (!r.ok) throw new Error(r.status); return await c.put(f, r); } catch (e) { if (k === 3 || e.name === 'QuotaExceededError') throw e; await new Promise(s => setTimeout(s, 800 * 2 ** k)); } };
    await Promise.all(Array.from({ length: 8 }, async () => { for (let f; !io.stop && (f = no.shift());) { try { await uno(f); } catch (e) { io.stop = true; throw e; } io.fatti++; mostraSprite(); } }));
  } catch (e) { errore = e.name === 'QuotaExceededError' ? 'Non c\'è abbastanza spazio sul dispositivo.' : 'La connessione si è interrotta. Quelli già scaricati restano: puoi riprendere da qui.'; }
  if (scarico === io) scarico = null; mostraSprite(errore);
}
let ultimaMostra = 0;
async function mostraSprite(errore = '') {
  const e = $('#sprite'); if (!e) return;
  if (scarico && $('#sprite .barra')) { $('#sprite .barra i').style.width = scarico.fatti / scarico.totale * 100 + '%'; $('#quanti').textContent = `Scaricati ${scarico.fatti} di ${scarico.totale}`; return; }
  if (scarico) {
    e.innerHTML = `<p id="quanti" role="status">Scaricati ${scarico.fatti} di ${scarico.totale || '…'}</p><span class="barra"><i style="width:${scarico.fatti / (scarico.totale || 1) * 100}%"></i></span><p class="mu">Puoi continuare a giocare: lo scaricamento va avanti finché il gioco resta aperto.</p><div class="riga"><button id="ferma">Interrompi</button></div>`;
    return $('#ferma').addEventListener('click', () => { scarico.stop = true; });
  }
  const giro = ++ultimaMostra, { byte, tutti, no } = await mancanti().catch(() => ({ tutti: [], no: [] })); if (giro !== ultimaMostra || !$('#sprite')) return;
  const mega = Math.round(byte / 1e6 * no.length / tutti.length), ho = tutti.length - no.length;
  e.innerHTML = !tutti.length ? '<p class="mu">Ora non riesco a controllare che cosa è già scaricato.</p>' : `${errore ? `<p class="errore" role="alert">${errore}</p>` : ''}<p>${no.length ? `Sprite e suoni si salvano man mano che li incontri: ne hai ${ho} su ${tutti.length}. Senza connessione, al posto degli altri sprite vedi un Sostituto e gli altri suoni tacciono.` : `Hai tutti gli sprite e i suoni: puoi giocare ovunque.`}</p>
    <div class="riga">${no.length ? `<button class="pri" id="scarica">Scarica ${ho > 20 ? 'gli altri' : 'sprite e suoni'} (${mega} MB)</button>` : ''}${ho > 20 ? '<button class="lieve" id="svuota">Libera spazio</button>' : ''}</div>`;
  $('#scarica')?.addEventListener('click', scarica);
  $('#svuota')?.addEventListener('click', async () => { if (!confirm('Cancellare sprite e suoni scaricati da questo dispositivo? I progressi restano, e con la connessione tornano da soli.')) return; await caches.delete(GRAFICA); mostraSprite(); });
}

// ---------- impostazioni ----------
export function impostazioni() {
  const rapida = localStorage.getItem(CHIAVE_RAPIDA) === '1';
  const guida = aperta() ? '<p>Stai usando l\'app installata.</p>'
    : window.invitoApp ? `<p>${INVITO}</p><div class="riga"><button class="pri" id="installa">Installa</button></div>`
    : IOS ? `<p>${INVITO}</p><ol><li>Apri questa pagina con Safari.</li><li>Tocca <b>Condividi</b>, il quadrato con la freccia in su. Se non c\'è, è nel menu con i tre puntini.</li><li>Scegli <b>Aggiungi alla schermata Home</b>.</li></ol><p class="mu">Su iPhone e iPad l'app installata tiene i progressi separati da Safari: per portarli con te usa "Sposta i progressi" qui sotto.</p>`
    : `<p>${INVITO}</p><p>Apri il menu del browser (Chrome o Edge) e scegli <b>Installa</b> o <b>Aggiungi a schermata Home</b>. Con Safari su Mac: <b>Condividi</b>, poi <b>Aggiungi al Dock</b>.</p><p class="mu">Se l'hai già installata, la trovi tra le tue app.</p>`;
  app.innerHTML = `${testataCon('skypillar', 'Impostazioni', '', '<button id="modi" class="ind">Modalità</button>')}
    <div class="imp" id="imp">
      <section><h2>App</h2>${guida}</section>
      <section><h2>Giocare senza connessione</h2><div id="sprite"><p class="mu">Controllo che cosa è già scaricato…</p></div><p class="mu">Solo le partite online hanno sempre bisogno della connessione.</p></section>
      <section><h2>Suoni</h2><label class="opzione"><span><b>Suoni attivi</b><small>Musica e versi si sentono durante le lotte.</small></span><input type="checkbox" role="switch" id="attivi" ${suoni.attivi ? 'checked' : ''}></label>
        <label class="volume">Musica<input type="range" id="v-musica" min="0" max="100" value="${Math.round(suoni.musica * 100)}"></label><label class="volume">Versi dei Pokémon<input type="range" id="v-versi" min="0" max="100" value="${Math.round(suoni.versi * 100)}"></label></section>
      <section><h2>Sposta i progressi</h2><p>Qui hai ${riassunto()}.</p><p class="mu">Copia il codice su questo dispositivo e incollalo sull'altro, per esempio da Safari all'app installata. Il file va bene anche come copia di sicurezza: tienilo da parte. <span id="p-ultima">${ultimaCopia()}</span></p>
        <div class="riga"><button class="pri" id="p-copia">Copia il codice</button><button id="p-file">Salva in un file</button></div>
        <details><summary>Ho un codice o un file da un altro dispositivo</summary><textarea id="p-testo" rows="3" placeholder="Incolla qui il codice" aria-label="Codice dei progressi" autocomplete="off" spellcheck="false"></textarea><p class="errore" id="p-errore" role="alert" hidden></p><div class="riga"><button class="pri" id="p-carica">Carica il codice</button><label class="bottone">Apri un file<input type="file" id="p-apri" accept=".txt,text/plain" hidden></label></div></details></section>
      ${sezioneCopertina()}
      <section><h2 id="anim">Animazioni di lotta</h2><div class="schede" role="group" aria-labelledby="anim"><button data-rap="0" aria-pressed="${!rapida}">Normali</button><button data-rap="1" aria-pressed="${rapida}">Veloci</button></div></section>
      <section><h2>Partite online</h2><p>Se le vostre reti bloccano il collegamento diretto, la partita passa cifrata da un server pubblico.</p><p class="mu" id="esitoponte" role="status">Controlla che da qui sia raggiungibile.</p><div class="riga"><button id="provaponte">Prova il ponte</button></div></section>
      <section><h2>Segnala un problema</h2><p>Copia i dettagli e mandali a chi sviluppa il gioco: versione, dispositivo, punto della partita ed errori recenti. I nomi dei giocatori non ci sono.</p><div class="riga"><button id="dettagli">Copia i dettagli</button></div></section>
      <section><h2>Versione</h2><p>Battle Roguelite <b id="versione">v${VERSIONE}</b>, pubblicata il ${META.dataset.del}.</p><p class="mu">${uscita ? `È uscita la v${esc(uscita)}.` : 'Il gioco si aggiorna da solo quando lo apri con la connessione.'}</p><div class="riga">${uscita ? '<button class="pri" id="aggiorna">Aggiorna</button>' : '<button id="controlla">Cerca aggiornamenti</button>'}<button id="novita">Che cosa è cambiato</button></div></section>
    </div>`;
  $('#attivi').addEventListener('change', e => regola({ attivi: e.target.checked }));
  $('#v-musica').addEventListener('input', e => regola({ musica: e.target.value / 100 }));
  $('#v-versi').addEventListener('change', e => { regola({ versi: e.target.value / 100 }); verso('audio/cries/pikachu.mp3'); });      // si sente subito quanto è forte
  $('#p-copia').addEventListener('click', async () => { const c = await esportaProgressi(); try { await navigator.clipboard.writeText(c); toast('Codice copiato'); segnaCopia(); $('#p-ultima').textContent = ultimaCopia(); } catch { prompt('Copia il codice:', c); } });
  $('#p-file').addEventListener('click', async () => { await salvaCopia(); $('#p-ultima').textContent = ultimaCopia(); });
  const carica = async testo => {
    const e = $('#p-errore'); e.hidden = true;
    try { const x = await leggiProgressi(testo); if (!confirm(`Il codice del ${new Date(x.quando).toLocaleDateString('it-IT')} contiene: ${riassunto(x.d)}.\n\nPrende il posto di ciò che hai qui: ${riassunto()}. Continuo?`)) return; applicaProgressi(x); segnaCopia(); location.reload(); }
    catch (er) { e.textContent = er.message; e.hidden = false; }
  };
  $('#p-carica').addEventListener('click', () => carica($('#p-testo').value));
  $('#p-apri').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) carica(f.size < 5e6 ? await f.text() : ''); });
  $('#novita').addEventListener('click', () => mostraNovita(VERSIONE));
  $('#dettagli').addEventListener('click', async () => { if (await copiaDettagli()) toast('Dettagli copiati'); });
  $('#provaponte').addEventListener('click', async e => {
    const b = e.currentTarget, p = $('#esitoponte'); b.disabled = true; p.textContent = 'Provo i server…';
    const [si, tutti] = await provaPonte(); b.disabled = false;
    p.textContent = si ? `Funziona: rispondono ${si} server su ${tutti}.` : 'Da questa rete non risponde nessun server. Prova con un\'altra connessione.';
  });
  scrollTo(0, 0); ascoltaApp(); ascoltaCopertina();
  if ('caches' in window) mostraSprite(); else $('#sprite').innerHTML = '<p class="mu">Questo browser non può salvare sprite e suoni.</p>';
  $('#modi').addEventListener('click', () => dispatchEvent(new Event('modalita'))); $('#controlla')?.addEventListener('click', controlla);
  app.querySelectorAll('[data-rap]').forEach(b => b.addEventListener('click', () => { localStorage.setItem(CHIAVE_RAPIDA, b.dataset.rap); app.querySelectorAll('[data-rap]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
}
