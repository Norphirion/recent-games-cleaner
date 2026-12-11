/**
 * The list the Recent Games shelf shows.
 *
 * Steam's shelf only shows the games the client gives an "MRU" (most recently
 * used) number to, and only 20 have one. So hiding a game alone would leave a
 * gap. Instead the shelf gets the whole library sorted by recent activity, as
 * Steam sorts it, without the hidden games, cut to the size Steam would show.
 */

import { useSyncExternalStore } from 'react';
import { getHidden, getVersion, notify, show, subscribe } from './store';

export interface AppOverview {
	appid: number;
	display_name: string;
	rt_recent_activity_time?: number;
	app_type?: number;
}

/**
 * Library entries Steam's own shelf never shows: soundtracks (music) and
 * videos. Downloading a soundtrack gives it a recent activity time, so the
 * whole-library list used below would otherwise pick them up.
 */
const NOT_PLAYABLE = new Set([2048 /* video */, 8192 /* music */]);

/** What the shelf showed last, for the settings panel. */
let lastShelf: AppOverview[] = [];

/** Records the shelf's list; tells the settings panel when the games in it changed. */
function remember(list: AppOverview[]) {
	const before = lastShelf.map((a) => a.appid).join();
	lastShelf = list;
	// Not during render: let the panel re-render right after.
	if (list.map((a) => a.appid).join() !== before) queueMicrotask(notify);
}
export function getLastShelf(): AppOverview[] {
	return lastShelf;
}

/**
 * Called by the patched shelf component on each render, with Steam's list.
 * A React hook: it re-renders the shelf when the hidden games change. The
 * shelf is a MobX observer, so reading Steam's collections here also
 * re-renders it when Steam's data changes.
 */
export function useShelfGames(steamApps: AppOverview[]): AppOverview[] {
	useSyncExternalStore(subscribe, getVersion);
	const hidden = getHidden();
	const ids = Object.keys(hidden);
	if (!ids.length) {
		remember(steamApps);
		return steamApps;
	}

	// A game hidden "until played" that was played since comes back.
	const played: number[] = [];
	const all: AppOverview[] = (window as any).collectionStore?.allRecentAppsCollection?.visibleApps ?? steamApps;
	const out: AppOverview[] = [];
	for (const app of all) {
		if (out.length >= steamApps.length) break;
		if (!app.rt_recent_activity_time || NOT_PLAYABLE.has(app.app_type ?? 0)) continue;
		const entry = hidden[app.appid];
		if (entry) {
			if (entry.mode === 'untilPlayed' && app.rt_recent_activity_time > entry.at) played.push(app.appid);
			else continue;
		}
		out.push(app);
	}
	// Not during render: update the store right after.
	if (played.length) queueMicrotask(() => show(...played));
	remember(out);
	return out;
}
