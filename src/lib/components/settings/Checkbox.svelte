<script lang="ts">
	let { label, checked, disabled = false, onchange }: { label: string; checked: boolean; disabled?: boolean; onchange: (checked: boolean) => void } = $props();
</script>

<label class:off={disabled}>
	<input type="checkbox" {checked} {disabled} onchange={(e) => onchange(e.currentTarget.checked)} />
	{label}
</label>

<style>
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}
	.off {
		opacity: 0.4;
	}
	input {
		accent-color: var(--accent);
		margin: 0;
	}
</style>
