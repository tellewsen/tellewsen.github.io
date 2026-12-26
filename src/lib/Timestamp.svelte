<script lang="ts">
	import { onMount } from 'svelte';

	type Style = 'full' | 'long' | 'medium' | 'short';

	interface Props {
		iso: string;
		dateStyle?: Style;
		timeStyle?: Style;
	}

	let { iso, dateStyle = 'full', timeStyle = 'short' }: Props = $props();

	// The prerendered page can't know the reader's locale or time zone, so it
	// ships the ISO string and the browser swaps in the local form.
	let local = $state('');

	onMount(() => {
		local = new Date(iso).toLocaleString(undefined, { dateStyle, timeStyle });
	});
</script>

<time datetime={iso}>{local || iso}</time>
