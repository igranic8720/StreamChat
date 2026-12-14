import type { ChatMessage } from './types.ts';

/** True for a message that is nothing but emotes (no words), e.g. a lone emote or a row of them. */
export function isEmoteOnly(msg: ChatMessage): boolean {
	return !!msg.parts?.length && msg.parts.some((p) => p.t === 'e') && msg.parts.every((p) => p.t === 'e' || !p.v.trim());
}
