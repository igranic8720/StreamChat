import { error } from '@sveltejs/kit';
import { join } from '#lib/server/chat/index.ts';
import { sseStream } from '#lib/server/sse.ts';
import { isPlatform, normalizeChannel } from '#lib/shared/platforms.ts';
import type { RequestHandler } from './$types';

/** Streams one channel's chat as Server-Sent Events: `ready`, `message` and `problem`. */
export const GET: RequestHandler = ({ params, url, request }) => {
	const { platform } = params;
	if (!isPlatform(platform)) error(404, 'Unknown platform');
	const channel = normalizeChannel(platform, url.searchParams.get('channel'));
	if (!channel) error(400, 'Invalid channel');

	return sseStream(request, ({ send, close, onClose }) => {
		onClose(join(platform, channel, (event, data) => (event === 'end' ? close() : send(event, data))));
	});
};
