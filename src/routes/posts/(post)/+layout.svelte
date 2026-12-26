<script lang="ts">
	// Frame around every post: the title and date come from the post's own
	// `load`, so a post's +page.svelte holds nothing but its text.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Timestamp from '#lib/Timestamp.svelte';

	let { children }: { children: Snippet } = $props();

	const metadata = $derived(page.data.metadata);
</script>

<svelte:head>
	{#if metadata}
		<title>{metadata.title} — ellewsen.no</title>
	{/if}
</svelte:head>

<article>
	{#if metadata}
		<h1>{metadata.title}</h1>
		<small><Timestamp iso={metadata.date} /></small>
		<hr />
	{/if}
	{@render children()}
</article>
