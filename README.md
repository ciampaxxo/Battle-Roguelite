# Scalata — roguelite di lotte Pokémon

Roguelite a mappe ispirato alla struttura di [Pokelike](https://pokelike.xyz/), con le lotte simulate dal motore di [Pokémon Showdown](https://github.com/smogon/pokemon-showdown).

- **8 mappe a rami** (strati di 3-4-3-4-3-2 nodi), ognuna chiusa da un Custode specialista di un tipo che dà una medaglia; poi **la Vetta**, con i 4 membri del Consiglio e la Campionessa.
- **Nodi:** Pokémon selvatico, allenatore, allenatore esperto, zona di cattura, insegnante di mosse, strumenti, scambio, evento, Pokémon leggendario, Centro Pokémon. Le probabilità cambiano mappa per mappa.
- **Livelli:** i nemici seguono la posizione sulla mappa (+8 a mappa); vincendo i tuoi Pokémon salgono di livello e chi è indietro recupera più in fretta.
- Se la squadra va KO la scalata finisce, ma i punti restano e comprano potenziamenti permanenti.

## Come si gioca

**Gioca online:** https://ciampaxxo.github.io/Battle-Roguelite/

È una pagina statica: va aperta da un indirizzo web, non come file locale. Per provarla sul computer:

```
npx http-server .
```

poi apri l'indirizzo che compare. Con `?veloce` nell'indirizzo le animazioni della lotta vengono saltate.

## File

- `index.html`, `gioco.js`, `stile.css`: il gioco.
- `engine/showdown.js`: il simulatore di Pokémon Showdown compilato per il browser (licenza MIT, vedi `engine/LICENSE`). Contiene anche il generatore di set delle Random Battle e i testi italiani di mosse, strumenti e abilità.
- `engine/mosse.json`: mosse imparabili in Gen 9 per ogni specie, usate dall'Insegnante di mosse.
- `campo.js`: collega la lotta alla scena animata e traduce i testi.
- `engine/scena.js`: animazioni di lotta di Pokémon Showdown (mosse, ingressi, KO, meteo, barriere). Si rigenera con `tools/build-scena.mjs`.
- `engine/sprite.js` e `img/`: misure degli sprite e tutta la grafica di Pokémon Showdown. Si rigenerano con `tools/scarica-grafica.mjs`.
- `img/medaglie/` e icone dell'app: da [Master Pokérole](https://github.com/ciampaxxo/Pokerole-Companion-app).
- `LICENZE.md`: crediti e licenze.
- `tools/build-engine.mjs`: rigenera `engine/`. Clona `smogon/pokemon-showdown`, esegui `npm ci` nella cartella del clone, poi `node tools/build-engine.mjs /percorso/del/clone`.

Gioco amatoriale non ufficiale, non affiliato a Nintendo, Game Freak o The Pokémon Company.
