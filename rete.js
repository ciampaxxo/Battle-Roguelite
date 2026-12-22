// Collegamento diretto tra due browser (WebRTC). PeerJS serve solo a farli incontrare con il codice della stanza.
const PREFISSO = 'battle-roguelite-draft-';
const LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const nuovoCodice = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => LETTERE[x % 32]).join('');
let carica;
const libreria = () => carica ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine/peerjs.js'; s.onload = ok; s.onerror = () => { carica = null; no(new Error('Libreria di rete non caricata')); }; document.head.append(s); });
const opzioni = () => JSON.parse(localStorage.getItem('draft-peer') || '{}');   // server alternativo, usato nei test

function canale(peer, conn) {
  const coda = [], attese = [];
  const c = {
    aperto: true, suChiusura: null, suMessaggio: null,
    invia: m => { if (c.aperto) conn.send(JSON.stringify(m)); },
    /** Prossimo messaggio di un certo tipo. */
    attendi: t => { const i = coda.findIndex(m => m.t === t); return i >= 0 ? Promise.resolve(coda.splice(i, 1)[0]) : new Promise(ok => attese.push({ t, ok })); },
    svuota: () => { coda.length = 0; attese.length = 0; },
    chiudi: () => { c.suChiusura = null; c.aperto = false; peer.destroy(); },
  };
  const perso = () => { if (!c.aperto) return; c.aperto = false; const f = c.suChiusura; peer.destroy(); f?.(); };
  let visto = Date.now();
  conn.on('data', d => {
    visto = Date.now();
    let m; try { m = JSON.parse(d); } catch { return; }
    if (!m || m.t === 'battito') return;
    if (c.suMessaggio) return c.suMessaggio(m);
    const i = attese.findIndex(a => a.t === m.t);
    if (i >= 0) attese.splice(i, 1)[0].ok(m); else if (coda.length < 50) coda.push(m);
  });
  conn.on('close', perso); conn.on('error', perso);
  // battito: WebRTC può metterci molto ad accorgersi che l'altro è sparito
  const b = setInterval(() => { if (!c.aperto) return clearInterval(b); c.invia({ t: 'battito' }); if (Date.now() - visto > 120000) perso(); }, 5000);
  addEventListener('pagehide', () => peer.destroy());      // chi chiude la pagina lo fa sapere subito
  return c;
}
/** Apre una stanza. Risolve quando un amico entra. */
export async function apriStanza(codice, pronta) {
  await libreria();
  const peer = new window.Peer(PREFISSO + codice, opzioni());
  const canc = () => peer.destroy();
  const promessa = new Promise((ok, no) => {
    let preso = false, aperta = false;
    peer.on('open', () => { aperta = true; pronta?.(true); });
    // passando a un'altra app per mandare il codice il telefono può staccare la pagina: la stanza si riapre da sola
    const riapri = () => { if (!preso && aperta && !peer.destroyed && peer.disconnected && !document.hidden) { pronta?.(false); peer.reconnect(); } };
    peer.on('disconnected', () => setTimeout(riapri, 1000));
    document.addEventListener('visibilitychange', riapri);
    const ogni = setInterval(() => { if (preso || peer.destroyed) clearInterval(ogni); else riapri(); }, 4000);
    peer.on('error', e => { if (!preso && !(aperta && ['network', 'socket-error', 'socket-closed', 'server-error', 'disconnected'].includes(e.type))) no(e); });
    peer.on('connection', conn => {
      if (preso) { conn.on('open', () => conn.close()); return; }          // stanza già piena
      preso = true; const c = canale(peer, conn); conn.on('open', () => ok(c));
    });
  });
  return { promessa, annulla: canc };
}
export async function entraStanza(codice) {
  await libreria();
  const peer = new window.Peer(opzioni());
  return new Promise((ok, no) => {
    const t = setTimeout(() => { peer.destroy(); no(Object.assign(new Error('tempo'), { type: 'tempo' })); }, 20000);
    peer.on('error', e => { clearTimeout(t); peer.destroy(); no(e); });
    peer.on('open', () => { const conn = peer.connect(PREFISSO + codice, { reliable: true }); const c = canale(peer, conn); conn.on('open', () => { clearTimeout(t); ok(c); }); });
  });
}
