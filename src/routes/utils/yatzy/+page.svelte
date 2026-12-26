<script lang="ts">
	import Die from '#lib/dice/Die.svelte';
	import MoveOption from '#lib/dice/MoveOption.svelte';
	import { nextFace } from '#lib/dice/dice.ts';
	import { latestOnly } from '#lib/latestOnly.ts';
	import UtilPage from '#lib/UtilPage.svelte';
	import {
		initialMatchState,
		activeGameState,
		withActiveGameState,
		afterScore,
		type MatchState
	} from '#lib/yatzy/match.ts';
	import {
		setDice,
		advanceReroll,
		applyHold,
		rollRemaining,
		scoreCategory,
		setCategoryScore,
		allDiceValid,
		isGameComplete,
		totalScore,
		bonusEarned,
		CATEGORY_NAMES,
		NUM_CATEGORIES,
		UPPER_CATEGORY_COUNT,
		type GameState
	} from '#lib/yatzy/state.ts';
	import { isValidScore } from '#lib/yatzy/scoreValidation.ts';
	import { getRecommendation } from '#lib/yatzy/wasmEngine.ts';
	import type { QueryResult } from '#lib/yatzy/parseResult.ts';

	const UPPER_CATEGORIES = Array.from({ length: UPPER_CATEGORY_COUNT }, (_, i) => i);
	const LOWER_CATEGORIES = Array.from(
		{ length: NUM_CATEGORIES - UPPER_CATEGORY_COUNT },
		(_, i) => i + UPPER_CATEGORY_COUNT
	);

	let match = $state.raw<MatchState>(initialMatchState('solo'));
	/** The solver's advice for the dice as entered; null until all five are in. */
	let recommendation = $state.raw<QueryResult | null>(null);
	let errorMessage = $state<string | null>(null);
	let computing = $state(false);
	/** The scorecard row being typed into. */
	let editing = $state<{ category: number; value: string; error: string | null } | null>(null);

	const active = $derived(activeGameState(match));
	const complete = $derived(isGameComplete(active));

	// The engine answers one query at a time, and the dice can change while it works.
	const recommend = latestOnly(
		async () => {
			const state = activeGameState(match);
			return allDiceValid(state.dice) ? getRecommendation(state, state.dice) : null;
		},
		{
			busy: (busy) => (computing = busy),
			done: (result) => {
				recommendation = result;
				if (result) errorMessage = null;
			},
			failed: (error) => {
				recommendation = null;
				errorMessage = error instanceof Error ? error.message : String(error);
			}
		}
	);

	/** Every change to the game goes through here, so the advice can never be for an older state. */
	function setMatch(next: MatchState) {
		match = next;
		recommendation = null;
		void recommend();
	}

	function updateGame(change: (state: GameState) => GameState) {
		setMatch(withActiveGameState(match, change(active)));
	}

	function setDie(index: number, value: number | null) {
		updateGame((state) => setDice(state, state.dice.with(index, value)));
	}

	function handleScoreCategory(category: number, resultingScore: number) {
		setMatch(
			afterScore(withActiveGameState(match, scoreCategory(active, category, resultingScore)))
		);
	}

	function newGame() {
		setMatch(initialMatchState('solo'));
		errorMessage = null;
	}

	function startEditing(category: number) {
		const current = active.categoryScores[category];
		editing = { category, value: current === null ? '' : String(current), error: null };
	}

	function commitEditing() {
		if (!editing) return;
		const { category } = editing;
		const text = editing.value.trim();
		const score = text === '' ? null : Number(text);
		if (score !== null && !isValidScore(category, score)) {
			editing.error = `Not a valid score for ${CATEGORY_NAMES[category]}`;
			return;
		}
		editing = null;
		updateGame((state) => setCategoryScore(state, category, score));
	}

	function handleEditingKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') commitEditing();
		else if (event.key === 'Escape') editing = null;
	}

	function focusAndSelect(node: HTMLInputElement) {
		node.focus();
		node.select();
	}
</script>

