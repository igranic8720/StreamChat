import { error, json } from '@sveltejs/kit';
import { sseStream } from '#lib/server/sse.ts';
import { boot, shared, update } from '#lib/server/state.ts';
import { SHARED, SHARED_KEYS } from '#lib/shared/state.ts';
import type { RequestHandler } from './$types';

/** Streams the shared state: every value once on connect, then each change (one event per value). */
export const GET: RequestHandler = ({ request }) =>
	sseStream(request, ({ send, onClose }) => {
		send('boot', boot);
		for (const key of SHARED_KEYS) {
			send(key, shared[key].get());
			onClose(shared[key].subscribe((value) => send(key, value)));
		}
	});

/** Updates shared values; the body holds one or more of them by name. All are checked before any is applied. */
export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => error(400, 'Invalid JSON'));
	if (!body || typeof body !== 'object') error(400, 'Invalid body');
	const changes = SHARED_KEYS.filter((key) => key in body).map((key) => {
		const value = SHARED[key].parse(body[key]);
		if (value === undefined) error(400, `Invalid ${key}`);
		return [key, value] as const;
	});
	for (const [key, value] of changes) update(key, value);
	return json({ ok: true });
};
