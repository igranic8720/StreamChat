<script lang="ts" module>
	/** How long the exit animation runs; the page waits this long before showing the next message. */
	export const OUT_MS = 400;
</script>

<script lang="ts">
	import MessageText from '../chat/MessageText.svelte';
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { readableColor } from '#lib/shared/color.ts';
	import { fit } from '#lib/dom/fit.ts';
	import { PLATFORMS } from '#lib/shared/platforms.ts';
	import type { Look } from '#lib/shared/look.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';

	let { msg, seconds, look }: { msg: ChatMessage | null; seconds: number; look: Look } = $props();

	/** The exit is the entrance animation played backwards (see `.leaving` in the CSS). */
	function leave(node: Element) {
		node.classList.add('leaving');
		return { duration: OUT_MS };
	}
</script>

<div class="stage" data-style={look.focus}>
	<!-- Keyed by the message object, so every showing gets a new card. Reusing a card that is still
	     animating out would keep it on its way out, and the new message would vanish with it. -->
	{#each msg ? [msg] : [] as card (card)}
		<div
			class="card"
			style:--accent={PLATFORMS[card.platform].accent}
			style:--accent2={PLATFORMS[card.platform].accent2}
			style:--bar="{Math.max(500, seconds * 1000 - 500)}ms"
			use:fit={{ key: `${card.text}|${look.focus}`, max: look.focusSize / 100 }}
			out:leave
		>
			<i class="quote" aria-hidden="true">&rdquo;</i>
			<p class:action={card.action}>
				<PlatformIcon platform={card.platform} size={56} />
				<b style:color={readableColor(card.color)}>{card.user}</b>
				<span><MessageText msg={card} /></span>
			</p>
			<i class="shine" aria-hidden="true"></i>
			<i class="bar" aria-hidden="true"></i>
		</div>
	{/each}
</div>

<style>
	/* One unit (--u) = 1% of the width, or 2.5% of the height if smaller: 10px at a 1000x400 source. */
	.stage {
		--u: min(1vw, 2.5vh);
		/* All cards share one cell, so an outgoing card never pushes the incoming one aside. */
		display: grid;
		grid-template: 100% / 100%;
		place-items: center;
		height: 100vh;
		padding: calc(1.5 * var(--u));
		box-sizing: border-box;
	}
	/* Lets the border gradient rotate (a custom property can't be animated unless registered). */
	@property --angle {
		syntax: '<angle>';
		initial-value: 0deg;
		inherits: false;
	}
	.card {
		grid-area: 1 / 1;
		box-sizing: border-box;
		position: relative;
		overflow: hidden;
		max-width: 100%;
		padding: calc(1.9 * var(--u)) calc(2.8 * var(--u)) calc(2.7 * var(--u));
		border-radius: calc(2.2 * var(--u));
		/* Plain fallback for browsers without the fancy gradients below. */
		border: calc(0.45 * var(--u)) solid var(--accent);
		background: #16161c;
		animation: pop-up 520ms cubic-bezier(0.2, 0.9, 0.3, 1.25) backwards;
	}
	@supports (background: color-mix(in srgb, red, blue)) {
		.card {
			border-color: transparent;
			/* Flat dark fill inside; the border-box layer is a conic gradient that slowly rotates around the card. */
			background:
				linear-gradient(#16161c, #16161c) padding-box,
				conic-gradient(from var(--angle), var(--accent), var(--accent2), var(--accent)) border-box;
			box-shadow:
				0 0 calc(2 * var(--u)) color-mix(in srgb, var(--accent) 28%, transparent),
				0 calc(0.8 * var(--u)) calc(2.6 * var(--u)) rgba(0, 0, 0, 0.55);
			animation:
				pop-up 520ms cubic-bezier(0.2, 0.9, 0.3, 1.25) backwards,
				spin 5s linear infinite,
				breathe 2.4s ease-in-out infinite alternate;
		}
	}
	/* The exit is the entrance played backwards. It needs its own keyframes: reusing `pop-up` with a
	   reversed direction would count as the same (already finished) animation and not replay. */
	.card:global(.leaving) {
		animation:
			pop-out 400ms cubic-bezier(0.7, -0.25, 0.8, 0.1) both,
			spin 5s linear infinite;
	}
	.quote {
		position: absolute;
		top: calc(-1.2 * var(--u));
		right: calc(1.6 * var(--u));
		font: 800 calc(18 * var(--u)) / 1 Georgia, serif;
		font-style: normal;
		color: color-mix(in srgb, var(--accent) 24%, transparent);
		pointer-events: none;
		user-select: none;
	}
	/* One light sweep across the card as it lands. */
	.shine {
		position: absolute;
		top: -20%;
		bottom: -20%;
		left: -30%;
		width: 24%;
		background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.28), transparent);
		opacity: 0;
		pointer-events: none;
		animation: sweep 1000ms ease-out 380ms 1 forwards;
	}
	/* Countdown: drains over the time the message stays up. */
	.bar {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: calc(0.8 * var(--u));
		background: linear-gradient(90deg, var(--accent), var(--accent2));
		box-shadow: 0 0 calc(1 * var(--u)) var(--accent);
		transform-origin: left;
		animation: drain var(--bar) linear 450ms both;
	}
	p {
		--outline:
			0 0 0.05em #000, 0 0 0.05em #000, 0 0.04em 0.1em #000, 0 0 0.25em rgba(0, 0, 0, 0.9),
			0 0.06em 0.45em rgba(0, 0, 0, 0.8);
		position: relative;
		z-index: 1;
		margin: 0;
		color: #fff;
		font-family: Inter, 'Segoe UI', system-ui, sans-serif;
		font-size: calc(7 * var(--u)); /* replaced by the fit action */
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
		overflow-wrap: anywhere;
		/* Dark outline plus soft halo (icon, name and message), sized in em so it scales. */
		text-shadow: var(--outline);
	}
	p :global(svg) {
		width: 1.05em;
		height: 1.05em;
		vertical-align: -0.16em;
		filter: drop-shadow(0 0 0.05em rgba(0, 0, 0, 0.9)) drop-shadow(0 0.04em 0.12em rgba(0, 0, 0, 0.7));
	}
	b {
		font-weight: 800;
		letter-spacing: -0.015em;
		/* The name also gets a glow in its own colour. */
		text-shadow: var(--outline), 0 0 0.45em color-mix(in srgb, currentColor 65%, transparent);
	}
	b::after {
		content: ':';
		color: rgba(255, 255, 255, 0.7);
		font-weight: 600;
	}
	@keyframes pop-up {
		from {
			opacity: 0;
			transform: translateY(calc(8 * var(--u))) scale(0.7);
		}
		60% {
			opacity: 1;
			transform: translateY(calc(-1.4 * var(--u))) scale(1.04);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	@keyframes pop-out {
		from {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		40% {
			opacity: 1;
			transform: translateY(calc(-1.4 * var(--u))) scale(1.04);
		}
		to {
			opacity: 0;
			transform: translateY(calc(8 * var(--u))) scale(0.7);
		}
	}
	@keyframes spin {
		to {
			--angle: 360deg;
		}
	}
	@keyframes breathe {
		from {
			box-shadow:
				0 0 calc(1.4 * var(--u)) color-mix(in srgb, var(--accent) 20%, transparent),
				0 calc(0.8 * var(--u)) calc(2.6 * var(--u)) rgba(0, 0, 0, 0.55);
		}
		to {
			box-shadow:
				0 0 calc(2.8 * var(--u)) color-mix(in srgb, var(--accent) 36%, transparent),
				0 calc(0.8 * var(--u)) calc(2.6 * var(--u)) rgba(0, 0, 0, 0.55);
		}
	}
	@keyframes sweep {
		from {
			opacity: 1;
			transform: translateX(0) skewX(-20deg);
		}
		to {
			opacity: 0;
			transform: translateX(600%) skewX(-20deg);
		}
	}
	@keyframes drain {
		from {
			transform: scaleX(1);
		}
		to {
			transform: scaleX(0);
		}
	}
	.action {
		font-style: italic;
	}
</style>
