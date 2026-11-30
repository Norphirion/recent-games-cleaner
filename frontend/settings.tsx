/**
 * The plugin's panel in Millennium's settings.
 *
 * Two sections with Steam's own section headers: the hidden games, then the
 * games in the shelf. Each game has a three-way switch on the right of its
 * name: Visible, Hidden (until played again), Hidden for good. Steam has no
 * segmented control of its own, so this one is drawn in Steam's colours.
 *
 * A click is over before the row moves, so a game changes section as soon as
 * its state changes.
 */

import { DialogButton, DialogControlsSection, DialogControlsSectionHeader, ErrorBoundary, Field } from 'millennium';
import { useSyncExternalStore } from 'react';
import { texts } from './i18n';
import { getLastShelf } from './shelf';
import { Mode, getHidden, getVersion, hide, setMode, show, subscribe } from './store';

type Level = 0 | 1 | 2;

const ACCENT = '#1a9fff';

function overview(appid: number): any {
	return (window as any).appStore?.GetAppOverviewByAppID?.(appid);
}

function nameOf(appid: number): string {
	return overview(appid)?.display_name ?? texts().unknown(appid);
}

function GameIcon({ appid }: { appid: number }) {
	const hash = overview(appid)?.icon_hash;
	if (!hash) return null;
	return (
		<img
			src={`https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg`}
			style={{ width: '20px', height: '20px', borderRadius: '3px', flex: '0 0 auto' }}
			alt=""
			// Some games have no icon on Steam's CDN: leave no gap.
			onError={(e) => { e.currentTarget.style.display = 'none'; }}
		/>
	);
}

function levelOf(appid: number): Level {
	const entry = getHidden()[appid];
	if (!entry) return 0;
	return entry.mode === 'forever' ? 2 : 1;
}

function setLevel(appid: number, level: Level) {
	if (level === levelOf(appid)) return;
	if (level === 0) return show(appid);
	const mode: Mode = level === 2 ? 'forever' : 'untilPlayed';
	if (getHidden()[appid]) return setMode(appid, mode);
	hide(appid, mode, overview(appid)?.rt_recent_activity_time ?? 0);
}

/** A pill with the three choices inside, the current one filled with Steam's blue. */
function LevelSwitch({ appid }: { appid: number }) {
	const t = texts();
	const level = levelOf(appid);
	const labels = [t.levelVisible, t.levelHidden, t.levelForeverShort];
	return (
		<div role="radiogroup" style={{ display: 'inline-flex', padding: '3px', gap: '2px', borderRadius: '999px', background: 'rgba(255, 255, 255, 0.08)', flex: '0 0 auto' }}>
			{labels.map((label, i) => {
				const on = i === level;
				return (
					<button
						key={i}
						type="button"
						role="radio"
						aria-checked={on}
						title={i === 2 ? t.levelForever : label}
						onClick={() => setLevel(appid, i as Level)}
						style={{
							border: 'none',
							borderRadius: '999px',
							padding: '5px 12px',
							fontSize: '12px',
							fontFamily: 'inherit',
							whiteSpace: 'nowrap',
							cursor: on ? 'default' : 'pointer',
							color: on ? '#fff' : 'rgba(255, 255, 255, 0.7)',
							background: on ? ACCENT : 'transparent',
							fontWeight: on ? 600 : 400,
						}}
					>
						{label}
					</button>
				);
			})}
		</div>
	);
}

function GameRow({ appid }: { appid: number }) {
	return (
		<Field
			// Steam's row keeps a narrow fixed right column, too small for the
			// switch in the quick access panel: name and switch share the label.
			label={
				// Side by side when there is room; in a narrow panel the switch
				// wraps under the name, aligned right, rather than crushing it.
				<div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 8px', width: '100%' }}>
					<span style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 140px', minWidth: 0 }}>
						<GameIcon appid={appid} />
						<span title={nameOf(appid)} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nameOf(appid)}</span>
					</span>
					<span style={{ marginLeft: 'auto' }}>
						<LevelSwitch appid={appid} />
					</span>
				</div>
			}
			bottomSeparator="standard"
		/>
	);
}

function Panel() {
	useSyncExternalStore(subscribe, getVersion);
	const t = texts();
	const hidden = getHidden();
	const hiddenIds = Object.keys(hidden).map(Number).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
	const shelfIds = getLastShelf().map((a) => a.appid).filter((id) => !hidden[id]);

	return (
		<>
			<DialogControlsSection>
				<DialogControlsSectionHeader>{`${t.hiddenTitle} (${hiddenIds.length})`}</DialogControlsSectionHeader>
				<Field description={hiddenIds.length ? t.levelsHint : t.hiddenNone} bottomSeparator="none">
					{hiddenIds.length > 1 && <DialogButton onClick={() => show(...hiddenIds)}>{t.showAll}</DialogButton>}
				</Field>
				{hiddenIds.map((id) => <GameRow key={id} appid={id} />)}
			</DialogControlsSection>

			<DialogControlsSection>
				<DialogControlsSectionHeader>{`${t.shelfTitle} (${shelfIds.length})`}</DialogControlsSectionHeader>
				<Field description={shelfIds.length ? t.shelfHint : t.shelfEmpty} bottomSeparator="none" />
				{shelfIds.map((id) => <GameRow key={id} appid={id} />)}
			</DialogControlsSection>
		</>
	);
}

export function Settings() {
	return (
		<ErrorBoundary>
			<Panel />
		</ErrorBoundary>
	);
}
