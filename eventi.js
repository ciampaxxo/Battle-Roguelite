// Eventi della mappa: ognuno propone una scelta, di solito tra un rischio e una strada tranquilla.
// g è quello che gioco.js mette a disposizione. fai() applica la scelta e restituisce che cosa è successo; "se" dice se si può fare, "no" perché no.
export const eventi = g => {
  const n = (x, uno, tanti) => `${x} ${x === 1 ? uno : tanti}`, borsa = () => g.run.borsa;
  const perde = q => { g.run.squadra.forEach(m => { if (m.hp > 0) m.hp = Math.max(.05, m.hp - q); }); }, recupera = q => { g.run.squadra.forEach(m => { if (m.hp > 0) m.hp = Math.min(1, m.hp + q); }); };
  const forze = () => g.run.squadra.reduce((t, m) => t + Math.max(0, m.hp), 0) / g.run.squadra.length;
  const debole = k => { const m = g.run.squadra.reduce((a, b) => a.set.level <= b.set.level ? a : b); g.sali(m, k); return `${m.set.name} sale di ${n(k, 'livello', 'livelli')}.`; };
  const STANCHI = { se: () => forze() >= .5, no: 'Serve almeno metà dei PS della squadra' }, POZIONE = { se: () => borsa().pozione > 0, no: 'Non hai Pozioni' };
  return {
    mercante: { nome: 'Il mercante', fig: g.ritratto('gentleman'), testo: 'Un mercante apre la sua valigia: "I pezzi migliori costano fatica".', scelte: [
      { t: 'Porta la sua merce fino in città', d: 'La squadra perde il 40% dei PS, poi scegli uno strumento tra i più forti.', ...STANCHI, fai() { perde(.4); g.inCoda({ t: 'strumento', items: g.strumentiForti() }); return 'Arrivate stanchi, ma il mercante mantiene la parola.'; } },
      { t: 'Accetta solo un campione', d: 'Ricevi una Pozione.', fai() { borsa().pozione++; return 'Il mercante ti regala una Pozione e riparte.'; } }] },
    altare: { nome: 'L\'altare antico', fig: g.oggetto('Relic Statue'), da: 1, testo: 'Un altare coperto di muschio custodisce delle reliquie. Chiede un guardiano in cambio.', scelte: [
      { t: 'Lascia un Pokémon a custodirlo', reliquia: true, d: 'Lo perdi per questa scalata e scegli una reliquia.', se: () => g.run.squadra.length >= 3 && g.run.squadra.filter(m => m.hp > 0).length >= 2, no: 'Servono almeno 3 Pokémon in squadra, 2 in forze', chi: 'Chi resta a custodire l\'altare?', puo: m => g.run.squadra.some(x => x !== m && x.hp > 0), fai({ m }) { g.run.squadra.splice(g.run.squadra.indexOf(m), 1); g.inCoda({ t: 'reliquia', opz: g.reliquie() }); return `${m.set.name} resta a guardia dell'altare. Una nicchia si apre.`; } },
      { t: 'Riposa alla sua ombra', d: 'Chi è in forze recupera il 25% dei PS.', fai() { recupera(.25); return 'Un po\' di pace. La squadra riprende fiato.'; } }] },
    nebbia: { nome: 'Il bivio nella nebbia', fig: g.oggetto('Misty Seed'), testo: 'Il sentiero si divide e la nebbia nasconde tutto. Da una parte senti dei rumori.', scelte: [
      { t: 'Segui i rumori', d: 'Una volta su due trovi 3 Caramelle Rare per un Pokémon. Altrimenti la squadra perde il 25% dei PS.', fai() { if (g.caso(.5)) { g.inCoda({ t: 'caramelle', n: 3 }); return 'Erano solo Snorlax che russano. Vicino a loro ci sono 3 Caramelle Rare!'; } perde(.25); return 'Uno sciame di Beedrill! Scappate, ma qualche puntura fa male.'; } },
      { t: 'Prendi la strada tranquilla', d: 'Il Pokémon di livello più basso sale di 1 livello.', fai: () => 'Una passeggiata utile. ' + debole(1) }] },
    duello: { nome: 'La sfida', fig: g.ritratto('acetrainerf'), testo: 'Un\'allenatrice esperta ti sbarra la strada: "Vediamo quanto vali".', scelte: [
      { t: 'Accetta la sfida', d: 'Lotti contro una squadra più forte del normale, per un premio grande.', se: () => forze() > 0, no: 'Non hai Pokémon in forze', lotta: { tipo: 'elite', spr: 'acetrainerf' } },
      { t: 'Oggi no', d: 'Ti lascia passare e ti dà una Pozione.', fai() { borsa().pozione++; return '"Sarà per la prossima volta." Ti allunga una Pozione.'; } }] },
    nido: { nome: 'Il nido', fig: '<img src="img/fx/egg.png" alt="">', testo: 'In un nido abbandonato c\'è un uovo ancora caldo.', scelte: [
      { t: 'Prendilo con te', d: 'Nasce un Pokémon a caso, che può unirsi alla squadra.', fai() { g.inCoda({ t: 'cattura', sets: [g.nuovoSet(0)], titolo: 'L\'uovo si schiude!' }); return 'L\'uovo si muove. Sta per schiudersi!'; } },
      { t: 'Avvisa i ranger', d: 'Ricevi un Revitalizzante.', fai() { borsa().revive++; return 'I ranger si prendono cura dell\'uovo e ti ringraziano con un Revitalizzante.'; } }] },
    fontana: { nome: 'La fontana', fig: g.oggetto('Fresh Water'), testo: 'Una fontana dall\'acqua limpidissima. Sul fondo brilla qualcosa.', scelte: [
      { t: 'Bevete', d: 'Chi è in forze sale di 1 livello.', fai() { g.run.squadra.forEach(m => { if (m.hp > 0) g.sali(m, 1); }); return 'Un sapore strano, ma vi sentite più forti: un livello in più per chi era in forze.'; } },
      { t: 'Fermatevi a riposare', d: 'Chi è in forze recupera il 40% dei PS.', fai() { recupera(.4); return 'Un bagno fresco rimette in sesto la squadra.'; } },
      { t: 'Offri una Pozione alla fontana', reliquia: true, d: 'Due volte su cinque ottieni una reliquia, altrimenti niente.', ...POZIONE, fai() { borsa().pozione--; if (g.caso(.4)) { g.inCoda({ t: 'reliquia', opz: g.reliquie() }); return 'L\'acqua si illumina e qualcosa sale in superficie!'; } return 'La Pozione si scioglie nell\'acqua. Non succede altro.'; } }] },
    carte: { nome: 'Le tre carte', fig: g.ritratto('gambler'), testo: '"Trova la carta giusta e te ne vai più ricco!" Le sue mani sono velocissime.', scelte: [
      { t: 'Punta 2 Pozioni', d: 'Una volta su due ne ricevi 5, altrimenti le perdi.', se: () => borsa().pozione >= 2, no: 'Non hai 2 Pozioni', fai() { borsa().pozione -= 2; if (g.caso(.5)) { borsa().pozione += 5; return 'La carta giusta! Ricevi 5 Pozioni.'; } return 'Carta sbagliata: addio Pozioni.'; } },
      { t: 'Punta un Revitalizzante', d: 'Una volta su due ne ricevi 3, altrimenti lo perdi.', se: () => borsa().revive >= 1, no: 'Non hai Revitalizzanti', fai() { borsa().revive--; if (g.caso(.5)) { borsa().revive += 3; return 'La carta giusta! Ricevi 3 Revitalizzanti.'; } return 'Carta sbagliata: il Revitalizzante cambia tasca.'; } },
      { t: 'Osserva e basta', d: 'Il Pokémon di livello più basso sale di 1 livello.', fai: () => 'Studiare le sue mosse è stato istruttivo. ' + debole(1) }] },
    frana: { nome: 'La frana', fig: g.oggetto('Hard Stone'), testo: 'La montagna trema e il passaggio sta per chiudersi. Tra i sassi luccica qualcosa.', scelte: [
      { t: 'Corri a prenderlo', d: 'La squadra perde il 25% dei PS, poi scegli uno strumento.', ...STANCHI, fai() { perde(.25); g.inCoda({ t: 'strumento', items: g.strumenti() }); return 'Qualche sasso vi colpisce, ma ne è valsa la pena.'; } },
      { t: 'Aspetta che finisca', d: 'Non succede niente.', fai: () => 'Quando torna il silenzio, il luccichio è sparito. La squadra sta bene.' }] },
    patto: { nome: 'La figura incappucciata', fig: g.ritratto('hexmaniac-gen6'), da: 1, a: 7, testo: '"Ti do un potere antico. In cambio i tuoi avversari sapranno che arrivi."', scelte: [
      { t: 'Stringi il patto', reliquia: true, d: 'Scegli una reliquia. In questa mappa e nella prossima i nemici sono più alti di 2 livelli.', fai() { g.run.patto = g.run.mappa + 1; g.inCoda({ t: 'reliquia', opz: g.reliquie() }); return 'La figura svanisce. L\'aria si fa più pesante.'; } },
      { t: 'Rifiuta', d: 'Ricevi un Revitalizzante.', fai() { borsa().revive++; return '"Prudente. Mi piace." Dove stava trovi un Revitalizzante.'; } }] },
    ferito: { nome: 'Un Pokémon ferito', fig: d => g.figura(d.set), dati: () => ({ set: g.nuovoSet(1) }), testo: d => `${d.set.name} è ferito e non riesce ad alzarsi.`, scelte: [
      { t: 'Curalo con una Pozione', d: 'Può unirsi alla squadra.', ...POZIONE, fai({ d }) { borsa().pozione--; g.inCoda({ t: 'cattura', sets: [d.set], titolo: `${d.set.name} vuole venire con te!` }); return `${d.set.name} si rialza e non vi perde più di vista.`; } },
      { t: 'Chiama aiuto e prosegui', d: 'Non succede niente.', fai: () => 'I ranger arrivano in fretta. È in buone mani.' }] },
    maestra: { nome: 'La maestra di mosse', fig: g.ritratto('veteranf'), testo: '"Conosco mosse che nessuno insegna. Ma la lezione è dura."', scelte: [
      { t: 'Segui la lezione', d: 'La squadra perde il 30% dei PS, poi un Pokémon impara una mossa rara.', ...STANCHI, fai() { perde(.3); g.inCoda({ t: 'mossa', v: g.mosseRare() }); return 'Una fatica tremenda, ma la maestra è soddisfatta.'; } },
      { t: 'Guarda gli altri allenarsi', d: 'Il Pokémon di livello più basso sale di 1 livello.', fai: () => 'Si impara anche guardando. ' + debole(1) }] },
    zaino: { nome: 'Lo zaino abbandonato', fig: g.oggetto('Potion'), testo: 'Uno zaino dimenticato sul sentiero. Non riesci a portare tutto.', scelte: [
      { t: 'Prendi le Pozioni', d: 'Ricevi 2 Pozioni.', fai() { borsa().pozione += 2; return 'Metti in borsa 2 Pozioni.'; } },
      { t: 'Prendi il Revitalizzante', d: 'Ricevi un Revitalizzante.', fai() { borsa().revive++; return 'Metti in borsa un Revitalizzante.'; } }] },
  };
};
