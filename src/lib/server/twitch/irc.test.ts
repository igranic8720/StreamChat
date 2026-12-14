import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseIrcLine, parseTags } from './irc.ts';

const key = fc.stringMatching(/^[\w-]{1,10}$/);
const value = fc.stringMatching(/^[^;\r\n]{0,20}$/);

describe('parseTags', () => {
	it('treats a tag named __proto__ as ordinary (found by the property test)', () => {
		expect(Object.entries(parseTags('__proto__=x;a=1'))).toEqual([['__proto__', 'x'], ['a', '1']]);
	});

	it('round-trips any tag set (values may contain "=")', () => {
		fc.assert(
			fc.property(fc.dictionary(key, value), (tags) => {
				const raw = Object.entries(tags).map(([k, v]) => `${k}=${v}`).join(';');
				expect(parseTags(raw)).toEqual(tags);
			})
		);
	});
});

describe('parseIrcLine', () => {
	const privmsg = (text: string, tags = '@display-name=Bob;color=#FF0000;id=abc;tmi-sent-ts=1700000000000') =>
		`${tags} :bob!bob@bob.tmi.twitch.tv PRIVMSG #chan :${text}`;

	it('keeps message text exactly, whatever it contains', () => {
		fc.assert(
			fc.property(fc.stringMatching(/^[^\r\n]{0,60}$/).filter((t) => !t.startsWith('\x01ACTION ')), (text) => {
				const ev = parseIrcLine(privmsg(text));
				expect(ev).toMatchObject({ kind: 'message', text, action: false, user: 'Bob', color: '#FF0000', id: 'abc', time: 1700000000000 });
			})
		);
	});

	it('unwraps /me actions', () => {
		fc.assert(
			fc.property(fc.stringMatching(/^[^\r\n\x01]{0,40}$/), (text) => {
				expect(parseIrcLine(privmsg(`\x01ACTION ${text}\x01`))).toMatchObject({ kind: 'message', text, action: true });
			})
		);
	});

	it('falls back to the login name when there is no display name', () => {
		expect(parseIrcLine(':bob!bob@bob.tmi.twitch.tv PRIVMSG #chan :hi')).toMatchObject({ user: 'bob', color: '', text: 'hi' });
	});

	it('passes the emotes tag through for the tokenizer', () => {
		expect(parseIrcLine(privmsg('Kappa', '@emotes=25:0-4;display-name=B'))).toMatchObject({ emotesTag: '25:0-4' });
	});

	it('recognises ping, ready (with room id), notices, and ignores the rest', () => {
		expect(parseIrcLine('PING :tmi.twitch.tv')).toEqual({ kind: 'ping' });
		expect(parseIrcLine('@room-id=23161357;slow=0 :tmi.twitch.tv ROOMSTATE #lirik')).toEqual({ kind: 'ready', roomId: '23161357' });
		expect(parseIrcLine(':tmi.twitch.tv 366 justinfan1 #lirik :End of /NAMES list')).toMatchObject({ kind: 'ready' });
		expect(parseIrcLine('@msg-id=msg_channel_suspended :tmi.twitch.tv NOTICE #x :This channel has been suspended.')).toEqual({ kind: 'notice', text: 'This channel has been suspended.' });
		expect(parseIrcLine(':tmi.twitch.tv 001 justinfan1 :Welcome, GLHF!')).toEqual({ kind: 'ignore' });
	});

	it('never throws on arbitrary input', () => {
		fc.assert(fc.property(fc.string(), (line) => void parseIrcLine(line)));
	});
});
