// Collegamento diretto tra due browser (WebRTC). PeerJS serve solo a farli incontrare con il codice della stanza.
// Se le reti bloccano la strada diretta si passa dal ponte cifrato di ponte.js.
// Chi ospita conduce la partita e tiene la stanza aperta fino alla fine: se l'amico cade, o chiude la pagina, può rientrare con lo stesso codice.
import { nuovoPonte, strade } from './ponte.js';
export const VERSIONE = 5;      // cambia quando cambiano i messaggi: chi ha ancora la pagina vecchia non può giocare con chi ha la nuova
const PREFISSO = 'battle-roguelite-draft-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BATTITO = 3000, SILENZIO = 25000, SOSPETTO = 8000, RIPROVA = 3000, RISPOSTA = 7000, STRADA = 25000, VIA = 4000;      // millisecondi
export const nuovoCodice = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => LETTERE[x % 32]).join('');
let carica;
const libreria = () => carica ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine/peerjs.js'; s.onload = ok; s.onerror = () => { carica = null; no(new Error('Libreria di rete non caricata')); }; document.head.append(s); });
// server di PeerJS: STUN per trovare la strada diretta, TURN di riserva quando la rete la blocca (anche su TCP, per le reti che lasciano passare solo quello)
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478?transport=tcp'], username: 'peerjs', credential: 'peerjsp' }];
const opzioni = () => ({ config: { iceServers: ICE }, ...JSON.parse(localStorage.getItem('draft-peer') || '{}') });   // draft-peer: server alternativo, usato nei test
// chi chiude la pagina lo fa sapere subito; se poi il browser la riapre dalla memoria si ricarica, e si rientra da soli
const aperti = new Set();
addEventListener('pagehide', () => aperti.forEach(p => p.destroy()));
addEventListener('pageshow', e => { if (e.persisted && aperti.size) location.reload(); });
const nuovoPeer = id => { const p = id ? new window.Peer(id, opzioni()) : new window.Peer(opzioni()); aperti.add(p); sveglio(); return p; };
const butta = p => { if (p) { aperti.delete(p); p.destroy(); if (!aperti.size) { schermo?.release().catch(() => {}); schermo = null; } } };
// con lo schermo spento o un'altra app davanti il telefono mette in pausa la pagina: durante una partita online lo schermo resta acceso
let schermo = null;
async function sveglio() { if (!document.hidden && aperti.size && (!schermo || schermo.released)) try { schermo = await navigator.wakeLock?.request('screen'); } catch { /* batteria scarica: pazienza */ } }
document.addEventListener('visibilitychange', sveglio);
/** Avvisa quando si torna sulla pagina, con i millisecondi passati altrove. */
function alRitorno(f) {
  let da = 0; const g = () => { if (document.hidden) { da = Date.now(); return; } const via = da ? Date.now() - da : 0; da = 0; f(via); };
  document.addEventListener('visibilitychange', g); return () => document.removeEventListener('visibilitychange', g);
}

/** Un collegamento aperto: messaggi JSON in ordine e un battito, perché WebRTC può metterci molto ad accorgersi che l'altro è sparito. */
function tubo(conn, messaggio, caduto) {
  let vivo = true, visto = Date.now();
  const prima = [];      // messaggi pronti quando il canale non si è ancora dichiarato aperto
  const t = {
    muto: () => Date.now() - visto,
    invia: m => { if (!vivo) return; if (conn.open) conn.send(JSON.stringify(m)); else if (m.t !== 'battito') prima.push(m); },
    chiudi: () => { if (!vivo) return; vivo = false; clearInterval(b); setTimeout(() => conn.close(), 300); },      // il tempo di consegnare l'ultimo messaggio
  };
  const perso = () => { if (vivo) { t.chiudi(); caduto(); } };
  const b = setInterval(() => { t.invia({ t: 'battito' }); if (Date.now() - visto > (conn.open ? SILENZIO : 45000)) perso(); }, BATTITO);
  conn.on('open', () => { visto = Date.now(); prima.splice(0).forEach(t.invia); });
  conn.on('data', d => {
    visto = Date.now();
    let m; try { m = JSON.parse(d); } catch { return; }
    if (vivo && m && m.t !== 'battito') messaggio(m);
  });
  conn.on('close', perso); conn.on('error', perso);
  return t;
}

