// Obiettivi: si raggiungono una volta sola e danno punti torre oppure un uovo gratis.
// stato(meta, draft, storico) dice a che punto si è, [fatti, quanti]; quelli senza "stato" li segnala gioco.js quando succedono.
const presi = m => Object.values(m.dex).filter(x => x === 2).length;
const P = n => ({ punti: n }), UOVO = { uovo: 'comune' }, RARO = { uovo: 'raro' };
export const OBIETTIVI = [
  { id: 'm1', nome: 'Primo passo', testo: 'Ottieni la prima medaglia.', premio: P(5) },
  { id: 'm4', nome: 'A metà strada', testo: 'Ottieni 4 medaglie in una scalata.', premio: P(15) },
  { id: 'm8', nome: 'Bacheca completa', testo: 'Ottieni tutte e 8 le medaglie in una scalata.', premio: P(30) },
  { id: 'lega', nome: 'Nella storia', testo: 'Vinci la Lega.', premio: P(50) },
  { id: 'dura', nome: 'Contro ogni previsione', testo: 'Vinci la Lega a difficile.', premio: RARO },
  { id: 'rivale', nome: 'La via della sfida', testo: 'Batti il Rivale nella mappa del Campione.', premio: P(25) },
  { id: 'mono3', nome: 'Fedele al tipo', testo: 'Ottieni 3 medaglie con almeno 3 Pokémon in squadra, lottando sempre con Pokémon che hanno un tipo in comune.', premio: UOVO },
  { id: 'mono', nome: 'Specialista', testo: 'Vinci la Lega lottando sempre con Pokémon che hanno un tipo in comune.', premio: RARO },
  { id: 'cure3', nome: 'A denti stretti', testo: 'Ottieni 3 medaglie senza usare Pozioni né Revitalizzanti.', premio: UOVO },
  { id: 'cure', nome: 'Senza rete', testo: 'Vinci la Lega senza usare Pozioni né Revitalizzanti.', premio: RARO },
  { id: 'pochi', nome: 'Pochi ma buoni', testo: 'Batti il quarto capopalestra, o uno successivo, con al massimo 3 Pokémon in squadra.', premio: UOVO },
  { id: 'intatti', nome: 'Palestra perfetta', testo: 'Batti un capopalestra senza che nessuno dei tuoi vada KO.', premio: P(10) },
  { id: 'legg', nome: 'Faccia a faccia', testo: 'Batti un Pokémon leggendario.', premio: P(10) },
  { id: 'rel6', nome: 'Antiquario', testo: 'Tieni 5 reliquie nella stessa scalata.', premio: P(15) },      // erano 6 prima del limite: il nome resta per chi l'ha già raggiunto
  { id: 'dex50', nome: 'Apprendista', testo: 'Cattura 50 Pokémon diversi.', premio: P(10), stato: m => [presi(m), 50] },
  { id: 'dex150', nome: 'Collezionista', testo: 'Cattura 150 Pokémon diversi.', premio: UOVO, stato: m => [presi(m), 150] },
  { id: 'dex400', nome: 'Enciclopedia', testo: 'Cattura 400 Pokémon diversi.', premio: RARO, stato: m => [presi(m), 400] },
  { id: 'shiny', nome: 'Che fortuna!', testo: 'Ottieni un Pokémon shiny.', premio: UOVO, stato: m => [Math.min(1, presi({ dex: m.shiny })), 1] },
  { id: 'giorno5', nome: 'Appuntamento fisso', testo: 'Gioca 5 sfide del giorno.', premio: P(20), stato: m => [Math.max(m.sfideGiorno || 0, Object.keys(m.giorni).length), 5] },
  { id: 'bot', nome: 'Buona la prima', testo: 'Vinci una draft contro il computer.', premio: P(10), stato: (m, d) => [Math.min(1, d.vinte || 0), 1] },
  { id: 'torre', nome: 'In cima alla draft', testo: 'Completa la scalata draft.', premio: P(30), stato: (m, d) => [d.record || 0, 10] },
  { id: 'amico', nome: 'Tra amici', testo: 'Vinci una sfida online.', premio: P(10), stato: (m, d, s) => [s.some(x => !x.coop && x.io > x.suo) ? 1 : 0, 1] },
  { id: 'coop', nome: 'In coppia', testo: 'Completa la cooperativa con un amico.', premio: P(30), stato: (m, d, s) => [Math.max(0, ...s.filter(x => x.coop).map(x => x.io)), 8] },
];
export const testoPremio = p => p.punti ? `${p.punti} punti` : p.uovo === 'raro' ? 'Uovo raro' : 'Uovo';
