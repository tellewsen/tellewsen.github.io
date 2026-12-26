<script lang="ts">
	import { decodeJwt } from '#lib/tools/jwt.ts';

	let jwt: string = '';
	let header: object | null = null;
	let payload: object | null = null;
	let error: string | null = null;

	function decode() {
		error = null;
		header = null;
		payload = null;
		try {
			({ header, payload } = decodeJwt(jwt));
		} catch (e) {
			error = (e as Error).message;
		}
	}
</script>

<h2>JWT Decoder</h2>

<textarea bind:value={jwt} placeholder="Paste your JWT here..."></textarea>
<button on:click={decode}>Decode</button>

{#if error}
	<p style="color: red;">{error}</p>
{/if}

{#if header}
	<h3>Header</h3>
	<pre>{JSON.stringify(header, null, 2)}</pre>
{/if}

{#if payload}
	<h3>Payload</h3>
	<pre>{JSON.stringify(payload, null, 2)}</pre>
{/if}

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