{#snippet scoreRow(cat: number)}
	<div class="score-row score-row-editable">
		<span>{CATEGORY_NAMES[cat]}</span>
		{#if editing?.category === cat}
			<span class="score-edit-wrapper">
				<input
					class="score-edit-input"
					type="text"
					inputmode="numeric"
					aria-label={CATEGORY_NAMES[cat]}
					bind:value={editing.value}
					onkeydown={handleEditingKeydown}
					onblur={commitEditing}
					{@attach focusAndSelect}
				/>
				{#if editing.error}<span class="score-edit-error">{editing.error}</span>{/if}
			</span>
		{:else}
			<button type="button" class="score-value-button" onclick={() => startEditing(cat)}>
				{active.categoryScores[cat] ?? '—'}
			</button>
		{/if}
	</div>
{/snippet}

<UtilPage name="yatzy" title="Yatzy solver">
	<p class="intro">
		Optimal-play Yatzy assistant. Roll physical dice and enter the values below (click a die to
		cycle 1–6, × to clear), or use "Roll remaining" to simulate a roll. Runs the same solver as my
		<a href="https://github.com/tellewsen/optimal-yatzy">desktop app</a>, compiled to WebAssembly —
		everything happens in your browser, nothing is sent anywhere.
	</p>

	{#if errorMessage}
		<div class="error-banner">{errorMessage}</div>
	{/if}

	<div class="card dice-card">
		<div class="dice-row">
			{#each active.dice as value, i (i)}
				<div class="die-wrapper">
					<Die {value} label="Die {i + 1}" onclick={() => setDie(i, nextFace(value))} />
					{#if value !== null}
						<button
							type="button"
							class="die-clear"
							aria-label="Clear die {i + 1}"
							onclick={() => setDie(i, null)}>×</button
						>
					{/if}
				</div>
			{/each}
		</div>

		<div class="dice-actions">
			<div class="reroll-dots" aria-label={`Rerolls left: ${active.rerollsLeft}`}>
				{#each [0, 1] as i}
					<span class="reroll-dot" class:reroll-dot-filled={i < active.rerollsLeft}></span>
				{/each}
			</div>
			<button
				type="button"
				class="btn btn-secondary"
				onclick={() => updateGame((state) => setDice(state, rollRemaining(state.dice)))}
				disabled={complete}>Roll remaining</button
			>
			<button
				type="button"
				class="btn btn-secondary"
				onclick={() => updateGame(advanceReroll)}
				disabled={complete || !recommendation?.isRerollDecision}>Reroll</button
			>
			<button type="button" class="btn btn-secondary" onclick={newGame}>New game</button>
		</div>
	</div>

	<div class="card recommendation-card">
		{#if complete}
			<p class="final-total">🎉 Game complete! Final score: {totalScore(active)}</p>
		{:else if computing}
			<div class="computing-row"><span class="computing-die"></span>Computing recommendation…</div>
		{:else if recommendation === null}
			<p class="hint">Enter all five dice to see recommendations.</p>
		{:else if recommendation.isRerollDecision}
			{#each recommendation.rerollOptions as opt, index (opt.holdValues.join(','))}
				<MoveOption
					best={index === 0}
					badge
					onclick={() => updateGame((state) => applyHold(state, opt.holdValues))}
				>
					Hold [{opt.holdValues.join(',')}]{opt.holdValues.length === 5 ? ' (stop rerolling)' : ''} —
					expected value {opt.expectedValue.toFixed(2)}
				</MoveOption>
			{/each}
		{:else}
			{#each recommendation.categoryOptions as opt, index (opt.category)}
				<MoveOption
					best={index === 0}
					badge
					onclick={() => handleScoreCategory(opt.category, opt.resultingScore)}
				>
					{opt.categoryName} — score {opt.resultingScore} (expected value {opt.expectedValue.toFixed(
						2
					)})
				</MoveOption>
			{/each}
		{/if}
	</div>

	<div class="card scorecard-card">
		<div class="section-label">// scorecard</div>
		{#each UPPER_CATEGORIES as cat (cat)}
			{@render scoreRow(cat)}
		{/each}
		<div class="score-row total-row">
			<strong>Upper total</strong>
			<span
				>{active.upperTotal} ({bonusEarned(active)
					? 'bonus earned (+50)'
					: `${active.upperTotal}/63 for bonus`})</span
			>
		</div>
		{#each LOWER_CATEGORIES as cat (cat)}
			{@render scoreRow(cat)}
		{/each}
		<div class="score-row total-row">
			<strong>Grand total</strong>
			<span>{totalScore(active)}</span>
		</div>
	</div>
</UtilPage>

<style>
	.error-banner {
		background: rgba(247, 129, 102, 0.12);
		border: 1px solid var(--accent3);
		color: var(--accent3);
		padding: 10px 14px;
		border-radius: 6px;
		margin-bottom: 16px;
		font-size: 13px;
	}

	.dice-row {
		display: flex;
		gap: 10px;
		margin-bottom: 14px;
	}

	.die-wrapper {
		position: relative;
	}

	.die-clear {
		position: absolute;
		top: -6px;
		right: -6px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		border: 1px solid var(--border);
		background: var(--bg2);
		color: var(--muted);
		font-size: 11px;
		line-height: 1;
		padding: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.die-clear:hover {
		border-color: var(--accent3);
		color: var(--accent3);
	}

	.dice-actions {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}

	.reroll-dots {
		display: inline-flex;
		gap: 4px;
		margin-right: 4px;
	}

	.reroll-dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--dim);
	}

	.reroll-dot-filled {
		background: var(--accent);
	}

	.computing-row {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
		color: var(--muted);
	}

	.computing-die {
		width: 14px;
		height: 14px;
		border-radius: 4px;
		background: var(--accent);
		animation: computing-pulse 1s ease-in-out infinite;
	}

	@keyframes computing-pulse {
		0%,
		100% {
			opacity: 0.4;
			transform: scale(0.9);
		}
		50% {
			opacity: 1;
			transform: scale(1.1);
		}
	}

	.final-total {
		font-size: 14px;
		color: var(--bright);
	}

	.score-row {
		display: flex;
		justify-content: space-between;
		padding: 3px 0;
		font-size: 13px;
	}

	.score-row.total-row {
		border-top: 1px solid var(--border);
		margin-top: 6px;
		padding-top: 6px;
	}

	.score-row-editable {
		align-items: center;
	}

	.score-value-button {
		background: transparent;
		border: 1px solid transparent;
		border-radius: 4px;
		color: inherit;
		font-family: inherit;
		font-size: 13px;
		padding: 2px 8px;
		cursor: pointer;
	}

	.score-value-button:hover {
		border-color: var(--border);
		background: var(--bg2);
	}

	.score-edit-wrapper {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.score-edit-input {
		width: 64px;
		font-size: 13px;
		padding: 2px 6px;
	}

	.score-edit-error {
		font-size: 11px;
		color: var(--accent3);
	}
</style>
