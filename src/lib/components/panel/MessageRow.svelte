<script lang="ts">
	import MessageText from '../chat/MessageText.svelte';
	import PlatformIcon from '../chat/PlatformIcon.svelte';
	import { readableColor } from '#lib/shared/color.ts';
	import { pickProps } from '#lib/dom/pick.ts';
	import { PLATFORMS } from '#lib/shared/platforms.ts';
	import type { ChatMessage } from '#lib/shared/types.ts';

	let { msg, featured, onpick }: { msg: ChatMessage; featured: boolean; onpick: () => void } = $props();

	const clock = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' });
</script>

<!-- Not a <button>: a link can't go inside one. -->
<div role="button" tabindex="0" class="msg" class:featured style:--accent={PLATFORMS[msg.platform].accent} title="Click to show on the stream overlay" {...pickProps(onpick)}>
	<PlatformIcon platform={msg.platform} size={20} />
	<time>{clock.format(msg.time)}</time>
	<b style:color={readableColor(msg.color, '') || undefined}>{msg.user}</b>
	<span class:action={msg.action} style:color={msg.action ? msg.color || undefined : undefined}>
		<MessageText {msg} links />
	</span>
</div>

<style>
	.msg {
		display: block;
		cursor: pointer;
		border-left: 3px solid transparent;
		border-radius: 4px;
		padding: 0.25rem 0.55rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.msg:focus-visible {
		outline: 1px solid var(--accent);
	}
	.msg:hover {
		background: var(--hover);
	}
	.msg.featured {
		background: color-mix(in srgb, var(--accent) 20%, #000);
		border-left-color: var(--accent);
	}
	.msg :global(svg) {
		margin-right: 0.4rem;
		vertical-align: -4px;
	}
	time {
		color: var(--muted);
		font-size: 0.72rem;
		margin-right: 0.5rem;
	}
	b {
		margin-right: 0.25rem;
	}
	b::after {
		content: ':';
		color: var(--muted);
	}
	.action {
		font-style: italic;
	}
</style>
