// Spostare i progressi da un dispositivo all'altro: un codice da copiare o un file con tutto ciò che il gioco ricorda.
// Le partite online in corso restano dove sono: sono legate a quel browser.
const CHIAVI = ['scalata-meta', 'scalata2-run', 'scalata2-giorno', 'draft-meta', 'draft2-partita', 'draft-storico', 'scalata-rapida', 'suoni', 'copertina'];
const TESTA = 'ROGUE';
const base = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const daBase = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const passa = async (b, flusso) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(flusso)).arrayBuffer());
const pulito = x => typeof x === 'string' ? x.replace(/[<>"]/g, '') : Array.isArray(x) ? x.map(pulito) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, pulito(v)])) : x;

/** Tutti i progressi in un codice di sole lettere, cifre, trattini. */
export async function esportaProgressi() {
  const d = {}; for (const k of CHIAVI) { const v = localStorage.getItem(k); if (v !== null) d[k] = pulito(JSON.parse(v)); }
  const b = new TextEncoder().encode(JSON.stringify({ v: 1, quando: Date.now(), d }));
  return window.CompressionStream ? `${TESTA}1.${base(await passa(b, new CompressionStream('deflate-raw')))}` : `${TESTA}0.${base(b)}`;
}
// il codice arriva da fuori: si accetta solo la forma che il gioco stesso produce, senza niente che possa finire nella pagina come HTML
const oggetto = x => x && typeof x === 'object' && !Array.isArray(x);
function sicuro(x, n = 0) {
  if (n > 14) return false;
  if (typeof x === 'string') return x.length < 400 && !/[<>"]/.test(x);
  if (Array.isArray(x)) return x.length < 5000 && x.every(y => sicuro(y, n + 1));
  if (x && typeof x === 'object') return Object.entries(x).every(([k, y]) => k !== '__proto__' && !/[<>"]/.test(k) && sicuro(y, n + 1));
  return x === null || ['number', 'boolean'].includes(typeof x);
}
const numeri = (o, l) => l.every(k => o[k] === undefined || Number.isFinite(o[k]));
function valido(d) {
  if (!oggetto(d) || !sicuro(d) || !Object.keys(d).length || Object.keys(d).some(k => !CHIAVI.includes(k))) return false;
  const m = d['scalata-meta'], g = d['draft-meta'], sto = d['draft-storico'], s = d.suoni, c = d.copertina;
  if (c && !(oggetto(c) && Object.values(c).every(l => Array.isArray(l) && l.length === 3 && l.every(x => /^[a-z0-9]+$/.test(x))))) return false;
  if (m && !(oggetto(m) && numeri(m, ['punti', 'record', 'scalate', 'vittorie', 'recordValore', 'sfideGiorno']) && ['sb', 'dex', 'shiny', 'giorni', 'obiettivi', 'omaggi'].every(k => m[k] === undefined || oggetto(m[k])) && ['compagni', 'compagniShiny', 'storia'].every(k => m[k] === undefined || Array.isArray(m[k])) && (m.storia || []).every(oggetto) && (!m.omaggi || numeri(m.omaggi, ['comune', 'raro'])))) return false;
  if (g && !(oggetto(g) && numeri(g, ['record', 'vette', 'vinte', 'perse', 'metroV', 'metroP']))) return false;
  for (const k of ['scalata2-run', 'scalata2-giorno']) if (d[k] && !(oggetto(d[k]) && Array.isArray(d[k].squadra) && d[k].squadra.length && Array.isArray(d[k].medaglie) && numeri(d[k], ['mappa', 'strato']))) return false;
  if (d['draft2-partita'] && !(oggetto(d['draft2-partita']) && Array.isArray(d['draft2-partita'].squadre))) return false;
  if (sto && !(Array.isArray(sto) && sto.every(oggetto)) || s && !(oggetto(s) && numeri(s, ['musica', 'versi']))) return false;
  return true;
}
/** Legge un codice senza applicarlo. Lancia un errore con un messaggio per il giocatore se non va bene. */
export async function leggiProgressi(testo) {
  const m = /ROGUE([01])\.([A-Za-z0-9_-]+)/.exec(testo.replace(/\s+/g, ''));
  if (!m) throw new Error('Questo non è un codice dei progressi: deve iniziare con ROGUE.');
  if (m[1] === '1' && !window.DecompressionStream) throw new Error('Questo browser è troppo vecchio per leggere il codice: aggiornalo e riprova.');
  let x; try { let b = daBase(m[2]); if (m[1] === '1') b = await passa(b, new DecompressionStream('deflate-raw')); x = JSON.parse(new TextDecoder().decode(b)); } catch { throw new Error('Il codice è incompleto: copialo di nuovo per intero.'); }
  if (x?.v !== 1 || !valido(x.d)) throw new Error('Il codice non contiene progressi di questo gioco.');
  return x;
}
export function applicaProgressi({ d }) { for (const k of CHIAVI) if (d[k] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(d[k])); }
/** Che cosa c'è in un salvataggio, in una riga. Senza argomenti: quello di questo dispositivo. */
export function riassunto(d = Object.fromEntries(CHIAVI.map(k => [k, JSON.parse(localStorage.getItem(k) || 'null')]))) {
  const m = d['scalata-meta'] || {}, n = (x, uno, tanti) => `${x} ${x === 1 ? uno : tanti}`;
  return [n(Object.values(m.dex || {}).filter(x => x === 2).length, 'Pokémon catturato', 'Pokémon catturati'), n((m.compagni || []).length, 'compagno conservato', 'compagni conservati'), n(m.punti || 0, 'punto', 'punti'),
    n((d['draft-storico'] || []).length, 'sfida con gli amici', 'sfide con gli amici'), d['scalata2-run'] && 'una scalata in corso', d['draft2-partita'] && 'una draft in corso'].filter(Boolean).join(', ');
}
