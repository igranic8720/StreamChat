/**
 * The looks the overlays can have. Each exists for both the on-screen chat and the focused message,
 * chosen separately. "classic" is built in; every other id has a CSS file in styles/chat and styles/focus.
 */
export const STYLES = [
	['classic', 'Classic'],
	['minimal', 'Minimal'],
	['neon', 'Neon'],
	['glass', 'Glass'],
	['terminal', 'Terminal'],
	['comic', 'Comic'],
	['synthwave', 'Synthwave'],
	['paper', 'Paper'],
	['lowerthird', 'Lower third'],
	['bubble', 'Speech bubble'],
	['gold', 'Gold']
] as const;

/** `focusSize` is the most of the OBS source the focused message may fill, in percent. */
export type Look = { focus: string; chat: string; focusSize: number };
export const DEFAULT_LOOK: Look = { focus: 'classic', chat: 'classic', focusSize: 90 };
export const MIN_FOCUS_SIZE = 30;
export const MAX_FOCUS_SIZE = 100;

/** Reads a saved or posted look, falling back to the defaults for anything unknown or out of range. */
export function validateLook(v: any): Look {
	const known = (id: unknown) => (STYLES.some(([k]) => k === id) ? (id as string) : null);
	const size = Math.round(Number(v?.focusSize));
	return {
		focus: known(v?.focus) ?? DEFAULT_LOOK.focus,
		chat: known(v?.chat) ?? DEFAULT_LOOK.chat,
		focusSize: size >= MIN_FOCUS_SIZE && size <= MAX_FOCUS_SIZE ? size : DEFAULT_LOOK.focusSize
	};
}
