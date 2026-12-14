import { describe, expect, it, vi } from 'vitest';
import { sseStream } from './sse.ts';

async function drain(res: Response) {
	const text = await new Response(res.body).text();
	return text.split('\n\n').filter(Boolean).map((b) => {
		const [e, d] = b.split('\n');
		return [e.slice(7), JSON.parse(d.slice(6))];
	});
}

describe('sseStream', () => {
	it('formats events and ends the stream when the setup closes it', async () => {
		const res = sseStream(new Request('http://x/'), ({ send, close }) => {
			send('ready', {});
			send('message', { user: 'bob' });
			close();
		});
		expect(await drain(res)).toEqual([['ready', {}], ['message', { user: 'bob' }]]);
		expect(res.headers.get('cache-control')).toContain('no-cache');
	});

	it('fail() sends a problem event then closes', async () => {
		const res = sseStream(new Request('http://x/'), ({ fail, send }) => {
			fail('nope');
			send('message', 'after close must be dropped');
		});
		expect(await drain(res)).toEqual([['problem', 'nope']]);
	});

	it('a throw in setup (sync or async) becomes a problem event instead of a crash', async () => {
		expect(await drain(sseStream(new Request('http://x/'), () => { throw new Error('boom'); }))).toEqual([['problem', 'boom']]);
		expect(await drain(sseStream(new Request('http://x/'), async () => { throw new Error('async boom'); }))).toEqual([['problem', 'async boom']]);
	});

	it('runs cleanups exactly once when the client leaves, and aborts the signal', async () => {
		const cleanup = vi.fn();
		let signal!: AbortSignal;
		const ctl = new AbortController();
		const res = sseStream(new Request('http://x/', { signal: ctl.signal }), (api) => {
			signal = api.signal;
			api.onClose(cleanup);
		});
		await new Promise((r) => setTimeout(r, 5));
		expect(signal.aborted).toBe(false);
		ctl.abort();
		ctl.abort();
		expect(cleanup).toHaveBeenCalledTimes(1);
		expect(signal.aborted).toBe(true);
		await res.body!.cancel().catch(() => {});
		expect(cleanup).toHaveBeenCalledTimes(1);
	});

	it('cancelling the response body (browser closes the EventSource) also cleans up', async () => {
		const cleanup = vi.fn();
		const res = sseStream(new Request('http://x/'), ({ onClose }) => onClose(cleanup));
		await new Promise((r) => setTimeout(r, 5));
		await res.body!.cancel();
		expect(cleanup).toHaveBeenCalledTimes(1);
	});
});

describe('sseStream keepalive', () => {
	it('sends a comment line periodically so idle connections stay open', async () => {
		vi.useFakeTimers();
		try {
			const res = sseStream(new Request('http://x/'), () => {});
			const reader = res.body!.getReader();
			await vi.advanceTimersByTimeAsync(25_000);
			const { value } = await reader.read();
			expect(new TextDecoder().decode(value)).toBe(': ping\n\n');
			await reader.cancel();
		} finally {
			vi.useRealTimers();
		}
	});
});
