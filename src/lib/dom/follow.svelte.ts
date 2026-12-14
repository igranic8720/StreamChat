import { tick } from 'svelte';

const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

/**
 * Keeps a chat list on its newest message, unless paused:
 *  - while the pointer is over it (rows hold still for clicking); leaving resumes;
 *  - once the user scrolls it; that holds until `resume()` (the Resume button).
 * Use `list` as the action on the scrolling element. Its parent counts as "over the list", so a
 * button placed beside the list inside that parent doesn't end the hover.
 */
export class Follow {
	#hovering = $state(false);
	#scrolled = $state(false);
	#el: HTMLElement | undefined;

	get paused() {
		return this.#hovering || this.#scrolled;
	}

	resume = () => {
		this.#hovering = this.#scrolled = false;
		this.#toBottom();
	};

	#toBottom() {
		if (!this.paused) this.#el?.scrollTo({ top: this.#el.scrollHeight });
	}

	list = (el: HTMLElement, _messages: unknown) => {
		this.#el = el;
		const area = el.parentElement ?? el;
		const hold = () => (this.#scrolled = true);
		const enter = () => (this.#hovering = true);
		const leave = () => {
			this.#hovering = false;
			this.#toBottom();
		};
		// Only things the user does count; our own scrolling fires none of these.
		const wheel = (e: WheelEvent) => {
			const below = el.scrollHeight - el.scrollTop - el.clientHeight;
			if ((e.deltaY < 0 && el.scrollTop > 0) || (e.deltaY > 0 && below > 1)) hold();
		};
		const press = (e: PointerEvent) => {
			if (e.target === el && e.offsetX >= el.clientWidth) hold(); // the scrollbar
		};
		const key = (e: KeyboardEvent) => {
			if (SCROLL_KEYS.includes(e.key)) hold();
		};
		const listeners = [
			[area, 'pointerenter', enter],
			[area, 'pointerleave', leave],
			[el, 'wheel', wheel],
			[el, 'touchmove', hold],
			[el, 'pointerdown', press],
			[el, 'keydown', key]
		] as [HTMLElement, string, EventListener][];
		for (const [node, type, fn] of listeners) node.addEventListener(type, fn, { passive: true });
		this.#toBottom();
		return {
			update: () => void tick().then(() => this.#toBottom()),
			destroy: () => {
				for (const [node, type, fn] of listeners) node.removeEventListener(type, fn);
			}
		};
	};
}
