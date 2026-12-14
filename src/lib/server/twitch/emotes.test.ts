import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { tokenize, type Emote } from './emotes.ts';
import { cleanParts } from '../../shared/parse.ts';
import type { Part } from '../../shared/types.ts';

/** What a reader would see: text as-is, emotes as their name. */
const readable = (parts: Part[]) => parts.map((p) => (p.t === 't' ? p.v : p.name)).join('');

// Words include astral-plane characters, which are 2 UTF-16 units but 1 code point
// (the bug class behind Twitch emote offsets being wrong after an emoji).
const word = fc.stringMatching(/^[a-zA-Z0-9\u{1F600}\u{1F389}]{1,8}$/u);
const sentence = fc.array(word, { minLength: 1, maxLength: 12 });

const emoteFor = (name: string): Emote => ({ name, url: `https://cdn.7tv.app/emote/${name}/2x.webp`, provider: '7tv' });

describe('tokenize', () => {
	it('returns undefined when the message has no emotes', () => {
		fc.assert(
			fc.property(sentence, (words) => {
				expect(tokenize(words.join(' '), undefined, new Map())).toBeUndefined();
			})
		);
	});

	it('third-party emotes: round-trips the text and finds exactly the emote words', () => {
		fc.assert(
			fc.property(sentence, fc.array(fc.boolean(), { minLength: 12, maxLength: 12 }), (words, flags) => {
				const emoteWords = new Set(words.filter((_, i) => flags[i]));
				const third = new Map([...emoteWords].map((w) => [w, emoteFor(w)] as const));
				const text = words.join(' ');
				const parts = tokenize(text, undefined, third);
				const expected = words.filter((w) => emoteWords.has(w)).length;
				if (expected === 0) {
					expect(parts).toBeUndefined();
				} else {
					expect(readable(parts!)).toBe(text);
					expect(parts!.filter((p) => p.t === 'e')).toHaveLength(expected);
				}
			})
		);
	});

	it('Twitch emote ranges are code-point offsets, even after astral characters', () => {
		fc.assert(
			fc.property(sentence, fc.nat(), (words, pick) => {
				const i = pick % words.length;
				const chars = (s: string) => Array.from(s).length;
				const start = words.slice(0, i).reduce((n, w) => n + chars(w) + 1, 0);
				const end = start + chars(words[i]) - 1;
				const text = words.join(' ');
				const parts = tokenize(text, `25:${start}-${end}`, new Map());
				expect(parts).toBeDefined();
				expect(readable(parts!)).toBe(text);
				const emotes = parts!.filter((p) => p.t === 'e');
				expect(emotes).toHaveLength(1);
				expect(emotes[0]).toMatchObject({ name: words[i], p: 'twitch' });
				expect((emotes[0] as { url: string }).url).toContain('/emoticons/v2/25/');
			})
		);
	});

	it('ignores malformed or out-of-range emote tags instead of throwing', () => {
		fc.assert(
			fc.property(fc.string(), fc.string(), (text, tag) => {
				const parts = tokenize(text, tag, new Map());
				if (parts) expect(readable(parts)).toBe(text);
			})
		);
	});

	it('handles multiple Twitch emotes and a third-party emote in one message', () => {
		const parts = tokenize('Kappa hi Kappa gg', '25:0-4,9-13', new Map([['gg', emoteFor('gg')]]))!;
		expect(parts.filter((p) => p.t === 'e').map((p) => (p as { p: string }).p)).toEqual(['twitch', 'twitch', '7tv']);
		expect(readable(parts)).toBe('Kappa hi Kappa gg');
	});
});

describe('cleanParts', () => {
	it('never lets an image from an unknown host through (the overlay renders these)', () => {
		fc.assert(
			fc.property(fc.webUrl(), (url) => {
				const host = new URL(url).hostname;
				const allowed = ['static-cdn.jtvnw.net', 'cdn.7tv.app', 'cdn.frankerfacez.com', 'files.kick.com', 'yt3.ggpht.com', 'yt3.googleusercontent.com'];
				const out = cleanParts([{ t: 'e', url, name: 'x' }]);
				if (!allowed.includes(host) || !url.startsWith('https:')) expect(out).toBeUndefined();
			})
		);
	});

	it('keeps allowed https emotes and text, drops plain http and bad entries', () => {
		const out = cleanParts([
			{ t: 't', v: 'hi' },
			{ t: 'e', url: 'https://files.kick.com/emotes/1/fullsize', name: 'a', p: 'kick' },
			{ t: 'e', url: 'http://files.kick.com/emotes/1/fullsize', name: 'insecure' },
			{ t: 'e', url: 'https://evil.example/x.png', name: 'evil' },
			{ t: 'e', url: 5, name: 'bad' },
			null,
			'junk'
		])!;
		expect(out.map((p) => (p.t === 't' ? p.v : p.name))).toEqual(['hi', 'a']);
	});

	it('is bounded and total: any input yields undefined or a short valid list', () => {
		fc.assert(
			fc.property(fc.anything(), (v) => {
				const out = cleanParts(v);
				if (out) expect(out.length).toBeLessThanOrEqual(300);
			})
		);
		expect(cleanParts(new Array(1000).fill({ t: 't', v: 'x' }))).toHaveLength(300);
	});
});
