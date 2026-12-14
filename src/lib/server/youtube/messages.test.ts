import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { chatStartFrom, fromRuns, messagesFromActions, type Run } from './messages.ts';

const text = fc.string({ maxLength: 12 });
const customEmoji = fc.stringMatching(/^[a-z]{1,8}$/).map((n): Run => ({ emoji: { isCustomEmoji: true, shortcuts: [`:${n}:`], image: { thumbnails: [{ url: `https://yt3.ggpht.com/${n}=w24` }, { url: `https://yt3.ggpht.com/${n}=w48` }] } } }));
const stdEmoji = fc.constantFrom('😀', '🚀', '👏').map((e): Run => ({ emoji: { emojiId: e, shortcuts: [':x:'] } }));
const runs = fc.array(fc.oneof(text.map((t): Run => ({ text: t })), customEmoji, stdEmoji), { maxLength: 10 });

describe('fromRuns', () => {
	it('text is the prefix plus every run as displayed; custom emoji become named image parts', () => {
		fc.assert(
			fc.property(runs, fc.constantFrom('', '[$5.00] '), (rs, prefix) => {
				const out = fromRuns(rs, prefix);
				const expected = prefix + rs.map((r) => r.text ?? (r.emoji!.isCustomEmoji ? r.emoji!.shortcuts![0] : r.emoji!.emojiId)).join('');
				expect(out.text).toBe(expected);
				const custom = rs.filter((r) => r.emoji?.isCustomEmoji).length;
				if (custom === 0) expect(out.parts).toBeUndefined();
				else {
					expect(out.parts!.filter((p) => p.t === 'e')).toHaveLength(custom);
					expect(out.parts!.map((p) => (p.t === 't' ? p.v : p.name)).join('')).toBe(expected);
				}
			})
		);
	});

	it('uses the largest thumbnail for custom emoji', () => {
		const { parts } = fromRuns([{ emoji: { isCustomEmoji: true, shortcuts: [':a:'], image: { thumbnails: [{ url: 'https://yt3.ggpht.com/small' }, { url: 'https://yt3.ggpht.com/big' }] } } }]);
		expect(parts![0]).toMatchObject({ url: 'https://yt3.ggpht.com/big', name: ':a:', p: 'youtube' });
	});
});

describe('chatStartFrom', () => {
	const page = (chat: string) => `..."INNERTUBE_API_KEY":"KEY123","INNERTUBE_CONTEXT_CLIENT_VERSION":"2.2026"... ${chat} ...`;

	it('extracts key, version and the chat continuation', () => {
		expect(chatStartFrom(page('"liveChatRenderer":{"continuations":[{"reloadContinuationData":{"continuation":"CONT1"}}]}'))).toEqual({ key: 'KEY123', version: '2.2026', continuation: 'CONT1' });
	});

	it('refuses chat replays (the bug where a non-live video looked like it had chat)', () => {
		expect(chatStartFrom(page('"liveChatRenderer":{"isReplay":true,"continuations":[{"reloadContinuationData":{"continuation":"C"}}]}'))).toEqual({ error: 'That video is not live (chat replay only)' });
	});

	it('reports a clear error for no chat, or a page we cannot read', () => {
		expect(chatStartFrom(page(''))).toEqual({ error: 'No live chat found. Is the video live with chat turned on?' });
		expect(chatStartFrom('<html>consent</html>')).toMatchObject({ error: expect.stringContaining('page format changed') });
	});
});

describe('messagesFromActions', () => {
	const action = (id: string, extra: object = {}) => ({ addChatItemAction: { item: { liveChatTextMessageRenderer: { id, authorName: { simpleText: '@a' }, timestampUsec: '1700000000000000', message: { runs: [{ text: 'hi' }] }, ...extra } } } });

	it('never returns the same message twice across polls (history overlaps between polls)', () => {
		fc.assert(
			fc.property(fc.uniqueArray(fc.stringMatching(/^\w{3,10}$/), { minLength: 1, maxLength: 20 }), (ids) => {
				const seen = new Set<string>();
				const acts = ids.map((i) => action(i));
				expect(messagesFromActions(acts, seen).map((m) => m.id)).toEqual(ids);
				expect(messagesFromActions(acts, seen)).toEqual([]);
			})
		);
	});

	it('converts microsecond timestamps to milliseconds', () => {
		expect(messagesFromActions([action('x')], new Set())[0].time).toBe(1700000000000);
	});

	it('prefixes Super Chats with the amount and ignores other item kinds', () => {
		const paid = { addChatItemAction: { item: { liveChatPaidMessageRenderer: { id: 'p', authorName: { simpleText: '@b' }, purchaseAmountText: { simpleText: '$5.00' }, message: { runs: [{ text: 'wow' }] } } } } };
		const other = { addChatItemAction: { item: { liveChatViewerEngagementMessageRenderer: { id: 'e' } } } };
		const out = messagesFromActions([paid, other, { replaceChatItemAction: {} }, null as any], new Set());
		expect(out.map((m) => m.text)).toEqual(['[$5.00] wow']);
	});
});
