<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import type { Post } from '#lib/posts.ts';
	import { complete, execute } from './commands.ts';
	import { muted, type Output } from './output.ts';
	import { PROFILE, PROFILE_FILE } from './profile.ts';

	let { posts }: { posts: Post[] } = $props();

	type Entry = Output & { id: number; input: string };

	let nextId = 1;
	let entries = $state.raw<Entry[]>([{ id: 0, input: `cat ${PROFILE_FILE}`, lines: PROFILE }]);
	let input = $state('');
	let copiedId = $state<number | null>(null);
	let running = $state(false);

	let recall: string[] = [];
	let recallIndex = 0;

	let body: HTMLDivElement;
	let inputEl: HTMLInputElement;

	async function print(command: string, output: Output) {
		entries = output.clear ? [] : [...entries, { ...output, id: nextId++, input: command }];
		await tick();
		body.scrollTop = body.scrollHeight;
	}

	async function run(command: string) {
		if (running) return;
		running = true;
		input = '';
		if (command.trim() && recall.at(-1) !== command) recall.push(command);
		recallIndex = recall.length;
		const output = await execute(command, posts);
		await print(command, output);
		running = false;
		if (output.navigate) await goto(output.navigate);
	}

	function runFromClick(command: string) {
		run(command);
		inputEl.focus({ preventScroll: true });
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			run(input);
		} else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			event.preventDefault();
			const step = event.key === 'ArrowUp' ? -1 : 1;
			recallIndex = Math.max(0, Math.min(recall.length, recallIndex + step));
			input = recall[recallIndex] ?? '';
		} else if (event.key === 'Tab' && !event.shiftKey && input.trim()) {
			// With nothing to complete, Tab keeps moving focus so keyboard users aren't trapped.
			const result = complete(input, posts);
			if (result.input === input && !result.options.length) return;
			event.preventDefault();
			if (result.input === input) {
				print(input, { lines: [muted(result.options.join('  '))] });
			}
			input = result.input;
		} else if (event.key === 'l' && event.ctrlKey) {
			event.preventDefault();
			entries = [];
		}
	}

	function focusInput(event: MouseEvent) {
		if ((event.target as Element).closest('a, button')) return;
		if (window.getSelection()?.isCollapsed) inputEl.focus({ preventScroll: true });
	}

	async function copy(entry: Entry) {
		try {
			await navigator.clipboard.writeText(entry.copy ?? '');
			copiedId = entry.id;
		} catch {
			copiedId = null;
		}
	}
</script>

