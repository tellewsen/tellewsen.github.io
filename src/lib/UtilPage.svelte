<script lang="ts">
	// Shell shared by every page under /utils: tab title, section label and
	// the spacing rules in app.css (`.util-page`).
	import type { Snippet } from 'svelte';

	interface Props {
		/** Route name, as listed in `utils.ts`. */
		name: string;
		/** Tab title, without the site suffix. */
		title: string;
		children: Snippet;
	}

	let { name, title, children }: Props = $props();
</script>

<svelte:head>
	<title>{title} — ellewsen.no</title>
</svelte:head>

<section class="util-page">
	<div class="section-label">// utils / {name}</div>
	{@render children()}
</section>
