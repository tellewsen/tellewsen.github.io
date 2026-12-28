<script lang="ts">
	import code from '#lib/algos/sparsegrid.ts?highlight';
	import { at, bounds, coverage, type Rect } from '#lib/algos/sparsegrid.ts';

	// Claims on a field, measured from a corner post.
	const CLAIMS: Rect[] = [
		{ x: 1, y: 1, width: 5, height: 4 },
		{ x: 4, y: 3, width: 5, height: 4 },
		{ x: 7, y: 0, width: 3, height: 5 },
		{ x: 12, y: 5, width: 2, height: 2 }
	];
	const CELL = 16;

	/** The claims are moved 10^exponent squares from the corner post. */
	let exponent = $state(0);

	const offset = $derived(exponent ? 10 ** exponent : 0);
	const claims = $derived(
		CLAIMS.map((claim) => ({ ...claim, x: claim.x + offset, y: claim.y + offset }))
	);
	const counts = $derived(coverage(claims));
	const box = $derived(bounds(counts.keys())!);
	const contested = $derived([...counts.values()].filter((n) => n > 1).length);
	// A grid of rows and columns has to reach from the corner post to the far corner.
	// As a bigint: far from the post it is more than a number holds exactly.
	const dense = $derived(BigInt(box.x + box.width) * BigInt(box.y + box.height));

	const squares = $derived(
		[...counts].map(([square, n]) => {
			const [x, y] = square.split(',').map(Number);
			return { x: (x - box.x) * CELL, y: (y - box.y) * CELL, n };
		})
	);

	const group = (n: number | bigint) => n.toLocaleString('en-US');
</script>

<h2>The problem</h2>
<p>
	Several people have each claimed a rectangle of a large field, measured in whole squares from a
	corner post. Some claims overlap. How many squares are claimed by more than one person?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Make a grid, rows of columns, with a counter in every square. For each claim, add one to every
	square it covers. Then count the squares that reached two.
</p>
<p>
	It works when the field is small and you know its size beforehand. It goes wrong in three ways. If
	the claims are far from the corner post, the grid has to span all the empty ground in between. If
	a claim can lie on the other side of the post, the coordinates go negative and a grid has no row
	minus three. And if you do not know how far the claims reach until you have read them all, you
	have to guess a size, and a wrong guess either wastes memory or fails.
</p>

<h2>The idea</h2>
<p>
	Keep only the squares that have something in them. Use a map from a square's coordinates to its
	counter, instead of rows and columns. A square nobody has claimed has no entry, and a missing
	entry reads as zero.
</p>
<p>
	The map does not know or care how big the field is, where its edges are, or whether coordinates
	are negative. What it stores grows with the amount of claimed ground, not with the size of the
	field.
</p>

<div class="card demo">
	<div class="controls">
		<label for="offset">
			Claims start <strong data-testid="offset">{group(offset)}</strong> squares from the post
		</label>
		<input id="offset" type="range" min="0" max="9" bind:value={exponent} />
	</div>

	<svg
		viewBox="0 0 {box.width * CELL} {box.height * CELL}"
		role="img"
		aria-label="The claimed squares"
	>
		{#each squares as { x, y, n } (`${x},${y}`)}
			<rect {x} {y} width={CELL - 1} height={CELL - 1} class:contested={n > 1} />
		{/each}
	</svg>

	<p class="note">
		<strong data-testid="contested">{contested}</strong> squares are claimed more than once. The map
		holds <strong data-testid="stored">{group(counts.size)}</strong> entries. Rows and columns from
		the post would need
		<strong data-testid="dense">{group(dense)}</strong> squares.
	</p>
</div>

<p>
	Slide the claims away from the post. The picture, the answer and the size of the map stay exactly
	the same, while the grid of rows and columns grows past anything that fits in memory.
</p>

<h2>What you give up</h2>
<ul>
	<li>
		<strong>Speed per square.</strong> Looking something up in a map is slower than indexing into a row.
		When the grid is small and mostly full, rows and columns are simpler and faster.
	</li>
	<li>
		<strong>The edges.</strong> A grid knows its own size. With a map you work out the smallest box around
		the stored squares when you need it, for instance to draw the result.
	</li>
	<li>
		<strong>A key.</strong> The map needs each coordinate pair as a single value it can compare. In some
		languages a pair works directly. In JavaScript two arrays holding the same numbers are still different
		keys, so the pair is turned into text.
	</li>
</ul>

<h2>The same idea elsewhere</h2>
<ul>
	<li>
		<strong>A set of points</strong> is the map without the counters. Folding a sheet of dots in half,
		or moving a pattern about, becomes arithmetic on each point, with duplicates merging by themselves.
	</li>
	<li>
		<strong>Where two paths cross.</strong> Store every square the first path visits, with the number
		of steps it took to get there, and look each square of the second path up in it.
	</li>
	<li>
		<strong>An endless grid.</strong> If the pattern can grow in any direction, the map just grows with
		it. All it needs is a rule for what an absent square means, and care if that meaning can change from
		one round to the next.
	</li>
</ul>

<h2>The code</h2>
{@html code}

<style>
	.controls input {
		flex: 1;
		min-width: 160px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	svg {
		display: block;
		width: 100%;
		max-width: 420px;
		height: auto;
	}

	rect {
		fill: var(--dim);
	}

	rect.contested {
		fill: var(--accent3);
	}
</style>
