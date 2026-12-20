/**
 * The list the Recent Games shelf shows.
 *
 * Steam's shelf only shows the games the client gives an "MRU" (most recently
 * used) number to, and only 20 have one. So hiding a game alone would leave a
 * gap. Instead the shelf gets the whole library sorted by recent activity, as
 * Steam sorts it, without the hidden games, cut to the size Steam would show.
 */

import { getHidden, notify, show } from './store';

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

/** Hidden now, and not played again since when hidden "until played". */
function staysHidden(app: AppOverview, played: number[]): boolean {
	const entry = getHidden()[app.appid];
	if (!entry) return false;
	if (entry.mode === 'untilPlayed' && (app.rt_recent_activity_time ?? 0) > entry.at) {
		played.push(app.appid);
		return false;
	}
	return true;
}

/** The whole library, most recent activity first, as Steam sorts it. */
function libraryByActivity(): AppOverview[] | undefined {
	// Steam throws here when the library is not ready: its own list is then kept,
	// rather than taking the whole home page down.
	try {
		return (window as any).collectionStore?.allRecentAppsCollection?.visibleApps;
	} catch {
		return undefined;
	}
}

const canFillShelf = (app: AppOverview) => !!app.rt_recent_activity_time && !NOT_PLAYABLE.has(app.app_type ?? 0);

/** Games played again come back: updates the store right after the render, not during it. */
function bringBack(played: number[]) {
	if (played.length) queueMicrotask(() => show(...played));
}

/**
 * Called by the patched shelf component on each render, with Steam's list.
 * Not a React hook: the patch itself follows the hidden games (see main.lua).
 * The shelf is a MobX observer, so reading Steam's collections here re-renders
 * it when Steam's data changes.
 */
export function shelfList(steamApps: AppOverview[]): AppOverview[] {
	if (!Object.keys(getHidden()).length) {
		remember(steamApps);
		return steamApps;
	}

	const played: number[] = [];
	const out: AppOverview[] = [];
	for (const app of libraryByActivity() ?? steamApps) {
		if (out.length >= steamApps.length) break;
		if (!canFillShelf(app) || staysHidden(app, played)) continue;
		out.push(app);
	}
	bringBack(played);
	remember(out);
	return out;
}

/**
 * Called by Big Picture's home on each render, with its list of app ids as
 * JSON text. The patch calls it inside Steam's hook that re-renders when the
 * data read changes: that component is not a MobX observer, unlike the shelf.
 *
 * Steam orders this list by what was launched on this PC. It is replaced with
 * the shelf's: same games, same order in both modes.
 *
 * While a game runs, the list starts with it, followed by a 0 that draws a
 * separator: that game always stays, hidden or not.
 */
export function bigPictureList(json: string): string {
	const overview = (id: number): AppOverview | undefined => (window as any).appStore?.GetAppOverviewByAppID?.(id);
	const ids: number[] = JSON.parse(json);
	const library = libraryByActivity();
	let shown = ids;
	if (library?.length) {
		const out = ids[1] === 0 ? ids.slice(0, 2) : [];
		const running = out[0];
		const played: number[] = [];
		for (const app of library) {
			if (out.length >= ids.length) break;
			if (app.appid === running || !canFillShelf(app) || staysHidden(app, played)) continue;
			out.push(app.appid);
		}
		// Little played yet: the games Steam picked, installed or just bought, stay.
		for (const id of ids) {
			if (out.length >= ids.length) break;
			const app = overview(id);
			if (app && !out.includes(id) && !staysHidden(app, played)) out.push(id);
		}
		bringBack(played);
		shown = out;
	}
	remember(shown.map(overview).filter((a): a is AppOverview => !!a));
	return JSON.stringify(shown);
}
