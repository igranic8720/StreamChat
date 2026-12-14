<script lang="ts">
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { PLATFORM_IDS } from '#lib/shared/platforms.ts';
	import type { ChatHub } from '#lib/client/chat-hub.svelte.ts';

	let { hub, paced }: { hub: ChatHub; paced: boolean } = $props();
</script>

<footer>
	{#each PLATFORM_IDS as id (id)}
		{@const chat = hub.chats[id]}
		<span class="item" class:idle={chat.status === 'disconnected'} title="{chat.status}{chat.channel ? ` · ${chat.channel}` : ''}">
			<PlatformIcon platform={id} size={14} />
			<i class="dot {chat.status}"></i>
			{chat.status === 'disconnected' ? 'off' : `${chat.rate}/s`}
		</span>
	{/each}
	<span class="spacer"></span>
	{#if paced && hub.skipped}<span class="item skipped" title="Messages left out of the list because chat was faster than your speed setting">{hub.skipped} skipped</span>{/if}
</footer>

<style>
	footer {
		display: flex;
		align-items: center;
		gap: 1rem;
		height: 24px;
		padding: 0 0.75rem;
		border-top: 1px solid var(--line);
		background: var(--bg);
		font-size: 0.7rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.item.idle {
		opacity: 0.5;
	}
	.item :global(svg) {
		margin: 0;
	}
	.spacer {
		flex: 1;
	}
	.skipped {
		color: var(--warn);
	}
</style>
