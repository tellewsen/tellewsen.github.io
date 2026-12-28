<script lang="ts">
	import code from '#lib/algos/floodfill.ts?highlight';
	import { regions } from '#lib/algos/floodfill.ts';

	const START = [
		'..##......##....',
		'.###.....####...',
		'..#.......##..#.',
		'......##......#.',
		'.#...####....##.',
		'.#....##........',
		'.##.......###...',
		'..........#.#...',
		'...##.....###...',
		'...##...........'
	];

	// True for land. Kept raw: toggling replaces the whole map.
	let land = $state.raw(START.map((row) => [...row].map((square) => square === '#')));

	const islands = $derived(regions(land).filter(([[row, col]]) => land[row][col]));
	/** The island each square belongs to, or -1 for water. */
	const islandOf = $derived.by(() => {
		const index = land.map((row) => row.map(() => -1));
		islands.forEach((island, i) => island.forEach(([row, col]) => (index[row][col] = i)));
		return index;
	});
	const largest = $derived(Math.max(0, ...islands.map((island) => island.length)));

	function toggle(row: number, col: number): void {
		land = land.map((line, r) =>
			line.map((square, c) => (r === row && c === col ? !square : square))
		);
	}

	function randomise(): void {
		land = land.map((line) => line.map(() => Math.random() < 0.38));
	}
</script>

<h2>The problem</h2>
<p>
	A map is a grid of squares, each land or water. Squares of land that share an edge belong to the
	same island. How many islands are there, and how big is the largest?
</p>

<h2>The idea</h2>
<p>To find one island, start on any square of it and keep a to-do list:</p>
<ol>
	<li>Put the starting square on the list, and mark it as seen.</li>
	<li>
		Take a square from the list. For each of its four neighbours that is land and not yet seen, mark
		it as seen and add it to the list.
	</li>
	<li>Repeat until the list is empty. The squares that were on it are the island.</li>
</ol>
<p>
	It spreads like water poured on the starting square, which is where the name comes from. Marking a
	square when it is <em>added</em>, not when it is taken off, is what stops the same square being
	added by two different neighbours.
</p>
<p>
	To find every island, go over the whole map, and each time you meet a square of land that no fill
	has reached yet, start a fill there. Every square is handled once, so the work grows with the size
	of the map and not with the number or shape of the islands.
</p>

<div class="card demo">
	<div class="controls">
		<button type="button" onclick={randomise}>Random map</button>
		<span>
			<strong data-testid="islands">{islands.length}</strong>
			{islands.length === 1 ? 'island' : 'islands'}, the largest of
			<strong data-testid="largest">{largest}</strong>
			{largest === 1 ? 'square' : 'squares'}
		</span>
	</div>

	<div class="map" style:--cols={land[0].length}>
		{#each land as line, row (row)}
			{#each line as isLand, col (col)}
				<button
					type="button"
					class:land={isLand}
					style:--hue={(islandOf[row][col] * 67) % 360}
					aria-label="Row {row + 1}, column {col + 1}: {isLand ? 'land' : 'water'}"
					onclick={() => toggle(row, col)}
				></button>
			{/each}
		{/each}
	</div>
	<p class="note">
		Click a square to switch it between land and water. Each island gets its own colour. Squares
		that touch only at a corner are not joined.
	</p>
</div>

<h2>Variations</h2>
<ul>
	<li>
		<strong>Which square comes off the list.</strong> Take the oldest and the fill spreads in rings: every
		square is reached by the fewest possible steps, so this also measures distances. Take the newest and
		it runs down one path as far as it goes before backing up. For finding regions the two give the same
		answer.
	</li>
	<li>
		<strong>Recursion.</strong> The shortest version to write has the fill call itself for each neighbour.
		It is the take-the-newest order with the program's call stack as the list, and it crashes on a large
		open region, because the stack is far smaller than the grid.
	</li>
	<li>
		<strong>What counts as a neighbour.</strong> Add the four diagonals and islands that touch at a corner
		join up.
	</li>
	<li>
		<strong>Not a grid at all.</strong> All the fill needs is a way to ask for the neighbours of a thing:
		friends of a person, pages linked from a page, positions reachable in one move of a game.
	</li>
</ul>
<p>
	When steps have different costs, rings of equal step count are no longer rings of equal cost. That
	needs a <a href="/algos/shortest-path">priority queue</a>.
</p>

<h2>The code</h2>
<p>
	This version fills regions of equal values, so the same function finds the islands and the bodies
	of water.
</p>
{@html code}

<style>
	.map {
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 2px;
		max-width: 560px;
	}

	.map button {
		aspect-ratio: 1;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: var(--surface);
		transition: none;
	}

	.map button:hover {
		outline: 1px solid var(--accent2);
	}

	.map .land {
		background: hsl(var(--hue) 55% 45%);
	}
</style>
