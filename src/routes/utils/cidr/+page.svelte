<script lang="ts">
	import { parseIpRange, type RangeResult } from '#lib/tools/cidr.ts';

	let input: string = '192.168.1.10/24';

	let result: RangeResult | null = null;

	$: if (input.includes('/')) {
		try {
			result = parseIpRange(input);
		} catch (err) {
			result = {
				ip: input,
				cidr: 0,
				version: 4,
				network: '',
				firstUsable: '',
				lastUsable: '',
				error: 'Invalid input'
			};
		}
	}
</script>

<title>IP Range Calculator (IPv4 & IPv6)</title>
<h2>IP Range Calculator (IPv4 & IPv6)</h2>

<label>
	IP/CIDR:
	<input bind:value={input} placeholder="e.g. 192.168.1.10/24 or 2001:db8::/64" />
</label>

{#if result}
	<div class="output">
		{#if result.error}
			<p style="color: red;">{result.error}</p>
		{:else}
			<p><strong>Version:</strong> IPv{result.version}</p>
			<p><strong>Input:</strong> {result.ip}/{result.cidr}</p>
			<p><strong>Network:</strong> {result.network}</p>
			{#if result.version === 4}
				<p><strong>Broadcast:</strong> {result.broadcast}</p>
				<p><strong>First Usable:</strong> {result.firstUsable}</p>
				<p><strong>Last Usable:</strong> {result.lastUsable}</p>
				<p><strong>Usable Count:</strong> {result.usableCount}</p>
			{:else}
				<p><strong>Range:</strong> {result.firstUsable} – {result.lastUsable}</p>
				<p><em>Note: IPv6 address ranges are massive; count not shown.</em></p>
			{/if}
		{/if}
	</div>
{/if}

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
