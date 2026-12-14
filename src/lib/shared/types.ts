export type Platform = 'twitch' | 'youtube' | 'kick';

/** A piece of a message: plain text, or an emote image (Twitch, FFZ, 7TV, Kick or YouTube). */
export type Part = { t: 't'; v: string } | { t: 'e'; url: string; name: string; p: 'twitch' | '7tv' | 'ffz' | 'kick' | 'youtube' };

export type ChatMessage = {
	platform: Platform;
	id: string;
	user: string;
	color: string;
	text: string;
	action: boolean;
	time: number;
	/** Present when the message contains emotes. */
	parts?: Part[];
};

export type Status = 'disconnected' | 'connecting' | 'connected';

/** The channel each platform is connected to (null = not connected). */
export type ActiveSources = Record<Platform, string | null>;
