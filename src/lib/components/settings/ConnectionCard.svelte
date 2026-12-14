<script lang="ts">
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { PLATFORMS } from '#lib/shared/platforms.ts';
	import type { SseChat } from '#lib/client/sse-chat.svelte.ts';
	import type { Platform } from '#lib/shared/types.ts';

	let { platform, chat, value = $bindable(''), onconnect, ondisconnect }: { platform: Platform; chat: SseChat; value?: string; onconnect: (value: string) => void; ondisconnect: () => void } = $props();
	const info = $derived(PLATFORMS[platform]);
	const live = $derived(chat.status !== 'disconnected');
</script>

<form
	onsubmit={(e) => {
		e.preventDefault();
		onconnect(value);
	}}
>
	<div class="head">
		<PlatformIcon {platform} size={22} />
		<strong>{info.label}</strong>
		<i class="dot {chat.status}" title={chat.status}></i>
		<span class="status">{chat.status}</span>
		<span class="rate" title="Messages per second">{live ? `${chat.rate}/s` : ''}</span>
	</div>
	<input bind:value placeholder={info.placeholder} aria-label={info.label} />
	<div class="row">
		<button type="submit">{live ? 'Reconnect' : 'Connect'}</button>
		{#if live}<button type="button" class="ghost" onclick={ondisconnect}>Disconnect</button>{/if}
	</div>
	{#if chat.error}<p class="error">{chat.error}</p>{/if}
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.85rem;
	}
	.status {
		color: var(--muted);
		font-size: 0.72rem;
		text-transform: capitalize;
	}
	.rate {
		margin-left: auto;
		color: var(--accent);
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}
	.row {
		display: flex;
		gap: 0.4rem;
	}
	.row button {
		font-size: 0.8rem;
	}
	.error {
		color: var(--bad);
		font-size: 0.8rem;
		margin: 0;
	}
</style>
