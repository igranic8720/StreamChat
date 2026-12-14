export function parseTags(raw: string): Record<string, string> {
	// `fromEntries` so that even a tag called `__proto__` is just a normal entry.
	return Object.fromEntries(
		raw.split(';').flatMap((pair) => {
			const i = pair.indexOf('=');
			return i > 0 ? [[pair.slice(0, i), pair.slice(i + 1)]] : [];
		})
	);
}

export type IrcEvent =
	| { kind: 'ping' }
	| { kind: 'ready'; roomId?: string }
	| { kind: 'notice'; text: string }
	| { kind: 'message'; id?: string; user: string; color: string; text: string; action: boolean; emotesTag?: string; time?: number }
	| { kind: 'ignore' };

/** Interprets one line from Twitch chat's IRC connection. */
export function parseIrcLine(line: string): IrcEvent {
	let tags: Record<string, string> = {};
	if (line.startsWith('@')) {
		const sp = line.indexOf(' ');
		if (sp < 0) return { kind: 'ignore' };
		tags = parseTags(line.slice(1, sp));
		line = line.slice(sp + 1);
	}
	if (line.startsWith('PING')) return { kind: 'ping' };
	// 366 ends the join; ROOMSTATE carries the channel's numeric id (FFZ and 7TV key emotes by it).
	if (/^:\S+ 366 /.test(line) || line.includes(' ROOMSTATE ')) return { kind: 'ready', roomId: tags['room-id'] };
	if (line.includes(' NOTICE ')) return { kind: 'notice', text: line.slice(line.indexOf(' :') + 2) };
	const m = line.match(/^:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
	if (!m) return { kind: 'ignore' };
	let text = m[2];
	const action = text.startsWith('\x01ACTION ');
	if (action) text = text.slice(8).replace(/\x01$/, '');
	return {
		kind: 'message',
		id: tags['id'] || undefined,
		user: tags['display-name'] || m[1],
		color: tags['color'] || '',
		text,
		action,
		emotesTag: tags['emotes'],
		time: Number(tags['tmi-sent-ts']) || undefined
	};
}
