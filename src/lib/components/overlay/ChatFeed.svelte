<script lang="ts">
	import MessageText from '../chat/MessageText.svelte';
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { smoothFeed } from '#lib/dom/smooth-feed.ts';
	import { readableColor } from '#lib/shared/color.ts';
	import { PLATFORMS } from '#lib/shared/platforms.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';

	/** The bottom-anchored chat shown on stream. `look` picks a stylesheet in styles/chat. */
	let { messages, look }: { messages: ChatMessage[]; look: string } = $props();

	// Only draw as many rows as could fit on screen (plus a few above), however big the source is.
	let innerWidth = $state(1000);
	let innerHeight = $state(400);
	const rows = $derived(Math.ceil(innerHeight / (3.5 * Math.min(innerWidth / 100, innerHeight / 40))) + 4);
	const visible = $derived(messages.slice(-rows));
</script>

<svelte:window bind:innerWidth bind:innerHeight />

<div class="view" data-style={look}>
	<ul use:smoothFeed>
		{#each visible as msg (msg.platform + msg.id)}
			<li style:--accent={PLATFORMS[msg.platform].accent} style:--accent2={PLATFORMS[msg.platform].accent2}>
				<PlatformIcon platform={msg.platform} size={40} />
				<b style:color={readableColor(msg.color)}>{msg.user}</b>
				<span class:action={msg.action} style:color={msg.action ? msg.color || undefined : undefined}>
					<MessageText {msg} />
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	/* One unit (--u) = 1% of the width, or 2.5% of the height if smaller: 10px at a 1000x400 source.
	   Everything is sized in these units, so the chat scales with the browser source. */
	.view {
		--u: min(1vw, 2.5vh);
		padding: calc(1.2 * var(--u));
		box-sizing: border-box;
		height: 100vh;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
		/* Older messages fade out at the top. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 22%);
	}
	ul {
		position: relative;
		flex: none;
		display: flex;
		flex-direction: column;
		gap: calc(0.7 * var(--u));
		list-style: none;
		margin: 0;
		padding: 0;
		will-change: transform;
	}
	li {
		animation: appear 220ms ease-out;
		background: none;
		color: #fff;
		font-size: calc(3.6 * var(--u));
		font-weight: 600;
		line-height: 1.25;
		overflow-wrap: anywhere;
		/* A tight dark outline plus a soft halo keeps text readable on any scene. */
		text-shadow:
			0 0 0.08em #000,
			0 0 0.08em #000,
			0 0.04em 0.12em #000,
			0 0 0.3em rgba(0, 0, 0, 0.9),
			0 0.06em 0.4em rgba(0, 0, 0, 0.8);
	}
	li :global(svg) {
		width: 1.1em;
		height: 1.1em;
		vertical-align: -0.2em;
		margin-right: 0.3em;
		filter: drop-shadow(0 0 0.08em #000);
	}
	b {
		font-weight: 800;
		margin-right: 0.25em;
	}
	b::after {
		content: ':';
		color: #fff;
	}
	.action {
		font-style: italic;
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
