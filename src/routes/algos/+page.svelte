<script lang="ts">
	import { ALGOS, TAGS, type Tag } from '#lib/algos.ts';

	/** The tags some page has, in their fixed order. */
	const USED = TAGS.filter((tag) => ALGOS.some((algo) => algo.tags.includes(tag)));

	let tag = $state<Tag | null>(null);

	const shown = $derived(tag ? ALGOS.filter((algo) => algo.tags.includes(tag!)) : ALGOS);

	// Pages elsewhere on the site that explain how something works.
	const LONGER = [
		{ href: '/utils/sun', text: "the sun's path, derived from the orbit" },
		{ href: '/utils/cube', text: "solving a Rubik's cube in two phases" },
		{ href: '/utils/tenk', text: 'optimal play in a dice game' },
		{ href: '/utils/fractran', text: 'computing with fractions' }
	];
</script>

<svelte:head>
	<title>Algorithms — ellewsen.no</title>
</svelte:head>

<section class="algos">
	<div class="section-label">// algos</div>
	<p class="intro">
		Ways of solving a kind of problem that I have found useful more than once. Each page explains
		one idea with a small example you can play with, and the code for it.
	</p>

	<div class="tags" role="group" aria-label="Filter by subject">
		<button type="button" aria-pressed={tag === null} onclick={() => (tag = null)}>all</button>
		{#each USED as name (name)}
			<button
				type="button"
				aria-pressed={tag === name}
				onclick={() => (tag = tag === name ? null : name)}>{name}</button
			>
		{/each}
	</div>

	{#each shown as algo (algo.slug)}
		<a href={`/algos/${algo.slug}`} class="card algo-card">
			<div class="algo-tags">{algo.tags.join(' · ')}</div>
			<div class="algo-title">{algo.title}</div>
			<div class="algo-summary">{algo.summary}</div>
		</a>
	{/each}

	<p class="longer">
		Longer write-ups, with a tool attached:
		{#each LONGER as { href, text }, i (href)}
			<a {href}>{text}</a>{i < LONGER.length - 1 ? ', ' : '.'}
		{/each}
	</p>
</section>

<style>
	.algos {
		padding: 56px 0;
	}

	.intro {
		color: var(--muted);
		font-size: 13px;
		max-width: 640px;
		margin-bottom: 24px;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 20px;
	}

	.tags button {
		font-size: 11px;
		padding: 4px 10px;
		color: var(--muted);
	}

	.tags button[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--accent);
		background: rgba(57, 211, 83, 0.06);
	}

	.algo-card {
		display: block;
		text-decoration: none;
		margin-bottom: 12px;
	}

	.algo-card:hover {
		border-color: var(--accent);
	}

	.algo-tags {
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.04em;
		margin-bottom: 6px;
	}

	.algo-title {
		font-family: var(--sans);
		font-size: 16px;
		font-weight: 600;
		color: var(--bright);
		transition: color 0.15s;
	}

	.algo-card:hover .algo-title {
		color: var(--accent);
	}

	.algo-summary {
		font-size: 12px;
		color: var(--muted);
		margin-top: 6px;
		line-height: 1.5;
	}

	.longer {
		color: var(--muted);
		font-size: 13px;
		margin-top: 28px;
	}
</style>
