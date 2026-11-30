/** The plugin's panel in Millennium's settings. */

import { DialogButton, Field, Toggle } from 'millennium';
import { useSyncExternalStore } from 'react';
import { texts } from './i18n';
import { getLastShelf } from './shelf';
import { getHidden, getVersion, hide, setMode, show, subscribe } from './store';

function nameOf(appid: number): string {
	return (window as any).appStore?.GetAppOverviewByAppID?.(appid)?.display_name ?? texts().unknown(appid);
}

export function Settings() {
	useSyncExternalStore(subscribe, getVersion);
	const t = texts();
	const hidden = getHidden();
	const ids = Object.keys(hidden).map(Number).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
	const shelf = getLastShelf();

	return (
		<>
			<Field label={t.hiddenTitle} description={ids.length ? t.foreverHint : t.hiddenNone} bottomSeparator="standard">
				{ids.length > 1 && <DialogButton onClick={() => show(...ids)}>{t.showAll}</DialogButton>}
			</Field>
			{ids.map((id) => (
				<Field key={id} label={nameOf(id)} bottomSeparator="standard">
					<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
						<span style={{ fontSize: '12px', opacity: 0.8 }}>{t.forever}</span>
						<Toggle value={hidden[id].mode === 'forever'} onChange={(on: boolean) => setMode(id, on ? 'forever' : 'untilPlayed')} />
						<DialogButton style={{ minWidth: 'auto' }} onClick={() => show(id)}>{t.show}</DialogButton>
					</div>
				</Field>
			))}

			<Field label={t.shelfTitle} description={t.shelfHint} bottomSeparator="standard" />
			{shelf.map((app) => (
				<Field key={app.appid} label={app.display_name} bottomSeparator="none">
					<DialogButton style={{ minWidth: 'auto' }} onClick={() => hide(app.appid, 'forever', app.rt_recent_activity_time ?? 0)}>
						{t.hideForever}
					</DialogButton>
				</Field>
			))}
		</>
	);
}
