import { DEFAULT_FOCUS, validateFocus, type FocusSettings } from './focus.ts';
import { DEFAULT_LOOK, validateLook, type Look } from './look.ts';
import { DEFAULT_PACE, validatePace, type Pace } from './pace.ts';
import { cleanSources, parseFeatured } from './parse.ts';
import { NO_SOURCES } from './platforms.ts';
import type { ActiveSources, ChatMessage } from './types.ts';

/** Everything the control panel shares with the overlays, through the server. */
export type Shared = {
	/** The message on /focused. */
	featured: ChatMessage | null;
	/** The channels connected in the panel; /chat follows them. */
	sources: ActiveSources;
	settings: FocusSettings;
	pace: Pace;
	look: Look;
};
export type SharedKey = keyof Shared;

/**
 * For each shared value: what it is before anyone sets it, and how to read it from untrusted input
 * (undefined = reject). A new shared setting is added to `Shared` and here; the server, the stream
 * and the client all work from this table.
 */
export const SHARED: { [K in SharedKey]: { empty: Shared[K]; parse(input: unknown): Shared[K] | undefined } } = {
	featured: { empty: null, parse: (v) => (v === null ? null : (parseFeatured(v) ?? undefined)) },
	sources: { empty: NO_SOURCES, parse: cleanSources },
	settings: { empty: DEFAULT_FOCUS, parse: (v) => validateFocus(v) ?? undefined },
	pace: { empty: DEFAULT_PACE, parse: (v) => (v && typeof v === 'object' ? validatePace(v) : undefined) },
	look: { empty: DEFAULT_LOOK, parse: (v) => (v && typeof v === 'object' ? validateLook(v) : undefined) }
};
export const SHARED_KEYS = Object.keys(SHARED) as SharedKey[];
