<script lang="ts">
	// Buttons that turn a 3D puzzle view, for those who'd rather not drag.
	interface Props {
		rx: number;
		ry: number;
		/** Tilt that shows the top, degrees (negative). */
		topTilt: number;
		/** Tilt that shows the bottom, degrees (positive). */
		bottomTilt: number;
	}

	let { rx = $bindable(), ry = $bindable(), topTilt, bottomTilt }: Props = $props();

	const showingTop = $derived(rx < 0);
</script>

<div class="row">
	<button type="button" class="btn btn-secondary" onclick={() => (ry -= 90)}>◀ Turn view</button>
	<button
		type="button"
		class="btn btn-secondary"
		onclick={() => (rx = showingTop ? bottomTilt : topTilt)}
		>{showingTop ? 'Show bottom' : 'Show top'}</button
	>
	<button type="button" class="btn btn-secondary" onclick={() => (ry += 90)}>Turn view ▶</button>
</div>

<style>
	.row {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		margin-bottom: 10px;
	}
</style>
