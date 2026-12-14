import type { ChatMessage } from '../../shared/types.ts';

/** A message as a platform delivers it; the browser already knows which platform it asked for. */
export type SourceMessage = Omit<ChatMessage, 'platform'>;

/** What a platform connection reports. */
export type Sink = {
	ready(): void;
	message(msg: SourceMessage): void;
	/** A problem worth showing that doesn't end the connection. */
	notice(text: string): void;
	/** The connection can't go on. */
	fail(reason: string): void;
	/** The platform closed the connection. */
	end(): void;
};

/**
 * Connects to one channel's chat, anonymously and read-only, and reports to `sink`. Everything it
 * opens must be closed when `signal` aborts. Throwing (or rejecting) counts as `sink.fail`.
 */
export type Source = (channel: string, sink: Sink, signal: AbortSignal) => void | Promise<void>;
