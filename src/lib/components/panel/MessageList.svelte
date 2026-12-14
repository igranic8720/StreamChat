<script lang="ts">
	import MessageRow from './MessageRow.svelte';
	import { Follow } from '#lib/dom/follow.svelte.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';

	let { messages, featured, onpick }: { messages: ChatMessage[]; featured: ChatMessage | null; onpick: (msg: ChatMessage) => void } = $props();

	const follow = new Follow();
</script>

<div class="follow">
	<ul use:follow.list={messages}>
		{#each messages as msg (msg.platform + msg.id)}
			<li><MessageRow {msg} featured={featured?.platform === msg.platform && featured.id === msg.id} onpick={() => onpick(msg)} /></li>
		{:else}
			<li class="empty">No messages yet. Click a platform icon above to connect a chat.</li>
		{/each}
	</ul>
	{#if follow.paused}<button type="button" class="resume" onclick={follow.resume}>↓ Resume chat</button>{/if}
</div>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0.5rem;
		flex: 1;
		min-width: 0;
		overflow-y: auto;
		background: var(--bg);
	}
	/* Rows scrolled out of view skip layout and paint (the browser remembers each row's real height once seen). */
	li:not(.empty) {
		content-visibility: auto;
		contain-intrinsic-size: auto 2.1rem;
	}
	.empty {
		color: var(--muted);
		padding: 1.5rem;
		text-align: center;
	}
</style>
