import type { Source } from '../chat/source.ts';
import { chatStartFrom, messagesFromActions } from './messages.ts';

/*
 * No-key YouTube live chat. YouTube's own watch page embeds the chat's starting position, and its
 * web player polls a public internal endpoint (youtubei/v1/live_chat/get_live_chat). We do the same,
 * so no API key or quota is needed. It is unofficial and not a stable contract, so failures are
 * reported to the client instead of being retried forever.
 */
const WATCH = 'https://www.youtube.com/watch?v=';
const POLL = 'https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=';
const MAX_POLL_FAILURES = 4;
const ENDED = 'The live chat has ended';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const connectYouTube: Source = async (video, sink, signal) => {
	const timeout = () => AbortSignal.any([signal, AbortSignal.timeout(15_000)]);
	const page = await fetch(WATCH + video, { signal: timeout() });
	if (!page.ok) return sink.fail(`YouTube returned HTTP ${page.status}`);
	const html = await page.text();
	if (page.url.includes('consent.youtube.com')) return sink.fail('YouTube is asking for cookie consent in your region');
	const start = chatStartFrom(html);
	if ('error' in start) return sink.fail(start.error);

	let { continuation } = start;
	const seen = new Set<string>();
	let failures = 0;
	let ready = false;

	while (!signal.aborted) {
		let body: any;
		try {
			const res = await fetch(POLL + start.key, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: start.version } }, continuation }),
				signal: timeout()
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			body = await res.json();
		} catch (e) {
			if (signal.aborted) return;
			if (++failures >= MAX_POLL_FAILURES) return sink.fail(`Lost YouTube chat (${e instanceof Error ? e.message : 'error'})`);
			await sleep(3000);
			continue;
		}
		failures = 0;

		const live = body?.continuationContents?.liveChatContinuation;
		if (!live) return sink.fail(ENDED);
		if (!ready) {
			ready = true;
			sink.ready();
		}
		for (const msg of messagesFromActions(live.actions, seen)) sink.message(msg);
		if (seen.size > 5000) for (const id of [...seen].slice(0, 2500)) seen.delete(id);

		const c = live.continuations?.[0];
		const next = c?.invalidationContinuationData ?? c?.timedContinuationData ?? c?.reloadContinuationData;
		if (!next?.continuation) return sink.fail(ENDED);
		continuation = next.continuation;
		// Follow the interval YouTube asks for, within sane bounds.
		await sleep(Math.min(Math.max(Number(next.timeoutMs) || 3000, 1500), 5000));
	}
};
