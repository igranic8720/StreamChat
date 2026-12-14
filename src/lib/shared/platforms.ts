import type { ActiveSources, Platform } from './types.ts';

export const PLATFORM_IDS = ['twitch', 'youtube', 'kick'] as const satisfies readonly Platform[];
export const isPlatform = (v: unknown): v is Platform => (PLATFORM_IDS as readonly unknown[]).includes(v);
export const NO_SOURCES: ActiveSources = { twitch: null, youtube: null, kick: null };

type PlatformInfo = {
	label: string;
	placeholder: string;
	/** Brand colour, a second colour for gradients, and the logo colour drawn on the brand square. */
	accent: string;
	accent2: string;
	glyph: string;
	/** Logo path (24x24 viewBox, from simple-icons). */
	icon: string;
	/** What a valid channel looks like after `normalize`. */
	channel: RegExp;
	invalid: string;
};

export const PLATFORMS: Record<Platform, PlatformInfo> = {
	twitch: {
		label: 'Twitch',
		placeholder: 'Channel (e.g. xqc)',
		accent: '#9146ff',
		accent2: '#ff5fd2',
		glyph: '#ffffff',
		icon: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
		channel: /^\w{1,25}$/,
		invalid: 'Invalid channel name'
	},
	youtube: {
		label: 'YouTube',
		placeholder: 'Live URL or video ID',
		accent: '#ff0000',
		accent2: '#ff9a3c',
		glyph: '#ffffff',
		icon: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
		channel: /^[\w-]{11}$/,
		invalid: 'Invalid YouTube URL or video ID'
	},
	kick: {
		label: 'Kick',
		placeholder: 'Channel (e.g. xqc)',
		accent: '#53fc18',
		accent2: '#00d4aa',
		glyph: '#0b0e0f',
		icon: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
		channel: /^[\w-]{1,25}$/,
		invalid: 'Invalid channel name'
	}
};

/** Pulls a video ID out of a YouTube URL or a bare ID. */
export function parseVideoId(input: string): string | null {
	input = input.trim();
	if (PLATFORMS.youtube.channel.test(input)) return input;
	try {
		const u = new URL(input);
		const v = u.searchParams.get('v');
		if (v && PLATFORMS.youtube.channel.test(v)) return v;
		const m = u.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]{11})/) ?? (u.hostname === 'youtu.be' ? u.pathname.match(/^\/([\w-]{11})/) : null);
		return m?.[1] ?? null;
	} catch {
		return null;
	}
}

/** Turns what a person typed (or a request carried) into a valid channel for the platform, or null. */
export function normalizeChannel(platform: Platform, input: unknown): string | null {
	if (typeof input !== 'string') return null;
	if (platform === 'youtube') return parseVideoId(input);
	const channel = input.trim().replace(/^#/, '').toLowerCase();
	return PLATFORMS[platform].channel.test(channel) ? channel : null;
}
