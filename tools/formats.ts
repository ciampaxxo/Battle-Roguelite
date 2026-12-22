// Formati usati dal roguelite (sostituisce config/formats.ts di Showdown).
export const Formats = [
	{ section: 'Roguelite' },
	{
		name: '[Gen 9] Roguelite',
		mod: 'gen9',
		ruleset: ['Obtainable Formes', 'HP Percentage Mod', 'Cancel Mod', 'Team Preview'],
	},
	{
		name: '[Gen 9] Roguelite Singles',
		mod: 'gen9',
		// come Anything Goes, senza i controlli sulle squadre: tutto è permesso
		ruleset: ['HP Percentage Mod', 'Cancel Mod', 'Endless Battle Clause'],
	},
	{
		// usato solo per generare set casuali (RandomTeams.randomSet)
		name: '[Gen 9] Random Battle',
		mod: 'gen9',
		team: 'random',
		ruleset: ['Obtainable', 'HP Percentage Mod', 'Cancel Mod'],
	},
];
