/**
 * The hidden games, saved in Millennium's plugin config so they survive restarts.
 *
 * Two modes:
 * - "untilPlayed": hidden until the game is played again. The game's recent
 *   activity time is noted when it is hidden; once Steam reports a newer one,
 *   the game comes back on its own.
 * - "forever": stays hidden until shown again from the settings.
 */

import { pluginConfig, subscribePluginConfig } from 'millennium';

export type Mode = 'untilPlayed' | 'forever';

export interface HiddenGame {
	mode: Mode;
	/** The game's rt_recent_activity_time when it was hidden. */
	at: number;
}

const CONFIG_KEY = 'hidden';

let hidden: Record<number, HiddenGame> = {};
let version = 0;
const listeners = new Set<() => void>();

function changed() {
	version++;
	for (const l of listeners) l();
	// The patched parts of Steam cannot import this module: see main.lua.
	(window as any).recentGamesCleanerVersion = version;
	window.dispatchEvent(new Event('recent-games-cleaner'));
}

/** Something the panel shows changed (the games in the shelf): re-render the listeners. */
export function notify() {
	changed();
}

export function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

/** Changes on every update: lets React components re-render when the list changes. */
export function getVersion(): number {
	return version;
}

export function getHidden(): Readonly<Record<number, HiddenGame>> {
	return hidden;
}

function parse(raw: unknown): Record<number, HiddenGame> {
	if (typeof raw !== 'string') return {};
	try {
		const v = JSON.parse(raw);
		return v && typeof v === 'object' ? v : {};
	} catch {
		return {};
	}
}

async function save() {
	// The config API stores text: the list is kept as JSON.
	await pluginConfig.set(CONFIG_KEY, JSON.stringify(hidden));
}

export async function load() {
	hidden = parse(await pluginConfig.get<string | undefined>(CONFIG_KEY));
	changed();
	// Edits from another window (the settings panel lives elsewhere) stay in sync.
	subscribePluginConfig((key, value) => {
		if (key !== CONFIG_KEY) return;
		hidden = parse(value);
		changed();
	});
}

export function hide(appid: number, mode: Mode, activityTime: number) {
	hidden = { ...hidden, [appid]: { mode, at: activityTime } };
	changed();
	save();
}

export function setMode(appid: number, mode: Mode) {
	const entry = hidden[appid];
	if (!entry || entry.mode === mode) return;
	hidden = { ...hidden, [appid]: { ...entry, mode } };
	changed();
	save();
}

export function show(...appids: number[]) {
	const next = { ...hidden };
	let any = false;
	for (const id of appids) if (id in next) { delete next[id]; any = true; }
	if (!any) return;
	hidden = next;
	changed();
	save();
}
