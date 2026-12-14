import type { ChatMessage, Platform, Status } from '../shared/types.ts';

/** Incoming messages are applied in batches, so a busy chat can't keep the page from responding to clicks. */
const FLUSH_MS = 100;
/** The message rate is averaged over this many one-second samples. */
const RATE_SAMPLES = 5;

/** One platform's chat, streamed from /api/<platform> as Server-Sent Events. */
export class SseChat {
	status = $state<Status>('disconnected');
	channel = $state('');
	error = $state('');
	/** Messages per second, averaged over the last few seconds. */
	rate = $state(0);

	#platform: Platform;
	#onBatch: (batch: ChatMessage[]) => void;
	#onClose: () => void;
	#es: EventSource | null = null;
	#buffer: ChatMessage[] = [];
	#timer: ReturnType<typeof setTimeout> | undefined;
	#count = 0;
	#recent: number[] = [];
	#sampler: ReturnType<typeof setInterval> | undefined;

	constructor(platform: Platform, onBatch: (batch: ChatMessage[]) => void, onClose: () => void) {
		this.#platform = platform;
		this.#onBatch = onBatch;
		this.#onClose = onClose;
	}

	/** `channel` must already be valid (see `normalizeChannel`). */
	connect(channel: string) {
		this.disconnect();
		this.error = '';
		this.channel = channel;
		this.status = 'connecting';

		const es = (this.#es = new EventSource(`/api/${this.#platform}?channel=${encodeURIComponent(channel)}`));
		es.addEventListener('ready', () => (this.status = 'connected'));
		es.addEventListener('problem', (e) => (this.error = JSON.parse((e as MessageEvent).data)));
		this.#sampler = setInterval(() => this.#sample(), 1000);
		es.addEventListener('message', (e) => {
			this.#count++;
			this.#buffer.push({ platform: this.#platform, ...JSON.parse((e as MessageEvent).data) });
			this.#timer ??= setTimeout(() => this.#flush(), FLUSH_MS);
		});
		// The server closes the stream when the upstream socket drops; don't auto-retry.
		es.onerror = () => {
			if (this.#es !== es) return;
			if (!this.error) this.error = 'Lost connection to server';
			this.disconnect();
		};
	}

	disconnect() {
		const wasOpen = !!this.#es;
		this.#es?.close();
		this.#es = null;
		this.status = 'disconnected';
		clearTimeout(this.#timer);
		this.#timer = undefined;
		this.#buffer = [];
		clearInterval(this.#sampler);
		this.#sampler = undefined;
		this.#count = 0;
		this.#recent = [];
		this.rate = 0;
		if (wasOpen) this.#onClose();
	}

	#sample() {
		this.#recent.push(this.#count);
		this.#count = 0;
		if (this.#recent.length > RATE_SAMPLES) this.#recent.shift();
		this.rate = Math.round((this.#recent.reduce((a, b) => a + b, 0) / this.#recent.length) * 10) / 10;
	}

	#flush() {
		this.#timer = undefined;
		const batch = this.#buffer;
		this.#buffer = [];
		if (batch.length) this.#onBatch(batch);
	}
}

