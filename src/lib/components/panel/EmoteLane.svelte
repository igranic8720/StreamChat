<script lang="ts">
	import MessageText from '../chat/MessageText.svelte';
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { pickProps } from '#lib/dom/pick.ts';
	import { Follow } from '#lib/dom/follow.svelte.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';

	let { messages, featured, onpick }: { messages: ChatMessage[]; featured: ChatMessage | null; onpick: (msg: ChatMessage) => void } = $props();

	const follow = new Follow();
</script>

<aside aria-label="Emote lane">
	<h2>Emotes</h2>
	<div class="follow">
		<ul use:follow.list={messages}>
			{#each messages as msg (msg.platform + msg.id)}
				<li>
					<button type="button" class:featured={featured?.platform === msg.platform && featured.id === msg.id} title="{msg.user} · click to show on the stream overlay" {...pickProps(() => onpick(msg))}>
						<PlatformIcon platform={msg.platform} size={14} />
						<MessageText {msg} />
					</button>
				</li>
			{:else}
				<li class="empty">Emote-only messages show up here.</li>
			{/each}
		</ul>
		{#if follow.paused}<button type="button" class="resume" onclick={follow.resume}>↓ Resume</button>{/if}
	</div>
</aside>

<style>
	aside {
		display: flex;
		flex-direction: column;
		width: 12rem;
		flex: none;
		border-left: 1px solid var(--line);
	}
	h2 {
		margin: 0;
		padding: 0.35rem 0.8rem;
		background: #00ffff14;
		font-size: 0.65rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0.4rem;
		flex: 1;
		overflow-y: auto;
	}
	li:not(.empty) {
		content-visibility: auto;
		contain-intrinsic-size: auto 2.4rem;
	}
	li button {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.35rem;
		width: 100%;
		padding: 0.2rem 0.4rem;
		border: 0;
		border-left: 3px solid transparent;
		border-radius: 4px;
		background: none;
		text-align: left;
		/* Bigger than normal text so the emotes are easy to see. */
		font-size: 1.5rem;
		line-height: 1.2;
	}
	li button:hover {
		background: var(--hover);
	}
	li button.featured {
		background: color-mix(in srgb, var(--accent) 20%, #000);
		border-left-color: var(--accent);
	}
	.empty {
		padding: 1rem 0.5rem;
		color: var(--muted);
		font-size: 0.75rem;
		text-align: center;
	}
</style>