const SCENE = ['draft', 'capo', 'ritocco', 'lotta', 'fine', 'attesa'];      // messaggi che cambiano schermata: quelli prima non servono più a chi rientra
/**
 * La stanza di chi ospita. accogli(ciao): qualcuno è entrato o rientrato, restituisce i dati di benvenuto. caduta(): non c'è più.
 * stato(tipo): 'aperta', 'chiusa' (il servizio che fa incontrare i browser non risponde, si riprova da soli), 'bussa' (qualcuno si sta collegando),
 * reazione(n): una frase pronta mandata dall'altro durante la lotta.
 * 'bloccato' (si sono trovati, ma le reti non lasciano passare il collegamento diretto) o 'versione'.
 */
export async function apriStanza(codice, { chiave = '', accogli, caduta, stato, reazione }) {
  await libreria();
  let peer = null, ospite = null, copione = [], chiusa = false, n = 0, bussato = 0, stretta = false;
  const attese = new Map(), marca = nuovoCodice();
  const ricorda = m => {
    const ultimo = copione.at(-1);
    if (SCENE.includes(m.t)) copione = [m];
    else if (m.t === 'altro') copione = [...copione.filter(x => x.t !== 'altro'), m];
    else if (m.t === 'righe' && ultimo?.t === 'righe') copione[copione.length - 1] = { t: 'righe', righe: ultimo.righe.concat(m.righe) };
    else copione.push(m);
  };
  function entra(conn) {
    let dentro = false;
    if (!ospite) { bussato ||= Date.now(); stretta ||= Date.now() - bussato > 20000; stato(stretta ? 'bloccato' : 'bussa'); }      // bussa da un pezzo e non riesce a entrare
    conn.on('error', e => { stretta ||= !conn.open && e.type === 'negotiation-failed'; });
    const via = strade(conn, conn.metadata?.ponte, false); via.trovato();
    const t = tubo(via, m => {
      if (dentro) { if (m.t === 'risposta') attese.get(m.id)?.(m.v); else if (m.t === 'reazione') reazione?.(m.n); return; }
      if (m.t !== 'ciao') return;
      // la chiave riconosce chi rientra: può prendere il posto del suo vecchio collegamento anche se non risulta ancora caduto. Da un altro dispositivo la chiave non c'è: allora il vecchio deve essere muto da un po'
      const no = m.v !== VERSIONE ? 'versione' : ospite && m.chiave !== chiave && ospite.muto() < SOSPETTO ? 'piena' : '';
      if (no) { t.invia({ t: 'rifiuto', motivo: no }); t.chiudi(); if (no === 'versione') stato(no); return; }
      ospite?.invia({ t: 'sostituito' }); ospite?.chiudi();
      dentro = true; bussato = 0; stretta = false; ospite = t; chiave = String(m.chiave);
      t.invia({ t: 'benvenuto', ...accogli(m) });
      if (copione.length) t.invia({ t: 'copione', lista: copione });
    }, () => { if (ospite === t) { ospite = null; caduta(); } else if (!dentro && !ospite && !chiusa && !peer.disconnected) stato(stretta ? 'bloccato' : 'aperta'); });
  }
  function apri() {
    const p = peer = nuovoPeer(PREFISSO + codice);
    p.on('open', () => stato('aperta'));
    p.on('connection', entra);
    p.on('disconnected', () => { if (p === peer && !chiusa) stato('chiusa'); });
    p.on('error', e => { if (p === peer && !chiusa) { console.warn('stanza:', e.type); if (p.destroyed || p.disconnected) stato('chiusa'); } });
  }
  apri();
  // dopo una ricarica il codice può risultare occupato per qualche secondo: si riapre da sola
  const mantieni = () => { if (chiusa || document.hidden) return; if (peer.destroyed) { butta(peer); apri(); } else if (peer.disconnected) peer.reconnect(); };
  const ogni = setInterval(mantieni, RIPROVA);
  // mentre c'era un'altra app davanti (per esempio per mandare il link) il telefono può aver staccato la pagina senza dirlo: tornando ci si ripresenta al servizio
  const basta = alRitorno(via => { if (!chiusa && via > VIA && peer.open) peer.disconnect(); mantieni(); });
  return {
    get presente() { return !!ospite; },
    invia: m => { ricorda(m); ospite?.invia(m); },
    /** Messaggio di passaggio: chi rientra non lo rivede. */
    avvisa: m => ospite?.invia(m),
    /** Una domanda all'altro giocatore. Resta valida se cade: la ritrova quando rientra. */
    domanda: m => new Promise(ok => {
      const id = marca + ++n, d = { ...m, id };
      attese.set(id, v => { attese.delete(id); copione = copione.filter(x => x !== d); if (!copione.length) copione = [{ t: 'attesa' }]; ok(v); });
      ricorda(d); ospite?.invia(d);
    }),
    chiudi: () => { chiusa = true; clearInterval(ogni); basta(); ospite?.chiudi(); ospite = null; butta(peer); },
  };
}

