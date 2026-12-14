export type SseApi = {
	/** Sends one Server-Sent Event. A no-op once the stream is closed. */
	send(event: string, data: unknown): void;
	/** Reports a problem to the client and closes the stream. */
	fail(message: string): void;
	close(): void;
	/** Aborted when the stream closes (client left, or `close`/`fail` was called). */
	signal: AbortSignal;
	/** Registers cleanup (e.g. closing an upstream socket) to run when the stream closes. */
	onClose(fn: () => void): void;
};

/**
 * Wraps a long-lived upstream connection (chat) as a Server-Sent Events response. Handles the
 * plumbing every chat route needs: events, closing when the client leaves, and turning a thrown
 * error into a `problem` event.
 */
export function sseStream(request: Request, setup: (api: SseApi) => void | Promise<void>): Response {
	let closeStream = () => {};
	const stream = new ReadableStream({
		async start(controller) {
			const enc = new TextEncoder();
			const ctl = new AbortController();
			// A comment line now and then keeps idle connections from being dropped by proxies.
			const ping = setInterval(() => {
				try {
					controller.enqueue(enc.encode(': ping\n\n'));
				} catch {
					close();
				}
			}, 25_000);
			const cleanups: (() => void)[] = [() => clearInterval(ping)];
			const close = () => {
				if (ctl.signal.aborted) return;
				ctl.abort();
				for (const fn of cleanups) {
					try {
						fn();
					} catch {}
				}
				try {
					controller.close();
				} catch {}
			};
			closeStream = close;
			const send = (event: string, data: unknown) => {
				if (ctl.signal.aborted) return;
				try {
					controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
				} catch {
					close();
				}
			};
			const fail = (message: string) => {
				send('problem', message);
				close();
			};
			request.signal.addEventListener('abort', close);
			try {
				await setup({ send, fail, close, signal: ctl.signal, onClose: (fn) => (ctl.signal.aborted ? fn() : void cleanups.push(fn)) });
			} catch (e) {
				if (!ctl.signal.aborted) fail(e instanceof Error ? e.message : 'Connection failed');
			}
		},
		cancel() {
			closeStream();
		}
	});
	return new Response(stream, {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive' }
	});
}
