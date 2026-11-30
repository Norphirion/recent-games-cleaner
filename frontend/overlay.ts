/**
 * The small cross shown over a game's cover when hovering it in the Recent
 * Games shelf. The library lives in its own window, whose document is reached
 * through Steam's popup manager; it is watched so the crosses follow the shelf
 * as Steam re-renders it.
 */

import { texts } from './i18n';
import { hide } from './store';

const STYLE_ID = 'recent-games-cleaner-style';
const BUTTON_CLASS = 'recent-games-cleaner-hide';
const CARD_ATTR = 'data-recent-games-cleaner';
const SHELF_ID = 'recent-games';

const CSS = `
.${BUTTON_CLASS} {
	position: absolute; top: 6px; right: 6px; z-index: 10;
	width: 26px; height: 26px; padding: 0; border: none; border-radius: 50%;
	background: rgba(0, 0, 0, 0.7); color: #fff; font-size: 15px; line-height: 26px;
	cursor: pointer; opacity: 0; transition: opacity .15s, background .15s;
}
[${CARD_ATTR}]:hover .${BUTTON_CLASS} { opacity: 1; }
.${BUTTON_CLASS}:hover { background: rgba(196, 48, 48, 0.95); }
`;

function fiberOf(el: Element): any {
	const key = Object.keys(el).find((k) => k.startsWith('__reactFiber'));
	return key ? (el as any)[key] : null;
}

/** The Recent Games shelf: the showcase whose collection id is "recent-games". */
function findShelf(doc: Document): HTMLElement | null {
	for (const el of Array.from(doc.querySelectorAll<HTMLElement>('.ShowcaseOuter'))) {
		for (let f = fiberOf(el), i = 0; f && i < 8; f = f.return, i++) {
			const p = f.memoizedProps;
			if (p?.strCollectionId === SHELF_ID || p?.collectionId === SHELF_ID) return el;
		}
	}
	return null;
}

function appOf(card: Element): { appid: number; rt_recent_activity_time?: number } | null {
	for (let f = fiberOf(card), i = 0; f && i < 6; f = f.return, i++) {
		const app = f.memoizedProps?.app;
		if (app?.appid) return app;
	}
	return null;
}

function decorate(doc: Document) {
	const shelf = findShelf(doc);
	if (!shelf) return;
	const label = texts().hide;
	for (const card of Array.from(shelf.querySelectorAll<HTMLElement>('[role="listitem"]'))) {
		if (card.querySelector('.' + BUTTON_CLASS)) continue;
		const app = appOf(card);
		if (!app) continue;
		card.setAttribute(CARD_ATTR, '');
		if (doc.defaultView?.getComputedStyle(card).position === 'static') card.style.position = 'relative';
		const button = doc.createElement('button');
		button.className = BUTTON_CLASS;
		button.type = 'button';
		button.title = label;
		button.setAttribute('aria-label', label);
		button.textContent = '✕';
		// Capture the click before Steam's card opens the game page.
		const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
		button.addEventListener('mousedown', stop);
		button.addEventListener('click', (e) => {
			stop(e);
			const current = appOf(card) ?? app;
			hide(current.appid, 'untilPlayed', current.rt_recent_activity_time ?? 0);
		});
		card.appendChild(button);
	}
}

let watchedDoc: Document | null = null;
let observer: MutationObserver | null = null;

function attach() {
	const doc: Document | undefined = (window as any).g_PopupManager?.GetExistingPopup?.('SP Desktop_uid0')?.window?.document;
	if (!doc || doc === watchedDoc) return;
	observer?.disconnect();
	watchedDoc = doc;
	if (!doc.getElementById(STYLE_ID)) {
		const style = doc.createElement('style');
		style.id = STYLE_ID;
		style.textContent = CSS;
		doc.head.appendChild(style);
	}
	let scheduled = false;
	observer = new MutationObserver(() => {
		if (scheduled) return;
		scheduled = true;
		requestAnimationFrame(() => { scheduled = false; decorate(doc); });
	});
	observer.observe(doc.body, { childList: true, subtree: true });
	decorate(doc);
}

/** The library window can be closed and reopened: look for it regularly. */
export function startOverlay() {
	attach();
	setInterval(attach, 2000);
}
