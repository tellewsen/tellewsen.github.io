<script lang="ts">
	import code from '#lib/algos/shortestpath.ts?highlight';
	import terrainCode from '#lib/algos/terrain.ts?highlight';
	import { easiestWalk } from '#lib/algos/terrain.ts';

	const START = [
		'1215913211',
		'1911942851',
		'1294111971',
		'3181991161',
		'1171296111',
		'1961131892',
		'1111881111'
	];

	// Kept raw: every change replaces the whole map.
	let effort = $state.raw(START.map((row) => [...row].map(Number)));

	const walk = $derived(easiestWalk(effort)!);
	const onWalk = $derived(new Set(walk.path.map(String)));

	function raise(row: number, col: number): void {
		effort = effort.map((line, r) =>
			line.map((value, c) => (r === row && c === col ? (value % 9) + 1 : value))
		);
	}

	function randomise(): void {
		effort = effort.map((line) => line.map(() => 1 + Math.floor(Math.random() * 9)));
	}
</script>

<h2>The problem</h2>
<p>
	You are crossing rough country from the top left corner of a map to the bottom right, moving
	between squares that share an edge. Each square has a number: the effort it takes to step onto it.
	Which way across takes the least effort in total?
</p>

<h2>The obvious ways, and why they fail</h2>
<p>
	Trying every route is hopeless: the number of routes grows faster than exponentially with the size
	of the map. Always stepping onto the easiest neighbouring square is quick but wrong: it happily
	walks into a valley that ends in a cliff. And the route with the fewest steps is not the answer
	either, since a long way round on easy ground can beat a short way over a ridge.
</p>

<h2>The idea</h2>
<p>
	Keep, for every square, the least effort found so far to get there. To begin with that is 0 for
	the start and unknown for everything else. Then repeat:
</p>
<ol>
	<li>Of the squares not yet settled, take the one with the least effort so far.</li>
	<li>
		That number is now final. Any other way to this square would have to go through an unsettled
		square that already costs at least as much, and effort is never negative, so it cannot be
		cheaper.
	</li>
	<li>
		Look at its neighbours. If going through this square gets to a neighbour for less than the
		neighbour's best so far, write down the new number, and where it came from.
	</li>
</ol>
<p>
	Stop when the square taken is the goal. Following the "came from" notes backwards from the goal
	gives the route. This is Dijkstra's algorithm.
</p>

<div class="card demo">
	<div class="controls">
		<button type="button" onclick={randomise}>Random map</button>
		<span>Least effort: <strong data-testid="cost">{walk.cost}</strong></span>
	</div>

	<div class="map" style:--cols={effort[0].length}>
		{#each effort as line, row (row)}
			{#each line as value, col (col)}
				<button
					type="button"
					class:on={onWalk.has(`${row},${col}`)}
					style:--level={value}
					aria-label="Row {row + 1}, column {col + 1}: effort {value}"
					onclick={() => raise(row, col)}>{value}</button
				>
			{/each}
		{/each}
	</div>
	<p class="note">
		Click a square to raise its effort by one; after 9 it goes back to 1. The route is outlined. The
		starting square is free, since you are already on it.
	</p>
</div>

<h2>The priority queue</h2>
<p>
	Step 1 is where the time goes. Searching every square for the lowest number, every round, makes
	the work grow with the square of the map's size. A <em>heap</em> keeps the candidates loosely sorted,
	so that adding one and removing the lowest each take a number of steps that grows only with the logarithm
	of how many there are.
</p>
<p>
	A heap cannot easily lower the number of an entry already inside it. The usual trick is not to
	try: add a second entry with the better number, and when an entry comes out that is worse than
	what is already written down for its square, throw it away.
</p>

<h2>When it applies</h2>
<ul>
	<li>
		<strong>Costs must not be negative.</strong> The argument in step 2 depends on it. A step that gives
		effort back can make a settled square cheaper after the fact.
	</li>
	<li>
		<strong>If every step costs the same</strong>, the heap is unnecessary: a
		<a href="/algos/flood-fill">flood fill</a> that takes the oldest square first settles squares in the
		same order.
	</li>
	<li>
		<strong>The squares can be anything.</strong> The algorithm only asks where one step leads and what
		it costs. If turning is expensive, the thing to settle is a square together with a heading. If doors
		need keys, it is a square together with the keys you hold. Most of the work in a hard problem is choosing
		what counts as one "place".
	</li>
</ul>

<h2>The code</h2>
{@html code}
<p>The map is one way of saying where a step leads:</p>
{@html terrainCode}

<style>
	.map {
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 2px;
		max-width: 460px;
	}

	.map button {
		aspect-ratio: 1;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 2px;
		/* Higher ground is lighter. */
		background: rgba(110, 118, 129, calc(var(--level) * 0.06));
		color: var(--muted);
		font-size: 12px;
		transition: none;
	}

	.map button:hover {
		border-color: var(--accent2);
	}

	.map .on {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
