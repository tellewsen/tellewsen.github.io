<script lang="ts">
	import code from '#lib/algos/sliding.ts?highlight';
	import { windowSums } from '#lib/algos/sliding.ts';

	// Steps walked on each of fourteen days.
	const STEPS = [
		6200, 4100, 9800, 7300, 3000, 12400, 8800, 5100, 7600, 10200, 2900, 6700, 9100, 4800
	];
	const TALLEST = Math.max(...STEPS);

	let width = $state(3);
	let position = $state(2);

	const sums = $derived(windowSums(STEPS, width));
	// A wider window leaves fewer places to put it.
	const start = $derived(Math.min(position, sums.length - 1));
	const best = $derived(sums.indexOf(Math.max(...sums)));

	const group = (n: number) => n.toLocaleString('en-US');
</script>

<h2>The problem</h2>
<p>
	You have the number of steps you walked each day for a year. Which seven days in a row were your
	most active? That needs the total for every run of seven neighbouring days: days 1 to 7, days 2 to
	8, days 3 to 9, and so on.
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Add up each run of seven from scratch. That is seven additions per run, which is fine. But the
	work is the number of runs times their width, and for a window of ten thousand readings sliding
	over ten million, that is a hundred billion additions to produce ten million totals.
</p>

<h2>The idea</h2>
<p>
	Two neighbouring windows share all but two of their values. Moving the window one place to the
	right adds one value at the front and drops one at the back, so the new total is the old total,
	plus the value that came in, minus the value that went out. Two operations per window, however
	wide the window is.
</p>

<div class="card demo">
	<div class="controls">
		<label for="width">Window of <strong>{width}</strong> {width === 1 ? 'day' : 'days'}</label>
		<input id="width" type="range" min="1" max="7" bind:value={width} />
		<label for="position">starting on day <strong>{start + 1}</strong></label>
		<input id="position" type="range" min="0" max={sums.length - 1} bind:value={position} />
	</div>

	<div class="bars" aria-hidden="true">
		{#each STEPS as steps, day (day)}
			<span
				class:in={day >= start && day < start + width}
				class:left={day === start - 1}
				style:height="{(steps / TALLEST) * 100}%"
			></span>
		{/each}
	</div>

	<p class="note">
		Total: <strong data-testid="sum">{group(sums[start])}</strong>
		{#if start > 0}
			<span data-testid="update">
				= {group(sums[start - 1])} + {group(STEPS[start + width - 1])} − {group(STEPS[start - 1])}
			</span>
			(the window before, plus the day that came in, minus the day that dropped out).
		{:else}
			(the first window has to be added up in full).
		{/if}
	</p>
	<p class="note">
		The most active run of {width} starts on day <strong data-testid="best">{best + 1}</strong>.
	</p>
</div>

<h2>It is not only sums</h2>
<p>
	The window can carry anything that is cheap to update when one value enters and one leaves. What
	you carry depends on the question.
</p>
<ul>
	<li>
		<strong>Are all the values in the window different?</strong> Carry a tally of how often each value
		occurs in the window. Add one to the tally of the value coming in, take one from the value going out,
		and remove a value from the tally when its count reaches zero. The window has no repeats exactly when
		the tally has as many entries as the window is wide.
	</li>
	<li>
		<strong>Is this window's total bigger than the last one's?</strong> Nothing needs carrying at all.
		The two windows share everything except the value that entered and the value that left, so comparing
		those two values is the whole comparison.
	</li>
</ul>

<h2>Windows that stretch</h2>
<p>
	A different question: is there a run of neighbouring values, of <em>any</em> length, that adds up to
	exactly a given target? Trying every start and every end is the number of values squared.
</p>
<p>
	If no value is negative, the window can find its own width. Grow it at the right while the total
	is too small. Shrink it at the left while the total is too large. Making the window longer can
	only raise the total and making it shorter can only lower it, so neither end ever needs to move
	backwards, and the whole search is two passes over the values at most.
</p>
<p>
	That argument is the thing to check before using it. With negative values in the list, growing the
	window can lower the total, and the method can walk straight past an answer.
</p>

<h2>The code</h2>
{@html code}

<style>
	.controls input {
		flex: 1;
		min-width: 110px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	.bars {
		display: flex;
		align-items: flex-end;
		gap: 4px;
		height: 120px;
	}

	.bars span {
		flex: 1;
		background: var(--dim);
		border-radius: 2px 2px 0 0;
	}

	.bars .in {
		background: var(--accent);
	}

	.bars .left {
		background: var(--accent3);
	}
</style>
