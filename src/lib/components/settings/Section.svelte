<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section>
	<h2>{title}</h2>
	<div class="body">{@render children()}</div>
</section>

<style>
	h2 {
		margin: 0;
		padding: 0.35rem 0.8rem;
		background: #00ffff14;
		font-size: 0.65rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		padding: 0.8rem;
	}
</style>
