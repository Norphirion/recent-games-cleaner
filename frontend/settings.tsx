/**
 * The plugin's panel in Millennium's settings.
 *
 * Two sections with Steam's own section headers: the hidden games, then the
 * games in the shelf. Each game has Steam's three-notch slider: Visible,
 * Hidden (until played again), Hidden for good.
 *
 * A game never moves from one section to the other while the panel is open:
 * removing the row being dragged would pull it out from under the user. The
 * sections are recomputed the next time the panel opens.
 */

import { DialogButton, DialogControlsSection, DialogControlsSectionHeader, ErrorBoundary, Field, SliderField } from 'millennium';
import { useState, useSyncExternalStore } from 'react';
import { texts } from './i18n';
import { getLastShelf } from './shelf';
import { Mode, getHidden, getVersion, hide, setMode, show, subscribe } from './store';

type Level = 0 | 1 | 2;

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

function setLevel(appid: number, level: number) {
	if (level === levelOf(appid)) return;
	if (level === 0) return show(appid);
	const mode: Mode = level === 2 ? 'forever' : 'untilPlayed';
	if (getHidden()[appid]) return setMode(appid, mode);
	hide(appid, mode, overview(appid)?.rt_recent_activity_time ?? 0);
}

/** The three positions spelled out under the slider: Steam's desktop slider draws no notch labels. */
function LevelLabels({ level }: { level: Level }) {
	const t = texts();
	const labels = [t.levelVisible, t.levelHidden, t.levelForever];
	return (
		<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '2px' }}>
			{labels.map((label, i) => (
				<span key={i} style={{ color: i === level ? '#fff' : 'rgba(255,255,255,0.45)', fontWeight: i === level ? 600 : 400, textAlign: i === 0 ? 'left' : i === 1 ? 'center' : 'right', flex: 1 }}>
					{label}
				</span>
			))}
		</div>
	);
}

function GameRow({ appid }: { appid: number }) {
	const t = texts();
	const level = levelOf(appid);
	return (
		<SliderField
			label={
				<span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
					<GameIcon appid={appid} />
					{nameOf(appid)}
				</span>
			}
			description={<LevelLabels level={level} />}
			value={level}
			min={0}
			max={2}
			step={1}
			notchCount={3}
			notchTicksVisible
			notchLabels={[
				{ notchIndex: 0, label: t.levelVisible, value: 0 },
				{ notchIndex: 1, label: t.levelHidden, value: 1 },
				{ notchIndex: 2, label: t.levelForever, value: 2 },
			]}
			onChange={(v: number) => setLevel(appid, Math.round(v))}
			bottomSeparator="standard"
		/>
	);
}

function Panel() {
	useSyncExternalStore(subscribe, getVersion);
	const t = texts();
	// Which game goes in which section is fixed when the panel opens.
	const [sections] = useState(() => {
		const hiddenIds = Object.keys(getHidden()).map(Number).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
		const shelfIds = getLastShelf().map((a) => a.appid).filter((id) => !hiddenIds.includes(id));
		return { hiddenIds, shelfIds };
	});
	const stillHidden = sections.hiddenIds.filter((id) => getHidden()[id]);

	return (
		<>
			<DialogControlsSection>
				<DialogControlsSectionHeader>{t.hiddenTitle}</DialogControlsSectionHeader>
				<Field description={sections.hiddenIds.length ? t.levelsHint : t.hiddenNone} bottomSeparator="none">
					{stillHidden.length > 1 && <DialogButton onClick={() => show(...stillHidden)}>{t.showAll}</DialogButton>}
				</Field>
				{sections.hiddenIds.map((id) => <GameRow key={id} appid={id} />)}
			</DialogControlsSection>

			<DialogControlsSection>
				<DialogControlsSectionHeader>{t.shelfTitle}</DialogControlsSectionHeader>
				<Field description={sections.shelfIds.length ? t.shelfHint : t.shelfEmpty} bottomSeparator="none" />
				{sections.shelfIds.map((id) => <GameRow key={id} appid={id} />)}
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
