<script lang="ts">
	import { base64Decode, base64Encode } from '#lib/tools/b64.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	let input = $state('');
	let mode = $state<'encode' | 'decode'>('encode');
	let output = $state('');
	let error = $state<string | null>(null);

	function run() {
		try {
			output = mode === 'encode' ? base64Encode(input) : base64Decode(input);
			error = null;
		} catch {
			output = '';
			error = 'Invalid input for decoding.';
		}
	}
</script>

<UtilPage name="b64" title="Base64 Encoder / Decoder">
	<h2>Base64 Encoder / Decoder</h2>

	<div>
		<label>
			<input type="radio" bind:group={mode} value="encode" />
			Encode
		</label>
		<label>
			<input type="radio" bind:group={mode} value="decode" />
			Decode
		</label>
	</div>

	<textarea bind:value={input} placeholder="Enter your text here..."></textarea>
	<button type="button" onclick={run}>Run</button>

	{#if error}
		<p class="error">{error}</p>
	{/if}

	{#if output}
		<h3>Result</h3>
		<textarea readonly value={output}></textarea>
	{/if}
</UtilPage>

<style>
	textarea {
		width: 100%;
		height: 120px;
		font-family: monospace;
		margin-bottom: 1rem;
	}
</style>
