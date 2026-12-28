<script lang="ts">
	import code from '#lib/algos/cycles.ts?highlight';
	import shuffleCode from '#lib/algos/shuffle.ts?highlight';
	import { apply, loops, riffle, shufflesToRestore } from '#lib/algos/shuffle.ts';
	import T from '#lib/Tex.svelte';

	const MAX_CARDS = 52;

	let cards = $state(10);
	let inShuffle = $state(false);
	let shuffles = $state(0);

	const shuffle = $derived(riffle(cards, inShuffle));
	const deck = $derived.by(() => {
		let order = Array.from({ length: cards }, (_, i) => i + 1);
		for (let i = 0; i < shuffles; i++) order = apply(order, shuffle);
		return order;
	});
	const inOrder = $derived(deck.every((card, i) => card === i + 1));
	const found = $derived(loops(shuffle));
	const needed = $derived(shufflesToRestore(shuffle));
	const lengths = $derived(
		[...new Set(found.map((loop) => loop.length))]
			.sort((a, b) => a - b)
			.map((length) => ({ length, count: found.filter((loop) => loop.length === length).length }))
	);
</script>

<h2>The problem</h2>
<p>
	Cut a deck of cards exactly in half and interleave the halves perfectly, one card from each in
	turn. Do the same again, and again. The deck must come back to its starting order at some point.
	After how many shuffles? And what order is it in after a billion?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Shuffle and compare until the deck is back in order. For this particular shuffle that is quick.
	But the same question about another fixed shuffle can have an enormous answer: there are ways of
	rearranging 100 cards that take over 200 million repeats to come back. And "what about after a
	billion" means a billion shuffles, however soon the deck repeats.
</p>

<h2>The idea</h2>
<p>There are two parts, and each is useful without the other.</p>
<p>
	<strong>Find the period.</strong> Follow one position. Its card moves to another position, the card
	there moves on, and so on until you are back where you began. The positions fall apart into separate
	loops like this, and a card in a loop of length 8 is home again after 8 shuffles, and after 16, and
	after 24.
</p>
<p>
	<strong>Combine the periods.</strong> The whole deck is in order exactly when every card is home, so
	when the number of shuffles is a multiple of every loop length at once. The first such number is their
	least common multiple.
</p>

<div class="card demo">
	<div class="controls">
		<label for="cards"><strong>{cards}</strong> cards</label>
		<input
			id="cards"
			type="range"
			min="2"
			max={MAX_CARDS}
			step="2"
			bind:value={cards}
			oninput={() => (shuffles = 0)}
		/>
		<label class="check">
			<input type="checkbox" bind:checked={inShuffle} onchange={() => (shuffles = 0)} />
			top card goes second
		</label>
	</div>

	<div class="deck" class:home={inOrder} data-testid="deck">
		{#each deck as card, i (i)}
			<span>{card}</span>
		{/each}
	</div>

	<div class="controls">
		<button type="button" onclick={() => shuffles++}>Shuffle</button>
		<button type="button" onclick={() => (shuffles = 0)}>Reset</button>
		<span data-testid="status">
			<strong data-testid="shuffles">{shuffles}</strong>
			{shuffles === 1 ? 'shuffle' : 'shuffles'}{inOrder && shuffles ? ': back in order' : ''}
		</span>
	</div>

	<p class="note">
		Loops of positions:
		{#each lengths as { length, count }, i (length)}
			{i ? ', ' : ''}{count} of length {length}
		{/each}. Least common multiple:
		<strong data-testid="needed">{needed}</strong>.
	</p>
</div>

<p>
	A standard deck of 52 comes back after only 8 of these shuffles. Tick the box, so that the top
	card goes second instead of staying on top, and it takes 52.
</p>

<h2>In general</h2>
<p>
	Anything that has a limited number of states and moves by a fixed rule must return to a state it
	has been in, and from then on it repeats. To find out when, remember the step at which each state
	was first seen. The first state seen twice gives two numbers: the <em>lead</em>, the steps before
	the repeating part starts, and the <em>length</em> of the repeating part. A shuffle has no lead, but
	most things do: they wander for a while before settling into a loop.
</p>
<p>
	With those two numbers, the state after <T tex="N" /> steps is the same as the state after
</p>
<T d tex={String.raw`\text{lead} + \big((N - \text{lead}) \bmod \text{length}\big)`} />
<p>steps, which is a number you can afford to simulate.</p>

<h2>When the least common multiple is the wrong tool</h2>
<p>
	The least common multiple answers "when is everything back at its start". That is right for the
	deck because every loop begins at step 0 and is home at exact multiples of its length.
</p>
<p>
	It is wrong as soon as the moment you want sits somewhere else in each cycle, or the cycles have a
	lead. Then the question is a system of congruences, one remainder per cycle, and
	<a href="/algos/congruences">sieving</a> solves it. Puzzles are often built so that the simple version
	happens to work. Check that it does before trusting it.
</p>

<h2>The code</h2>
{@html code}
<p>The shuffle uses both halves:</p>
{@html shuffleCode}

<style>
	.controls input[type='range'] {
		flex: 1;
		min-width: 160px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	.check {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--muted);
	}

	.check input {
		accent-color: var(--accent);
	}

	.deck {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-bottom: 16px;
	}

	.deck span {
		width: 30px;
		padding: 5px 0;
		text-align: center;
		font-size: 12px;
		border: 1px solid var(--border);
		border-radius: 3px;
		color: var(--text);
		font-variant-numeric: tabular-nums;
	}

	.deck.home span {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
