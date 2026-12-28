<script lang="ts">
	import code from '#lib/algos/automata.ts?highlight';
	import mossCode from '#lib/algos/moss.ts?highlight';
	import { around, settle, step } from '#lib/algos/automata.ts';
	import { moss, scatter } from '#lib/algos/moss.ts';

	const ROWS = 14;
	const COLS = 24;

	let seed = $state(7);
	let rounds = $state(0);
	let inPlace = $state(false);

	/** The wrong way: each stone is changed in the grid the next stone reads from. */
	function stepInPlace(wall: boolean[][]): boolean[][] {
		const grid = wall.map((line) => [...line]);
		grid.forEach((line, row) =>
			line.forEach((mossy, col) => (grid[row][col] = moss(mossy, around(grid, row, col))))
		);
		return grid;
	}

	const start = $derived(scatter(ROWS, COLS, seed));
	const wall = $derived.by(() => {
		let grid = start;
		for (let i = 0; i < rounds; i++) grid = inPlace ? stepInPlace(grid) : step(grid, moss);
		return grid;
	});
	const needed = $derived(settle(start, moss).rounds);
	const mossy = $derived(wall.flat().filter(Boolean).length);

	function reseed(): void {
		seed = 1 + Math.floor(Math.random() * 100000);
		rounds = 0;
	}
</script>

<h2>The problem</h2>
<p>
	Moss grows on a stone wall. Each night, every stone looks at the eight stones around it. A bare
	stone grows moss if at least five of them are mossy. A mossy stone loses its moss if fewer than
	four are. Given the wall today, what does it look like once it has stopped changing?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Go over the wall stone by stone, and change each one according to the rule. The trouble is that
	"each night, every stone" means all of them change at the same moment, based on the wall as it
	was. If you change stones as you go, then by the time you reach a stone, the ones above it and to
	its left already show tomorrow's moss while the ones below and to the right still show today's.
	The stone decides from a wall that never existed.
</p>
<p>
	Nothing crashes. The result just depends on the order you happened to scan in, and it is wrong.
	That makes it one of the harder mistakes to notice.
</p>

<h2>The idea</h2>
<p>
	Keep two walls. Read from the old one and write to a new one. Only when every stone has been
	decided does the new wall replace the old. Within a night, nothing that has been written is ever
	read.
</p>
<p>
	To find where it ends, repeat until a night changes nothing. A wall that is the same after a night
	as before will stay that way for ever.
</p>

<div class="card demo">
	<div class="controls">
		<button type="button" onclick={() => rounds++}>One night</button>
		<button type="button" onclick={() => (rounds = needed)}>Until it settles</button>
		<button type="button" onclick={() => (rounds = 0)}>Start again</button>
		<button type="button" onclick={reseed}>New wall</button>
		<label class="check">
			<input type="checkbox" bind:checked={inPlace} />
			change stones in place (wrong)
		</label>
	</div>

	<div class="wall" style:--cols={COLS} aria-hidden="true">
		{#each wall as line, row (row)}
			{#each line as isMossy, col (col)}
				<span class:mossy={isMossy}></span>
			{/each}
		{/each}
	</div>

	<p class="note">
		Night <strong data-testid="rounds">{rounds}</strong>:
		<strong data-testid="mossy">{mossy}</strong> mossy stones. This wall settles after
		<strong data-testid="needed">{needed}</strong>
		{needed === 1 ? 'night' : 'nights'}.
	</p>
</div>

<p>
	Tick the box and step through the same nights. The moss ends up somewhere else, because each stone
	saw a mixture of two nights.
</p>

<h2>Details</h2>
<ul>
	<li>
		<strong>The edge.</strong> A stone in a corner has three neighbours, not eight. Decide what the rule
		means there. Here the missing ones simply do not count, which is the same as treating everything outside
		the wall as bare.
	</li>
	<li>
		<strong>It may never settle.</strong> Some rules settle, some flip between two states for ever,
		and some never repeat within any time you will wait. Put a limit on the number of rounds. If the
		question is about a round far in the future, look for a <a href="/algos/cycles">cycle</a> instead
		of simulating all the way.
	</li>
	<li>
		<strong>Changes that spread within a round.</strong> Some rules say that a change sets off its
		neighbours at once, and those set off theirs, all in the same round. That is no longer a
		simultaneous update. It is a <a href="/algos/flood-fill">flood fill</a> with a to-do list, started
		from every square that changed.
	</li>
	<li>
		<strong>A grid without edges.</strong> If the pattern can grow outwards for ever,
		<a href="/algos/sparse-grid">store the squares that are on</a>, and each round look at those and
		their neighbours.
	</li>
</ul>

<h2>The code</h2>
<p>The rule is passed in, so the same two functions run any rule of this kind:</p>
{@html code}
<p>The moss:</p>
{@html mossCode}

<style>
	.check {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--muted);
	}

	.check input {
		accent-color: var(--accent);
	}

	.wall {
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 2px;
		max-width: 560px;
	}

	.wall span {
		aspect-ratio: 1;
		border-radius: 2px;
		background: var(--surface);
	}

	.wall .mossy {
		background: var(--accent);
		opacity: 0.75;
	}
</style>
