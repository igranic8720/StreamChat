import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PLATFORMS, PLATFORM_IDS, normalizeChannel, parseVideoId } from './platforms.ts';

const id = fc.stringMatching(/^[A-Za-z0-9_-]{11}$/);

describe('parseVideoId', () => {
	it('finds the id in every URL form, preserving case (IDs are case-sensitive)', () => {
		fc.assert(
			fc.property(id, (v) => {
				for (const input of [v, ` ${v} `, `https://www.youtube.com/watch?v=${v}`, `https://www.youtube.com/watch?v=${v}&t=5s`, `https://youtube.com/watch?feature=share&v=${v}`, `https://youtu.be/${v}`, `https://youtu.be/${v}?si=abc`, `https://www.youtube.com/live/${v}`, `https://www.youtube.com/embed/${v}`, `https://www.youtube.com/shorts/${v}`]) {
					expect(parseVideoId(input)).toBe(v);
				}
			})
		);
	});

	it('returns null or a valid id for any input, never throws', () => {
		fc.assert(
			fc.property(fc.string(), (s) => {
				const out = parseVideoId(s);
				if (out !== null) expect(out).toMatch(/^[\w-]{11}$/);
			})
		);
		expect(parseVideoId('')).toBeNull();
		expect(parseVideoId('https://example.com/')).toBeNull();
		expect(parseVideoId('too-short')).toBeNull();
	});
});

describe('normalizeChannel', () => {
	it('lowercases and strips # for Twitch and Kick, and rejects invalid names', () => {
		expect(normalizeChannel('twitch', ' #XQC ')).toBe('xqc');
		expect(normalizeChannel('kick', 'A-b_c')).toBe('a-b_c');
		expect(normalizeChannel('twitch', 'bad name')).toBeNull();
		expect(normalizeChannel('twitch', 'x'.repeat(26))).toBeNull();
		expect(normalizeChannel('twitch', 5)).toBeNull();
	});

	it('keeps YouTube IDs case-sensitive and accepts URLs', () => {
		expect(normalizeChannel('youtube', 'https://youtu.be/c4C7SsB_15g')).toBe('c4C7SsB_15g');
		expect(normalizeChannel('youtube', 'c4C7SsB_15g')).toBe('c4C7SsB_15g');
		expect(normalizeChannel('youtube', 'nope')).toBeNull();
	});

	it('only ever returns something the platform accepts, and is idempotent', () => {
		fc.assert(
			fc.property(fc.constantFrom(...PLATFORM_IDS), fc.string(), (p, s) => {
				const out = normalizeChannel(p, s);
				if (out) {
					expect(PLATFORMS[p].channel.test(out)).toBe(true);
					expect(normalizeChannel(p, out)).toBe(out);
				}
			})
		);
	});
});
