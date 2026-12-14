/** Most items kept waiting when not skipping. A safety limit: past it the oldest are dropped anyway. */
const MAX_BACKLOG = 1000;

/**
 * Releases queued items at no more than `rate` per second, so a fast chat is shown a few messages at
 * a time. With `skip` on, a backlog past about a second and a half of releases drops the oldest waiting
 * items, so what is shown stays current. With it off nothing is dropped: the list falls behind during
 * a burst and catches up when chat calms down.
 */
export class Pacer<T> {
	#queue: T[] = [];
	#budget = 0;
	rate: number;
	skip: boolean;

	constructor(rate: number, skip = true) {
		this.rate = rate;
		this.skip = skip;
	}

	get pending() {
		return this.#queue.length;
	}

	get cap() {
		return this.skip ? Math.max(3, Math.ceil(this.rate * 1.5)) : MAX_BACKLOG;
	}

	/** Queues items. Returns how many (the oldest) had to be dropped to stay within the cap. */
	push(items: T[]): number {
		this.#queue.push(...items);
		const over = this.#queue.length - this.cap;
		if (over <= 0) return 0;
		this.#queue.splice(0, over);
		return over;
	}

	/** Advances time by `ms` and returns the items to show now, oldest first. */
	tick(ms: number): T[] {
		this.#budget += (this.rate * ms) / 1000;
		const n = Math.min(Math.floor(this.#budget), this.#queue.length);
		this.#budget -= n;
		// Unused time isn't saved up, apart from one item, so a quiet spell can't cause a burst later.
		if (!this.#queue.length) this.#budget = Math.min(this.#budget, 1);
		return this.#queue.splice(0, n);
	}

	/** Drops waiting items that match (e.g. a platform that was just reconnected). */
	remove(match: (item: T) => boolean) {
		this.#queue = this.#queue.filter((x) => !match(x));
	}

	clear() {
		this.#queue = [];
		this.#budget = 0;
	}
}

/** How many ticks a burst is spread over (about a second at 100ms a tick). */
const SPREAD_TICKS = 10;

/**
 * Feeds a burst in a few items at a time without ever dropping or limiting them: the bigger the
 * backlog, the more go out per tick, so even a huge burst clears within a few seconds. YouTube
 * hands over several seconds of messages at once, which would otherwise replace the whole screen.
 */
export class Spreader<T> {
	#queue: T[] = [];

	get pending() {
		return this.#queue.length;
	}

	push(items: T[]): number {
		this.#queue.push(...items);
		return 0;
	}

	tick(_ms: number): T[] {
		return this.#queue.splice(0, Math.ceil(this.#queue.length / SPREAD_TICKS));
	}

	remove(match: (item: T) => boolean) {
		this.#queue = this.#queue.filter((x) => !match(x));
	}
}
