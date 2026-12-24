// Pagina iniziale: scelta tra Scalata (roguelite), Draft e Online.
import { $, app, testataCon } from './comune.js';
import { home } from './gioco.js';
import { homeDraft, homeOnline, entraDaLink } from './draft.js';
import './errori.js';
import { copertina, spriteCopertina } from './copertina.js';
import { VERSIONE, strisciaApp, ascoltaApp, impostazioni } from './app.js';
import { novitaDaVedere } from './novita.js';

function scegliModalita() {
  history.replaceState(null, '', location.pathname + location.search.replace(/[?&]stanza=[^&]*/, ''));
  const eroi = l => `<div class="eroi">${l.map(x => `<img src="${spriteCopertina(x)}" alt="">`).join('')}</div>`;
  const carta = (id, sfondo, titolo, testo, l) => `<button class="modo" id="${id}" style="background-image:url(img/sprites/gen6bgs/bg-${sfondo}.jpg)">${eroi(l)}<span class="tit"><b>${titolo}</b><span>${testo}</span></span></button>`;
  app.innerHTML = `${testataCon('skypillar', 'Battle Roguelite', 'A cosa vuoi giocare?', '<button id="impost">Impostazioni</button>')}
    <div class="modi">
      ${carta('m-rogue', 'forest', 'Scalata', 'Parti con un Pokémon, cattura gli altri, evolvili e batti otto palestre, i Superquattro e il Campione.', copertina('scalata'))}
      ${carta('m-draft', 'city', 'Draft', 'Costruisci la squadra una scelta alla volta, con abilità e mosse casuali, e sfida il computer.', copertina('draft'))}
      ${carta('m-online', 'beach', 'Online', 'Sfida un amico alla draft o in una battaglia Metronomo, oppure lottate insieme contro il computer.', copertina('online'))}
    </div>
    ${strisciaApp()}
    <p class="mu crediti">v${VERSIONE}. Gioco amatoriale non ufficiale. Lotte, sprite e animazioni di <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a>.</p>`;
  $('#m-rogue').addEventListener('click', home);
  $('#m-draft').addEventListener('click', homeDraft);
  $('#m-online').addEventListener('click', () => homeOnline());
  $('#impost').addEventListener('click', impostazioni); ascoltaApp(); novitaDaVedere(VERSIONE);
}
addEventListener('modalita', scegliModalita);
const stanza = new URLSearchParams(location.search).get('stanza');
if (stanza) entraDaLink(stanza); else scegliModalita();
