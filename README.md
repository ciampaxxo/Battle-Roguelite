# Scalata — roguelite di lotte Pokémon

Roguelite a mappe ispirato alla struttura di [Pokelike](https://pokelike.xyz/), con le lotte simulate dal motore di [Pokémon Showdown](https://github.com/smogon/pokemon-showdown).

- **10 mappe a rami, sempre diverse:** otto chiuse da un capopalestra, che dà una medaglia, una con i quattro Superquattro e una con la Campionessa. A ogni scalata cambiano forma dei percorsi, ambienti, capipalestra e tipi.
- **Stadi base:** si parte con un solo Pokémon non evoluto. Salendo di livello i Pokémon si evolvono; lo stesso vale per selvatici e allenatori (`linee.js`, `FORZA`).
- **Mosse per livello:** ogni specie impara le mosse ai livelli di nona generazione e il giocatore decide quale dimenticare. Il disco raro sulla mappa insegna mosse che il Pokémon non potrebbe mai imparare.
- **Abilità:** tra gli strumenti compaiono la Capsula Abilità (l'altra abilità normale) e il Cerotto Abilità (quella nascosta).
- **Catalogo Rotom:** con un Rotom in squadra, dalla terza mappa compare tra gli strumenti. Si prende una volta e poi cambia forma a Rotom quando si vuole (`FORME_ROTOM`).
- **Mappa della Campionessa:** due vie che non si incrociano. A sinistra un tesoro, un allenamento e il Rivale, poi niente cure fino alla Campionessa; a destra tre ricompense normali e nessuna lotta.
- **Nodi:** Pokémon selvatico, allenatore, allenatore esperto, zona di cattura, insegnante di mosse, strumenti, scambio, evento, Pokémon leggendario, Centro Pokémon. Si sceglie toccando l'icona sulla mappa; toccando gli altri nodi si legge che cosa sono.
- **Pokédex e compagni:** il Pokédex ricorda i Pokémon visti e catturati in tutte le scalate. A ogni medaglia si conserva lo stadio base di tutta la squadra, e la scalata dopo può iniziare con uno di loro. I leggendari si conservano solo vincendo.
- **Shiny:** selvatici, catture, uova, scambi e primi compagni sono shiny una volta su 4096. Uno shiny selvatico battuto si unisce sempre, il Pokédex lo segna a parte e, se conservato, anche il compagno resta shiny.
- **Difficoltà:** facile, normale o difficile (`DIFFICOLTA`): cambiano livelli e strumenti dei nemici, PS recuperati dopo le vittorie e punti. A difficile si lotta in doppio (`run.doppio`): si parte con due compagni e anche i selvatici sono in coppia. La sfida del giorno è sempre a normale.
- **Reliquie:** dopo ogni capopalestra se ne sceglie una su tre, e gli eventi ne danno altre. Se ne tengono al massimo 5 (`MAX_RELIQUIE`): da lì in poi una nuova prende il posto di una delle proprie, scelta dal giocatore, che può anche rinunciare. Sono 23 effetti che valgono per tutta la scalata (`reliquie.js`): quelli di lotta si agganciano al motore, quelli di mappa sono letti da `gioco.js` con `ha('nome')`.
- **Eventi:** 12 incontri con due o tre scelte, quasi sempre un rischio in cambio di un premio migliore (`eventi.js`).
- **Obiettivi:** 23, si raggiungono una volta sola e danno punti o un uovo gratis (`obiettivi.js`).
- **Le tue scalate:** a fine partita un riepilogo dice dove ti sei fermato, chi ti ha battuto, KO e danni di ogni Pokémon. Restano le ultime 40, con le mappe in cui finiscono; "Copia i dati" le mette in un testo utile per regolare la difficoltà.
- **Ricompense speciali:** dalla sesta mappa escono megapietre e Cristalli Z adatti alla squadra, e il Polsino Dynamax. Nella Lega può megaevolversi anche l'ultimo Pokémon dei nemici.
- **Uova:** tra i potenziamenti (`UOVA`). Aggiungono ai compagni conservati uno stadio base che manca: l'Uovo (30 punti) il primo stadio di una specie comune, in forma normale o regionale (`formaIniziale`), l'Uovo raro (200) un leggendario, misterioso, Paradosso o Ultracreatura. La probabilità scende con la forza dell'ultimo stadio della linea (`pesoUovo`).
- **Pokédex completo:** 1142 voci (`LINEE` in `linee.js`): le 1025 specie e le forme con tipi o statistiche propri. Mega, Gigamax e forme estetiche stanno nella scheda della specie. I baby si incontrano all'inizio, i leggendari più forti dalla sesta mappa nelle tappe Leggendario.
- **Sfida del giorno:** una scalata a parte, uguale per tutti: mappe, nemici e offerte dipendono solo dalla data e dalla tappa (`conSeme`). Un tentativo al giorno, senza potenziamenti né compagni conservati.
- Se la squadra va KO la scalata finisce, ma i punti restano e comprano potenziamenti permanenti.

## Come si gioca

**Gioca online:** https://ciampaxxo.github.io/Battle-Roguelite/

È una pagina statica: va aperta da un indirizzo web, non come file locale. Per provarla sul computer:

```
npx http-server .
```

poi apri l'indirizzo che compare. Con `?veloce` nell'indirizzo le animazioni della lotta vengono saltate.

## File

- `index.html`, `stile.css`: pagina e grafica. In fondo al foglio di stile c'è la disposizione per il telefono in orizzontale: la mappa gira (da sinistra a destra) e in lotta i comandi stanno accanto al campo.
- `engine/showdown.js`: il simulatore di Pokémon Showdown compilato per il browser (licenza MIT, vedi `engine/LICENSE`). Contiene anche il generatore di set delle Random Battle e i testi italiani di mosse, strumenti e abilità.
- `engine/mosse.json` e `engine/livelli.json`: per ogni specie, tutte le mosse imparabili in nona generazione e i livelli a cui le impara (0 = evolvendosi).
- `avvio.js`: pagina iniziale con la scelta della modalità.
- `app.js`: app installabile e pagina Impostazioni (installazione, sprite per giocare senza connessione, velocità delle animazioni, versione e aggiornamenti).
- `salvataggio.js`: codice o file con tutti i progressi, per portarli su un altro dispositivo o tenerne una copia. La pagina iniziale ricorda di farla ogni due settimane a chi ha progressi da perdere. Quello che si carica viene controllato prima di usarlo.
- `copertina.js`: i tre Pokémon di ogni modalità (Scalata, Draft e Online) nella pagina iniziale, scelti dalle Impostazioni tra tutte le specie ufficiali e le loro forme (`engine/pokedex.js`, generato con gli sprite di `img/sprites/pokedex/` da `tools/scarica-pokedex.mjs`).
- `suoni.js` e `audio/`: versi dei Pokémon e musica di lotta di Pokémon Showdown (che non ha suoni per i colpi). Si regolano dalle Impostazioni.
- `sw.js`, `manifest.webmanifest`: fanno funzionare l'app installata. Il gioco (circa 10 MB) si salva alla prima apertura; sprite e suoni man mano che servono, o tutti insieme dalle Impostazioni. Con la connessione si apre sempre l'ultima versione, senza connessione quella salvata. Su `localhost` sono spenti: per provarli aprire `127.0.0.1`.
- `novita.js`: che cosa è cambiato a ogni versione. La finestra si apre da sola la prima volta dopo un aggiornamento, solo a chi ha già giocato, e si rilegge dalle Impostazioni. A ogni pubblicazione con qualcosa da raccontare si aggiunge una voce in cima.
- `errori.js`: se qualcosa si blocca mostra una barra con i dettagli da copiare (versione, dispositivo, punto della partita, errori e ultime righe di lotta, senza nomi). `index.html` raccoglie gli errori già prima che il gioco sia caricato.
- `gioco.js`: modalità Scalata (roguelite).
- `linee.js`: stadi base, evoluzioni e livelli a cui avvengono.
- `draft.js`: modalità Draft e Online. Online si gioca la draft, la cooperativa (due amici contro il computer: 3 Pokémon a testa, in doppio, ognuno comanda i suoi; `COOP`, `cooperativa`, `sceltaInsieme`) o la battaglia Metronomo, che c'è anche contro il computer: 6 Pokémon a testa di forza simile, presi tra quelli che possono imparare Metronomo e che conoscono solo quella, sempre in doppio. Nella draft le lotte sono in singolo, in doppio o alternate (`regole.alterna`: si comincia in doppio e il formato cambia a ogni lotta vinta da qualcuno, o a ogni avversario nella scalata draft; `regoleOra` dà le regole della lotta di adesso). Alternate, escono solo mosse e abilità utili anche in singolo. `creaLotta` prepara la lotta, singola o in doppio; comandi e computer avversario per il doppio sono in `comune.js` (`chiedi`, `sceltaIADoppio`). Regole di Pokedraft (Fierik): ogni scelta è una su tre proposte a caso. Prima 6 Pokémon, poi abilità, 4 mosse, EV e IV, nature e strumenti; abilità e mosse sono casuali per qualsiasi Pokémon. Con il Teracristal attivo si sceglie anche il teratipo, tra tre a caso. Squadra e scelte dell'avversario restano segrete e si scoprono in lotta; a sfida finita si vedono le due squadre con KO e danni (`bilancio` in `comune.js`), e le sfide con gli amici restano nello storico. Online si possono mandare frasi pronte (`REAZIONI`). Online le due draft vanno avanti insieme, senza aspettarsi (`draftInsieme`): dell'altro si vede solo quante scelte ha fatto. Ogni Pokémon proposto è shiny una volta su 4096 (`SHINY` in `comune.js`). Due giri su sei propongono anche un Paradosso o un'Ultracreatura. Lotte con le regole di nona generazione; prima di giocare si attivano a scelta abilità naturali invece che casuali, un leggendario garantito, un leggendario tra i più forti, Megaevoluzione, mosse Z, Dynamax e Teracristal (`REGOLE`). Il piano dei giri è lo stesso per i due giocatori. Contro il computer (al meglio di 3), in scalata (10 avversari, 2 vite) o con un amico online. I valori da regolare (`FASI`, `AVVERSARI`, `VITE`) sono in alto nel file.
- `ponte.js`: ponte di riserva per l'online. Se il collegamento diretto non si apre entro 5 secondi, i messaggi passano da un server pubblico MQTT, cifrati con una chiave casuale scambiata tramite PeerJS. Usa EMQX, HiveMQ e Mosquitto insieme: basta che ne risponda uno.
- `rete.js`: collegamento diretto tra due browser (WebRTC); il servizio pubblico PeerJS serve solo a farli incontrare. Chi ospita tiene la stanza aperta e un copione dei messaggi che servono a rimettere in pari chi rientra. La partita è salvata nel suo browser: draft, punteggio, seme e scelte della lotta, che rigiocate la ricostruiscono identica. Chi entra continua a provare da solo finché l'altro non risponde: sul telefono la pagina di chi ospita va in pausa quando passa a un'altra app (per esempio per mandare il link), e il collegamento parte appena torna.
- `strumenti.js`: dà un voto agli strumenti in base a mosse, abilità, statistiche, debolezze e regole attive; la draft propone solo quelli utili, più la megapietra e un Cristallo Z adatto se quelle regole sono attive.
- `comune.js`: dati, grafica, IA e schermata di lotta usati dalle due modalità. I pulsanti delle mosse mostrano la precisione del momento (con meteo, statistiche modificate, abilità e strumento propri; quelli avversari non si svelano) e la percentuale degli effetti contro chi si ha davanti: conta tipi, stati, sostituto, campo e meteo, più abilità e strumento propri.
- `schede.js`: schede dei Pokémon in lotta (dito tenuto, mouse sopra, tasto destro o tasto Menu). I propri: statistiche, aumenti, abilità, strumento, mosse e PP, anche in panchina. Gli avversari: Velocità possibile, aumenti e solo ciò che si è già visto. I calcoli sono quelli dei riquadri di Showdown (`Calcoli` in `engine/scena.js`).
- `campo.js`: collega la lotta alla scena animata e traduce i testi.
- `engine/scena.js`: animazioni di lotta di Pokémon Showdown (mosse, ingressi, KO, meteo, barriere). Si rigenera con `tools/build-scena.mjs`.
- `engine/sprite.js` e `img/`: misure degli sprite e tutta la grafica di Pokémon Showdown. Si rigenerano con `tools/scarica-grafica.mjs`.
- `engine/testi.json` e `img/tipi/`: descrizioni italiane e icone dei tipi. Si rigenerano con `tools/testi-italiani.mjs`.
- `img/volti/` e `img/sfocati/`: visi degli allenatori per la mappa e sfondi sfocati. Si rigenerano con `python3 tools/volti.py`.
- `img/medaglie/`: da [Master Pokérole](https://github.com/ciampaxxo/Pokerole-Companion-app).
- `tools/build-mosse.mjs`: mosse per specie e per livello, e set maturi di chi non è in nona generazione (dati dell'ultima generazione in cui c'era).
- `tools/versione.mjs`: da lanciare prima di ogni pubblicazione. Aumenta il numero di versione (quello mostrato nelle Impostazioni), scrive la data e l'elenco dei file in `index.html` e `sw.js`, ed evita che i browser mescolino file vecchi e nuovi.
- `prove/`: prove automatiche (vedi sotto).
- `tools/icone.mjs`: ridisegna le icone dell'app.
- `LICENZE.md`: crediti e licenze.
- `tools/build-engine.mjs`: rigenera `engine/`. Clona `smogon/pokemon-showdown`, esegui `npm ci` nella cartella del clone, poi `node tools/build-engine.mjs /percorso/del/clone`.

## Prove automatiche

Giocatori automatici fanno lotte e partite intere e segnalano errori, blocchi e conti che non tornano. Partono da sole su GitHub a ogni modifica (`.github/workflows/prove.yml`). Per lanciarle sul computer, con Node 22:

```
cd prove
npm ci
npx playwright install chromium
node tutte.mjs
```

`node tutte.mjs veloci` lancia solo quelle brevi. Ogni prova funziona anche da sola:

- `dati.mjs`: sintassi, versione aggiornata, immagini e nomi citati nel codice.
- `lotte.mjs`: lotte nel motore, singole, in doppio, Metronomo e cooperativa.
- `effetti.mjs`: gli effetti secondari delle mosse, delle abilità e degli stati succedono con la percentuale scritta nel gioco (circa 137.000 tentativi nel motore).
- `schede.mjs`, `schede-online.mjs`: i numeri delle schede dei Pokémon confrontati con quelli del motore, i gesti su telefono e computer, e niente di segreto, anche dai due lati di una partita online.
- `limite.mjs`: il limite di 5 reliquie e la sostituzione.
- `reliquie.mjs`, `eventi.mjs`, `obiettivi.mjs`: ogni reliquia, ogni scelta degli eventi, ogni obiettivo con il suo premio.
- `scalata.mjs [difficoltà] [partite] [secondi]`: scalate intere; serve anche a misurare la difficoltà.
- `draft.mjs`: sfida, Metronomo e scalata draft contro il computer, anche in doppio e con le lotte alternate.
- `online.mjs [draft|metro|coop] [guasti] [seme]`: due giocatori in due browser, anche con disconnessioni continue o passando dal ponte.
- `pagine.mjs`: menu, impostazioni, copia dei progressi e segnalazione errori.
- `orizzontale.mjs`: il telefono in orizzontale in quattro misure, anche con i bordi per la fotocamera. Mappa e lotta devono stare in uno schermo, niente testo tagliato o pulsanti coperti. `FOTO=1` salva un'immagine di ogni schermata.

`SITO=https://ciampaxxo.github.io/Battle-Roguelite/` davanti al comando le lancia sul gioco pubblicato.

Gioco amatoriale non ufficiale, non affiliato a Nintendo, Game Freak o The Pokémon Company.
