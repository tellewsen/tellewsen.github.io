<script lang="ts">
	import { parseIpRange, type RangeResult } from '#lib/tools/cidr.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	type Outcome = { range: RangeResult } | { error: string } | null;

	let input = $state('192.168.1.10/24');

	// Nothing is shown until there is a prefix length to go on.
	const outcome = $derived.by((): Outcome => {
		if (!input.includes('/')) return null;
		try {
			return { range: parseIpRange(input) };
		} catch {
			return { error: 'Invalid input' };
		}
	});
</script>

<UtilPage name="cidr" title="IP Range Calculator (IPv4 & IPv6)">
	<h2>IP Range Calculator (IPv4 & IPv6)</h2>

	<label>
		IP/CIDR:
		<input bind:value={input} placeholder="e.g. 192.168.1.10/24 or 2001:db8::/64" />
	</label>

	{#if outcome}
		<div class="output">
			{#if 'error' in outcome}
				<p class="error">{outcome.error}</p>
			{:else}
				{@const range = outcome.range}
				<p><strong>Version:</strong> IPv{range.version}</p>
				<p><strong>Input:</strong> {range.ip}/{range.cidr}</p>
				<p><strong>Network:</strong> {range.network}</p>
				{#if range.version === 4}
					<p><strong>Broadcast:</strong> {range.broadcast}</p>
					<p><strong>First Usable:</strong> {range.firstUsable}</p>
					<p><strong>Last Usable:</strong> {range.lastUsable}</p>
					<p><strong>Usable Count:</strong> {range.usableCount}</p>
				{:else}
					<p><strong>Range:</strong> {range.firstUsable} – {range.lastUsable}</p>
					<p><em>Note: IPv6 address ranges are massive; count not shown.</em></p>
				{/if}
			{/if}
		</div>
	{/if}
</UtilPage>

<style>
	.output {
		margin-top: 2rem;
		padding: 1rem;
		border: 1px solid #ccc;
		border-radius: 0.5rem;
		font-family: monospace;
	}

	input {
		width: 100%;
		max-width: 400px;
		margin-bottom: 1rem;
	}
</style>
