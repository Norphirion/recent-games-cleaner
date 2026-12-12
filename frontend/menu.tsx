/**
 * The entry added to a game's menu, in the library (right click) and in Big
 * Picture (the controller's Options button), where there is no hovering.
 */

import { MenuItem } from 'millennium';
import { texts } from './i18n';
import { AppOverview, getLastShelf } from './shelf';
import { getHidden, hide, show } from './store';

/** Hide for a game of the shelf, show again for a hidden one, nothing for the others. */
export function gameMenuItem(apps: AppOverview[]) {
	if (apps.length !== 1) return null;
	const { appid, rt_recent_activity_time } = apps[0];
	if (getHidden()[appid]) return <MenuItem onSelected={() => show(appid)}>{texts().showAgain}</MenuItem>;
	if (!getLastShelf().some((a) => a.appid === appid)) return null;
	return <MenuItem onSelected={() => hide(appid, 'untilPlayed', rt_recent_activity_time ?? 0)}>{texts().hide}</MenuItem>;
}
