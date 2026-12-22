// Collegamento diretto tra due browser (WebRTC). PeerJS serve solo a farli incontrare con il codice della stanza.
// Chi ospita conduce la partita e tiene la stanza aperta fino alla fine: se l'amico cade, o chiude la pagina, può rientrare con lo stesso codice.
export const VERSIONE = 3;      // cambia quando cambiano i messaggi: chi ha ancora la pagina vecchia non può giocare con chi ha la nuova
const PREFISSO = 'battle-roguelite-draft-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BATTITO = 3000, SILENZIO = 25000, SOSPETTO = 8000, RIPROVA = 3000;      // millisecondi
export const nuovoCodice = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => LETTERE[x % 32]).join('');
let carica;
const libreria = () => carica ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine/peerjs.js'; s.onload = ok; s.onerror = () => { carica = null; no(new Error('Libreria di rete non caricata')); }; document.head.append(s); });
const opzioni = () => JSON.parse(localStorage.getItem('draft-peer') || '{}');   // server alternativo, usato nei test
// chi chiude la pagina lo fa sapere subito; se poi il browser la riapre dalla memoria si ricarica, e si rientra da soli
const aperti = new Set();
addEventListener('pagehide', () => aperti.forEach(p => p.destroy()));
addEventListener('pageshow', e => { if (e.persisted && aperti.size) location.reload(); });
const nuovoPeer = id => { const p = id ? new window.Peer(id, opzioni()) : new window.Peer(opzioni()); aperti.add(p); return p; };
const butta = p => { if (p) { aperti.delete(p); p.destroy(); } };

/** Un collegamento aperto: messaggi JSON in ordine e un battito, perché WebRTC può metterci molto ad accorgersi che l'altro è sparito. */
function tubo(conn, messaggio, caduto) {
  let vivo = true, visto = Date.now();
  const t = {
    muto: () => Date.now() - visto,
    invia: m => { if (vivo && conn.open) conn.send(JSON.stringify(m)); },
    chiudi: () => { if (!vivo) return; vivo = false; clearInterval(b); setTimeout(() => conn.close(), 300); },      // il tempo di consegnare l'ultimo messaggio
  };
  const perso = () => { if (vivo) { t.chiudi(); caduto(); } };
  const b = setInterval(() => { t.invia({ t: 'battito' }); if (Date.now() - visto > SILENZIO) perso(); }, BATTITO);
  conn.on('data', d => {
    visto = Date.now();
    let m; try { m = JSON.parse(d); } catch { return; }
    if (vivo && m && m.t !== 'battito') messaggio(m);
  });
  conn.on('close', perso); conn.on('error', perso);
  return t;
}

const SCENE = ['draft', 'capo', 'lotta', 'fine', 'attesa'];      // messaggi che cambiano schermata: quelli prima non servono più a chi rientra
/**
 * La stanza di chi ospita. accogli(ciao): qualcuno è entrato o rientrato, restituisce i dati di benvenuto. caduta(): non c'è più.
 * stato(tipo): 'aperta', 'chiusa' (il servizio che fa incontrare i browser non risponde, si riprova da soli) o 'versione'.
 */
