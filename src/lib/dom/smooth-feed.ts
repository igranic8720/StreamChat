/** How quickly the list settles (per second). About a third of a second to come to rest. */
const STIFFNESS = 14;

/**
 * One step of a critically damped spring pulling `x` to 0. Exact for any `dt` (seconds), so it moves
 * the same at any frame rate, and it never changes speed abruptly, even when more distance is added.
 */
export function springStep(x: number, v: number, dt: number, w = STIFFNESS): [x: number, v: number] {
	const e = Math.exp(-w * dt);
	const c = v + w * x;
	return [(x + c * dt) * e, (v - w * c * dt) * e];
}

/**
 * Svelte action for a chat list anchored at the bottom. When rows are added (or grow, as emotes
 * load) the layout moves everything up at once; this puts the list back where it was and glides it
 * into place. It moves one element however many rows there are.
 */
export function smoothFeed(list: HTMLElement) {
	let anchor: HTMLElement | null = null;
	/** Distance from the anchor row's top to the bottom of the list, when last measured. */
	let depth = 0;
	let x = 0;
	let v = 0;
	let frame = 0;
	let last = 0;

	const draw = () => (list.style.transform = x ? `translate3d(0, ${x}px, 0)` : '');

	function step(now: number) {
		[x, v] = springStep(x, v, Math.min((now - last) / 1000, 0.05));
		last = now;
		const resting = x < 0.3;
		if (resting) x = v = 0;
		draw();
		frame = resting ? 0 : requestAnimationFrame(step);
	}

	function measure() {
		const moved = anchor?.isConnected ? list.offsetHeight - anchor.offsetTop - depth : 0;
		anchor = list.lastElementChild as HTMLElement | null;
		depth = anchor ? list.offsetHeight - anchor.offsetTop : 0;
		if (moved <= 0) return;
		x = Math.min(x + moved, innerHeight / 2);
		draw();
		if (!frame) {
			last = performance.now();
			frame = requestAnimationFrame(step);
		}
	}

	// Both run before the next paint: one sees rows arrive, the other sees them change size.
	const rows = new MutationObserver(measure);
	rows.observe(list, { childList: true });
	const size = new ResizeObserver(measure);
	size.observe(list);
	measure();

	return {
		destroy() {
			rows.disconnect();
			size.disconnect();
			cancelAnimationFrame(frame);
		}
	};
}
