import type { Part } from '../../shared/types.ts';

export type Emote = { url: string; name: string; provider: '7tv' | 'ffz' };
type EmoteMap = Map<string, Emote>;

const TTL = 10 * 60 * 1000;
const TWITCH_CDN = 'https://static-cdn.jtvnw.net/emoticons/v2';

type Cached = { at: number; map: Promise<EmoteMap> };
type Store = { channels: Map<string, Cached>; global?: Cached };
const g = globalThis as unknown as { __emotes?: Store };
const store: Store = (g.__emotes ??= { channels: new Map() });

async function getJson(url: string): Promise<any | null> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
		return res.ok ? await res.json() : null;
	} catch {
		return null;
	}
}

const https = (u: string) => (u.startsWith('//') ? `https:${u}` : u);

function from7tv(set: any, map: EmoteMap) {
	for (const e of set?.emotes ?? []) {
		const host = e?.data?.host?.url;
		if (typeof e?.name === 'string' && typeof host === 'string') {
			map.set(e.name, { name: e.name, url: `${https(host)}/2x.webp`, provider: '7tv' });
		}
	}
}

function fromFfz(sets: any, map: EmoteMap, only?: (string | number)[]) {
	for (const [id, set] of Object.entries<any>(sets ?? {})) {
		if (only && !only.map(String).includes(id)) continue;
		for (const e of set?.emoticons ?? []) {
			if (e.modifier) continue;
			const url = e.urls?.['2'] ?? e.urls?.['1'];
			if (typeof e.name === 'string' && typeof url === 'string') {
				map.set(e.name, { name: e.name, url: https(url), provider: 'ffz' });
			}
		}
	}
}

async function loadGlobal(): Promise<EmoteMap> {
	const [stv, ffz] = await Promise.all([
		getJson('https://7tv.io/v3/emote-sets/global'),
		getJson('https://api.frankerfacez.com/v1/set/global')
	]);
	const map: EmoteMap = new Map();
	fromFfz(ffz?.sets, map, ffz?.default_sets);
	from7tv(stv, map);
	return map;
}

async function loadChannel(roomId: string): Promise<EmoteMap> {
	const global = await (store.global && Date.now() - store.global.at < TTL
		? store.global.map
		: (store.global = { at: Date.now(), map: loadGlobal() }).map);
	const [stv, ffz] = await Promise.all([
		getJson(`https://7tv.io/v3/users/twitch/${roomId}`),
		getJson(`https://api.frankerfacez.com/v1/room/id/${roomId}`)
	]);
	// Channel emotes override global ones; 7TV overrides FFZ.
	const map: EmoteMap = new Map(global);
	fromFfz(ffz?.sets, map);
	from7tv(stv?.emote_set, map);
	return map;
}

/** FFZ + 7TV emotes (global and channel) for a Twitch channel id, cached for ten minutes. */
export function getChannelEmotes(roomId: string): Promise<EmoteMap> {
	if (!/^\d+$/.test(roomId)) return Promise.resolve(new Map());
	const hit = store.channels.get(roomId);
	if (hit && Date.now() - hit.at < TTL) return hit.map;
	const entry: Cached = { at: Date.now(), map: loadChannel(roomId).catch(() => new Map()) };
	store.channels.set(roomId, entry);
	return entry.map;
}

/**
 * Splits a chat message into text and emote parts. `twitchTag` is the IRC `emotes` tag
 * (`25:0-4,12-16/1902:6-10`, offsets in code points); `third` holds FFZ/7TV emotes by name.
 * Returns undefined when the message has no emotes, so plain text stays plain.
 */
export function tokenize(text: string, twitchTag: string | undefined, third: EmoteMap): Part[] | undefined {
	const chars = Array.from(text);
	const ranges: { start: number; end: number; id: string }[] = [];
	for (const group of (twitchTag ?? '').split('/')) {
		const [id, spans] = group.split(':');
		if (!id || !spans) continue;
		for (const span of spans.split(',')) {
			const [a, b] = span.split('-').map(Number);
			if (Number.isInteger(a) && Number.isInteger(b) && a <= b && b < chars.length) ranges.push({ start: a, end: b, id });
		}
	}
	ranges.sort((x, y) => x.start - y.start);

	const parts: Part[] = [];
	let buf = '';
	let emotes = 0;
	const flush = () => {
		if (buf) parts.push({ t: 't', v: buf });
		buf = '';
	};
	const words = (segment: string) => {
		for (const token of segment.split(/(\s+)/)) {
			if (!token) continue;
			const e = third.get(token);
			if (e) {
				flush();
				parts.push({ t: 'e', url: e.url, name: e.name, p: e.provider });
				emotes++;
			} else buf += token;
		}
	};

	let pos = 0;
	for (const r of ranges) {
		if (r.start < pos) continue; // overlapping range; ignore
		words(chars.slice(pos, r.start).join(''));
		flush();
		parts.push({ t: 'e', url: `${TWITCH_CDN}/${encodeURIComponent(r.id)}/default/dark/2.0`, name: chars.slice(r.start, r.end + 1).join(''), p: 'twitch' });
		emotes++;
		pos = r.end + 1;
	}
	words(chars.slice(pos).join(''));
	flush();
	return emotes ? parts : undefined;
}
