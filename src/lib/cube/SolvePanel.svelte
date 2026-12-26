<script lang="ts">
	// The card under a puzzle model: what's wrong with the entered position,
	// or the Solve button, or the solution to step through.
	import type { Snippet } from 'svelte';
	import type { Problem } from './problems';
	import SolutionSteps from './SolutionSteps.svelte';
	import type { SolveSession } from './solveSession.svelte';

	interface Props {
		session: SolveSession;
		/** Reasons the position can't be solved; empty when it can. */
		problems: Problem[];
		/** Index of the problem under the pointer or keyboard focus. */
		focused?: number | null;
		/** Plain-words explanation of a move. */
		describe: (move: number) => string;
		/** Label of the button that leaves the solution. */
		editLabel: string;
		onsolve: () => void;
		/** Shown under the list of problems. */
		children?: Snippet;
	}

	let {
		session,
		problems,
		focused = $bindable(null),
		describe,
		editLabel,
		onsolve,
		children
	}: Props = $props();
</script>

<div class="card solve-card">
	{#if session.solution}
		<SolutionSteps moves={session.solution.moves} bind:step={session.step} {describe} />
		<button type="button" class="btn btn-secondary" onclick={() => session.clear()}
			>{editLabel}</button
		>
	{:else if problems.length}
		<ul class="problems">
			{#each problems as problem, i}
				<li>
					{#if problem.marks.length}
						<button
							type="button"
							class="problem-link"
							onmouseenter={() => (focused = i)}
							onmouseleave={() => (focused = null)}
							onfocus={() => (focused = i)}
							onblur={() => (focused = null)}>{problem.message}</button
						>
					{:else}
						{problem.message}
					{/if}
				</li>
			{/each}
		</ul>
		{@render children?.()}
	{:else}
		<button
			type="button"
			class="btn btn-primary"
			disabled={!session.ready || session.solving}
			onclick={onsolve}
			>{session.solving ? 'Solving…' : session.ready ? 'Solve' : 'Loading solver…'}</button
		>
	{/if}
</div>

<style>
	.btn:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.problems {
		margin: 0;
		padding-left: 18px;
		font-size: 13px;
		color: var(--accent3);
	}
	.problem-link {
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: help;
		text-decoration: underline dotted;
	}
	.solve-card > .btn-secondary {
		margin-top: 10px;
	}
</style>
