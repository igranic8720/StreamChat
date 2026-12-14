import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { isEmoteOnly } from './message.ts';
import type { ChatMessage, Part } from './types.ts';

const msg = (parts?: Part[], text = 'x'): ChatMessage => ({ platform: 'twitch', id: '1', user: 'u', color: '', text, action: false, time: 1, parts });
const emote: Part = { t: 'e', url: 'https://cdn.7tv.app/a', name: 'KEKW', p: '7tv' };

describe('isEmoteOnly', () => {
	it('is true for one emote, and for several separated by spaces', () => {
		expect(isEmoteOnly(msg([emote]))).toBe(true);
		expect(isEmoteOnly(msg([emote, { t: 't', v: ' ' }, emote, { t: 't', v: '  ' }, emote]))).toBe(true);
	});

	it('is false as soon as there is a word, or when there are no emotes at all', () => {
		expect(isEmoteOnly(msg([emote, { t: 't', v: ' lol' }]))).toBe(false);
		expect(isEmoteOnly(msg([{ t: 't', v: 'hello' }, emote]))).toBe(false);
		expect(isEmoteOnly(msg(undefined, 'plain text'))).toBe(false);
		expect(isEmoteOnly(msg([]))).toBe(false);
		expect(isEmoteOnly(msg([{ t: 't', v: '   ' }]))).toBe(false);
	});

	it('any message containing visible text is never emote-only', () => {
		fc.assert(
			fc.property(fc.array(fc.oneof(fc.constant(emote), fc.string().map((v): Part => ({ t: 't', v }))), { maxLength: 8 }), (parts) => {
				const hasWord = parts.some((p) => p.t === 't' && p.v.trim());
				if (hasWord) expect(isEmoteOnly(msg(parts))).toBe(false);
			})
		);
	});
});
