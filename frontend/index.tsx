/**
 * Recent Games Cleaner, Steam client side.
 *
 * The backend's patch makes the Recent Games shelf ask `useShelfGames` for its
 * list. This side keeps the hidden games, adds the hover cross on the shelf's
 * covers and the settings panel.
 */

import { definePlugin, IconsModule } from 'millennium';
import { startOverlay } from './overlay';
import { Settings } from './settings';
import { useShelfGames as shelfGames } from './shelf';
import { load } from './store';

/**
 * Called by the patched shelf component on each render, with Steam's list.
 * @ffi
 */
export function useShelfGames(apps: any[]): any[] {
	return shelfGames(apps);
}

export default definePlugin(() => {
	load().catch((e) => console.error('[Recent Games Cleaner] could not load the hidden games', e));
	startOverlay();
	return {
		title: 'Recent Games Cleaner',
		icon: <IconsModule.FeatureHidden />,
		content: <Settings />,
	};
});
