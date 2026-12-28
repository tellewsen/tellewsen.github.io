<script lang="ts">
	import code from '#lib/algos/sortkeys.ts?highlight';
	import diceCode from '#lib/algos/dicehands.ts?highlight';
	import { bestFirst, rank, shape } from '#lib/algos/dicehands.ts';

	const NAMES: Record<string, string> = {
		'5': 'five of a kind',
		'4,1': 'four of a kind',
		'3,2': 'full house',
		'3,1,1': 'three of a kind',
		'2,2,1': 'two pairs',
		'2,1,1,1': 'one pair',
		'1,1,1,1,1': 'nothing'
	};

	// Kept raw: rolling replaces the list.
	let rolls = $state.raw([
		[3, 3, 5, 5, 5],
		[1, 2, 3, 4, 6],
		[6, 6, 1, 2, 3],
		[2, 2, 2, 2, 2],
		[1, 1, 6, 6, 3],
		[4, 4, 4, 6, 6]
	]);

	const ranked = $derived(bestFirst(rolls));

	function roll(): void {
		const dice = Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6));
		rolls = [...rolls, dice].slice(-10);
	}
</script>

<h2>The problem</h2>
<p>
	Rank some rolls of five dice from best to worst, the way a dice game would: five of a kind beats
	four of a kind, which beats a full house, then three of a kind, two pairs, one pair, and nothing.
	Between two rolls of the same kind, the one made of higher dice wins.
</p>

<h2>The obvious way, and what is wrong with it</h2>
<p>
	Write a function that takes two rolls and says which is better. It starts with a chain of tests
	for each kind of roll, then a second chain for the tie-breaks, and every case has to be handled in
	both directions. It is long, and a mistake in it shows up only for particular pairs of rolls, so
	it is hard to test.
</p>

<h2>The idea</h2>
<p>
	Do not compare the rolls. Give each roll a <em>key</em>: a short list of plain values, built so
	that comparing two keys position by position, the way a dictionary compares words, gives the order
	you want. Then sort by the key with the ordinary comparison.
</p>
<p>
	The work goes into choosing the key, and a good one is often surprisingly simple. For the dice:
	count how many there are of each face, and list the counts largest first.
</p>
<ul>
	<li>five of a kind is <code>5</code></li>
	<li>four of a kind is <code>4, 1</code></li>
	<li>a full house is <code>3, 2</code></li>
	<li>three of a kind is <code>3, 1, 1</code></li>
	<li>two pairs is <code>2, 2, 1</code></li>
	<li>one pair is <code>2, 1, 1, 1</code></li>
	<li>nothing is <code>1, 1, 1, 1, 1</code></li>
</ul>
<p>
	Read down the list: the keys are already in order. Nobody had to say that a full house beats three
	of a kind; it follows from 3, 2 coming after 3, 1, 1. The tie-break is more values on the end of
	the key: the dice themselves, the most common face first.
</p>

<div class="card demo">
	<div class="controls">
		<button type="button" onclick={roll}>Roll five dice</button>
		<span>The ten latest rolls, best first.</span>
	</div>

	<table>
		<thead>
			<tr>
				<th scope="col">Roll</th>
				<th scope="col">Kind</th>
				<th scope="col">Key</th>
			</tr>
		</thead>
		<tbody>
			{#each ranked as dice, i (i)}
				<tr>
					<td data-testid="roll-{i}">{dice.join(' ')}</td>
					<td>{NAMES[shape(dice).join(',')]}</td>
					<td class="key">{rank(dice).join(', ')}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<h2>Useful keys</h2>
<ul>
	<li>
		<strong>Several things at once.</strong> A league table sorted by points, then goal difference,
		then goals scored is the key <em>points, difference, goals</em>.
	</li>
	<li>
		<strong>Largest first.</strong> Put the negative of a number in the key, and it sorts the other way
		round while the rest of the key sorts normally.
	</li>
	<li>
		<strong>A custom order.</strong> To sort sizes as S, M, L, XL, the key is the position of the size
		in that list.
	</li>
	<li>
		<strong>Numbers inside text.</strong> So that "file 9" comes before "file 10", split the name into
		its words and numbers and use those as the key.
	</li>
</ul>
<p>
	A key is also worked out once per item, where a comparison function runs for every pair the sort
	looks at. If the key is expensive to work out, that matters.
</p>

<h2>When a key will not do</h2>
<p>
	A key puts everything on one line: any two items can be compared, and if a comes before b and b
	before c, then a comes before c. Some orders are not like that. If the rules say only that certain
	items must come before certain others, with nothing said about the rest, there is no key to find,
	and the tool is a topological sort instead.
</p>

<h2>The code</h2>
{@html code}
<p>The dice key:</p>
{@html diceCode}

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}

	th,
	td {
		text-align: left;
		padding: 5px 14px 5px 0;
		border-bottom: 1px solid var(--border);
	}

	thead th {
		font-weight: 400;
		color: var(--muted);
	}

	td:first-child {
		color: var(--bright);
		letter-spacing: 0.1em;
		white-space: nowrap;
	}

	.key {
		color: var(--muted);
		font-size: 12px;
	}
</style>
