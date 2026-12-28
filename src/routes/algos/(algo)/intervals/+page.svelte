<script lang="ts">
	import code from '#lib/algos/intervals.ts?highlight';
	import { contains, merge, size, type Range } from '#lib/algos/intervals.ts';

	interface Stretch {
		from: string;
		to: string;
	}

	const MAX_STRETCHES = 8;
	const WIDTH = 680;
	const ROW = 16;
	const PAD = 10;

	let stretches = $state<Stretch[]>([
		{ from: '12', to: '30' },
		{ from: '3', to: '9' },
		{ from: '25', to: '41' },
		{ from: '10', to: '11' },
		{ from: '60', to: '72' },
		{ from: '64', to: '66' }
	]);
	let house = $state('37');

	const parsed = $derived.by((): { error?: string; ranges?: Range[] } => {
		const ranges: Range[] = [];
		for (const [i, { from, to }] of stretches.entries()) {
			if (!/^\d{1,6}$/.test(from) || !/^\d{1,6}$/.test(to)) {
				return { error: `Stretch ${i + 1}: use house numbers of at most 6 digits.` };
			}
			if (Number(from) > Number(to)) {
				return { error: `Stretch ${i + 1}: it must end at or after the house it starts at.` };
			}
			ranges.push([Number(from), Number(to)]);
		}
		return { ranges };
	});

	const merged = $derived(merge(parsed.ranges ?? []));
	const houses = $derived(size(parsed.ranges ?? []));
	const asked = $derived(/^\d{1,6}$/.test(house) ? Number(house) : null);

	const chart = $derived.by(() => {
		const ranges = parsed.ranges;
		if (!ranges?.length) return null;
		const low = Math.min(...ranges.map(([start]) => start));
		const high = Math.max(...ranges.map(([, end]) => end));
		// A house is one unit wide, so the range 3–9 spans seven units.
		const unit = (WIDTH - 2 * PAD) / (high - low + 1);
		const bar = ([start, end]: Range, row: number) => ({
			x: PAD + (start - low) * unit,
			width: (end - start + 1) * unit,
			y: PAD + row * ROW
		});
		return {
			inputs: ranges.map(bar),
			merged: merged.map((range) => bar(range, ranges.length + 1)),
			height: 2 * PAD + (ranges.length + 2) * ROW
		};
	});

	const show = ([start, end]: Range) => (start === end ? `${start}` : `${start}–${end}`);
</script>

<h2>The problem</h2>
<p>
	A street is being repaved in stretches, each given as the house numbers it runs from and to. The
	stretches were planned by different people, so they overlap. How many houses get new paving? And
	is number 37 one of them?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Tick off every house number in every stretch, then count the ticks. That is fine for a street. The
	same question comes up with ranges of timestamps or ID numbers, though, where a single range can
	hold billions of values, and then there are far too many to tick off one by one.
</p>

<h2>The idea</h2>
<p>
	Sort the ranges by where they start, then go through them once, building a list of merged ranges:
</p>
<ul>
	<li>
		if a range starts inside the last merged range, or right after it, stretch that one to cover it;
	</li>
	<li>otherwise there is a gap, so it starts a new merged range.</li>
</ul>
<p>
	Sorting is what makes one pass enough. Every range still to come starts at or after the current
	one, so nothing later can reach back into a merged range that has already been closed off by a
	gap.
</p>

<div class="card demo">
	<div class="stretches">
		{#each stretches as stretch, i (i)}
			<div class="stretch">
				<input inputmode="numeric" bind:value={stretch.from} aria-label="Stretch {i + 1} from" />
				<span>to</span>
				<input inputmode="numeric" bind:value={stretch.to} aria-label="Stretch {i + 1} to" />
				{#if stretches.length > 1}
					<button
						type="button"
						onclick={() => stretches.splice(i, 1)}
						aria-label="Remove stretch {i + 1}">×</button
					>
				{/if}
			</div>
		{/each}
		{#if stretches.length < MAX_STRETCHES}
			<button type="button" onclick={() => stretches.push({ from: '45', to: '50' })}
				>+ add a stretch</button
			>
		{/if}
	</div>

	{#if parsed.error}
		<p class="error" role="alert">{parsed.error}</p>
	{:else if chart}
		<svg viewBox="0 0 {WIDTH} {chart.height}" role="img" aria-label="The stretches and their union">
			{#each chart.inputs as { x, y, width }, i (i)}
				<rect class="input" {x} {y} {width} height={ROW - 6} rx="2" />
			{/each}
			{#each chart.merged as { x, y, width }, i (i)}
				<rect class="merged" {x} {y} {width} height={ROW - 6} rx="2" />
			{/each}
		</svg>
		<p class="note">
			Merged: <strong data-testid="merged">{merged.map(show).join(', ')}</strong>. That is
			<strong data-testid="houses">{houses}</strong>
			{houses === 1 ? 'house' : 'houses'}.
		</p>
		<p class="note ask">
			<label for="house">Is number</label>
			<input id="house" inputmode="numeric" bind:value={house} />
			repaved?
			{#if asked !== null}
				<strong data-testid="asked">{contains(merged, asked) ? 'Yes' : 'No'}</strong>
			{/if}
		</p>
	{/if}
</div>

<h2>What you get</h2>
<p>The merged list is short, sorted and free of overlaps, which makes the usual questions easy:</p>
<ul>
	<li>
		<strong>How many values are covered?</strong> Add up the lengths. Nothing is counted twice.
	</li>
	<li>
		<strong>Is this value covered?</strong> Binary search for the range that could hold it. With a thousand
		merged ranges that is about ten comparisons.
	</li>
	<li>
		<strong>What is not covered?</strong> The gaps between one range's end and the next's start.
	</li>
</ul>

<h2>Details that go wrong</h2>
<ul>
	<li>
		A range can lie completely inside the last merged one, so the new end is the larger of the two
		ends, not simply the new range's end.
	</li>
	<li>
		With whole numbers and both ends included, the ranges 3–9 and 10–11 leave no gap, so "right
		after" counts as touching. That is the <code>+ 1</code> in the code. For measurements, or ranges that
		leave their end out, drop it.
	</li>
	<li>The count of a range with both ends included is end minus start, plus one.</li>
</ul>

<h2>The code</h2>
{@html code}

<style>
	.stretches {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		margin-bottom: 16px;
	}

	.stretch {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
		color: var(--muted);
	}

	input {
		width: 80px;
		padding: 5px 8px;
	}

	.stretch button {
		padding: 3px 9px;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.input {
		fill: var(--dim);
	}

	.merged {
		fill: var(--accent);
	}

	.ask input {
		margin: 0 4px;
	}
</style>
