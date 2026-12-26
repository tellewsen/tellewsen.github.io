<script lang="ts">
	// One die drawn with pips. A button when `onclick` is given, otherwise a
	// static, dimmed die (dice already set aside).
	import type { DieValue } from './dice.ts';

	interface Props {
		value: DieValue;
		label?: string;
		onclick?: () => void;
	}

	let { value, label, onclick }: Props = $props();

	/** Grid cells (row, column) holding a pip, per face. */
	const PIPS: Record<number, [number, number][]> = {
		1: [[2, 2]],
		2: [
			[1, 1],
			[3, 3]
		],
		3: [
			[1, 1],
			[2, 2],
			[3, 3]
		],
		4: [
			[1, 1],
			[1, 3],
			[3, 1],
			[3, 3]
		],
		5: [
			[1, 1],
			[1, 3],
			[2, 2],
			[3, 1],
			[3, 3]
		],
		6: [
			[1, 1],
			[2, 1],
			[3, 1],
			[1, 3],
			[2, 3],
			[3, 3]
		]
	};
</script>

{#snippet pips()}
	{#if value !== null}
		{#each PIPS[value] as [row, column]}
			<span class="pip" style:grid-row={row} style:grid-column={column}></span>
		{/each}
	{/if}
{/snippet}

{#if onclick}
	<button type="button" class="die" class:empty={value === null} aria-label={label} {onclick}>
		{@render pips()}
	</button>
{:else}
	<div class="die static" aria-label={label}>{@render pips()}</div>
{/if}

<style>
	.die {
		width: 48px;
		height: 48px;
		border-radius: 8px;
		background: var(--bg2);
		border: 2px solid var(--border);
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		grid-template-rows: repeat(3, 1fr);
		padding: 6px;
	}
	button.die {
		cursor: pointer;
	}
	button.die:hover {
		border-color: var(--accent);
	}
	.die.empty {
		border-style: dashed;
		background: transparent;
	}
	.die.static {
		background: var(--bg);
		opacity: 0.7;
	}
	.pip {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--bright);
		align-self: center;
		justify-self: center;
	}
	.static .pip {
		background: var(--muted);
	}
</style>
