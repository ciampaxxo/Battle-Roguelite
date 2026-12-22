// Ponte di riserva per le partite online: quando le reti bloccano il collegamento diretto (WebRTC) i messaggi passano da un server pubblico MQTT.
// Chiave e canale sono casuali, nuovi a ogni collegamento, e viaggiano con la richiesta di incontro su PeerJS: il server del ponte vede solo dati cifrati (AES-GCM).
const SERVER = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const server = () => JSON.parse(localStorage.getItem('draft-ponti') || 'null') || SERVER;      // draft-ponti: altri server, usato nei test
const ATTESA = 5000;      // quanto si aspetta la strada diretta prima di aprire il ponte
const testo = new TextEncoder(), leggi = new TextDecoder();
const esa = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const daEsa = s => new Uint8Array(s.match(/../g).map(x => parseInt(x, 16)));
let servito = false;      // l'ultima volta è servito il ponte: rientrando si apre subito
// l'addio è affidato al server, che lo consegna all'altro quando la linea cade (pagina chiusa, telefono in pausa)
/** I dati del ponte da mandare con la richiesta di incontro. */
export const nuovoPonte = () => ({ ponte: { id: esa(16), chiave: esa(32), subito: servito } });
const valido = p => p && /^[0-9a-f]{32}$/.test(p.id) && /^[0-9a-f]{64}$/.test(p.chiave);

