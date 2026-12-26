<script lang="ts">
	import { generateUuid } from '#lib/tools/uuid.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const MAX_COUNT = 100;

	let uuids = $state.raw<string[]>([]);
	let count = $state(1);
	let useUppercase = $state(false);
	/** Index of the UUID last copied. */
	let copied = $state<number | null>(null);

	function generate() {
		const length = Math.max(1, Math.min(MAX_COUNT, Math.floor(count) || 1));
		uuids = Array.from({ length }, () =>
			useUppercase ? generateUuid().toUpperCase() : generateUuid()
		);
		copied = null;
	}

	async function copy(index: number) {
		try {
			await navigator.clipboard.writeText(uuids[index]);
			copied = index;
		} catch {
			copied = null;
		}
	}
</script>

<UtilPage name="uuid" title="UUID Generator (v4)">
	<h1>UUID Generator (v4)</h1>

	<div>
		<label
			>How many UUIDs? (1–{MAX_COUNT})
			<input type="number" bind:value={count} min="1" max={MAX_COUNT} /></label
		>
	</div>

	<div>
		<label><input type="checkbox" bind:checked={useUppercase} /> Use uppercase</label>
	</div>

	<button type="button" onclick={generate}>Generate</button>

	{#if uuids.length > 0}
		<div class="uuids">
			{#each uuids as uuid, i}
				<div class="uuid-box">
					<span>{uuid}</span>
					<button type="button" onclick={() => copy(i)}>{copied === i ? 'Copied' : 'Copy'}</button>
				</div>
			{/each}
		</div>
	{/if}
</UtilPage>

<style>
	.uuids {
		margin-top: 1rem;
	}

	.uuid-box {
		padding: 0.5rem;
		margin: 0.25rem 0;
		border: 1px dashed #ccc;
		border-radius: 4px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-family: monospace;
	}

	button {
		margin-left: 0.5rem;
	}
</style>
