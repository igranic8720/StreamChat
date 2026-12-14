<script lang="ts">
	import Checkbox from './Checkbox.svelte';

	let { on, onchange }: { on: boolean; onchange: (on: boolean) => void } = $props();
</script>

<Checkbox label="Show emote-only messages in their own lane" checked={on} {onchange} />
<p class="hint">Messages with no words, just emotes, move out of the main list into a lane on the right. Only affects the list here; /chat is unchanged.</p>
