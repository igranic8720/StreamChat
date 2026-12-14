import type { Source, SourceMessage } from './source.ts';

/** `end` means the upstream connection is over and nothing more will come. */
export type RelayEvent = 'ready' | 'message' | 'problem' | 'end';
export type Listener = (event: RelayEvent, data: unknown) => void;

/** How many recent messages someone joining an open connection is given. */
export const REPLAY = 50;

type Room = { abort: AbortController; listeners: Set<Listener>; ready: boolean; recent: SourceMessage[] };

/**
 * Shares one upstream connection per channel between everyone watching it (the control panel and
 * the /chat overlay watch the same chats), so each chat is fetched and parsed once. The connection
 * opens with the first listener and closes with the last.
 */
export function createRelay<K extends string>(sources: Record<K, Source>) {
	const rooms = new Map<string, Room>();

	function open(key: string, platform: K, channel: string, first: Listener): Room {
		const room: Room = { abort: new AbortController(), listeners: new Set([first]), ready: false, recent: [] };
		rooms.set(key, room);
		const { signal } = room.abort;
		const emit = (event: RelayEvent, data: unknown) => {
			if (signal.aborted) return;
			for (const listener of [...room.listeners]) listener(event, data);
		};
		const end = () => {
			emit('end', {});
			close(key, room);
		};
		const fail = (reason: string) => {
			emit('problem', reason);
			end();
		};
		const sink = {
			ready: () => {
				room.ready = true;
				emit('ready', {});
			},
			message: (msg: SourceMessage) => {
				room.recent.push(msg);
				if (room.recent.length > REPLAY) room.recent.shift();
				emit('message', msg);
			},
			notice: (text: string) => emit('problem', text),
			fail,
			end
		};
		const failed = (e: unknown) => fail(e instanceof Error ? e.message : 'Connection failed');
		try {
			Promise.resolve(sources[platform](channel, sink, signal)).catch(failed);
		} catch (e) {
			failed(e);
		}
		return room;
	}

	function close(key: string, room: Room) {
		if (rooms.get(key) === room) rooms.delete(key);
		room.abort.abort();
	}

	/** Starts listening to a channel. Returns the function that stops. */
	return function join(platform: K, channel: string, listener: Listener): () => void {
		const key = `${platform}:${channel}`;
		let room = rooms.get(key);
		if (room) {
			room.listeners.add(listener);
			if (room.ready) listener('ready', {});
			for (const msg of room.recent) listener('message', msg);
		} else room = open(key, platform, channel, listener);
		return () => {
			room.listeners.delete(listener);
			if (!room.listeners.size) close(key, room);
		};
	};
}
