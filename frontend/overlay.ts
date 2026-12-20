/**
 * The crossed-out eye shown over a game's cover when hovering it in the Recent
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

/** A crossed-out eye, drawn with the current text colour. */
const EYE_OFF_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.7 17.7 0 0 1-3.2 4.2"/><path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;

const CSS = `
.${BUTTON_CLASS} {
	position: absolute; top: 8px; right: 8px; z-index: 10;
	width: 28px; height: 28px; padding: 0; border: none; border-radius: 50%;
	display: flex; align-items: center; justify-content: center;
	background: rgba(0, 0, 0, 0.7); color: #fff;
	cursor: pointer; opacity: 0; transition: opacity .15s, background .15s;
}
[${CARD_ATTR}]:hover .${BUTTON_CLASS} { opacity: 1; }
.${BUTTON_CLASS}:hover { background: rgba(196, 48, 48, 0.95); }
`;

function fiberOf(el: Element): any {
	const key = Object.keys(el).find((k) => k.startsWith('__reactFiber'));
	return key ? (el as any)[key] : null;
}

/**
 * The Recent Games shelf: the list inside the collection "recent-games". Found
 * by what Steam's components hold, not by class names: those are scrambled
 * since December 2026, and the list's label depends on the language.
 */
function findShelf(doc: Document): HTMLElement | null {
	for (const el of Array.from(doc.querySelectorAll<HTMLElement>('[role="list"]'))) {
		for (let f = fiberOf(el), i = 0; f && i < 40; f = f.return, i++) {
			const id = f.memoizedProps?.strCollectionId ?? f.memoizedProps?.collectionId;
			if (id === SHELF_ID) return el;
			if (id) break;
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
		// On the cover itself: the card is its date line, then the cover.
		const host = (card.lastElementChild as HTMLElement | null) ?? card;
		if (doc.defaultView?.getComputedStyle(host).position === 'static') host.style.position = 'relative';
		const button = doc.createElement('button');
		button.className = BUTTON_CLASS;
		button.type = 'button';
		button.title = label;
		button.setAttribute('aria-label', label);
		button.innerHTML = EYE_OFF_SVG;
		// Capture the click before Steam's card opens the game page.
		const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
		button.addEventListener('mousedown', stop);
		button.addEventListener('click', (e) => {
			stop(e);
			const current = appOf(card) ?? app;
			hide(current.appid, 'untilPlayed', current.rt_recent_activity_time ?? 0);
		});
		host.appendChild(button);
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
