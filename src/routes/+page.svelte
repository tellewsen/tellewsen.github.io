<script lang="ts">
	import Terminal from '#lib/terminal/Terminal.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>Andreas Ellewsen</title>
</svelte:head>

<!-- Hero -->
<section class="hero">
	<h1 class="fade-in">Andreas<br /><span class="highlight">Ellewsen</span></h1>
	<p class="hero-sub fade-in">
		<span class="tag">software_developer</span>
		<span class="sep"> · </span>
		<span>backend systems, modern frontends, occasionally gazing at stars</span>
	</p>
	<div class="hero-cta fade-in">
		<a href="/posts" class="btn btn-primary">→ read posts</a>
		<a href="/algos" class="btn btn-secondary">λ algorithms</a>
		<a href="/utils" class="btn btn-secondary">⚙ utilities</a>
	</div>
</section>

<Terminal posts={data.posts} />

<!-- About -->
<section class="about">
	<div class="section-label">// about</div>
	<div class="about-grid">
		<div class="card">
			<div class="card-label">the astronomy thing</div>
			<div class="card-val">
				Studying physics and astronomy means spending a lot of time turning messy data into
				something useful. That carries over — I tend to approach software problems the same way.
			</div>
		</div>
		<div class="card">
			<div class="card-label">what I enjoy</div>
			<div class="card-val">
				Clean APIs, systems that do one thing well, and frontend work that doesn't feel like a
				compromise. Backend by preference, full-stack by necessity.
			</div>
		</div>
		<div class="card">
			<div class="card-label">outside work</div>
			<div class="card-val">
				Video games, personal projects, and the occasional trip down an astronomy rabbit hole just
				to remember where I came from.
			</div>
		</div>
		<div class="card">
			<div class="card-label">this site</div>
			<div class="card-val">
				Fast to load, minimal by design. Utilities I reach for occasionally, experiments in frontend
				development, and the rare post.
			</div>
		</div>
	</div>
</section>

<!-- Stack -->
<section class="stack">
	<div class="section-label">// stack</div>
	<div class="stack-list">
		<span class="chip featured">Python</span>
		<span class="chip featured">React</span>
		<span class="chip featured">Svelte</span>
		<span class="chip">REST APIs</span>
		<span class="chip">PostgreSQL</span>
		<span class="chip">GitHub Actions</span>
		<span class="chip">Docker</span>
		<span class="chip">TypeScript</span>
		<span class="chip">Linux</span>
		<span class="chip">data analysis</span>
		<span class="chip">scientific computing</span>
	</div>
</section>

<style>
	/* Hero */
	.hero {
		padding: 72px 0 56px;
		border-bottom: 1px solid var(--border);
	}

	.hero h1 {
		font-family: var(--sans);
		font-size: clamp(36px, 7vw, 64px);
		font-weight: 800;
		line-height: 1.05;
		color: var(--bright);
		letter-spacing: -0.02em;
		margin-bottom: 10px;
	}

	.highlight {
		color: transparent;
		-webkit-text-stroke: 1.5px var(--accent);
	}

	.hero-sub {
		font-family: var(--mono);
		font-size: 13px;
		color: var(--muted);
		margin-top: 16px;
		max-width: 480px;
		line-height: 1.6;
		margin-bottom: 0;
	}

	.tag {
		color: var(--accent2);
	}
	.sep {
		color: var(--dim);
	}

	.hero-cta {
		margin-top: 36px;
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	/* About */
	.about {
		padding: 56px 0;
		border-bottom: 1px solid var(--border);
	}

	.about-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}

	@media (max-width: 600px) {
		.about-grid {
			grid-template-columns: 1fr;
		}
	}

	.card-label {
		font-size: 10px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
		margin-bottom: 8px;
	}

	.card-val {
		font-size: 13px;
		color: var(--bright);
		line-height: 1.5;
	}

	/* Stack */
	.stack {
		padding: 56px 0;
	}

	.stack-list {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
