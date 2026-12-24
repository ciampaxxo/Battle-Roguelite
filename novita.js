// Che cosa è cambiato a ogni versione: si apre da sé la prima volta dopo un aggiornamento e si rilegge dalle Impostazioni.
// A ogni pubblicazione con qualcosa da raccontare si aggiunge una voce in cima: [strumento usato come icona, titolo, testo].
import { esc, oggetto } from './comune.js';

export const NOVITA = [
  { v: '1.33', punti: [
    ['Rotom Catalog', 'Il telefono anche in orizzontale', 'Gira il telefono: in lotta hai il campo da una parte e le mosse dall\'altra, e la mappa si percorre da sinistra a destra.'],
    ['Eject Button', 'Lotte in doppio e in singolo alternate', 'Nelle regole della draft, alla voce Lotte, scegli Alternate: si comincia in doppio e si cambia a ogni lotta. Vale contro il computer e online, al meglio di 3 e di 5.'],
  ] },
  { v: '1.32', punti: [
    ['Scope Lens', 'Schede dei Pokémon in lotta', 'Tieni premuto un Pokémon, o passaci sopra il mouse, per vedere statistiche, aumenti, abilità, strumento e mosse. Funziona anche con chi è in panchina, prima di mandarlo in campo.'],
    ['Quick Claw', 'Velocità dell\'avversario', 'Sulla sua scheda trovi la Velocità che può avere, gli aumenti e le mosse già usate. Ciò che non hai ancora visto resta segreto.'],
    ['Mail', 'Le novità dopo ogni aggiornamento', 'Le ritrovi quando vuoi nelle Impostazioni, alla voce Versione.'],
  ] },
  { v: '1.31', punti: [['Wide Lens', 'Percentuali reali degli effetti', 'Sui pulsanti delle mosse vedi quanto è probabile l\'effetto contro chi hai davanti. In grigio, se non può funzionare.']] },
  { v: '1.30', punti: [['Amulet Coin', 'Al massimo 5 reliquie', 'Quando ne scegli una in più, decidi quale lasciare.']] },
  { v: '1.29', punti: [
    ['Relic Statue', 'Reliquie, eventi e obiettivi', 'Dopo ogni palestra scegli una reliquia. Sulla mappa trovi incontri con una scelta, e gli obiettivi danno punti e uova.'],
    ['Poke Ball', 'Cooperativa online', 'Tu e un amico, fianco a fianco, contro 8 avversari del computer.'],
    ['Metronome', 'Metronomo contro il computer', 'È nel menu Draft.'],
    ['Big Nugget', 'Le tue scalate', 'A fine partita vedi dove ti sei fermato e che cosa ha fatto ogni Pokémon.'],
  ] },
  { v: '1.28', punti: [
    ['Metronome', 'Menu Online e battaglie Metronomo', 'Sei Pokémon a testa che sanno usare solo Metronomo, sempre in doppio.'],
    ['Muscle Band', 'Lotte in doppio', 'Sono una regola opzionale della Draft, e la regola fissa della Scalata difficile.'],
  ] },
  { v: '1.27', punti: [['Rotom Catalog', 'Catalogo Rotom', 'Si trova durante la Scalata e fa cambiare forma a Rotom.']] },
  { v: '1.25', punti: [['Mystery Egg', 'Uova nella Scalata', 'Tra i potenziamenti ci sono un uovo comune e uno raro, con un Pokémon che non hai ancora.']] },
];
const CHIAVE = 'novita', numero = v => { const [a, b] = v.split('.').map(Number); return a * 1e4 + b; };
const elenco = l => `<div class="legenda">${l.map(([ic, t, d]) => `<div><span class="figura">${oggetto(ic)}</span><span><b>${esc(t)}</b><br><span class="mu">${esc(d)}</span></span></div>`).join('')}</div>`;

/** Finestra con le novità: nuove aperte, le altre richiuse sotto. */
export function mostraNovita(versione, nuove = NOVITA.slice(0, 1)) {
  const altre = NOVITA.filter(x => !nuove.includes(x)), d = document.createElement('dialog'); d.className = 'novita'; d.setAttribute('aria-labelledby', 'novita-t');
  d.innerHTML = `<h2 id="novita-t" tabindex="-1" autofocus>${nuove.length > 1 ? 'Che cosa è cambiato' : `Novità della versione ${nuove[0].v}`}</h2>
    ${nuove.map(x => `${nuove.length > 1 ? `<h3>Versione ${x.v}</h3>` : ''}${elenco(x.punti)}`).join('')}
    ${altre.length ? `<details><summary>Versioni precedenti</summary>${altre.map(x => `<h3>Versione ${x.v}</h3>${elenco(x.punti)}`).join('')}</details>` : ''}
    <div class="riga azioni"><button class="pri" id="capito">Ho capito</button></div>`;
  document.body.append(d); d.addEventListener('close', () => { localStorage.setItem(CHIAVE, versione); d.remove(); });
  d.querySelector('#capito').addEventListener('click', () => d.close()); d.showModal(); d.scrollTop = 0;
}
/** All'apertura del gioco: chi ha già giocato vede che cosa è cambiato dall'ultima volta, chi arriva ora non vede niente. */
export function novitaDaVedere(versione) {
  if (document.querySelector('dialog.novita')) return;
  const vista = localStorage.getItem(CHIAVE), veterano = ['scalata-meta', 'draft-meta', 'draft-storico', 'scalata2-run', 'draft2-partita'].some(k => localStorage.getItem(k));
  if (vista === versione) return;
  const nuove = vista ? NOVITA.filter(x => numero(x.v) > numero(vista)) : veterano ? NOVITA.slice(0, 1) : [];
  if (nuove.length) mostraNovita(versione, nuove); else localStorage.setItem(CHIAVE, versione);
}
