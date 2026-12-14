/** `key` changes whenever the content or style does; `max` is the share (0-1) of the source the card may fill. */
type Fit = { key: string; max: number };

/** Svelte action: sizes the message text so the card fills as much of its allowance as it can, never more. */
export function fit(card: HTMLElement, options: Fit) {
	const text = card.querySelector('p') as HTMLElement;
	let max = options.max;
	function run() {
		const u = Math.min(innerWidth / 100, innerHeight / 40); // 1 unit = 1% of a 1000x400 source
		card.style.maxWidth = `${max * 100}%`;
		const limit = (innerHeight - 3 * u) * max; // stage padding is 1.5u top and bottom
		let lo = 1.5 * u;
		let hi = 11 * u * max; // short messages stop growing here
		for (let i = 0; i < 14; i++) {
			const mid = (lo + hi) / 2;
			text.style.fontSize = `${mid}px`;
			if (card.offsetHeight <= limit) lo = mid;
			else hi = mid;
		}
		text.style.fontSize = `${lo}px`;
	}
	// Wait a frame so Svelte has written the message text in before measuring.
	// (Animation frames run before the next paint, so there is no visible jump.)
	const later = () => requestAnimationFrame(run);
	later();
	addEventListener('resize', run);
	// Emotes change the layout once they load or fail (these events don't bubble, so listen in capture).
	card.addEventListener('load', later, true);
	card.addEventListener('error', later, true);
	return {
		update(next: Fit) {
			max = next.max;
			later();
		},
		destroy() {
			removeEventListener('resize', run);
			card.removeEventListener('load', later, true);
			card.removeEventListener('error', later, true);
		}
	};
}
