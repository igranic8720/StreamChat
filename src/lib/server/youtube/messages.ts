import type { Part } from '../../shared/types.ts';

export type Run = {
	text?: string;
	emoji?: { emojiId?: string; shortcuts?: string[]; isCustomEmoji?: boolean; image?: { thumbnails?: { url: string }[] } };
};

/** Turns a message's runs (text and emoji) into plain text plus emote parts for custom emoji. */
export function fromRuns(runs: Run[] = [], prefix = ''): { text: string; parts?: Part[] } {
	const parts: Part[] = [];
	let text = '';
	let buf = prefix;
	const flush = () => {
		if (buf) parts.push({ t: 't', v: buf });
		buf = '';
	};
	for (const run of runs) {
		const e = run.emoji;
		const url = e?.image?.thumbnails?.at(-1)?.url;
		if (e?.isCustomEmoji && url) {
			flush();
			const name = e.shortcuts?.[0] ?? e.emojiId ?? 'emoji';
			parts.push({ t: 'e', url, name, p: 'youtube' });
			text += name;
		} else {
			// Plain text, or a standard emoji (whose id is the character itself).
			const piece = run.text ?? e?.emojiId ?? e?.shortcuts?.[0] ?? '';
			buf += piece;
			text += piece;
		}
	}
	flush();
	text = prefix + text;
	return parts.some((p) => p.t === 'e') ? { text, parts } : { text };
}

export type ChatStart = { key: string; version: string; continuation: string };

/** Reads the chat's starting position from a watch page. Returns an error message if there is none. */
export function chatStartFrom(html: string): ChatStart | { error: string } {
	const key = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
	const version = html.match(/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/)?.[1];
	const chat = html.match(/"liveChatRenderer":\{([\s\S]{0,4000}?"continuation":"([^"]+)")/);
	if (!key || !version) return { error: 'Could not read YouTube (page format changed?)' };
	if (!chat) return { error: 'No live chat found. Is the video live with chat turned on?' };
	if (/"isReplay":true/.test(chat[1])) return { error: 'That video is not live (chat replay only)' };
	return { key, version, continuation: chat[2] };
}

/** Extracts new chat messages from a poll response's actions, skipping ids already in `seen`. */
export function messagesFromActions(actions: any[] = [], seen: Set<string>) {
	const out = [];
	for (const action of actions) {
		const item = action?.addChatItemAction?.item;
		const text = item?.liveChatTextMessageRenderer;
		const paid = item?.liveChatPaidMessageRenderer;
		const r = text ?? paid;
		if (!r || typeof r.id !== 'string' || seen.has(r.id)) continue;
		seen.add(r.id);
		// Super Chats are shown with their amount in front.
		const amount = paid?.purchaseAmountText?.simpleText;
		out.push({
			id: r.id as string,
			user: String(r.authorName?.simpleText ?? 'unknown'),
			color: '',
			action: false,
			time: Math.floor(Number(r.timestampUsec) / 1000) || Date.now(),
			...fromRuns(r.message?.runs, amount ? `[${amount}] ` : '')
		});
	}
	return out;
}
