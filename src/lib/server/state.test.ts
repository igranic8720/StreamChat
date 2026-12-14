import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanSources, parseFeatured } from '../shared/parse.ts';
import { feature, shared } from './state.ts';

const { featured, settings } = shared;
import type { ChatMessage } from '../shared/types.ts';

const msg = (id: string): ChatMessage => ({ platform: 'twitch', id, user: 'u', color: '', text: 't', action: false, time: 1 });

describe('feature() auto-clear', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		settings.set({ sound: 'pop', volume: 0.8, seconds: 3 });
		feature(null);
	});
	afterEach(() => {
		feature(null);
		vi.useRealTimers();
	});

	it('clears itself after the configured time plus the 0.5s countdown-bar buffer', () => {
		const m = msg('a');
		feature(m);
		vi.advanceTimersByTime(3499);
		expect(featured.get()).toBe(m);
		vi.advanceTimersByTime(2);
		expect(featured.get()).toBeNull();
	});

	it('featuring another message restarts the timer instead of clearing early', () => {
		feature(msg('a'));
		vi.advanceTimersByTime(2000);
		const b = msg('b');
		feature(b);
		vi.advanceTimersByTime(2000);
		expect(featured.get()).toBe(b);
		vi.advanceTimersByTime(1600);
		expect(featured.get()).toBeNull();
	});

	it('clearing by hand cancels the timer, so it cannot clear a later message early', () => {
		feature(msg('a'));
		feature(null);
		const b = msg('b');
		vi.advanceTimersByTime(1000);
		feature(b);
		vi.advanceTimersByTime(3000);
		expect(featured.get()).toBe(b);
	});

	it('uses the time setting that is current when the message is featured', () => {
		settings.set({ sound: 'pop', volume: 0.8, seconds: 10 });
		feature(msg('a'));
		vi.advanceTimersByTime(10_000);
		expect(featured.get()).not.toBeNull();
		vi.advanceTimersByTime(600);
		expect(featured.get()).toBeNull();
	});
});

describe('parseFeatured (untrusted input from the overlay API)', () => {
	const base = { platform: 'kick', id: 'x', user: 'u', text: 'hi' };

	it('caps lengths and only keeps valid colours, for any input', () => {
		fc.assert(
			fc.property(fc.string({ maxLength: 2000 }), fc.string({ maxLength: 2000 }), fc.string(), (user, text, color) => {
				const m = parseFeatured({ ...base, user, text, color });
				if (m) {
					expect(m.user.length).toBeLessThanOrEqual(100);
					expect(m.text.length).toBeLessThanOrEqual(600);
					expect(m.color === '' || /^#[0-9a-fA-F]{3,8}$/.test(m.color)).toBe(true);
				}
			})
		);
	});

	it('rejects unknown platforms and messages without an id or text', () => {
		expect(parseFeatured({ ...base, platform: 'myspace' })).toBeNull();
		expect(parseFeatured({ ...base, id: '' })).toBeNull();
		expect(parseFeatured({ ...base, text: '' })).toBeNull();
		expect(parseFeatured(null)).toBeNull();
		fc.assert(fc.property(fc.anything(), (v) => void parseFeatured(v)));
	});

	it('accepts all three platforms', () => {
		for (const platform of ['twitch', 'youtube', 'kick']) expect(parseFeatured({ ...base, platform })).toMatchObject({ platform });
	});

	it('strips emote images from unapproved hosts', () => {
		const m = parseFeatured({ ...base, parts: [{ t: 'e', url: 'https://evil.example/x.png', name: 'x' }, { t: 't', v: 'ok' }] })!;
		expect(m.parts).toEqual([{ t: 't', v: 'ok' }]);
	});
});

describe('cleanSources', () => {
	it('every field is null or a well-formed channel, for any input at all', () => {
		fc.assert(
			fc.property(fc.anything(), (v) => {
				const s = cleanSources(v);
				expect(s.twitch === null || /^\w{1,25}$/.test(s.twitch)).toBe(true);
				expect(s.youtube === null || /^[\w-]{11}$/.test(s.youtube)).toBe(true);
				expect(s.kick === null || /^[\w-]{1,25}$/.test(s.kick)).toBe(true);
			})
		);
	});

	it('keeps valid channels and drops invalid ones independently', () => {
		expect(cleanSources({ twitch: 'lirik', youtube: 'c4C7SsB_15g', kick: 'a-b_c' })).toEqual({ twitch: 'lirik', youtube: 'c4C7SsB_15g', kick: 'a-b_c' });
		expect(cleanSources({ twitch: 'bad name!', youtube: 'short', kick: 5 })).toEqual({ twitch: null, youtube: null, kick: null });
		expect(cleanSources({ twitch: 'ok' })).toEqual({ twitch: 'ok', youtube: null, kick: null });
	});
});
