<script lang="ts">
	let {
		label,
		value,
		min,
		max,
		step = 1,
		disabled = false,
		unit = '',
		text,
		oninput,
		onchange
	}: {
		label: string;
		value: number;
		min: number;
		max: number;
		step?: number;
		disabled?: boolean;
		/** Shown after the value. */
		unit?: string;
		/** Shown instead of the value and unit. */
		text?: string;
		/** While dragging. */
		oninput: (value: number) => void;
		/** When let go. */
		onchange?: () => void;
	} = $props();
</script>

<label class:off={disabled}>
	<span>{label}</span>
	<input type="range" {min} {max} {step} {disabled} {value} oninput={(e) => oninput(Number(e.currentTarget.value))} {onchange} />
	<output>{text ?? `${value}${unit}`}</output>
</label>

<style>
	label {
		display: grid;
		grid-template-columns: 7rem 1fr 2.8rem;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--muted);
	}
	.off {
		opacity: 0.4;
	}
	output {
		text-align: right;
		color: var(--text);
		font-variant-numeric: tabular-nums;
	}
</style>
