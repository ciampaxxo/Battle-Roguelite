// Pagina iniziale: scelta tra la Scalata (roguelite) e la Draft.
import { $, app, sprite, testataCon } from './comune.js';
import { home } from './gioco.js';
import { homeDraft, entraDaLink } from './draft.js';

function scegliModalita() {
  history.replaceState(null, '', location.pathname + location.search.replace(/[?&]stanza=[^&]*/, ''));
  const eroi = l => `<div class="eroi">${l.map(x => `<img src="${sprite(x)}" alt="">`).join('')}</div>`;
  const carta = (id, sfondo, titolo, testo, l) => `<button class="modo" id="${id}" style="background-image:url(img/sprites/gen6bgs/bg-${sfondo}.jpg)">${eroi(l)}<span class="tit"><b>${titolo}</b><span>${testo}</span></span></button>`;
  app.innerHTML = `${testataCon('skypillar', 'Battle Roguelite', 'A cosa vuoi giocare?')}
    <div class="modi">
      ${carta('m-rogue', 'forest', 'Scalata', 'Roguelite: otto palestre, i Superquattro e il Campione. La squadra parte dallo stadio base e si evolve lungo la strada.', ['venusaur', 'charizard', 'blastoise'])}
      ${carta('m-draft', 'city', 'Draft', 'Costruisci la squadra pezzo per pezzo, con abilità e mosse casuali. Contro il computer, in scalata o con un amico.', ['regirock', 'garchomp', 'slaking'])}
    </div>
    <p class="mu">Gioco amatoriale non ufficiale. Lotte, sprite e animazioni di <a href="https://github.com/smogon/pokemon-showdown">Pokémon Showdown</a>.</p>`;
  $('#m-rogue').addEventListener('click', home);
  $('#m-draft').addEventListener('click', homeDraft);
}
addEventListener('modalita', scegliModalita);
const stanza = new URLSearchParams(location.search).get('stanza');
if (stanza) entraDaLink(stanza); else scegliModalita();
