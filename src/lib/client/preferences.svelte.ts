import { DEFAULT_FOCUS, validateFocus, type FocusSettings } from '../shared/focus.ts';
import { DEFAULT_LOOK, validateLook, type Look } from '../shared/look.ts';
import { DEFAULT_PACE, validatePace, type Pace } from '../shared/pace.ts';
import type { Platform } from '../shared/types.ts';
import type { AppState } from './app-state.svelte.ts';

/** localStorage keys. Renaming one loses what people have saved. */
const KEY = {
	channel: (p: Platform) => `streamchat:${p}`,
	focus: 'streamchat:sound',
	pace: 'streamchat:pace',
	look: 'streamchat:look',
	lane: 'streamchat:lane'
};

/** The saved JSON, or null if there is none or it is damaged. */
function read(key: string): any {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

/**
 * The control panel's choices: remembered between visits, and shared with the overlays where they
 * need them. Call `load` once in the browser.
 */
export class Preferences {
	pace = $state.raw<Pace>(DEFAULT_PACE);
	look = $state.raw<Look>(DEFAULT_LOOK);
	/** Whether emote-only messages get their own lane (this window only). */
	lane = $state(false);

	#app: AppState;

	constructor(app: AppState) {
		this.#app = app;
	}

	load() {
		this.pace = validatePace(read(KEY.pace));
		this.look = validateLook(read(KEY.look));
		this.lane = localStorage.getItem(KEY.lane) === '1';
		this.#app.publish('pace', this.pace);
		this.#app.publish('look', this.look);
		// Older saves had no message time.
		const saved = { ...DEFAULT_FOCUS, ...read(KEY.focus) };
		// The pull cord briefly had variants with a hum ("neon1" to "neon5").
		if (/^neon\d$/.test(saved.sound)) saved.sound = 'neon';
		const focus = validateFocus(saved);
		if (focus) this.#app.publish('settings', focus);
	}

	setFocus(next: FocusSettings) {
		write(KEY.focus, next);
		this.#app.publish('settings', next);
	}

	setPace(next: Pace) {
		this.pace = next;
		write(KEY.pace, next);
		this.#app.publish('pace', next);
	}

	setLook(next: Look) {
		this.look = next;
		write(KEY.look, next);
		this.#app.publish('look', next);
	}

	setLane(on: boolean) {
		this.lane = on;
		localStorage.setItem(KEY.lane, on ? '1' : '0');
	}

	channel = (p: Platform) => localStorage.getItem(KEY.channel(p)) ?? '';
	saveChannel = (p: Platform, channel: string) => localStorage.setItem(KEY.channel(p), channel);
}
