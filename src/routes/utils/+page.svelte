<script lang="ts">
	import { UTILS } from '#lib/utils.ts';
</script>

<svelte:head>
	<title>Utilities — ellewsen.no</title>
</svelte:head>

<section class="utils">
	<div class="section-label">// utils</div>
	<div class="utils-grid">
		{#each UTILS as util}
			<a href={`/utils/${util.name}`} class="card util-card">
				<div class="util-name">{util.name}</div>
				<div class="util-desc">{util.desc}</div>
			</a>
		{/each}
	</div>
</section>

<style>
	.utils {
		padding: 56px 0;
	}

	.utils-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 12px;
	}

	.util-card {
		display: block;
		text-decoration: none;
	}

	.util-card:hover {
		border-color: var(--accent);
	}

	.util-name {
		font-family: var(--mono);
		font-size: 13px;
		font-weight: 600;
		color: var(--accent);
		margin-bottom: 6px;
		letter-spacing: 0.04em;
	}

	.util-card:hover .util-name {
		text-shadow: 0 0 8px rgba(57, 211, 83, 0.4);
	}

	.util-desc {
		font-size: 12px;
		color: var(--muted);
		line-height: 1.4;
	}
</style>
