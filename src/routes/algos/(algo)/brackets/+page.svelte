<script lang="ts">
	import code from '#lib/algos/brackets.ts?highlight';
	import { check } from '#lib/algos/brackets.ts';

	let input = $state('total(prices[0], {tax: (rate + 1)');

	const result = $derived(check(input));
</script>

<h2>The problem</h2>
<p>
	A line of text uses three kinds of brackets: <code>( )</code>, <code>[ ]</code> and
	<code>{'{ }'}</code>. Is every bracket closed by the right kind, in the right order? If not, where
	is the first mistake? And if the line simply stops too early, what would finish it?
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Count the brackets: as many <code>(</code> as <code>)</code>, and so on. That accepts
	<code>([)]</code>, where the counts are right and the order is wrong, and
	<code>)(</code>, where a bracket closes before anything is open.
</p>
<p>
	Another way is to delete matching neighbours, <code>()</code>, <code>[]</code> and
	<code>{'{}'}</code>, over and over until nothing more can be deleted. It gives the right verdict,
	but it rereads the text once for every level of nesting, and by the time it finds a problem it has
	thrown away the position.
</p>

<h2>The idea</h2>
<p>
	The rule that makes brackets nest is that the one opened most recently must be the first one
	closed. So the only thing to remember is which brackets are open, in the order they were opened.
	Read the text once, left to right, with a pile:
</p>
<ul>
	<li>an opening bracket goes on top of the pile;</li>
	<li>
		a closing bracket must match the bracket on top of the pile, which then comes off. If it does
		not match, or the pile is empty, this is the first mistake.
	</li>
</ul>
<p>
	At the end, an empty pile means everything was closed. Anything left on it was opened and never
	closed, and reading the pile from the top down says what is missing, in the order it has to be
	written.
</p>
<p>
	A pile where things go on and come off at the same end is a <em>stack</em>, and "the most recent
	one first" is exactly what a stack is for.
</p>

<div class="card demo">
	<div class="controls">
		<label for="text">Text</label>
		<input id="text" bind:value={input} spellcheck="false" autocomplete="off" />
	</div>

	{#if result.ok}
		<p class="verdict good" data-testid="verdict">
			{#if result.missing}
				Unfinished. To close what is open, add <strong>{result.missing}</strong>
			{:else}
				Every bracket is closed.
			{/if}
		</p>
	{:else}
		<pre class="error" role="alert">{input}
{' '.repeat(result.position)}^ {result.expected
				? `expected ${result.expected}, found ${result.found}`
				: `${result.found} closes nothing`}</pre>
	{/if}
</div>

<h2>The same pile elsewhere</h2>
<ul>
	<li>
		<strong>Tags and blocks.</strong> Opening and closing tags in a document, <code>begin</code> and
		<code>end</code> in a program, quotes inside quotes: put the name on the pile when it opens, and check
		it when it closes.
	</li>
	<li>
		<strong>Undo.</strong> The most recent change is the first to be undone.
	</li>
	<li>
		<strong>Function calls.</strong> A program keeps the calls in progress on a stack, which is why
		a function that calls itself can stand in for one: a
		<a href="/algos/parsing">recursive descent parser</a> checks nesting with the program's own stack
		instead of a pile of its own.
	</li>
</ul>
<p>
	The difference between the two matters when nesting is deep. The program's stack is small and
	fixed, and a hundred thousand open brackets will overflow it. A pile you keep yourself is an
	ordinary list and can grow as long as there is memory.
</p>

<h2>The code</h2>
{@html code}

<style>
	.controls input {
		flex: 1;
		min-width: 220px;
	}

	.verdict {
		margin: 0;
		font-size: 13px;
	}

	.verdict strong {
		color: var(--accent);
		letter-spacing: 0.15em;
	}

	pre.error {
		font-family: var(--mono);
		font-size: 13px;
		overflow-x: auto;
	}
</style>
