/** Interface texts: French when Steam is in French, English otherwise. */

const en = {
	hide: 'Hide from Recent Games',
	hiddenTitle: 'Hidden games',
	hiddenNone: 'No hidden game.',
	forever: 'Hide for good',
	foreverHint: 'Off: the game comes back when you play it again.',
	show: 'Show again',
	showAll: 'Show all again',
	shelfTitle: 'In the shelf now',
	shelfHint: 'Hide a game for good: it stays hidden even if you play it again.',
	hideForever: 'Hide for good',
	unknown: (id: number) => `App ${id}`,
};

const fr: typeof en = {
	hide: 'Masquer des jeux récents',
	hiddenTitle: 'Jeux masqués',
	hiddenNone: 'Aucun jeu masqué.',
	forever: 'Masqué définitivement',
	foreverHint: 'Désactivé : le jeu revient quand vous y rejouez.',
	show: 'Réafficher',
	showAll: 'Tout réafficher',
	shelfTitle: "Dans l'étagère en ce moment",
	shelfHint: "Masquer un jeu définitivement : il reste masqué même si vous y rejouez.",
	hideForever: 'Masquer définitivement',
	unknown: (id) => `Application ${id}`,
};

export type Texts = typeof en;

export function texts(): Texts {
	const lang = new URLSearchParams(location.search).get('LANGUAGE') ?? '';
	const locale = (window as any).LocalizationManager?.m_rgLocalesToUse?.[0] ?? '';
	return lang === 'french' || locale === 'fr' ? fr : en;
}
