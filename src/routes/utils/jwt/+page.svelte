<script lang="ts">
	import { decodeJwt, type DecodedJwt } from '#lib/tools/jwt.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	let jwt = $state('');
	let decoded = $state.raw<DecodedJwt | null>(null);
	let error = $state<string | null>(null);

	function decode() {
		try {
			decoded = decodeJwt(jwt);
			error = null;
		} catch (e) {
			decoded = null;
			error = (e as Error).message;
		}
	}
</script>

<UtilPage name="jwt" title="JWT Decoder">
	<h2>JWT Decoder</h2>

	<textarea bind:value={jwt} placeholder="Paste your JWT here..."></textarea>
	<button type="button" onclick={decode}>Decode</button>

	{#if error}
		<p class="error">{error}</p>
	{/if}

	{#if decoded}
		<h3>Header</h3>
		<pre>{JSON.stringify(decoded.header, null, 2)}</pre>
		<h3>Payload</h3>
		<pre>{JSON.stringify(decoded.payload, null, 2)}</pre>
	{/if}
</UtilPage>

<style>
	textarea {
		width: 100%;
		height: 100px;
		font-family: monospace;
		margin-bottom: 1rem;
	}

	pre {
		padding: 1rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		white-space: pre-wrap;
	}
</style>
