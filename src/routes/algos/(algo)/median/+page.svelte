<script lang="ts">
	import code from '#lib/algos/median.ts?highlight';
	import { mean, median, totalDistance, totalSquared } from '#lib/algos/median.ts';
	import T from '#lib/Tex.svelte';

	const STREET = 100;
	const WIDTH = 680;
	const HEIGHT = 150;
	const PAD = 14;

	let input = $state('4, 11, 15, 22, 96');
	let point = $state(30);
	let squared = $state(false);

	const parsed = $derived.by((): { error?: string; houses?: number[] } => {
		const parts = input.split(/[\s,]+/).filter(Boolean);
		if (!parts.length || parts.length > 12) return { error: 'Enter between 1 and 12 houses.' };
		if (!parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= STREET)) {
			return { error: `Use whole numbers from 0 to ${STREET}.` };
		}
		return { houses: parts.map(Number) };
	});

	const cost = $derived(squared ? totalSquared : totalDistance);
	const x = (position: number) => PAD + (position / STREET) * (WIDTH - 2 * PAD);

	const chart = $derived.by(() => {
		const houses = parsed.houses;
		if (!houses) return null;
		const costs = Array.from({ length: STREET + 1 }, (_, position) => cost(houses, position));
		const top = Math.max(...costs, 1);
		const y = (value: number) => HEIGHT - PAD - (value / top) * (HEIGHT - 2 * PAD - 16);
		return {
			curve: costs.map((value, position) => `${x(position)},${y(value)}`).join(' '),
			y,
			median: median(houses),
			mean: mean(houses)
		};
	});

	const group = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
</script>

<h2>The problem</h2>
<p>
	Five people live along a street, at house numbers 4, 11, 15, 22 and 96. They want to meet
	somewhere on the street. Where should they meet so that the total distance walked, by all of them
	together, is as small as possible?
</p>

<h2>The obvious way</h2>
<p>
	Try every position on the street, add up the distances, and keep the best. That works, and for a
	street it is quick. It is the number of positions times the number of people, though, and it tells
	you nothing about <em>why</em> the answer is where it is. The average of the house numbers, 29.6, is
	the natural guess, and it is wrong.
</p>

<h2>The idea</h2>
<p>
	Stand anywhere and take one step to the right. Everyone to your right now walks one step less, and
	everyone to your left one step more. So the total changes by the number of people on your left
	minus the number on your right.
</p>
<p>
	As long as more people are to your right than to your left, stepping right makes the total
	smaller. It stops helping when the two sides balance, with as many people on one side as the
	other. That point is the middle house: the <em>median</em>. Here it is number 15.
</p>
<p>
	Notice what did not matter: how far away anyone is. The person at 96 could live at 960 and the
	best meeting point would still be 15. Only the count on each side enters into it.
</p>

<div class="card demo">
	<div class="controls">
		<label for="houses">Houses</label>
		<input id="houses" bind:value={input} spellcheck="false" />
		<label class="check">
			<input type="checkbox" bind:checked={squared} />
			long walks cost extra (distance squared)
		</label>
	</div>

	{#if parsed.error}
		<p class="error" role="alert">{parsed.error}</p>
	{:else if chart && parsed.houses}
		<div class="controls">
			<label for="point">Meet at <strong>{point}</strong></label>
			<input id="point" type="range" min="0" max={STREET} bind:value={point} />
		</div>

		<svg viewBox="0 0 {WIDTH} {HEIGHT}" role="img" aria-label="Total cost of meeting at each point">
			<polyline class="curve" points={chart.curve} />
			<line class="street" x1={PAD} x2={WIDTH - PAD} y1={HEIGHT - PAD} y2={HEIGHT - PAD} />
			{#each parsed.houses as house, i (i)}
				<circle class="house" cx={x(house)} cy={HEIGHT - PAD} r="4" />
			{/each}
			<line class="median" x1={x(chart.median)} x2={x(chart.median)} y1="14" y2={HEIGHT - PAD} />
			<text class="median" x={x(chart.median)} y="10" text-anchor="middle">median</text>
			<line class="mean" x1={x(chart.mean)} x2={x(chart.mean)} y1="28" y2={HEIGHT - PAD} />
			<text class="mean" x={x(chart.mean)} y="24" text-anchor="middle">mean</text>
			<circle class="point" cx={x(point)} cy={chart.y(cost(parsed.houses, point))} r="5" />
		</svg>

		<p class="note">
			Meeting at {point} costs
			<strong data-testid="cost">{group(cost(parsed.houses, point))}</strong>. The median is
			<strong data-testid="median">{chart.median}</strong>
			(cost {group(cost(parsed.houses, chart.median))}) and the mean is
			<strong data-testid="mean">{group(chart.mean)}</strong>
			(cost {group(cost(parsed.houses, chart.mean))}).
		</p>
	{/if}
</div>

<h2>When long walks cost extra</h2>
<p>
	Change the question: one long walk is worse than several short ones, so charge each person the
	<em>square</em> of their distance. Now distance matters, and the answer moves. The total is
</p>
<T d tex={String.raw`\sum_i (x_i - p)^2`} />
<p>
	and setting its derivative with respect to <T tex="p" /> to zero gives
	<T tex={String.raw`\sum_i (x_i - p) = 0`} />, so
	<T tex="p" /> is the average of the <T tex="x_i" />: the <em>mean</em>. Tick the box above and the
	curve turns from a row of straight pieces into a parabola with its lowest point at the mean.
</p>
<p>
	So the two familiar kinds of "middle" are answers to two different questions. The median minimises
	total distance and ignores outliers. The mean minimises total squared distance and is pulled
	towards them.
</p>

<h2>Details</h2>
<ul>
	<li>
		With an even number of houses, both middle houses are best, and so is everywhere between them:
		the curve is flat there.
	</li>
	<li>
		In two dimensions, if walking follows a street grid, the east–west and north–south distances add
		up separately, so the best corner is the median of the x values and the median of the y values.
	</li>
	<li>
		Other costs fall between the two. If a walk of <T tex="d" /> steps costs
		<T tex={String.raw`1 + 2 + \dots + d`} />, the best point is within half a step of the mean, so
		it is enough to try the whole numbers on either side of it.
	</li>
</ul>

<h2>The code</h2>
{@html code}

<style>
	.controls input:not([type]) {
		flex: 1;
		min-width: 160px;
	}

	.controls input[type='range'] {
		flex: 1;
		min-width: 160px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	.check {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--muted);
	}

	.check input {
		accent-color: var(--accent);
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.curve {
		fill: none;
		stroke: var(--accent2);
		stroke-width: 2;
	}

	.street {
		stroke: var(--dim);
	}

	.house {
		fill: var(--bright);
	}

	line.median {
		stroke: var(--accent);
		stroke-dasharray: 3 3;
	}

	line.mean {
		stroke: var(--accent3);
		stroke-dasharray: 3 3;
	}

	text {
		font-size: 10px;
		font-family: var(--mono);
	}

	text.median {
		fill: var(--accent);
	}

	text.mean {
		fill: var(--accent3);
	}

	.point {
		fill: var(--bright);
	}
</style>