export async function apriStanza(codice, { chiave = '', accogli, caduta, stato }) {
  await libreria();
  let peer = null, ospite = null, copione = [], chiusa = false, n = 0;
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
    const t = tubo(conn, m => {
      if (dentro) { if (m.t === 'risposta') attese.get(m.id)?.(m.v); return; }
      if (m.t !== 'ciao') return;
      // la chiave riconosce chi rientra: può prendere il posto del suo vecchio collegamento anche se non risulta ancora caduto. Da un altro dispositivo la chiave non c'è: allora il vecchio deve essere muto da un po'
      const no = m.v !== VERSIONE ? 'versione' : ospite && m.chiave !== chiave && ospite.muto() < SOSPETTO ? 'piena' : '';
      if (no) { t.invia({ t: 'rifiuto', motivo: no }); t.chiudi(); if (no === 'versione') stato(no); return; }
      ospite?.invia({ t: 'sostituito' }); ospite?.chiudi();
      dentro = true; ospite = t; chiave = String(m.chiave);
      t.invia({ t: 'benvenuto', ...accogli(m) });
      if (copione.length) t.invia({ t: 'copione', lista: copione });
    }, () => { if (ospite === t) { ospite = null; caduta(); } });
  }
  function apri() {
    const p = peer = nuovoPeer(PREFISSO + codice);
    p.on('open', () => stato('aperta'));
    p.on('connection', entra);
    p.on('disconnected', () => { if (p === peer && !chiusa) stato('chiusa'); });
    p.on('error', e => { if (p === peer && !chiusa) { console.warn('stanza:', e.type); if (p.destroyed || p.disconnected) stato('chiusa'); } });
  }
  apri();
  // passando a un'altra app il telefono può staccare la pagina, e dopo una ricarica il codice può risultare occupato per qualche secondo: si riapre da sola
  const mantieni = () => { if (chiusa || document.hidden) return; if (peer.destroyed) { butta(peer); apri(); } else if (peer.disconnected) peer.reconnect(); };
  const ogni = setInterval(mantieni, RIPROVA); document.addEventListener('visibilitychange', mantieni);
  return {
    get presente() { return !!ospite; },
    invia: m => { ricorda(m); ospite?.invia(m); },
    /** Una domanda all'altro giocatore. Resta valida se cade: la ritrova quando rientra. */
    domanda: m => new Promise(ok => {
      const id = marca + ++n, d = { ...m, id };
      attese.set(id, v => { attese.delete(id); copione = copione.filter(x => x !== d); if (!copione.length) copione = [{ t: 'attesa' }]; ok(v); });
      ricorda(d); ospite?.invia(d);
    }),
    chiudi: () => { chiusa = true; clearInterval(ogni); document.removeEventListener('visibilitychange', mantieni); ospite?.chiudi(); ospite = null; butta(peer); },
  };
}

/**
 * Chi entra nella stanza di un amico. Una volta dentro, se il collegamento cade riprova da solo finché non rientra.
 * dentro(benvenuto), messaggio(m), caduta(), occupata(): c'è già qualcuno, riprova per un po'; fuori(motivo): non si può entrare o rientrare. insisti: riprova anche la prima volta.
 */
export async function entraStanza(codice, ciao, { insisti = false, dentro, messaggio, caduta, occupata, fuori }) {
  await libreria();
  let peer = null, t = null, chiusa = false, prova = 0, piene = 0;
  const finito = motivo => { rete.chiudi(); fuori(motivo); };
  function fallito(k, motivo) {
    if (chiusa || k !== prova) return;
    prova++; t?.chiudi(); t = null;
    if (motivo === 'piena' && !insisti && piene++ < 8) occupata(); else if (!insisti) return finito(motivo);
    setTimeout(collega, RIPROVA);
  }
  function collega() {
    if (chiusa) return;
    const k = ++prova; let accolto = false;
    if (!peer || peer.destroyed || peer.disconnected) { butta(peer); peer = nuovoPeer(); }
    const p = peer, scade = setTimeout(() => { if (!accolto) { butta(p); fallito(k, 'tempo'); } }, 15000);
    const errore = e => { if (k !== prova || accolto) return; clearTimeout(scade); fallito(k, e.type); };
    p.removeAllListeners('error'); p.on('error', errore);
    const chiama = () => {
      if (k !== prova || chiusa) return;
      const conn = p.connect(PREFISSO + codice, { reliable: true });
      const mio = t = tubo(conn, m => {
        if (mio !== t || chiusa) return;
        if (m.t === 'rifiuto' && m.motivo === 'versione') return finito(m.motivo);
        if (m.t === 'rifiuto') { clearTimeout(scade); return fallito(k, m.motivo); }
        if (m.t === 'sostituito') return finito(m.t);
        if (m.t !== 'benvenuto') return accolto && messaggio(m);
        accolto = insisti = true; clearTimeout(scade); dentro(m);
      }, () => {
        if (mio !== t || chiusa) return;
        clearTimeout(scade);
        if (accolto) { caduta(); prova++; t = null; setTimeout(collega, 800); } else fallito(k, 'versione');      // chiuso senza una risposta: dall'altra parte c'è una pagina vecchia
      });
      conn.on('open', () => mio.invia({ t: 'ciao', v: VERSIONE, ...ciao }));
    };
    if (p.open) chiama(); else p.once('open', chiama);
  }
  const rete = {
    invia: m => t?.invia(m),
    chiudi: () => { chiusa = true; prova++; t?.chiudi(); t = null; const p = peer; peer = null; setTimeout(() => butta(p), 350); },
  };
  collega();
  return rete;
}