// ---------- il minimo di MQTT 3.1.1: collegarsi, ascoltare un canale, pubblicare
const unisci = (...v) => { const r = new Uint8Array(v.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of v) { r.set(x, i); i += x.length; } return r; };
const stringa = s => { const b = testo.encode(s); return unisci([b.length >> 8, b.length & 255], b); };
function pacchetto(tipo, ...parti) {
  const corpo = unisci(...parti), l = []; let n = corpo.length;
  do { l.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n);
  return unisci([tipo], l, corpo);
}
function mqtt(url, ascolta, addio, { pronto, arriva, chiuso }) {
  let ws, resto = new Uint8Array(0), batte, finito = false;
  const fine = () => { if (finito) return; finito = true; clearInterval(batte); try { ws?.close(); } catch { /* già chiuso */ } chiuso(); };
  try { ws = new WebSocket(url, 'mqtt'); } catch { setTimeout(fine); return { pubblica() {}, chiudi: fine }; }
  ws.binaryType = 'arraybuffer';
  const manda = b => { if (ws.readyState === 1) ws.send(b); };
  ws.onopen = () => { manda(pacchetto(0x10, stringa('MQTT'), [4, 6, 0, 60], stringa('br' + esa(10)), stringa(addio.canale), [addio.dati.length >> 8, addio.dati.length & 255], addio.dati)); batte = setInterval(() => manda(pacchetto(0xC0)), 25000); };
  ws.onclose = ws.onerror = fine;
  ws.onmessage = e => {
    if (finito) return;
    resto = unisci(resto, new Uint8Array(e.data));
    for (;;) {
      let n = 0, i = 1, m = 1, b;
      do { if (i >= resto.length) return; if (i > 4) return fine(); b = resto[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
      if (resto.length < i + n) return;
      const tipo = resto[0] >> 4, c = resto.slice(i, i + n); resto = resto.slice(i + n);
      if (tipo === 2) { if (c[1]) return fine(); manda(pacchetto(0x82, [0, 1], stringa(ascolta), [0])); }
      else if (tipo === 9) { if (c[2] === 128) return fine(); pronto(); }
      else if (tipo === 3) arriva(c.slice(2 + (c[0] << 8 | c[1])));
    }
  };
  return { pubblica: (canale, dati) => manda(pacchetto(0x30, stringa(canale), dati)), chiudi: fine };
}

/** Prova i server del ponte: a ognuno manda un messaggio a sé stessi. Restituisce quanti lo riportano indietro, e quanti sono. */
export const provaPonte = () => Promise.all(server().map(url => new Promise(ok => {
  const canale = 'battle-roguelite/prova' + esa(16), dati = testo.encode('prova'); let l; const fine = x => { clearTimeout(t); ok(x); l?.chiudi(); };
  const t = setTimeout(() => fine(false), 8000);
  l = mqtt(url, canale, { canale: canale + '/fine', dati }, { pronto: () => l.pubblica(canale, dati), arriva: () => fine(true), chiuso: () => fine(false) });
}))).then(r => [r.filter(Boolean).length, r.length]);

const vivi = new Set();
addEventListener('pagehide', () => vivi.forEach(f => f()));
/**
 * Unisce le due strade in un collegamento solo, con la stessa forma di quelli di PeerJS (open, on, send, close). Sceglie chi entra: la prima che si apre.
 * guida: true per chi entra. avviso(): si sta aprendo il ponte.
 */
export function strade(conn, dati, guida, avviso = () => {}) {
  const ascolti = { open: [], data: [], close: [], error: [] }, linee = new Set();
  let via = null, chiuso = false, direttaMorta = false, chiave, timer, saluti, inviati = 0, ricevuti = 0, coda = Promise.resolve(), avviato = false;
  const [mio, suo] = guida ? ['o', 'c'] : ['c', 'o'];
  const emetti = (t, x) => ascolti[t].forEach(f => f(x));
  const c = {
    open: false,
    on: (t, f) => { ascolti[t].push(f); },
    send: s => { if (via === conn) conn.send(s); else if (via) cifra(via, 'D' + ++inviati + ':' + s); else if (conn.open) conn.send(s); },
    close: () => { if (chiuso) return; if (via && via !== conn) cifra(via, 'X'); smonta(); },
  };
  function smonta() { chiuso = true; c.open = false; clearTimeout(timer); clearInterval(saluti); vivi.delete(caduto); conn.close(); setTimeout(() => linee.forEach(l => l.chiudi()), 250); }
  const caduto = () => { if (!chiuso) { smonta(); emetti('close'); } };
  const senzaStrade = () => { if (!via && direttaMorta && avviato && !linee.size) caduto(); };
  function apri(strada) {
    if (chiuso || via) return;
    via = strada; c.open = true; clearTimeout(timer); clearInterval(saluti); servito = strada !== conn;
    if (strada === conn) linee.forEach(l => l.chiudi()); else { linee.forEach(l => { if (l !== strada) l.chiudi(); }); conn.close(); }
    emetti('open');
  }
  // ----- strada diretta
  conn.on('open', () => { if (chiuso || via) return; if (guida) apri(conn); });
  conn.on('data', d => {
    if (chiuso || via && via !== conn) return;
    if (!conn.open) { conn._open = true; conn.emit('open'); }      // se arrivano dati il canale è aperto, anche se il browser non l'ha ancora detto
    apri(conn); emetti('data', d);
  });
  const giu = () => { direttaMorta = true; if (chiuso) return; if (via === conn) caduto(); else if (!via) { if (dati) ponte(); else caduto(); senzaStrade(); } };
  conn.on('close', giu); conn.on('error', giu);
  // ----- ponte
  const canale = `battle-roguelite/${dati?.id}/`;
  const chiudi = async s => { const iv = crypto.getRandomValues(new Uint8Array(12)); return unisci(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: testo.encode(mio) }, chiave, testo.encode(s)))); };
  const cifra = (l, s) => { coda = coda.then(async () => l.pubblica(l.canale, await chiudi(s))).catch(() => {}); };
  async function ponte() {
    if (avviato || chiuso || via || !dati) return;
    avviato = true; clearTimeout(timer); avviso();
    let addio;
    try { chiave = await crypto.subtle.importKey('raw', daEsa(dati.chiave), 'AES-GCM', false, ['encrypt', 'decrypt']); addio = await chiudi('X'); } catch { return senzaStrade(); }
    if (chiuso || via) return;
    for (const [i, url] of server().entries()) {      // ogni server ha i suoi canali
      const c = canale + i + suo;
      let pronta = false, arrivi = Promise.resolve();
      const l = mqtt(url, canale + i + mio, { canale: c, dati: addio }, {
        pronto: () => { pronta = true; if (guida && !via) cifra(l, 'H'); },
        arriva: b => { arrivi = arrivi.then(async () => { const s = leggi.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: testo.encode(suo) }, chiave, b.slice(12))); riceve(l, s); }).catch(e => { if (e?.name !== 'OperationError') console.warn('ponte:', e); }); },
        chiuso: () => { linee.delete(l); if (via === l) caduto(); else senzaStrade(); },
      });
      l.canale = c; l.saluta = () => pronta && cifra(l, 'H'); linee.add(l);
    }
    if (guida) saluti = setInterval(() => linee.forEach(l => l.saluta()), 800);
  }
  function riceve(l, s) {
    if (chiuso || via && via !== l) return;
    if (s === 'H') { if (!guida && !via) cifra(l, 'S'); return; }
    if (s === 'S') { if (guida) apri(l); return; }
    if (s === 'X') { if (via === l) caduto(); return; }
    const i = s.indexOf(':'), n = +s.slice(1, i);
    if (n <= ricevuti) return;
    if (n !== ricevuti + 1) return caduto();      // un messaggio perso per strada: ci si ricollega e il copione rimette in pari
    ricevuti = n; apri(l); emetti('data', s.slice(i + 1));
  }
  if (!valido(dati)) dati = null;
  vivi.add(caduto);
  /** L'altro ha risposto: da adesso si conta il tempo concesso alla strada diretta. */
  c.trovato = () => { if (dati && !avviato && !via && !chiuso) { clearTimeout(timer); timer = setTimeout(ponte, dati.subito ? 0 : ATTESA); } };
  return c;
}
