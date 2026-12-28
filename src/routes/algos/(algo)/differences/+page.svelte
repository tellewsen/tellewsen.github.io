<script lang="ts">
	import code from '#lib/algos/differences.ts?highlight';
	import { next, previous, triangle } from '#lib/algos/differences.ts';
	import T from '#lib/Tex.svelte';

	const MAX_VALUES = 10;

	let input = $state('2, 5, 10, 17, 26');

	const parsed = $derived.by((): { error?: string; values?: number[] } => {
		const parts = input.split(/[\s,]+/).filter(Boolean);
		if (!parts.length) return { error: 'Enter some whole numbers.' };
		if (parts.length > MAX_VALUES) return { error: `At most ${MAX_VALUES} numbers.` };
		if (!parts.every((part) => /^-?\d{1,7}$/.test(part))) {
			return { error: 'Use whole numbers of at most 7 digits, separated by commas or spaces.' };
		}
		return { values: parts.map(Number) };
	});

	/** Each row of the triangle, with the value that would come before it and after it. */
	const rows = $derived(
		triangle(parsed.values ?? []).map((row) => ({
			row,
			before: previous(row),
			after: next(row)
		}))
	);
</script>

<h2>The problem</h2>
<p>
	Here are some measurements taken at regular intervals: 2, 5, 10, 17, 26. What comes next? And what
	would have come before the first one?
</p>

<h2>The idea</h2>
<p>
	Write down the gaps between neighbouring values: 3, 5, 7, 9. Those are simpler than the sequence,
	but still changing, so take the gaps between the gaps: 2, 2, 2. Now nothing is changing, and one
	more round gives all zeros.
</p>
<p>
	A row of zeros is trivial to continue: the next one is zero. Then work back up. Each row's next
	value is its last value plus the next value of the row below it. Going the other way, each row's
	previous value is its first value minus the previous value of the row below.
</p>

<div class="card demo">
	<div class="controls">
		<label for="sequence">Sequence</label>
		<input id="sequence" bind:value={input} spellcheck="false" />
	</div>

	{#if parsed.error}
		<p class="error" role="alert">{parsed.error}</p>
	{:else}
		<div class="triangle">
			{#each rows as { row, before, after }, depth (depth)}
				<div class="row">
					<span class="new" data-testid="before-{depth}">{before}</span>
					{#each row as value, i (i)}
						<span>{value}</span>
					{/each}
					<span class="new" data-testid="after-{depth}">{after}</span>
				</div>
			{/each}
		</div>
		<p class="note">
			The green values are worked out from the bottom row up. It took
			<strong>{rows.length - 1}</strong>
			{rows.length === 2 ? 'round' : 'rounds'} of differences to reach zeros.
		</p>
	{/if}
</div>

<h2>Why it works</h2>
<p>
	Taking differences does to a sequence what differentiating does to a function: it lowers the
	degree by one. If the values come from a polynomial of degree <T tex="d" />, such as
	<T tex="n^2 + 1" /> above, then after <T tex="d" /> rounds the row is constant, and after
	<T tex="d + 1" /> it is all zeros. Working back up rebuilds that same polynomial one step further along,
	without ever finding its formula.
</p>

<h2>What it cannot do</h2>
<p>
	Try 1, 2, 4, 8, 16. Each round of differences gives powers of two again, so the rows never settle;
	they only run out. The method still answers, and says 31, not 32.
</p>
<p>
	That is not a mistake, but it is worth knowing what happened. Through any <T tex="n" /> values there
	is exactly one polynomial of degree below <T tex="n" />, and the method always continues that one.
	If the sequence really is a polynomial of low degree, the rows hit zeros early and the answer is
	right. If the rows only reach zero by running out of values, you have been given a guess.
</p>

<h2>A shortcut through Pascal's triangle</h2>
<p>
	Written out, the bottom of the triangle is a sum of the original values with binomial coefficients
	and alternating signs. Setting it to zero and solving for the next value gives a formula that
	needs no triangle at all. For <T tex="n" /> values <T tex={String.raw`a_0, \dots, a_{n-1}`} />:
</p>
<T d tex={String.raw`a_n = \sum_{k=0}^{n-1} (-1)^{\,n-1-k} \binom{n}{k}\, a_k`} />
<p>For five values that reads</p>
<T d tex={String.raw`a_5 = 5a_4 - 10a_3 + 10a_2 - 5a_1 + a_0`} />
<p>
	and indeed
	<T tex={String.raw`5 \cdot 26 - 10 \cdot 17 + 10 \cdot 10 - 5 \cdot 5 + 2 = 37`} />.
</p>

<h2>The code</h2>
{@html code}

<style>
	.controls input {
		flex: 1;
		min-width: 200px;
	}

	.triangle {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		overflow-x: auto;
		padding-bottom: 4px;
	}

	.row {
		display: flex;
		gap: 6px;
	}

	.row span {
		min-width: 46px;
		padding: 3px 6px;
		text-align: center;
		font-size: 12px;
		border: 1px solid var(--border);
		border-radius: 3px;
		font-variant-numeric: tabular-nums;
	}

	.row .new {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
