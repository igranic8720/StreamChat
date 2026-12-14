import type { Source } from '../chat/source.ts';
import { getChannelEmotes, tokenize, type Emote } from './emotes.ts';
import { parseIrcLine } from './irc.ts';

const IRC_URL = 'wss://irc-ws.chat.twitch.tv:443';

/** Twitch chat over IRC, joined as an anonymous viewer, with FFZ and 7TV emotes. */
export const connectTwitch: Source = (channel, sink, signal) => {
	let third = new Map<string, Emote>();
	let loadingEmotes = false;

	const sock = new WebSocket(IRC_URL);
	signal.addEventListener('abort', () => sock.close());
	sock.onopen = () => {
		sock.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
		sock.send('PASS SCHMOOPIIE');
		sock.send(`NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`);
		sock.send(`JOIN #${channel}`);
	};
	sock.onerror = () => sink.fail('Could not reach Twitch');
	sock.onclose = () => sink.fail('Twitch connection closed');
	sock.onmessage = (e) => {
		for (const line of String(e.data).split('\r\n')) {
			if (!line) continue;
			const ev = parseIrcLine(line);
			if (ev.kind === 'ping') sock.send('PONG :tmi.twitch.tv');
			else if (ev.kind === 'notice') sink.notice(ev.text);
			else if (ev.kind === 'ready') {
				sink.ready();
				if (ev.roomId && !loadingEmotes) {
					loadingEmotes = true;
					getChannelEmotes(ev.roomId).then((m) => (third = m));
				}
			} else if (ev.kind === 'message') {
				sink.message({
					id: ev.id || crypto.randomUUID(),
					user: ev.user,
					color: ev.color,
					text: ev.text,
					action: ev.action,
					parts: tokenize(ev.text, ev.emotesTag, third),
					time: ev.time || Date.now()
				});
			}
		}
	};
};
