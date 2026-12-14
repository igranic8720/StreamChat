import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatHub } from './chat-hub.svelte.ts';

class FakeEventSource {
	static all: FakeEventSource[] = [];
	listeners = new Map<string, (e: { data: string }) => void>();
	onerror: (() => void) | null = null;
	closed = false;
	constructor(public url: string) {
		FakeEventSource.all.push(this);
	}
	addEventListener = (type: string, fn: (e: { data: string }) => void) => void this.listeners.set(type, fn);
	close = () => void (this.closed = true);
	emit = (type: string, data: unknown) => this.listeners.get(type)?.({ data: JSON.stringify(data) });
}

const msg = (id: string, time: number, emoteOnly = false) => ({ id, user: 'u', color: '', text: id, action: false, time, ...(emoteOnly ? { parts: [{ t: 'e', url: 'x', name: id, p: 'twitch' }] } : {}) });
const ids = (list: { id: string }[]) => list.map((m) => m.id);
const source = () => FakeEventSource.all.at(-1)!;
/** Delivers messages and lets the 100ms batch be applied. */
function deliver(es: FakeEventSource, ...messages: ReturnType<typeof msg>[]) {
	for (const m of messages) es.emit('message', m);
	vi.advanceTimersByTime(100);
}

beforeEach(() => {
	FakeEventSource.all = [];
	vi.useFakeTimers();
	vi.stubGlobal('EventSource', FakeEventSource);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('ChatHub', () => {
	it('merges platforms in time order and shows everything when unpaced', () => {
		const hub = new ChatHub();
		hub.connect('twitch', '#Some_Channel');
		const twitch = source();
		hub.connect('kick', 'other');
		expect(twitch.url).toBe('/api/twitch?channel=some_channel');
		deliver(source(), msg('k2', 2));
		deliver(twitch, msg('t1', 1), msg('t3', 3));
		expect(ids(hub.shown)).toEqual(['t1', 'k2', 't3']);
	});

	it('rejects an invalid channel', () => {
		const hub = new ChatHub();
		expect(hub.connect('twitch', 'no spaces!')).toBe(false);
		expect(hub.chats.twitch.error).toBeTruthy();
		expect(FakeEventSource.all).toHaveLength(0);
	});

	it('moves emote-only messages to the lane and back', () => {
		const hub = new ChatHub();
		hub.connect('twitch', 'a');
		deliver(source(), msg('w', 1), msg('e', 2, true));
		hub.setLane(true);
		expect([ids(hub.shown), ids(hub.lane)]).toEqual([['w'], ['e']]);
		deliver(source(), msg('e2', 3, true));
		expect([ids(hub.shown), ids(hub.lane)]).toEqual([['w'], ['e', 'e2']]);
		hub.setLane(false);
		expect([ids(hub.shown), ids(hub.lane)]).toEqual([['w', 'e', 'e2'], []]);
	});

	it('shows history at once, then slows what follows without dropping it', () => {
		const hub = new ChatHub();
		hub.setPace(2);
		hub.connect('twitch', 'a');
		deliver(source(), msg('h1', 1), msg('h2', 2));
		expect(ids(hub.shown)).toEqual(['h1', 'h2']);
		vi.advanceTimersByTime(3000);
		deliver(source(), msg('a', 3), msg('b', 4), msg('c', 5));
		expect(ids(hub.shown)).toEqual(['h1', 'h2']);
		vi.advanceTimersByTime(2000);
		expect(ids(hub.shown)).toEqual(['h1', 'h2', 'a', 'b', 'c']);
		expect(hub.skipped).toBe(0);
	});

	it('drops the messages of a chat that closes, on purpose or not', () => {
		const hub = new ChatHub();
		const closed = vi.fn();
		hub.onclose = closed;
		hub.connect('twitch', 'a');
		const twitch = source();
		hub.connect('kick', 'b');
		const kick = source();
		deliver(twitch, msg('t', 1));
		deliver(kick, msg('k', 2));
		hub.chats.twitch.disconnect();
		hub.chats.twitch.disconnect();
		expect(ids(hub.shown)).toEqual(['k']);
		kick.onerror!();
		expect([ids(hub.shown), ids(hub.messages)]).toEqual([[], []]);
		expect(closed.mock.calls).toEqual([['twitch'], ['kick']]);
	});

	it('reconnecting and disconnecting', () => {
		const hub = new ChatHub();
		hub.connect('twitch', 'a');
		deliver(source(), msg('old', 1));
		const first = source();
		hub.connect('twitch', 'b');
		expect(first.closed).toBe(true);
		expect(hub.shown).toEqual([]);
		expect(hub.active).toEqual({ twitch: 'b', youtube: null, kick: null });
		hub.disconnectAll();
		expect(source().closed).toBe(true);
		expect(hub.active.twitch).toBeNull();
	});
});
