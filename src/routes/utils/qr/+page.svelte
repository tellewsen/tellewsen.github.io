<script lang="ts">
	import QRCode from 'qrcode';
	import { wifiQrPayload, type WifiNetwork } from '#lib/tools/wifi.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const SIDE = 512;
	/** Share of the code's width the logo covers; error correction level H absorbs it. */
	const LOGO_SHARE = 1 / 4;

	let text = $state('');
	let isWifiMode = $state(false);
	let wifi = $state<WifiNetwork>({ ssid: '', password: '', encryption: 'WPA', hidden: false });
	/** The uploaded logo as a data URL. */
	let logo = $state<string | null>(null);
	let renderFailed = $state(false);

	let canvas: HTMLCanvasElement;
	let fileInput: HTMLInputElement;

	const missingSsid = $derived(isWifiMode && !wifi.ssid);
	/** What the code should say; empty for a blank canvas. */
	const content = $derived(isWifiMode ? (missingSsid ? '' : wifiQrPayload(wifi)) : text);
	const error = $derived(
		missingSsid
			? 'SSID is required.'
			: renderFailed
				? 'Failed to generate QR code. Try shortening the input or checking the content.'
				: null
	);

	$effect(() => {
		void render(content, logo);
	});

	async function render(content: string, logo: string | null) {
		renderFailed = false;
		if (!content) return clear();
		try {
			await QRCode.toCanvas(canvas, content, {
				errorCorrectionLevel: 'H',
				margin: 2,
				width: SIDE
			});
			if (logo) await drawLogo(logo);
		} catch {
			renderFailed = true;
			clear();
		}
	}

	async function drawLogo(src: string) {
		const image = new Image();
		image.src = src;
		await image.decode();
		const size = SIDE * LOGO_SHARE;
		canvas
			.getContext('2d')
			?.drawImage(image, (canvas.width - size) / 2, (canvas.height - size) / 2, size, size);
	}

	function clear() {
		canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
	}

	function loadLogo(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => (logo = reader.result as string);
		reader.readAsDataURL(file);
	}

	function removeLogo() {
		logo = null;
		fileInput.value = '';
	}
</script>

<UtilPage name="qr" title="QR Code Generator">
	<h1>QR Code Generator</h1>
	<label>
		<input type="checkbox" bind:checked={isWifiMode} />
		Wi-Fi Mode
	</label>
	{#if isWifiMode}
		<form>
			<label>
				SSID:
				<input class="input" bind:value={wifi.ssid} />
			</label>
			<label>
				Password:
				<input class="input" bind:value={wifi.password} />
			</label>
			<label>
				Encryption:
				<select class="input" bind:value={wifi.encryption}>
					<option value="WPA">WPA/WPA2/WPA3</option>
					<option value="WEP">WEP</option>
					<option value="None">None</option>
				</select>
			</label>
			<label>
				<input type="checkbox" bind:checked={wifi.hidden} />
				Hidden network
			</label>
		</form>
	{:else}
		<div>
			<input class="input" placeholder="Enter text to encode" bind:value={text} />
		</div>
	{/if}
	{#if error}
		<p class="error">{error}</p>
	{/if}

	<div class="upload-section">
		<label for="logoUpload">Upload logo:</label>
		<input id="logoUpload" type="file" accept="image/*" bind:this={fileInput} onchange={loadLogo} />
		{#if logo}
			<button type="button" onclick={removeLogo} class="remove-btn">Remove logo</button>
		{/if}
	</div>

	<canvas bind:this={canvas} width={SIDE} height={SIDE} class="canvas"></canvas>
</UtilPage>

<style>
	.error {
		margin: 0.5rem 0 1rem 0;
	}

	.upload-section {
		margin-bottom: 1.5rem;
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.remove-btn {
		padding: 0.3rem 0.6rem;
		border: 1px solid red;
		color: red;
		background: transparent;
		cursor: pointer;
		border-radius: 4px;
	}

	.canvas {
		border: 1px solid #ccc;
		margin-top: 1rem;
	}
</style>
