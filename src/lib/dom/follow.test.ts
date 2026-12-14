import { describe, expect, it, vi } from 'vitest';
import { Follow } from './follow.svelte.ts';

function setup() {
	const area = new EventTarget();
	const el = Object.assign(new EventTarget(), { parentElement: area, scrollHeight: 1000, scrollTop: 600, clientHeight: 400, clientWidth: 300, scrollTo: vi.fn() });
	const follow = new Follow();
	follow.list(el as unknown as HTMLElement, []);
	const fire = (target: EventTarget, type: string, props = {}) => target.dispatchEvent(Object.assign(new Event(type), props));
	return { area, el, follow, fire };
}

describe('Follow', () => {
	it('pauses while hovered and resumes when the pointer leaves', () => {
		const { area, el, follow, fire } = setup();
		fire(area, 'pointerenter');
		expect(follow.paused).toBe(true);
		el.scrollTo.mockClear();
		fire(area, 'pointerleave');
		expect(follow.paused).toBe(false);
		expect(el.scrollTo).toHaveBeenCalled();
	});

	it('stays paused after a scroll, until resume()', () => {
		const { area, el, follow, fire } = setup();
		fire(area, 'pointerenter');
		fire(el, 'wheel', { deltaY: -100 });
		el.scrollTo.mockClear();
		fire(area, 'pointerleave');
		expect(follow.paused).toBe(true);
		expect(el.scrollTo).not.toHaveBeenCalled();
		follow.resume();
		expect(follow.paused).toBe(false);
		expect(el.scrollTo).toHaveBeenCalledWith({ top: 1000 });
	});

	it('ignores a wheel that cannot move the list, and a press that is not on the scrollbar', () => {
		const { el, follow, fire } = setup();
		fire(el, 'wheel', { deltaY: 100 }); // already at the bottom
		fire(el, 'pointerdown', { offsetX: 10 });
		expect(follow.paused).toBe(false);
		fire(el, 'pointerdown', { offsetX: 305 });
		expect(follow.paused).toBe(true);
	});
});
