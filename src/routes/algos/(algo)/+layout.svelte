<script lang="ts">
	// Frame around every technique page: the title, summary and the "seen in"
	// list come from `algos.ts`, so a page's +page.svelte holds the explanation
	// and its demo.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import 'katex/dist/katex.min.css';
	import { ALGOS, puzzleUrl, solutionUrl } from '#lib/algos.ts';

	let { children }: { children: Snippet } = $props();

	// '/algos/(algo)/buckets' => 'buckets'
	const slug = $derived(page.route.id?.split('/').at(-1));
	const algo = $derived(ALGOS.find((a) => a.slug === slug));
</script>

<svelte:head>
	{#if algo}
		<title>{algo.title} — ellewsen.no</title>
		<meta name="description" content={algo.summary} />
	{/if}
</svelte:head>

<section class="algo">
	<div class="section-label">// algos / {slug}</div>
	{#if algo}
		<h1>{algo.title}</h1>
		<p class="summary">{algo.summary}</p>
	{/if}

	<article>
		{@render children()}
	</article>

	{#if algo?.seenIn.length}
		<h2>Seen in</h2>
		<p>Advent of Code puzzles where this came up, with the solution I wrote at the time:</p>
		<ul class="seen-in">
			{#each algo.seenIn as puzzle (puzzle.file)}
				<li>
					<a href={puzzleUrl(puzzle)}>{puzzle.year} day {puzzle.day}</a>
					<span class="sep">·</span>
					<a href={solutionUrl(puzzle)}>my solution</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.algo {
		padding: 56px 0;
	}

	h1 {
		font-size: 30px;
		line-height: 1.2;
		margin-bottom: 10px;
	}

	.summary {
		color: var(--muted);
		max-width: 640px;
		margin-bottom: 8px;
	}

	.algo :global(h2) {
		font-size: 18px;
		margin: 36px 0 12px;
	}

	.algo :global(p),
	.algo :global(li) {
		max-width: 680px;
	}

	.algo :global(article ul),
	.algo :global(article ol) {
		margin: 0 0 1rem 22px;
	}

	.algo :global(code) {
		color: var(--bright);
		font-size: 13px;
	}

	/* Highlighted source from `?highlight` imports. */
	.algo :global(pre.shiki) {
		background: var(--bg2) !important;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 16px 18px;
		margin-bottom: 1rem;
		overflow-x: auto;
		font-size: 12.5px;
		line-height: 1.6;
		tab-size: 2;
	}

	.algo :global(pre.shiki code) {
		font-family: var(--mono);
		font-size: inherit;
	}

	.algo :global(.katex) {
		font-size: 1.1em;
	}

	/*
	 * Shared by the pages' demos. :where() keeps these at the weight of one
	 * class, so a page's own scoped rules win.
	 */
	:global(:where(.algo .demo)) {
		margin: 20px 0 8px;
	}

	:global(:where(.algo .demo) .controls) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 14px;
		margin-bottom: 16px;
		font-size: 13px;
	}

	:global(:where(.algo .demo) .note) {
		color: var(--muted);
		font-size: 12px;
		margin: 10px 0 0;
	}

	:global(:where(.algo .demo) .error) {
		color: var(--accent3);
		margin: 0;
	}

	:global(:where(.algo .demo) strong) {
		color: var(--bright);
	}

	.seen-in {
		list-style: none;
	}

	.seen-in .sep {
		color: var(--muted);
		margin: 0 6px;
	}
</style>
