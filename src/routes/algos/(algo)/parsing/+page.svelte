<script lang="ts">
	import code from '#lib/algos/parser.ts?highlight';
	import { evaluate, FUNCTIONS, parse, ParseError, type Expression } from '#lib/algos/parser.ts';

	let input = $state('sum(1, max(2, 3), product(4, min(5, 6)))');

	const result = $derived.by((): { tree?: Expression; error?: ParseError } => {
		try {
			return { tree: parse(input) };
		} catch (e) {
			if (e instanceof ParseError) return { error: e };
			throw e;
		}
	});
</script>

{#snippet node(expression: Expression)}
	{#if expression.kind === 'number'}
		<li><span class="value">{expression.value}</span></li>
	{:else}
		<li>
			<span class="name">{expression.name}</span>
			<span class="value">= {evaluate(expression)}</span>
			<ul>
				{#each expression.args as arg, i (i)}
					{@render node(arg)}
				{/each}
			</ul>
		</li>
	{/if}
{/snippet}

<h2>The problem</h2>
<p>
	Work out the value of a piece of text such as <code>sum(1, max(2, 3), product(4, 5))</code>. The
	functions can be nested to any depth.
</p>

<h2>The obvious way, and why it fails</h2>
<p>
	Splitting on commas does not work, because the commas belong to different levels: the first comma
	above separates arguments of <code>sum</code>, the third separates arguments of
	<code>max</code>. Finding the matching bracket for each opening one, cutting out the inside and
	starting again on that does work, but it reads the text over and over, and the bookkeeping gets
	worse with every new kind of thing the text may contain.
</p>

<h2>The idea</h2>
<p>First say what the text is allowed to look like. Here, two rules cover it:</p>
<ul>
	<li>an <em>expression</em> is a number, or a name followed by arguments in brackets;</li>
	<li>the <em>arguments</em> are one expression, or several with commas between.</li>
</ul>
<p>
	Then write one function per rule. They share a cursor, a position in the text that only ever moves
	forward. Each function reads its piece of text starting at the cursor, leaves the cursor just
	after it, and returns what it read. Where a rule mentions another rule, its function calls the
	other function.
</p>
<p>
	The rules refer to each other in a circle: an expression contains arguments, which are
	expressions. So do the functions, and that is all the handling nesting needs. When the function
	for the inner <code>max(2, 3)</code> returns, the one reading <code>sum</code>'s arguments carries
	on exactly where it was, because the program's own call stack remembered it.
</p>

<div class="card demo">
	<div class="controls">
		<label for="expression">Expression</label>
		<input id="expression" bind:value={input} spellcheck="false" autocomplete="off" />
	</div>

	{#if result.error}
		<pre class="error" role="alert">{input || ' '}
{' '.repeat(result.error.position)}^ {result.error.message}</pre>
	{:else if result.tree}
		<p class="answer">Value: <strong data-testid="value">{evaluate(result.tree)}</strong></p>
		<ul class="tree">
			{@render node(result.tree)}
		</ul>
	{/if}
	<p class="note">Functions: {Object.keys(FUNCTIONS).join(', ')}.</p>
</div>

<h2>Things worth noticing</h2>
<ul>
	<li>
		<strong>One look ahead decides.</strong> At the start of an expression, a digit means a number and
		a letter means a function. The parser never has to back up and try something else.
	</li>
	<li>
		<strong>Errors come with a position.</strong> When a function does not find what its rule needs, the
		cursor is exactly at the trouble. Break the text in the box above to see it.
	</li>
	<li>
		<strong>Build a tree, then use it.</strong> The parser could add and multiply as it goes. Returning
		a tree instead keeps reading and calculating apart, and the same tree can then be evaluated, printed,
		simplified or checked.
	</li>
</ul>

<h2>The same shape elsewhere</h2>
<p>
	Binary formats nest in the same way: a packet has a header saying what kind it is, and some kinds
	contain more packets. The function for a packet reads the header at the cursor and then calls
	itself for the packets inside, either a stated number of times, or until the cursor reaches a
	stated position. The file formats for images, archives and network messages are mostly read like
	this.
</p>
<p>
	Arithmetic with <code>+</code> and <code>×</code> needs one rule for each level of precedence: a sum
	is products with plus signs between, a product is factors with times signs between, a factor is a number
	or a sum in brackets. Three rules, three functions, and multiplication binds tighter than addition without
	any special handling.
</p>

<h2>The code</h2>
{@html code}

<style>
	.controls input {
		flex: 1;
		min-width: 220px;
	}

	pre.error {
		font-family: var(--mono);
		font-size: 13px;
		overflow-x: auto;
	}

	.answer {
		margin-bottom: 10px;
	}

	.tree,
	.tree ul {
		list-style: none;
		margin: 0;
		font-size: 13px;
	}

	.tree ul {
		margin-left: 8px;
		padding-left: 16px;
		border-left: 1px solid var(--border);
	}

	.name {
		color: var(--accent2);
	}

	.value {
		color: var(--muted);
	}

	li > .value:first-child {
		color: var(--bright);
	}
</style>
