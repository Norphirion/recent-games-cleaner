/** Interface texts: French when Steam is in French, English otherwise. */

const en = {
	hide: 'Hide from Recent Games',
	showAgain: 'Show in Recent Games again',
	hiddenTitle: 'Hidden games',
	hiddenNone: 'No hidden game. Hover a cover in the Recent Games shelf and click the eye, or use the menu of the game.',
	levelsHint: 'Hidden: the game comes back when you play it again. Hidden for good: it stays hidden.',
	showAll: 'Show all again',
	shelfTitle: 'In the Recent Games shelf',
	shelfHint: 'The games the shelf shows now.',
	shelfEmpty: 'Open your library home once to list the games of the shelf here.',
	levelVisible: 'Visible',
	levelHidden: 'Hidden',
	levelForever: 'Hidden for good',
	levelForeverShort: 'For good',
	unknown: (id: number) => `App ${id}`,
};

const fr: typeof en = {
	hide: 'Masquer des jeux récents',
	showAgain: 'Réafficher dans les jeux récents',
	hiddenTitle: 'Jeux masqués',
	hiddenNone: "Aucun jeu masqué. Survolez une jaquette de l'étagère « Jeux récents » et cliquez sur l'œil, ou passez par le menu du jeu.",
	levelsHint: 'Masqué : le jeu revient quand vous y rejouez. Masqué définitivement : il reste masqué.',
	showAll: 'Tout réafficher',
	shelfTitle: "Dans l'étagère « Jeux récents »",
	shelfHint: "Les jeux que l'étagère affiche en ce moment.",
	shelfEmpty: "Ouvrez une fois l'accueil de votre bibliothèque pour voir ici les jeux de l'étagère.",
	levelVisible: 'Visible',
	levelHidden: 'Masqué',
	levelForever: 'Masqué définitivement',
	levelForeverShort: 'Définitif',
	unknown: (id) => `Application ${id}`,
};

export type Texts = typeof en;

export function texts(): Texts {
	const lang = new URLSearchParams(location.search).get('LANGUAGE') ?? '';
	const locale = (window as any).LocalizationManager?.m_rgLocalesToUse?.[0] ?? '';
	return lang === 'french' || locale === 'fr' ? fr : en;
}
