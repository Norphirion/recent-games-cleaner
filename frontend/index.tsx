/**
 * Recent Games Cleaner, Steam client side.
 *
 * The backend's patches make the Recent Games shelf ask `useShelfGames` for its
 * list, Big Picture's home ask `useBigPictureGames`, and the menu of a game ask
 * `gameMenuItem` for one more entry. This side keeps the hidden games, adds the
 * hover eye on the shelf's covers and the settings panel.
 */

import { definePlugin, IconsModule } from 'millennium';
import { gameMenuItem as menuItem } from './menu';
import { startOverlay } from './overlay';
import { Settings } from './settings';
import { useBigPictureGames as bigPictureGames, useShelfGames as shelfGames } from './shelf';
import { load } from './store';

/**
 * Called by the patched shelf component on each render, with Steam's list.
 * @ffi
 */
export function useShelfGames(apps: any[]): any[] {
	return shelfGames(apps);
}

/**
 * Called by Big Picture's home on each render, with its app ids as JSON text
 * and Steam's hook that follows the data read.
 * @ffi
 */
export function useBigPictureGames(json: string, useObserved: any): string {
	return bigPictureGames(json, useObserved);
}

/**
 * Called by Steam's game menu on each render, with the games it is open for.
 * @ffi
 */
export function gameMenuItem(apps: any[]): any {
	return menuItem(apps);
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
