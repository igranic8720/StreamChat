<script lang="ts">
	let { href, label }: { href: string; label: string } = $props();

	let tip: HTMLElement;
	const host = $derived(new URL(href).host);

	// The card is a popover, so the scrolling list can't clip it. It sits above the link, or below near the top.
	function show(e: Event) {
		const link = (e.currentTarget as HTMLElement).getClientRects()[0];
		tip.showPopover();
		const { width, height } = tip.getBoundingClientRect();
		tip.style.left = `${Math.max(8, Math.min(link.left, innerWidth - width - 8))}px`;
		tip.style.top = `${link.top - height - 6 >= 8 ? link.top - height - 6 : link.bottom + 6}px`;
	}
	const hide = () => tip.hidePopover();
</script>

<!-- One line, so no stray whitespace appears around the link. -->
<a {href} title="" target="_blank" rel="noopener noreferrer" draggable="false" onpointerenter={show} onpointerleave={hide} onfocus={show} onblur={hide} onwheel={hide}>{label}</a><span class="tip" popover="manual" role="tooltip" bind:this={tip}><b>{host}</b><span>{href}</span></span>

<style>
	a {
		color: #00f0ff;
		text-underline-offset: 2px;
		text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
	}
	a:hover {
		text-decoration-color: currentColor;
		background: var(--select);
	}
	.tip {
		position: fixed;
		inset: auto;
		margin: 0;
		max-width: min(32rem, calc(100vw - 16px));
		padding: 0.4rem 0.6rem;
		border: 1px solid #00f0ff;
		border-radius: 4px;
		background: var(--raised);
		color: var(--text);
		font-style: normal;
		text-align: left;
		overflow-wrap: anywhere;
		pointer-events: none;
	}
	.tip b,
	.tip span {
		display: block;
	}
	.tip span {
		color: var(--muted);
		font-size: 0.72rem;
		max-height: 6em;
		overflow: hidden;
	}
</style>
