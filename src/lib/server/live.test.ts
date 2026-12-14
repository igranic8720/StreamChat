import { describe, expect, it } from 'vitest';
import { liveValue } from './live.ts';

let n = 0;
const fresh = <T>(initial: T) => liveValue<T>(`test-${n++}`, initial);

describe('liveValue', () => {
	it('notifies subscribers on every set, and stops after unsubscribe', () => {
		const v = fresh(0);
		const seen: number[] = [];
		const off = v.subscribe((x) => seen.push(x));
		v.set(1);
		v.set(2);
		off();
		v.set(3);
		expect(seen).toEqual([1, 2]);
		expect(v.get()).toBe(3);
	});

	it('the same name shares state (survives dev-server module reloads)', () => {
		const a = liveValue('shared-test', 'a');
		const b = liveValue('shared-test', 'ignored');
		a.set('changed');
		expect(b.get()).toBe('changed');
	});
});
