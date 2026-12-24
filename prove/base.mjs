// Attrezzi comuni alle prove: un server per i file del gioco, uno per far incontrare i giocatori online, un browser che annota gli errori.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
export const RADICE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FOTO = path.join(RADICE, 'prove', 'foto');      // immagini delle schermate in cui una prova si è fermata
const TIPI = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', svg: 'image/svg+xml', gif: 'image/gif', jpg: 'image/jpeg', mp3: 'audio/mpeg', webmanifest: 'application/manifest+json' };
const libera = s => new Promise(f => s.listen(0, '127.0.0.1', () => f(s.address().port)));

/** Serve la cartella del gioco. Restituisce l'indirizzo. */
export async function servi() {
  const s = http.createServer((q, r) => {
    const f = path.join(RADICE, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(RADICE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPI[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  s.unref(); return `http://localhost:${await libera(s)}/`;
}
/** Il servizio che fa incontrare i due browser nelle partite online. Restituisce la porta. */
export async function incontri() {
  const s = http.createServer(); s.unref(); const porta = await libera(s); await new Promise(f => s.close(f));
  await new Promise(f => require('peer').PeerServer({ port: porta, path: '/', host: '127.0.0.1' }, f)); return porta;
}
/**
 * Una prova: fn riceve gli attrezzi e restituisce ciò che va stampato. Fallisce se lancia un errore, se segnala un problema o se la pagina dà errori.
 * apri(memoria, opzioni) apre un browser nuovo con quei dati già salvati.
 */
export async function prova(nome, fn) {
  const t0 = Date.now(), problemi = new Map(), male = t => problemi.set(t, (problemi.get(t) || 0) + 1);
  const b = await require('playwright').chromium.launch(), base = process.env.SITO || await servi();
  const ascolta = (p, chi = '') => {
    p.setDefaultTimeout(8000); p.on('dialog', d => d.accept());
    p.on('pageerror', e => male(`${chi} ${e.stack.slice(0, 500)}`)); p.on('response', r => r.status() >= 400 && male(`${chi} ${r.status()} ${r.url().split('/').slice(3).join('/')}`));
    p.on('console', m => m.type() === 'error' && !/ERR_|WebSocket|PeerJS|peerjs|Failed to load resource/i.test(m.text()) && male(`${chi} ${m.text().slice(0, 300)}`));
    return p;
  };
  const contesto = async (memoria = {}, { novita, ...opz } = {}) => {      // novita: lascia comparire la finestra delle novità
    const c = await b.newContext({ viewport: { width: 412, height: 900 }, ...opz });
    await c.addInitScript(m => { for (const [k, v] of Object.entries(m)) if (localStorage[k] === undefined) localStorage[k] = JSON.stringify(v); }, memoria);
    if (!novita) await c.addInitScript(() => { localStorage.novita ??= '9999.0'; }); return c;
  };
  const apri = async (memoria, opz, chi) => ascolta(await (await contesto(memoria, opz)).newPage(), chi);
  const foto = async (p, n) => { fs.mkdirSync(FOTO, { recursive: true }); await p.screenshot({ path: path.join(FOTO, n + '.png') }).catch(() => {}); };
  let esito = '';
  try { esito = await fn({ base, apri, contesto, ascolta, male, foto, secondi: () => (Date.now() - t0) / 1000 }); } catch (e) { male('La prova si è interrotta: ' + e.stack.slice(0, 500)); }
  await b.close();
  console.log(`${problemi.size ? 'NO' : 'ok'}  ${nome} (${Math.round((Date.now() - t0) / 1000)} s)${esito ? '\n    ' + [].concat(esito).join('\n    ') : ''}`);
  for (const [t, n] of problemi) console.log(`    ERRORE${n > 1 ? ` ×${n}` : ''} ${t}`);
  process.exit(problemi.size ? 1 : 0);
}
