<script lang="ts">
	import code from '#lib/algos/gridlines.ts?highlight';
	import { pointsBetween, pointsOnLine, stride, type Point } from '#lib/algos/gridlines.ts';
	import T from '#lib/Tex.svelte';

	const COLS = 16;
	const ROWS = 10;
	const CELL = 30;

	// Kept raw: a click replaces one end.
	let ends = $state.raw<[Point, Point]>([
		[5, 6],
		[11, 2]
	]);
	/** Which end the next click moves. */
	let moving = $state(0);

	const step = $derived(stride(ends[0], ends[1]));
	const between = $derived(new Set(pointsBetween(ends[0], ends[1]).map(String)));
	const beyond = $derived(new Set(pointsOnLine(ends[0], ends[1], COLS, ROWS).map(String)));

	const pegs = Array.from({ length: ROWS * COLS }, (_, i): Point => [
		i % COLS,
		Math.floor(i / COLS)
	]);
	const x = (col: number) => (col + 0.5) * CELL;
	const y = (row: number) => (row + 0.5) * CELL;

	function place(peg: Point): void {
		ends = moving === 0 ? [peg, ends[1]] : [ends[0], peg];
		moving = 1 - moving;
	}
</script>

<h2>The problem</h2>
<p>
	A board has pegs in a square grid. Stretch a string between two of the pegs. Which other pegs does
	the string touch? And if the string carried on past both ends, which pegs would it meet before
	leaving the board?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Work out the slope of the line and, for each column between the two ends, calculate the height of
	the line there. If the height is a whole number, there is a peg. This has two problems. Vertical
	lines have no slope, so they need their own case. And the heights are fractions stored inexactly:
	a height that should be exactly 4 can come out as 3.9999999999999996, and the peg is missed.
</p>

<h2>The idea</h2>
<p>
	Going from one end to the other is some number of columns across and some number of rows up or
	down: call them <T tex="dx" /> and <T tex="dy" />. If both can be divided by the same whole
	number, a fraction of the way along is also on a peg. Divide out everything they share, their
	greatest common divisor <T tex="g" />, and what is left is the smallest step that goes from peg to
	peg along the line:
</p>
<T d tex={String.raw`\left(\frac{dx}{g},\ \frac{dy}{g}\right), \qquad g = \gcd(dx, dy)`} />
<p>
	Start at one end and keep adding that step. Every peg on the line is visited, none is skipped, and
	there are <T tex="g + 1" /> of them from end to end. It is whole numbers throughout, so nothing is ever
	nearly right, and a vertical line is just a step of nothing across and one up.
</p>

<div class="card demo">
	<svg viewBox="0 0 {COLS * CELL} {ROWS * CELL}" role="group" aria-label="Pegboard">
		<line
			class="string"
			x1={x(ends[0][0])}
			y1={y(ends[0][1])}
			x2={x(ends[1][0])}
			y2={y(ends[1][1])}
		/>
		{#each pegs as peg (String(peg))}
			{@const key = String(peg)}
			<circle
				class="peg"
				class:beyond={beyond.has(key)}
				class:between={between.has(key)}
				class:end={key === String(ends[0]) || key === String(ends[1])}
				cx={x(peg[0])}
				cy={y(peg[1])}
				r={between.has(key) ? 6 : 4}
				role="button"
				tabindex="0"
				aria-label="Peg {peg[0]}, {peg[1]}"
				onclick={() => place(peg)}
				onkeydown={(event) => event.key === 'Enter' && place(peg)}
			/>
		{/each}
	</svg>

	<p class="note">
		Click a peg to move one end of the string, then another to move the other end. Across
		<strong>{ends[1][0] - ends[0][0]}</strong>, down
		<strong>{ends[1][1] - ends[0][1]}</strong>: the smallest step is
		<strong data-testid="stride">{step[0]}, {step[1]}</strong>. The string touches
		<strong data-testid="between">{between.size}</strong>
		{between.size === 1 ? 'peg' : 'pegs'}, and the whole line meets
		<strong data-testid="beyond">{beyond.size}</strong> on the board.
	</p>
</div>

<h2>Why dividing by the greatest common divisor is right</h2>
<p>
	A point a fraction <T tex="t" /> of the way along is at
	<T tex={String.raw`(t \cdot dx,\ t \cdot dy)`} /> from the start. For that to be a peg, both
	<T tex={String.raw`t \cdot dx`} /> and <T tex={String.raw`t \cdot dy`} /> must be whole numbers. The
	smallest <T tex="t" /> above zero that manages it is <T tex="1/g" />: any smaller step would need
	a whole number that divides both <T tex="dx" /> and <T tex="dy" /> and is bigger than their greatest
	common divisor, which cannot exist.
</p>
<p>
	So two pegs with no peg between them are exactly the pairs where <T tex="dx" /> and
	<T tex="dy" /> share no factor. That is also the answer to a different question, which pegs can see
	each other with nothing in the way.
</p>

<h2>Simpler cases</h2>
<p>
	If the lines are known to be horizontal, vertical, or at exactly 45 degrees, the greatest common
	divisor is not needed. The step is the <em>sign</em> of each difference: −1, 0 or 1 across, and −1,
	0 or 1 down. That covers all eight directions in one line of code, with no cases.
</p>

<h2>The code</h2>
{@html code}

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 520px;
		height: auto;
	}

	.string {
		stroke: var(--accent2);
		stroke-width: 1.5;
	}

	.peg {
		fill: var(--dim);
		cursor: pointer;
	}

	.peg:hover,
	.peg:focus-visible {
		fill: var(--bright);
		outline: none;
	}

	.peg.beyond {
		fill: var(--muted);
	}

	.peg.between {
		fill: var(--accent);
	}

	.peg.end {
		fill: var(--accent2);
	}
</style>
