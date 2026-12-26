<script lang="ts">
	import { onMount } from 'svelte';
	import { BMI_CATEGORIES, bmi, bmiCategory } from '#lib/tools/bmi.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const PADDING = 50;
	const TICKS = 10;
	const HEIGHT_RANGE = { min: 140, max: 200, unit: 'cm' };
	const WEIGHT_RANGE = { min: 40, max: 140, unit: 'kg' };
	const INK = 'rgba(255, 255, 255, 0.87)';

	type Range = typeof HEIGHT_RANGE;

	let canvas: HTMLCanvasElement;
	/** What the pointer is over, or null outside the plot. */
	let hover = $state<{ bmi: number; height: number; weight: number } | null>(null);

	/** The value a fraction of the way along an axis. */
	const along = (range: Range, fraction: number) => range.min + fraction * (range.max - range.min);

	function drawPlot(ctx: CanvasRenderingContext2D, w: number, h: number) {
		const plotWidth = w - 2 * PADDING;
		const plotHeight = h - 2 * PADDING;
		for (let py = 0; py < plotHeight; py++) {
			const weight = along(WEIGHT_RANGE, py / plotHeight);
			for (let px = 0; px < plotWidth; px++) {
				const height = along(HEIGHT_RANGE, px / plotWidth);
				ctx.fillStyle = bmiCategory(bmi(height, weight)).color;
				ctx.fillRect(PADDING + px, h - PADDING - py, 1, 1);
			}
		}
	}

	function drawAxes(ctx: CanvasRenderingContext2D, w: number, h: number) {
		const plotWidth = w - 2 * PADDING;
		const plotHeight = h - 2 * PADDING;

		ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
		ctx.fillStyle = INK;
		ctx.lineWidth = 1;
		ctx.font = '12px sans-serif';
		ctx.textAlign = 'left';

		for (let i = 0; i <= TICKS; i++) {
			const y = h - PADDING - (i / TICKS) * plotHeight;
			ctx.beginPath();
			ctx.moveTo(PADDING - 5, y);
			ctx.lineTo(PADDING, y);
			ctx.stroke();
			ctx.fillText(`${Math.round(along(WEIGHT_RANGE, i / TICKS))} ${WEIGHT_RANGE.unit}`, 5, y + 4);

			const x = PADDING + (i / TICKS) * plotWidth;
			ctx.beginPath();
			ctx.moveTo(x, h - PADDING);
			ctx.lineTo(x, h - PADDING + 5);
			ctx.stroke();
			ctx.fillText(
				`${Math.round(along(HEIGHT_RANGE, i / TICKS))} ${HEIGHT_RANGE.unit}`,
				x - 15,
				h - PADDING + 20
			);
		}

		ctx.save();
		ctx.translate(15, h / 2);
		ctx.rotate(-Math.PI / 2);
		ctx.textAlign = 'center';
		ctx.fillText('Weight (kg)', 0, 0);
		ctx.restore();

		ctx.textAlign = 'center';
		ctx.fillText('Height (cm)', w / 2, h - 10);
	}

	function drawLegend(ctx: CanvasRenderingContext2D, w: number) {
		const box = 15;
		const lineHeight = 22;
		const inset = 10;
		const width = 180;
		const height = BMI_CATEGORIES.length * lineHeight + inset * 2;
		const x = w - width - PADDING;
		const y = PADDING;

		ctx.fillStyle = 'rgba(20, 20, 20, 0.85)';
		ctx.fillRect(x, y, width, height);
		ctx.strokeStyle = '#555';
		ctx.strokeRect(x, y, width, height);

		ctx.font = '12px sans-serif';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		BMI_CATEGORIES.forEach((category, i) => {
			const top = y + inset + i * lineHeight;
			ctx.fillStyle = category.color;
			ctx.fillRect(x + inset, top, box, box);
			ctx.fillStyle = INK;
			ctx.fillText(category.label, x + inset + box + 6, top + box / 2);
		});
	}

	function render() {
		// Setting the size also clears the canvas and resets its drawing state.
		canvas.width = canvas.clientWidth;
		canvas.height = canvas.clientHeight;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		drawPlot(ctx, canvas.width, canvas.height);
		drawAxes(ctx, canvas.width, canvas.height);
		drawLegend(ctx, canvas.width);
	}

	function onPointerMove(e: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		const x = (e.clientX - rect.left - PADDING) / (canvas.width - 2 * PADDING);
		const y = (canvas.height - PADDING - (e.clientY - rect.top)) / (canvas.height - 2 * PADDING);
		if (x < 0 || x > 1 || y < 0 || y > 1) {
			hover = null;
			return;
		}
		const height = along(HEIGHT_RANGE, x);
		const weight = along(WEIGHT_RANGE, y);
		hover = { bmi: bmi(height, weight), height, weight };
	}

	onMount(() => {
		const observer = new ResizeObserver(render);
		observer.observe(canvas);
		return () => observer.disconnect();
	});
</script>

<UtilPage name="bmi" title="BMI calculator">
	<h2>BMI calculator</h2>

	<div class="chart">
		<canvas bind:this={canvas} onpointermove={onPointerMove}></canvas>
		<div class="hover-box">
			{#if hover}
				<div><strong>BMI:</strong> {hover.bmi.toFixed(1)}</div>
				<div><strong>Height:</strong> {hover.height.toFixed(0)} cm</div>
				<div><strong>Weight:</strong> {hover.weight.toFixed(0)} kg</div>
			{:else}
				<div>Hover over chart</div>
			{/if}
		</div>
		<p>
			The calculator uses the formula and thresholds described in the
			<a href="https://en.wikipedia.org/wiki/Body_mass_index">Wikipedia article</a> for adults.
		</p>

		<p>
			Please remember that BMI is just a number to give you an idea if your weight may be unhealthy.
			It doesn't tell the whole story, and I only made this thing because I wanted to see how you
			can draw plots without using libraries. I highly reccommend reading the wikipedia article
			linked above, as it has some really interesting points around the limitations of BMI.
		</p>
		<p>
			I had never heard of the <a href="https://en.wikipedia.org/wiki/Corpulence_index"
				>Corpulence index</a
			>, which seems to be a much better measure since it scales by height cubed like you'd expect
			for people living in three dimensions. Maybe this page shows a curpulence index calculator the
			next time you visit?
		</p>
	</div>
</UtilPage>

<style>
	.chart {
		position: relative;
		width: 100%;
		max-width: 900px;
	}

	.hover-box {
		position: absolute;
		top: 10px;
		left: 10px;
		background: rgba(20, 20, 20, 0.85);
		border: 1px solid #555;
		color: rgba(255, 255, 255, 0.87);
		padding: 6px 10px;
		font-size: 14px;
		border-radius: 4px;
		pointer-events: none;
	}

	canvas {
		width: 90%;
		height: auto;
	}
</style>
