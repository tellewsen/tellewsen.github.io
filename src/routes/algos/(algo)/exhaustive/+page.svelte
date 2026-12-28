<script lang="ts">
	import code from '#lib/algos/exhaustive.ts?highlight';
	import receiptCode from '#lib/algos/receipt.ts?highlight';
	import { pickPrices } from '#lib/algos/receipt.ts';

	const MAX_PRICES = 16;

	let input = $state('125, 30, 80, 45, 200, 60, 10, 95, 150, 35, 70, 20');
	let total = $state('310');

	const parsed = $derived.by((): { error?: string; prices?: number[]; total?: number } => {
		const parts = input.split(/[\s,]+/).filter(Boolean);
		if (!parts.length || parts.length > MAX_PRICES) {
			return { error: `Enter between 1 and ${MAX_PRICES} prices.` };
		}
		if (!parts.every((part) => /^[1-9]\d{0,4}$/.test(part))) {
			return { error: 'Prices must be whole numbers from 1 to 99999.' };
		}
		if (!/^\d{1,7}$/.test(total)) return { error: 'The total must be a whole number.' };
		return { prices: parts.map(Number), total: Number(total) };
	});

	const pruned = $derived(parsed.prices ? pickPrices(parsed.prices, parsed.total!) : null);
	const unpruned = $derived(parsed.prices ? pickPrices(parsed.prices, parsed.total!, false) : null);

	const group = (n: number) => n.toLocaleString('en-US');
</script>

<h2>The problem</h2>
<p>
	A receipt lists twelve prices. Your share of the bill came to 310, and you no longer remember
	which things were yours. Which of the prices add up to exactly 310?
</p>

<h2>The idea</h2>
<p>
	Nothing clever tells you the answer here, so try the possibilities. Each price is either one of
	yours or it is not, which is a series of twelve yes-or-no choices. Take them in order. After every
	choice you hold a <em>partial</em> answer: the first few prices decided, the rest still open. From a
	partial answer there are two ways on, and when every price is decided you check the sum.
</p>
<p>
	Drawn out, that is a tree: one partial answer at the top, splitting in two at each level, with a
	finished answer at the end of every branch. Searching it means walking down one branch to its end,
	then backing up to the last split and going the other way.
</p>

<h2>Why it fails, and what saves it</h2>
<p>
	Twelve choices make 4,096 finished answers, which is nothing. Every extra price doubles that:
	thirty prices make a billion, and sixty would keep a fast computer busy for decades.
</p>
<p>
	The saving is that most branches are hopeless long before they end. If the prices picked so far
	already come to more than 310, nothing added later can fix it, so the whole branch below can be
	cut off without being looked at. The same goes if all the prices still undecided, added to what is
	picked, cannot reach 310. This is called <em>pruning</em>, and it is what makes exhaustive search
	usable.
</p>

<div class="card demo">
	<div class="controls">
		<label for="prices">Prices</label>
		<input id="prices" bind:value={input} spellcheck="false" />
		<label for="total">Total</label>
		<input id="total" inputmode="numeric" bind:value={total} />
	</div>

	{#if parsed.error}
		<p class="error" role="alert">{parsed.error}</p>
	{:else if pruned && unpruned && parsed.prices}
		<div class="prices" aria-hidden="true">
			{#each parsed.prices as price, i (i)}
				<span class:picked={pruned.picked?.includes(i)}>{price}</span>
			{/each}
		</div>
		<p class="note">
			{#if pruned.picked}
				<strong data-testid="answer"
					>{pruned.picked.map((i) => parsed.prices![i]).join(' + ')} = {parsed.total}</strong
				>
			{:else}
				<strong data-testid="answer">No prices add up to {parsed.total}.</strong>
			{/if}
		</p>
		<p class="note">
			Partial answers looked at: <strong data-testid="pruned">{group(pruned.looked)}</strong> with
			pruning,
			<strong data-testid="unpruned">{group(unpruned.looked)}</strong> without.
		</p>
	{/if}
</div>

<p>
	Change the total to 313, which cannot be made because every price is a multiple of five. Without
	pruning, every one of the 4,095 partial answers has to be looked at before the search can say no.
	With pruning it gives up on most branches early and looks at far fewer.
</p>

<h2>In general</h2>
<p>The same search fits anything built up one choice at a time. Only three things change:</p>
<ul>
	<li>what a partial answer is;</li>
	<li>the ways of taking a partial answer one choice further;</li>
	<li>how to tell that an answer is finished.</li>
</ul>
<p>
	Choosing one of several symbols for each gap in a row is the same tree with a wider split. Putting
	things in an order is a tree where each choice uses up one of the things, so each level has one
	branch fewer than the last. Counting the routes through a maze is a tree where the next choices
	are the passages not yet walked.
</p>
<p>
	Pruning is not a separate step: a dead end is a partial answer with no ways on. The better you can
	recognise a hopeless partial answer, the less of the tree gets walked. Two habits help:
</p>
<ul>
	<li>
		<strong>Decide the most constraining things first.</strong> A choice that rules a lot out, made early,
		cuts the tree near the top where each cut removes the most.
	</li>
	<li>
		<strong>Stop at the first answer</strong> if one is enough. The search here hands answers back as
		it finds them, and the caller decides when to stop.
	</li>
</ul>
<p>
	If the same partial state can be reached by many different routes and the question is only how
	many ways there are, do not walk them all: <a href="/algos/buckets">count them in buckets</a>.
</p>

<h2>The code</h2>
{@html code}
<p>The receipt, with its two reasons to give up on a branch:</p>
{@html receiptCode}

<style>
	.controls input#prices {
		flex: 3;
		min-width: 200px;
	}

	.controls input#total {
		width: 90px;
	}

	.prices {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}

	.prices span {
		min-width: 40px;
		padding: 4px 8px;
		text-align: center;
		font-size: 12px;
		border: 1px solid var(--border);
		border-radius: 3px;
		color: var(--muted);
	}

	.prices .picked {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
