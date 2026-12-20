/**
 * Recent Games Cleaner, Steam client side.
 *
 * The backend's patches make the Recent Games shelf ask `shelfGames` for its
 * list, Big Picture's home ask `bigPictureGames`, and the menu of a game ask
 * `gameMenuItem` for one more entry. This side keeps the hidden games, adds the
 * hover eye on the shelf's covers and the settings panel.
 */

import { definePlugin, IconsModule } from 'millennium';
import { gameMenuItem as menuItem } from './menu';
import { startOverlay } from './overlay';
import { Settings } from './settings';
import { bigPictureList, shelfList } from './shelf';
import { load } from './store';

/**
 * Called by the patched shelf component on each render, with Steam's list.
 * @ffi
 */
export function shelfGames(apps: any[]): any[] {
	return shelfList(apps);
}

/**
 * Called by Big Picture's home on each render, with its app ids as JSON text.
 * @ffi
 */
export function bigPictureGames(json: string): string {
	return bigPictureList(json);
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
