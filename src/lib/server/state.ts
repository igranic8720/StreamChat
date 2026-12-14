import { SHARED, SHARED_KEYS, type Shared, type SharedKey } from '../shared/state.ts';
import type { ChatMessage } from '../shared/types.ts';
import { liveValue, type Live } from './live.ts';

/** The shared values, live in the server's memory. */
export const shared = Object.fromEntries(SHARED_KEYS.map((key) => [key, liveValue(key, SHARED[key].empty)])) as unknown as { [K in SharedKey]: Live<Shared[K]> };

const g = globalThis as unknown as { __featuredTimer?: ReturnType<typeof setTimeout>; __boot?: string };

/** Different for every run of the server, so open pages can tell it was restarted (maybe updated). */
export const boot = (g.__boot ??= crypto.randomUUID());

/** Features a message (or clears with null). A featured message clears itself after the configured time. */
export function feature(msg: ChatMessage | null) {
	clearTimeout(g.__featuredTimer);
	shared.featured.set(msg);
	if (msg) {
		// A little extra so the overlay's countdown bar finishes before the exit animation starts.
		g.__featuredTimer = setTimeout(() => {
			if (shared.featured.get() === msg) shared.featured.set(null);
		}, shared.settings.get().seconds * 1000 + 500);
	}
}

/** Stores a value that has already been checked (see `SHARED`). */
export function update<K extends SharedKey>(key: K, value: Shared[K]) {
	if (key === 'featured') feature(value as ChatMessage | null);
	else (shared[key] as Live<Shared[K]>).set(value);
}
