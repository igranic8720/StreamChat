import { isEmoteOnly } from '../shared/message.ts';
import { PLATFORM_IDS, PLATFORMS, normalizeChannel } from '../shared/platforms.ts';
import type { ActiveSources, ChatMessage, Platform } from '../shared/types.ts';
import { Pacer, Spreader } from './pacer.ts';
import { SseChat } from './sse-chat.svelte.ts';

const MAX_MESSAGES = 500;
const MAX_LANE = 100;
const PACE_TICK_MS = 100;
/** How long after connecting a chat's backlog is shown unslowed. */
const HISTORY_MS = 3000;

const byTime = (a: ChatMessage, b: ChatMessage) => a.time - b.time;
/** `list` plus `added`, keeping the newest `max`. Sorts only when something arrived out of order. */
function append(list: ChatMessage[], added: ChatMessage[], max = MAX_MESSAGES) {
	const out = [...list, ...added];
	if (added.some((m, i) => m.time < (out[list.length + i - 1]?.time ?? 0))) out.sort(byTime);
	return out.length > max ? out.slice(-max) : out;
}

/**
 * All platforms' chats merged into one time-ordered list. Only connected platforms are in it: a
 * platform's messages are dropped when its connection closes, whether on purpose or not.
 *
 * `messages` is everything received. `shown` is what a list on screen should draw: the same, minus
 * the emote lane's messages, and slowed down if `setPace` says so.
 *
 * The lists are not deeply reactive: messages are never changed, and proxying hundreds of them is
 * wasted work.
 */
export class ChatHub {
	messages = $state.raw<ChatMessage[]>([]);
	shown = $state.raw<ChatMessage[]>([]);
	/** Emote-only messages, when the emote lane is on. */
	lane = $state.raw<ChatMessage[]>([]);
	/** Messages left out of `shown` because chat was faster than the pace. */
	skipped = $state(0);

	readonly chats = Object.fromEntries(PLATFORM_IDS.map((id) => [id, new SseChat(id, (batch) => this.#add(batch), () => this.#closed(id))])) as Record<Platform, SseChat>;

	/** Called after a platform's connection closes and its messages are gone. */
	onclose?: (platform: Platform) => void;

	/** Feed bursts in gradually even when chat speed isn't limited (the /chat overlay). */
	#spread: boolean;
	#laneOn = false;
	/** Messages waiting to be shown: a `Pacer` when speed is limited, a `Spreader` when only bursts are. */
	#queue: Pacer<ChatMessage> | Spreader<ChatMessage> | null;
	#timer: ReturnType<typeof setInterval> | undefined;
	#historyUntil: Partial<Record<Platform, number>> = {};

	constructor({ spread = false } = {}) {
		this.#spread = spread;
		this.#queue = spread ? new Spreader() : null;
	}

	/** What is connected right now, for sharing with the overlays. */
	get active(): ActiveSources {
		return Object.fromEntries(PLATFORM_IDS.map((id) => [id, this.chats[id].status === 'disconnected' ? null : this.chats[id].channel])) as ActiveSources;
	}

	/** Connects a platform to what the person typed. Returns false (with `error` set) if it isn't valid. */
	connect(platform: Platform, input: string): boolean {
		const chat = this.chats[platform];
		const channel = normalizeChannel(platform, input);
		if (!channel) {
			chat.error = PLATFORMS[platform].invalid;
			return false;
		}
		this.#historyUntil[platform] = Date.now() + HISTORY_MS;
		chat.connect(channel);
		return true;
	}

	disconnectAll() {
		for (const id of PLATFORM_IDS) this.chats[id].disconnect();
	}

	/** Makes the connections match `wanted` (used by the /chat overlay to follow the control panel). */
	follow(wanted: ActiveSources) {
		for (const id of PLATFORM_IDS) {
			const chat = this.chats[id];
			if (!wanted[id]) chat.disconnect();
			else if (chat.channel !== wanted[id] || chat.status === 'disconnected') this.connect(id, wanted[id]);
		}
	}

	/** Turns the emote lane on or off. On: emote-only messages move out of `shown` into `lane`. */
	setLane(on: boolean) {
		if (on === this.#laneOn) return;
		this.#laneOn = on;
		if (on) {
			this.lane = this.messages.filter(isEmoteOnly).slice(-MAX_LANE);
			this.shown = this.shown.filter((m) => !isEmoteOnly(m));
		} else {
			this.shown = append([], [...this.shown, ...this.lane].sort(byTime));
			this.lane = [];
		}
	}

	/**
	 * Slows what `shown` gets to `perSecond` messages a second; null doesn't limit it. With `skip` off,
	 * waiting messages are delayed rather than dropped. `messages` is never slowed.
	 */
	setPace(perSecond: number | null, skip = false) {
		if (perSecond === null) {
			if (!(this.#queue instanceof Pacer)) return;
			this.#stopTimer();
			this.#queue = this.#spread ? new Spreader() : null;
			this.shown = this.#laneOn ? this.messages.filter((m) => !isEmoteOnly(m)) : this.messages;
		} else if (this.#queue instanceof Pacer) {
			this.#queue.rate = perSecond;
			this.#queue.skip = skip;
		} else {
			this.#stopTimer();
			this.#queue = new Pacer(perSecond, skip);
		}
	}

	/** Drops one platform's messages everywhere. */
	#closed(platform: Platform) {
		const other = (m: ChatMessage) => m.platform !== platform;
		this.messages = this.messages.filter(other);
		this.shown = this.shown.filter(other);
		this.lane = this.lane.filter(other);
		this.#queue?.remove((m) => !other(m));
		this.onclose?.(platform);
	}

	#add(batch: ChatMessage[]) {
		this.messages = append(this.messages, batch);
		if (this.#laneOn) {
			const emotes = batch.filter(isEmoteOnly);
			if (emotes.length) {
				this.lane = append(this.lane, emotes, MAX_LANE);
				batch = batch.filter((m) => !isEmoteOnly(m));
			}
		}
		if (batch.length) this.#show(batch);
	}

	#show(batch: ChatMessage[]) {
		if (!this.#queue) return void (this.shown = append(this.shown, batch));
		// A chat's history arrives right after connecting; show that in full, and slow down only what follows.
		const now = Date.now();
		const history: ChatMessage[] = [];
		const live: ChatMessage[] = [];
		for (const m of batch) (now < (this.#historyUntil[m.platform] ?? 0) ? history : live).push(m);
		if (history.length) this.shown = append(this.shown, history);
		if (!live.length) return;
		this.skipped += this.#queue.push(live);
		this.#timer ??= setInterval(() => this.#release(), PACE_TICK_MS);
	}

	#release() {
		const out = this.#queue?.tick(PACE_TICK_MS) ?? [];
		if (out.length) this.shown = [...this.shown, ...out].slice(-MAX_MESSAGES);
		if (!this.#queue?.pending) this.#stopTimer();
	}

	#stopTimer() {
		clearInterval(this.#timer);
		this.#timer = undefined;
	}
}
