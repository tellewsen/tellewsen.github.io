<script lang="ts">
	import FnrGenerator from '#lib/FnrGenerator.svelte';
	import UtilPage from '#lib/UtilPage.svelte';
</script>

<UtilPage name="fnr" title="Fødselsnummer generator">
	<h1>Generator for norwegian national identification numbers</h1>
	<div>
		Rules from <a
			target="_blank"
			rel="noreferrer"
			href="https://no.wikipedia.org/wiki/F%C3%B8dselsnummer">wikipedia</a
		>
	</div>
	<FnrGenerator />
</UtilPage>