<div class="terminal fade-in">
	<div class="terminal-bar">
		<div class="terminal-dot dot-red"></div>
		<div class="terminal-dot dot-yellow"></div>
		<div class="terminal-dot dot-green"></div>
		<span class="terminal-title">guest@ellewsen.no</span>
	</div>
	<!-- Clicking anywhere focuses the prompt; keyboard users reach the input directly. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="terminal-body" bind:this={body} onclick={focusInput}>
		<div role="log" aria-label="Terminal output">
			{#each entries as entry (entry.id)}
				<div class="entry">
					<div class="t-line"><span class="t-prompt">$</span>{entry.input}</div>
					{#if entry.art}
						<div class="t-art" role="img" aria-label={entry.art.alt}>
							<pre class:moving={entry.art.moving}>{entry.art.text}</pre>
						</div>
					{/if}
					{#each entry.lines as line}
						<div class="t-out">
							{#each line as { text, kind, href, run: command }}{#if href}<a
										{href}
										target={href.startsWith('http') ? '_blank' : undefined}>{text}</a
									>{:else if command}<button type="button" onclick={() => runFromClick(command)}
										>{text}</button
									>{:else}<span class={kind && `t-${kind}`}>{text}</span>{/if}{/each}
						</div>
					{/each}
					{#if entry.image}
						<img class="t-image" src={entry.image.src} alt={entry.image.alt} />
					{/if}
					{#if entry.copy}
						<button type="button" onclick={() => copy(entry)}
							>{copiedId === entry.id ? '[copied]' : '[copy]'}</button
						>
					{/if}
				</div>
			{/each}
		</div>
		<div class="t-input">
			<span class="t-prompt">$</span>
			<input
				bind:this={inputEl}
				bind:value={input}
				{onkeydown}
				aria-label="Terminal command"
				placeholder="type help"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				enterkeyhint="go"
			/>
		</div>
	</div>
	<div class="terminal-hints">
		try
		{#each ['help', 'ls posts', 'uuid', 'sun'] as hint}
			<button type="button" onclick={() => runFromClick(hint)}>{hint}</button>
		{/each}
	</div>
</div>

<style>
	.terminal {
		margin: 56px 0;
		background: var(--bg2);
		border: 1px solid var(--border);
		border-radius: 8px;
		overflow: hidden;
	}

	.terminal:focus-within {
		border-color: var(--dim);
	}

	.terminal-bar {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 10px 16px;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.terminal-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}

	.dot-red {
		background: #f78166;
	}
	.dot-yellow {
		background: #e3b341;
	}
	.dot-green {
		background: var(--accent);
	}

	.terminal-title {
		margin-left: 6px;
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.04em;
	}

	.terminal-body {
		padding: 24px 28px;
		font-size: 13px;
		line-height: 1.9;
		max-height: 520px;
		overflow-y: auto;
		cursor: text;
		color-scheme: dark;
	}

	.entry {
		margin-bottom: 10px;
	}

	.t-line,
	.t-out {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.t-line {
		color: var(--bright);
	}
	.t-prompt {
		color: var(--accent);
		user-select: none;
		margin-right: 1ch;
	}
	.t-key {
		color: var(--accent2);
	}
	.t-string,
	.t-error {
		color: var(--accent3);
	}
	.t-muted,
	.t-desc {
		color: var(--muted);
	}

	.t-image {
		display: block;
		width: 200px;
		margin: 8px 0;
	}

	.t-art {
		overflow-x: auto;
		margin: 4px 0;
	}

	.t-art pre {
		/* JetBrains Mono would merge pairs such as |= and ||. */
		font-variant-ligatures: none;
		font-family: inherit;
		line-height: 1.25;
		width: max-content;
	}

	@media (prefers-reduced-motion: no-preference) {
		.t-art:has(.moving) {
			overflow: hidden;
		}
		.moving {
			position: relative;
			animation: drive 5s linear forwards;
		}
	}

	@keyframes drive {
		from {
			left: 100%;
			transform: none;
		}
		to {
			left: 0;
			transform: translateX(-100%);
		}
	}

	.terminal button {
		background: none;
		border: none;
		border-radius: 0;
		padding: 0;
		font-size: inherit;
		letter-spacing: inherit;
		line-height: inherit;
		color: var(--accent2);
	}

	.terminal button:hover {
		text-decoration: underline;
	}

	.t-input {
		display: flex;
		align-items: center;
	}

	.t-input input {
		flex: 1;
		min-width: 0;
		background: none;
		border: none;
		border-radius: 0;
		padding: 0;
		color: var(--bright);
		caret-color: var(--accent);
		line-height: inherit;
	}

	.t-input input::placeholder {
		color: var(--muted);
	}

	.terminal-hints {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		padding: 8px 28px;
		border-top: 1px solid var(--border);
		font-size: 11px;
		color: var(--muted);
	}

	@media (max-width: 600px) {
		.terminal-body {
			padding: 16px;
		}
		.terminal-hints {
			padding: 8px 16px;
		}
		/* Too narrow for two columns: descriptions go on their own line. */
		.t-desc {
			display: block;
			padding-left: 2ch;
		}
		/* Below 16px iOS zooms the page when the input gets focus. */
		.t-input input {
			font-size: 16px;
		}
	}
</style>
