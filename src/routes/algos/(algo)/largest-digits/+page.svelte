<script lang="ts">
	import code from '#lib/algos/largestdigits.ts?highlight';
	import { keptPositions, largest } from '#lib/algos/largestdigits.ts';

	let digits = $state('4718293650');
	let wanted = $state(4);

	const valid = $derived(/^\d{1,40}$/.test(digits));
	// Removing digits from the box must not leave the slider past its end.
	const keep = $derived(Math.min(wanted, digits.length));
	const kept = $derived(valid ? new Set(keptPositions(digits, keep)) : new Set<number>());
</script>

<h2>The problem</h2>
<p>
	A ticket has a long number printed on it. You may cross out digits, but not reorder them, and must
	leave exactly four. What is the largest four-digit number you can leave? From 4718293650 the
	answer is 9650.
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Try every way of choosing which four digits to keep. From ten digits that is 210 ways. From a
	hundred digits, keeping twelve, it is about 10<sup>15</sup>.
</p>
<p>
	The other obvious way is to keep the four largest digits. That gives 7896 here, which is worse:
	the 9 comes late, and everything kept before it is stuck in front of it.
</p>

<h2>The idea</h2>
<p>
	A number is decided by its first digit before anything else. So a bigger digit further left always
	wins, whatever follows. That gives a rule for reading the digits once, left to right, keeping a
	list:
</p>
<ul>
	<li>
		When a digit arrives that is bigger than the last one on the list, the last one should never
		have been kept. Remove it, and look again at the new last one.
	</li>
	<li>Then add the new digit to the list.</li>
</ul>
<p>
	The only limit is the number of digits you can afford to lose, which is the length minus the
	number to keep. Once those are used up, everything else has to stay. If the digits run out with
	removals still to spare, the list is too long and in descending order, so the spare ones come off
	the end.
</p>

<div class="card demo">
	<div class="controls">
		<label for="digits">Digits</label>
		<input id="digits" inputmode="numeric" bind:value={digits} spellcheck="false" />
		<label for="keep">keep <strong>{keep}</strong></label>
		<input id="keep" type="range" min="1" max={Math.max(1, digits.length)} bind:value={wanted} />
	</div>

	{#if valid}
		<div class="digits" aria-hidden="true">
			{#each digits as digit, i (i)}
				<span class:kept={kept.has(i)}>{digit}</span>
			{/each}
		</div>
		<p class="note">
			Largest: <strong data-testid="largest">{largest(digits, keep)}</strong>
		</p>
	{:else}
		<p class="error" role="alert">Enter between 1 and 40 digits.</p>
	{/if}
</div>

<h2>Why one pass is enough</h2>
<p>
	Each digit is added to the list once and removed at most once, so the work grows with the length
	of the number and not with the number of ways to choose.
</p>
<p>
	The list this builds is a stack that is always in descending order while there are removals left,
	which is why it is called a monotonic stack. The same shape solves other "what is the next bigger
	thing" questions: for each day, how long until a warmer one; for each building, which one blocks
	its view.
</p>
<p>
	This is a greedy method: it makes the choice that looks best right now and never reconsiders.
	Greedy methods are fast and often wrong, as keeping the four largest digits was. This one is safe
	because of the argument above, that no later digit can ever make up for a smaller digit in an
	earlier place. Without an argument like that, check a greedy answer against trying everything on
	small cases.
</p>

<h2>The code</h2>
{@html code}

<style>
	.controls input:not([type='range']) {
		flex: 2;
		min-width: 160px;
	}

	.controls input[type='range'] {
		flex: 1;
		min-width: 100px;
		padding: 0;
		border: none;
		accent-color: var(--accent);
	}

	.digits {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}

	.digits span {
		width: 26px;
		padding: 4px 0;
		text-align: center;
		border: 1px solid var(--border);
		border-radius: 3px;
		color: var(--muted);
	}

	.digits .kept {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
