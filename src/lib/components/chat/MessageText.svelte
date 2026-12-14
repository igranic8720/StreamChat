<script lang="ts">
	import type { ChatMessage } from '#lib/shared/types.ts';

	let { msg }: { msg: ChatMessage } = $props();

	// An emote image that fails to load is shown as its name instead of a broken-image icon.
	let failed = $state<Record<number, boolean>>({});
	let tries = $state<Record<number, number>>({});

	// CDNs occasionally drop a request, so retry once before giving up.
	function onError(i: number) {
		if ((tries[i] ?? 0) < 1) setTimeout(() => (tries[i] = (tries[i] ?? 0) + 1), 800);
		else failed[i] = true;
	}
</script>

<!-- Written on one line so no stray whitespace appears between parts. -->
{#if msg.parts}{#each msg.parts as part, i (i)}{#if part.t === 'e'}{#if failed[i]}{part.name}{:else}{#key tries[i] ?? 0}<img class="emote" src={tries[i] ? `${part.url}${part.url.includes('?') ? '&' : '?'}r=${tries[i]}` : part.url} alt={part.name} title={part.name} draggable="false" onerror={() => onError(i)} />{/key}{/if}{:else}{part.v}{/if}{/each}{:else}{msg.text}{/if}

<style>
	.emote {
		height: 1.25em;
		width: auto;
		max-width: 8em;
		object-fit: contain;
		vertical-align: middle;
		margin: -0.2em 0.04em;
		filter: drop-shadow(0 0 0.05em rgba(0, 0, 0, 0.9)) drop-shadow(0 0.04em 0.12em rgba(0, 0, 0, 0.7));
	}
</style>
