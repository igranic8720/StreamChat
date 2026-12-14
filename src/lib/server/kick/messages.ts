import type { Part } from '../../shared/types.ts';

const EMOTE = /\[emote:(\d+):([^\]]+)\]/g;

/** Kick writes emotes into the text as `[emote:ID:name]`. */
export function toParts(content: string): { text: string; parts?: Part[] } {
	const parts: Part[] = [];
	let text = '';
	let last = 0;
	for (const m of content.matchAll(EMOTE)) {
		const before = content.slice(last, m.index);
		if (before) parts.push({ t: 't', v: before });
		parts.push({ t: 'e', url: `https://files.kick.com/emotes/${m[1]}/fullsize`, name: m[2], p: 'kick' });
		text += before + m[2];
		last = m.index + m[0].length;
	}
	const rest = content.slice(last);
	if (rest) parts.push({ t: 't', v: rest });
	return parts.some((p) => p.t === 'e') ? { text: text + rest, parts } : { text: content };
}

/** Turns a realtime publication (`push.pub`) into a chat message, or null if it isn't one. */
export function kickMessageFrom(pub: any) {
	let env: any, d: any;
	try {
		env = typeof pub?.data === 'string' ? JSON.parse(pub.data) : pub?.data;
		d = typeof env?.data === 'string' ? JSON.parse(env.data) : env?.data;
	} catch {
		return null;
	}
	if (!/ChatMessageEvent$/.test(env?.event ?? '') || typeof d?.content !== 'string') return null;
	const color = d.sender?.identity?.color;
	return {
		id: String(d.id ?? crypto.randomUUID()),
		user: String(d.sender?.username ?? 'unknown'),
		color: typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : '',
		action: false,
		time: Date.parse(d.created_at) || Date.now(),
		...toParts(d.content)
	};
}
