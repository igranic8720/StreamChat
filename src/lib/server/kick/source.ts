import type { Source } from '../chat/source.ts';
import { kickMessageFrom } from './messages.ts';

/*
 * Kick has no official way to read chat without a webhook receiver, so this uses the same public,
 * anonymous realtime service that kick.com's own web chat uses (Centrifugo): ask where to connect,
 * get a guest token, open the WebSocket, subscribe to the channel's chatroom. It is unofficial and
 * not a stable contract, so failures are reported to the client instead of being retried forever.
 */
const REALTIME = 'https://web.kick.com/api/v1/realtime/';
const UNAVAILABLE = 'Kick realtime is unavailable';

async function getJson(url: string, body?: unknown): Promise<any> {
	const res = await fetch(url, {
		method: body ? 'POST' : 'GET',
		headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
		body: body ? JSON.stringify(body) : undefined,
		signal: AbortSignal.timeout(10_000)
	});
	if (!res.ok) throw Object.assign(new Error(`Kick returned HTTP ${res.status}`), { status: res.status });
	return res.json();
}

/** Where to open the WebSocket, the guest token for it, and the channel's chatroom. */
async function handshake(slug: string): Promise<{ room: number; url: string; token: string }> {
	const channel = await getJson(`https://kick.com/api/v2/channels/${encodeURIComponent(slug)}`).catch((e) => {
		throw e?.status === 404 ? new Error('Kick channel not found') : e;
	});
	const room = channel?.chatroom?.id;
	if (!Number.isInteger(room)) throw new Error('Kick channel not found');

	const clientId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
	const conn = await getJson(`${REALTIME}connection`, {
		client: { id: clientId, type: 'web' },
		capabilities: { accepted_providers: [{ provider: 'centrifugo' }] }
	});
	const url: unknown = conn?.data?.connections?.find((c: any) => c?.provider === 'centrifugo')?.credentials?.url;
	// Only ever connect to Kick's own realtime hosts.
	if (typeof url !== 'string' || !/^wss:\/\/[\w.-]+\.kick\.com\//.test(url)) throw new Error(UNAVAILABLE);
	const token = (await getJson(`${REALTIME}auth/connection`, { client_id: clientId }))?.data?.token;
	if (typeof token !== 'string') throw new Error(UNAVAILABLE);
	return { room, url, token };
}

export const connectKick: Source = async (slug, sink, signal) => {
	const { room, url, token } = await handshake(slug);
	if (signal.aborted) return;

	const sock = new WebSocket(url);
	signal.addEventListener('abort', () => sock.close());
	sock.onopen = () => sock.send(JSON.stringify({ id: 1, connect: { token, name: 'js' } }));
	sock.onerror = () => sink.fail('Could not reach Kick');
	sock.onclose = () => sink.end();
	sock.onmessage = (e) => {
		for (const line of String(e.data).split('\n')) {
			if (!line) continue;
			let m: any;
			try {
				m = JSON.parse(line);
			} catch {
				continue;
			}
			if (!Object.keys(m).length) {
				sock.send('{}'); // empty frame = server ping
			} else if (m.id === 1) {
				if (m.error) return sink.fail('Kick rejected the connection');
				sock.send(JSON.stringify({ id: 2, subscribe: { channel: `chatrooms.${room}.v2` } }));
			} else if (m.id === 2) {
				if (m.error && m.error.code !== 105) return sink.fail('Could not join Kick chat');
				sink.ready();
			} else if (m.push?.pub) {
				const msg = kickMessageFrom(m.push.pub);
				if (msg) sink.message(msg);
			} else if (m.push?.disconnect) {
				sink.end();
			}
		}
	};
};
