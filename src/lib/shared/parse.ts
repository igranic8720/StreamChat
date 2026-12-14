import { PLATFORMS, PLATFORM_IDS } from './platforms.ts';
import type { ActiveSources, ChatMessage, Part } from './types.ts';

/* Checks for data a browser posts to the server: lengths capped, colours and emote hosts checked. */

const HOSTS = new Set(['static-cdn.jtvnw.net', 'cdn.7tv.app', 'cdn.frankerfacez.com', 'files.kick.com', 'yt3.ggpht.com', 'yt3.googleusercontent.com']);

/** Validates parts sent by a client (the featured message), allowing only known emote hosts. */
export function cleanParts(v: unknown): Part[] | undefined {
	if (!Array.isArray(v)) return undefined;
	const out: Part[] = [];
	for (const x of v.slice(0, 300)) {
		if (x?.t === 't' && typeof x.v === 'string') out.push({ t: 't', v: x.v.slice(0, 600) });
		else if (x?.t === 'e' && typeof x.url === 'string' && typeof x.name === 'string') {
			try {
				const u = new URL(x.url);
				if (u.protocol !== 'https:' || !HOSTS.has(u.hostname)) continue;
				const p = x.p === '7tv' || x.p === 'ffz' || x.p === 'kick' || x.p === 'youtube' ? x.p : 'twitch';
				out.push({ t: 'e', url: u.toString(), name: x.name.slice(0, 60), p });
			} catch {
				// skip malformed
			}
		}
	}
	return out.length ? out : undefined;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Validates a message to feature from untrusted input (lengths capped, colours and emote hosts checked). */
export function parseFeatured(body: any): ChatMessage | null {
	const platform = body?.platform;
	if (!PLATFORM_IDS.includes(platform)) return null;
	const msg: ChatMessage = {
		platform,
		id: str(body.id, 100),
		user: str(body.user, 100),
		color: /^#[0-9a-fA-F]{3,8}$/.test(body.color) ? body.color : '',
		text: str(body.text, 600),
		action: body.action === true,
		time: Number(body.time) || Date.now(),
		parts: cleanParts(body.parts)
	};
	return msg.id && msg.text ? msg : null;
}

/** Validates the active channels from untrusted input; anything invalid becomes null. */
export function cleanSources(body: any): ActiveSources {
	const pick = (id: keyof ActiveSources) => {
		const v = body?.[id];
		return typeof v === 'string' && PLATFORMS[id].channel.test(v) ? v : null;
	};
	return { twitch: pick('twitch'), youtube: pick('youtube'), kick: pick('kick') };
}
