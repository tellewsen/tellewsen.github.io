<script lang="ts">
	import code from '#lib/algos/buckets.ts?highlight';
	import yeastCode from '#lib/algos/yeast.ts?highlight';
	import { total } from '#lib/algos/buckets.ts';
	import { BUD_EVERY, GROW, NEWBORN, colonyAfter } from '#lib/algos/yeast.ts';

	const MAX_HOURS = 300;
	/** The list view draws one dot per cell up to this many. */
	const MAX_DOTS = 400;
	const TIMERS = Array.from({ length: NEWBORN + 1 }, (_, timer) => timer);
	const UNITS = ['bytes', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

	let hours = $state(24);

	const counts = $derived(colonyAfter(hours));
	const cells = $derived(total(counts));
	const buckets = $derived(TIMERS.map((timer) => ({ timer, n: counts.get(timer) ?? 0n })));
	const largest = $derived(buckets.reduce((max, { n }) => (n > max ? n : max), 1n));
	const dots = $derived(
		cells <= BigInt(MAX_DOTS)
			? buckets.flatMap(({ timer, n }) => Array.from({ length: Number(n) }, () => timer))
			: null
	);

	const group = (n: bigint) => n.toLocaleString('en-US');

	/** Size of a list holding one 8-byte number per cell. */
	function listSize(items: bigint): string {
		let tenths = items * 80n;
		let unit = 0;
		while (tenths >= 10_000n && unit < UNITS.length - 1) {
			tenths /= 1000n;
			unit++;
		}
		const value = Number(tenths) / 10;
		return `${unit ? value.toLocaleString('en-US', { maximumFractionDigits: 1 }) : value} ${UNITS[unit]}`;
	}
</script>

<h2>The problem</h2>
<p>
	A yeast cell buds off a daughter every {BUD_EVERY} hours. A newborn cell needs {GROW} extra hours before
	its first bud. Nothing dies. Starting from one newborn cell, how many cells are there after {MAX_HOURS}
	hours?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Keep a list with one timer per cell: the hours until it next buds. Every hour, count each timer
	down by one, and for each timer that has run out, reset it and add a newborn to the end of the
	list.
</p>
<p>
	That works for a day or two. But the colony grows by about 19% an hour, so the list does too.
	After {MAX_HOURS} hours it would hold about 8 × 10<sup>22</sup> timers, far more than any computer can
	store, and each hour takes as long as the list is.
</p>

<h2>The idea</h2>
<p>
	What a cell does next depends only on its timer. Two cells with the same timer are
	interchangeable: you never need to know <em>which</em> cells have 2 hours left, only
	<em>how many</em>. And a timer is always between 0 and {NEWBORN}.
</p>
<p>
	So replace the list by {TIMERS.length} numbers: how many cells have each timer value. An hour passing
	becomes a fixed amount of work, whatever the size of the colony:
</p>
<ul>
	<li>every bucket's count moves down to the bucket below it;</li>
	<li>
		the count that was in bucket 0 goes to bucket {BUD_EVERY - 1} (the parents, starting over) and also
		to bucket {NEWBORN} (their daughters).
	</li>
</ul>

<div class="card demo">
	<div class="slider">
		<label for="hours">After <strong data-testid="hours">{hours}</strong> hours</label>
		<input id="hours" type="range" min="0" max={MAX_HOURS} bind:value={hours} />
	</div>

	<div class="views">
		<div>
			<h3>As buckets</h3>
			<table>
				<tbody>
					{#each buckets as { timer, n } (timer)}
						<tr>
							<th scope="row">{timer === 0 ? 'buds now' : `buds in ${timer} h`}</th>
							<td class="bar">
								<span style:width="{Number((n * 1000n) / largest) / 10}%" class="t{timer}"></span>
							</td>
							<td class="count" data-testid="bucket-{timer}">{group(n)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="note">{TIMERS.length} numbers, however long it runs.</p>
		</div>

		<div>
			<h3>As a list</h3>
			{#if dots}
				<div class="dots" aria-hidden="true">
					{#each dots as timer, i (i)}
						<span class="t{timer}"></span>
					{/each}
				</div>
			{:else}
				<p class="note">Too many cells to draw.</p>
			{/if}
			<p class="note">
				<strong data-testid="total">{group(cells)}</strong>
				{cells === 1n ? 'cell' : 'cells'}, so a list of {listSize(cells)}.
			</p>
		</div>
	</div>
</div>

<h2>When it applies</h2>
<p>Three things have to hold:</p>
<ul>
	<li>
		What an item turns into depends only on its own state: not on its neighbours, its position, or
		how it got there.
	</li>
	<li>The number of different states stays small, even when the number of items does not.</li>
	<li>The question is about how many, not about which one or in what order.</li>
</ul>
<p>
	The state does not have to be a timer. Take a string that grows by inserting a letter between
	every pair of neighbours, where the letter depends on the pair. The string doubles each round, but
	the pair <code>AB</code> always turns into the pairs <code>AC</code> and <code>CB</code>, so the
	pairs are the states and there are only a few hundred of them. The order of the string is lost,
	which is fine if the question was how often each letter occurs.
</p>
<p>
	Counting routes through a graph is the same idea. The routes are the items and the node a route
	has reached is its state: instead of listing routes, keep the number of routes that reach each
	node, and add a node's count to each node it leads to.
</p>
<p>
	It does not apply when items affect each other. Cells competing with their neighbours for space
	are not interchangeable, and then there is no way around tracking where each one is.
</p>

<h2>The code</h2>
<p>
	A state can be anything a <code>Map</code> compares by value, so a number or a string. Counts are
	<code>bigint</code>
	because they outgrow ordinary numbers quickly.
</p>
{@html code}
<p>The yeast colony is then a rule for one cell and one hour:</p>
{@html yeastCode}
<p>
	One step is a fixed linear map of the counts, which is to say a matrix. If the number of
	generations is itself enormous, raise that matrix to a power by repeated squaring instead of
	stepping one generation at a time.
</p>

<style>
	.demo {
		margin: 20px 0 8px;
	}

	.slider {
		display: flex;
		align-items: center;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 18px;
	}

	.slider label {
		min-width: 130px;
	}

	.slider input {
		flex: 1;
		min-width: 180px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	.views {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 24px;
	}

	h3 {
		font-size: 12px;
		font-family: var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
		margin-bottom: 10px;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 12px;
	}

	th {
		text-align: left;
		font-weight: 400;
		color: var(--muted);
		white-space: nowrap;
		padding: 3px 10px 3px 0;
	}

	.bar {
		width: 100%;
	}

	.bar span {
		display: block;
		height: 10px;
		border-radius: 2px;
		min-width: 1px;
	}

	.count {
		text-align: right;
		padding-left: 10px;
		color: var(--bright);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}

	.dots {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		margin-bottom: 10px;
	}

	.dots span {
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}

	/* The closer a cell is to budding, the brighter. */
	.t0 {
		background: var(--accent);
	}
	.t1 {
		background: rgba(57, 211, 83, 0.72);
	}
	.t2 {
		background: rgba(57, 211, 83, 0.5);
	}
	.t3 {
		background: rgba(57, 211, 83, 0.32);
	}
	.t4 {
		background: rgba(57, 211, 83, 0.18);
	}

	.note {
		color: var(--muted);
		font-size: 12px;
		margin: 10px 0 0;
		overflow-wrap: anywhere;
	}

	.note strong {
		color: var(--bright);
	}
</style>