/**
 * Chi entra nella stanza di un amico. Prova finché non ci riesce o si annulla, e se il collegamento cade rientra da solo.
 * dentro(benvenuto), messaggio(m), caduta(). fase(tipo) dice a che punto è: 'servizio' (chi fa incontrare i browser non risponde), 'assente' (la stanza
 * non è aperta: codice sbagliato), 'muta' (c'è ma non risponde: chi ospita ha un'altra app davanti), 'trovata', 'ponte' (la strada diretta non si apre: si passa dal server), 'bloccato' (le reti non lasciano passare
 * il collegamento diretto), 'piena'. fuori(motivo): inutile insistere ('versione', 'piena', 'sostituito', 'browser-incompatible').
 */
export async function entraStanza(codice, ciao, { dentro, messaggio, caduta, fase, fuori }) {
  await libreria();
  let peer = null, t = null, chiusa = false, accolto = false, prova = 0, piene = 0, rifiuti = 0, scade, poi;
  const finito = motivo => { rete.chiudi(); fuori(motivo); };
  const riprova = ms => { clearTimeout(poi); poi = setTimeout(collega, ms); };
  function fallito(k, motivo) {
    if (chiusa || k !== prova) return;
    prova++; clearTimeout(scade); t?.chiudi(); t = null;
    if (motivo === 'servizio') { butta(peer); peer = null; }
    if (motivo === 'browser-incompatible' || motivo === 'piena' && ++piene > 8 || motivo === 'versione' && ++rifiuti > 1) return finito(motivo);
    if (motivo !== 'versione') fase(motivo); riprova(motivo === 'muta' ? 500 : RIPROVA);
  }
  function collega() {
    if (chiusa) return;
    const k = ++prova, entro = (ms, motivo) => { clearTimeout(scade); scade = setTimeout(() => fallito(k, motivo), ms); };
    accolto = false;
    if (!peer || peer.destroyed || peer.disconnected) { butta(peer); peer = nuovoPeer(); }
    const p = peer; entro(12000, 'servizio');
    p.removeAllListeners('error'); p.on('error', e => { if (!accolto) fallito(k, e.type === 'peer-unavailable' ? 'assente' : e.type === 'browser-incompatible' ? e.type : 'servizio'); });
    const chiama = () => {
      if (k !== prova || chiusa) return;
      let trovata = false, aperto = false;
      const metadata = nuovoPonte(), conn = p.connect(PREFISSO + codice, { reliable: true, metadata }), via = strade(conn, metadata.ponte, true, () => { if (k === prova && trovata) fase('ponte'); }), pc = conn.peerConnection; entro(RISPOSTA, 'muta');
      pc?.addEventListener('signalingstatechange', () => { if (k === prova && !trovata && !aperto && pc.signalingState === 'stable') { trovata = true; via.trovato(); fase('trovata'); entro(STRADA, 'bloccato'); } });
      const mio = t = tubo(via, m => {
        if (mio !== t || chiusa) return;
        if (m.t === 'rifiuto') return m.motivo === 'versione' ? finito(m.motivo) : fallito(k, m.motivo);
        if (m.t === 'sostituito') return finito(m.t);
        if (m.t !== 'benvenuto') return accolto && messaggio(m);
        accolto = true; piene = rifiuti = 0; clearTimeout(scade); dentro(m);
      }, () => {
        if (mio !== t || chiusa) return;
        if (accolto) { accolto = false; caduta(); prova++; t = null; riprova(800); }
        else fallito(k, aperto ? 'versione' : trovata ? 'bloccato' : 'muta');      // aperto e chiuso senza una parola: dall'altra parte c'è una pagina vecchia
      });
      via.on('open', () => { if (aperto || k !== prova) return; aperto = true; entro(10000, 'muta'); mio.invia({ t: 'ciao', v: VERSIONE, ...ciao }); });
    };
    if (p.open) chiama(); else p.once('open', chiama);
  }
  const basta = alRitorno(via => { if (chiusa || accolto || via < VIA) return; prova++; clearTimeout(scade); t?.chiudi(); t = null; butta(peer); peer = null; riprova(0); });
  const rete = {
    invia: m => t?.invia(m),
    chiudi: () => { chiusa = true; prova++; clearTimeout(scade); clearTimeout(poi); basta(); t?.chiudi(); t = null; const p = peer; peer = null; setTimeout(() => butta(p), 350); },
  };
  collega();
  return rete;
}
