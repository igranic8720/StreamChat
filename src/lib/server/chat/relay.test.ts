import { describe, expect, it, vi } from 'vitest';
import { createRelay, REPLAY } from './relay.ts';
import type { Sink, Source } from './source.ts';

const msg = (id: string) => ({ id, user: 'u', color: '', text: id, action: false, time: 1 });

function setup() {
	const opened: { sink: Sink; signal: AbortSignal }[] = [];
	const source: Source = (_channel, sink, signal) => void opened.push({ sink, signal });
	return { opened, join: createRelay({ twitch: source }) };
}

describe('relay', () => {
	it('shares one connection, replays recent messages to late joiners, and closes with the last one', () => {
		const { opened, join } = setup();
		const a = vi.fn();
		const b = vi.fn();
		const leaveA = join('twitch', 'x', a);
		opened[0].sink.ready();
		for (let i = 0; i < REPLAY + 5; i++) opened[0].sink.message(msg(String(i)));
		const leaveB = join('twitch', 'x', b);
		expect(opened).toHaveLength(1);
		expect(b.mock.calls[0]).toEqual(['ready', {}]);
		expect(b.mock.calls).toHaveLength(REPLAY + 1);
		expect(b.mock.calls[1][1]).toMatchObject({ id: '5' });
		leaveA();
		expect(opened[0].signal.aborted).toBe(false);
		leaveB();
		expect(opened[0].signal.aborted).toBe(true);
		join('twitch', 'x', a);
		expect(opened).toHaveLength(2);
	});

	it('reports a failure, ends everyone, and reconnects on the next join', () => {
		const { opened, join } = setup();
		const a = vi.fn();
		const leave = join('twitch', 'x', a);
		opened[0].sink.fail('gone');
		expect(a.mock.calls).toEqual([['problem', 'gone'], ['end', {}]]);
		opened[0].sink.message(msg('late'));
		expect(a.mock.calls).toHaveLength(2);
		join('twitch', 'x', vi.fn());
		leave(); // the old listener leaving must not close the new connection
		expect(opened[1].signal.aborted).toBe(false);
	});

	it('turns a source that throws or rejects into a failure', async () => {
		const events = vi.fn();
		createRelay({ t: () => { throw new Error('now'); } })('t', 'x', events);
		createRelay({ t: async () => { throw new Error('later'); } })('t', 'x', events);
		await Promise.resolve();
		await Promise.resolve();
		expect(events.mock.calls.filter(([e]) => e === 'problem').map(([, d]) => d)).toEqual(['now', 'later']);
	});
});
