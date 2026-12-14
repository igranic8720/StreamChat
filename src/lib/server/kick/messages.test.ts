import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { kickMessageFrom, toParts } from './messages.ts';

const name = fc.stringMatching(/^\w{1,12}$/);
const id = fc.integer({ min: 1, max: 99_999_999 });
const plain = fc.stringMatching(/^[^[\]]{0,20}$/);

describe('toParts (Kick [emote:ID:name] tokens)', () => {
	it('is the identity for text without emotes (no parts at all)', () => {
		fc.assert(
			fc.property(plain, (t) => {
				expect(toParts(t)).toEqual({ text: t });
			})
		);
	});

	it('round-trips: text shows emote names; parts contain every emote with the right image URL', () => {
		fc.assert(
			fc.property(fc.array(fc.tuple(plain, id, name), { minLength: 1, maxLength: 6 }), plain, (chunks, tail) => {
				const content = chunks.map(([t, i, n]) => `${t}[emote:${i}:${n}]`).join('') + tail;
				const { text, parts } = toParts(content);
				expect(text).toBe(chunks.map(([t, , n]) => t + n).join('') + tail);
				const emotes = parts!.filter((p) => p.t === 'e');
				expect(emotes).toHaveLength(chunks.length);
				emotes.forEach((e, k) => {
					expect((e as { url: string }).url).toBe(`https://files.kick.com/emotes/${chunks[k][1]}/fullsize`);
					expect(e).toMatchObject({ p: 'kick', name: chunks[k][2] });
				});
			})
		);
	});

	it('leaves malformed tokens alone', () => {
		expect(toParts('[emote:abc:x] [emote:1:] [emote:1]')).toEqual({ text: '[emote:abc:x] [emote:1:] [emote:1]' });
	});
});

describe('kickMessageFrom', () => {
	const frame = (d: object, event = 'App\\Events\\ChatMessageEvent') => ({ data: JSON.stringify({ event, data: JSON.stringify(d) }) });

	it('parses a normal chat message', () => {
		const m = kickMessageFrom(frame({ id: 'a1', content: 'hello', created_at: '2026-12-14T10:00:00Z', sender: { username: 'bob', identity: { color: '#FFD899' } } }))!;
		expect(m).toMatchObject({ id: 'a1', user: 'bob', color: '#FFD899', text: 'hello', time: Date.parse('2026-12-14T10:00:00Z') });
	});

	it('only accepts well-formed colours', () => {
		fc.assert(
			fc.property(fc.string(), (color) => {
				const m = kickMessageFrom(frame({ id: 1, content: 'x', sender: { username: 'u', identity: { color } } }))!;
				expect(m.color === '' || /^#[0-9a-f]{6}$/i.test(m.color)).toBe(true);
			})
		);
	});

	it('ignores other events and garbage without throwing', () => {
		expect(kickMessageFrom(frame({ content: 'x' }, 'App\\Events\\MessageDeletedEvent'))).toBeNull();
		expect(kickMessageFrom({ data: 'not json' })).toBeNull();
		expect(kickMessageFrom(null)).toBeNull();
		expect(kickMessageFrom(frame({ id: 1 }))).toBeNull();
		fc.assert(fc.property(fc.anything(), (v) => void kickMessageFrom(v)));
	});
});
