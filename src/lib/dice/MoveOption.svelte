<script lang="ts">
	// One move the player can pick from a solver's ranked list.
	import type { Snippet } from 'svelte';

	interface Props {
		/** Marks the recommended move. */
		best?: boolean;
		/** Adds a "Best move" badge when this is the recommended one. */
		badge?: boolean;
		onclick: () => void;
		children: Snippet;
	}

	let { best = false, badge = false, onclick, children }: Props = $props();
</script>

<button type="button" class="option" class:best {onclick}>
	{#if best && badge}<span class="badge">★ Best move</span>{/if}
	<span>{@render children()}</span>
</button>

<style>
	.option {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		text-align: left;
		padding: 8px 12px;
		margin: 4px 0;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg2);
		font-size: 13px;
	}
	.option:hover {
		border-color: var(--accent2);
	}
	.option.best {
		border-color: var(--accent);
		background: rgba(57, 211, 83, 0.06);
	}
	.badge {
		flex-shrink: 0;
		font-size: 11px;
		font-weight: 700;
		color: var(--accent);
		white-space: nowrap;
	}
</style>
