<script lang="ts">
	import Die from '#lib/dice/Die.svelte';
	import MoveOption from '#lib/dice/MoveOption.svelte';
	import { nextFace, rollDie, type DieValue } from '#lib/dice/dice.ts';
	import { type GameState, type Ruleset } from '#lib/tenk/state.ts';
	import {
		initialMatchState,
		addOpponent,
		removeOpponent,
		updateOpponentScore,
		type MatchState
	} from '#lib/tenk/match.ts';
	import { getRollAdvice, type BasicBankOption } from '#lib/tenk/recommend.ts';
	import { diceFromCounts } from '#lib/tenk/scoring.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const NO_ROLL: DieValue[] = Array(6).fill(null);

	let match = $state.raw<MatchState>(initialMatchState('basic'));
	/** The dice of this throw as entered so far; only the first `diceRemaining` are in play. */
	let roll = $state.raw<DieValue[]>(NO_ROLL);
	/** Basic rules: the bank option picked, while choosing between stopping and rerolling. */
	let selectedOption = $state.raw<BasicBankOption | null>(null);

	const self = $derived(match.self);
	const advice = $derived.by(() => {
		const dice = roll.slice(0, self.diceRemaining);
		return dice.every((d) => d !== null) ? getRollAdvice(self, dice) : null;
	});

	function setRoll(next: DieValue[]) {
		roll = next;
		selectedOption = null;
	}

	/** Moves on to the state after a decision, with a fresh throw to enter. */
	function applySelf(next: GameState) {
		match = { ...match, self: next };
		setRoll(NO_ROLL);
	}

	function setRuleset(ruleset: Ruleset) {
		match = { ...initialMatchState(ruleset), opponents: match.opponents };
		setRoll(NO_ROLL);
	}

	function newGame() {
		match = initialMatchState(self.ruleset);
		setRoll(NO_ROLL);
	}

	function rollRemaining() {
		setRoll(roll.map((_, i) => (i < self.diceRemaining ? rollDie() : null)));
	}

	function setOpponentScore(index: number, value: string) {
		const score = Number(value);
		if (!Number.isNaN(score)) match = updateOpponentScore(match, index, score);
	}
</script>

{#snippet stopOrReroll(
	choice: Pick<BasicBankOption, 'recommend' | 'rerollEV' | 'onStop' | 'onReroll'>,
	stopText: string
)}
	<MoveOption best={choice.recommend === 'stop'} onclick={() => applySelf(choice.onStop)}>
		{stopText}
	</MoveOption>
	<MoveOption best={choice.recommend === 'reroll'} onclick={() => applySelf(choice.onReroll)}>
		Reroll remaining dice (EV {choice.rerollEV.toFixed(1)})
	</MoveOption>
{/snippet}

<UtilPage name="tenk" title="10,000 solver">
	<p class="intro">
		Optimal-play assistant for "10,000" (Terning 10 000 / Cows). Roll physical dice and enter the
		values below (click a die to cycle 1–6), or use "Roll remaining" to simulate a roll. Runs
		entirely in your browser — nothing is sent anywhere.
	</p>

	<div class="card ruleset-card">
		<button
			type="button"
			class="btn btn-secondary"
			class:btn-active={self.ruleset === 'basic'}
			onclick={() => setRuleset('basic')}>Basic</button
		>
		<button
			type="button"
			class="btn btn-secondary"
			class:btn-active={self.ruleset === 'houserule'}
			onclick={() => setRuleset('houserule')}>House rule</button
		>
	</div>

	<div class="card rules-card">
		<details open>
			<summary>How to play — {self.ruleset === 'basic' ? 'Basic' : 'House rule'}</summary>
			{#if self.ruleset === 'basic'}
				<ul class="rules-list">
					<li>Roll all 6 dice. A single 1 scores 100 pts, a single 5 scores 50 pts.</li>
					<li>
						Three of a kind: three 1s = 1000 pts, otherwise value × 100. Four, five, or six of a
						kind doubles the value again for each extra die beyond three.
					</li>
					<li>
						Three pairs = 1500 pts. A straight (1-2-3-4-5-6) = 2000 pts — both need a genuine fresh
						6-dice roll.
					</li>
					<li>
						Each throw, choose which scoring dice to bank — you can leave some unbanked and reroll
						them chasing a bigger combo.
					</li>
					<li>After banking, either stop (keep your turn total) or reroll the remaining dice.</li>
					<li>
						If a reroll scores nothing, you bust — the whole turn's points are lost, not just that
						throw.
					</li>
					<li>
						Bank all 6 dice in one turn ("hot dice") and you get to roll all 6 fresh again, keeping
						the points you've banked so far.
					</li>
					<li>
						You need 1000+ points in a single turn to get "on the board" the first time. After that,
						any turn total counts.
					</li>
				</ul>
			{:else}
				<ul class="rules-list">
					<li>
						Roll all 6 dice. Every scoring die must be banked each throw — you can't choose to leave
						points behind to chase a bigger combo.
					</li>
					<li>
						Same scoring as basic: single 1 = 100, single 5 = 50, three of a kind = value × 100
						(three 1s = 1000, doubling again per extra die), three pairs = 1500, straight = 2000.
						Two different three-of-a-kinds in one roll (e.g. three 2s + three 5s) score as both
						totals added together, then doubled.
					</li>
					<li>
						Throw 1's kept dice can combine with throw 2: reroll the leftover dice, and the two
						throws are re-scored together as one set — e.g. one kept 1 plus two more 1s on throw 2
						scores as a triple (1000 pts), not 100 + 200.
					</li>
					<li>From throw 3 onward, no more combining — each throw scores entirely on its own.</li>
					<li>Same bust, hot dice, and 1000-to-get-on-the-board rules as basic.</li>
				</ul>
			{/if}
		</details>
	</div>

	{#if self.cyclePhase === 'combining' && self.keptForCombining}
		<div class="card kept-dice-card">
			<div class="kept-label">Kept from throw 1 — combines with this roll:</div>
			<div class="dice-row">
				{#each diceFromCounts(self.keptForCombining) as face, i (i)}
					<Die value={face} label="Kept die, value {face}" />
				{/each}
			</div>
		</div>
	{/if}

	<div class="card dice-card">
		<div class="dice-row">
			{#each roll.slice(0, self.diceRemaining) as value, i (i)}
				<Die
					{value}
					label={value === null ? `Die ${i + 1}, empty` : `Die ${i + 1}, value ${value}`}
					onclick={() => setRoll(roll.with(i, nextFace(value)))}
				/>
			{/each}
		</div>
		<div class="dice-actions">
			<button type="button" class="btn btn-secondary" onclick={rollRemaining}>Roll remaining</button
			>
			<button type="button" class="btn btn-secondary" onclick={() => setRoll(NO_ROLL)}>Clear</button
			>
			<button type="button" class="btn btn-secondary" onclick={newGame}>New game</button>
		</div>
	</div>

	<div class="card recommendation-card">
		{#if advice === null}
			<p class="hint">Enter all {self.diceRemaining} dice to see a recommendation.</p>
		{:else if advice.kind === 'bust'}
			{@const afterBust = advice.onAcknowledge}
			<p class="bust-message">Bust! This turn's points are forfeited.</p>
			<button type="button" class="btn btn-secondary" onclick={() => applySelf(afterBust)}
				>Continue</button
			>
		{:else if advice.kind === 'basicOptions'}
			{#if !selectedOption}
				{#each advice.options as option, index (option.banked.join(','))}
					<MoveOption best={index === 0} badge onclick={() => (selectedOption = option)}>
						Bank {option.diceUsed}
						{option.diceUsed === 1 ? 'die' : 'dice'} for {option.points} pts (expected value {option.expectedValue.toFixed(
							1
						)})
					</MoveOption>
				{/each}
			{:else}
				{@const turnTotal = self.turnScore + selectedOption.points}
				<p class="hint">Banked {selectedOption.points} pts. Turn total: {turnTotal}.</p>
				{@render stopOrReroll(
					selectedOption,
					`Stop — bank ${turnTotal} pts (EV ${selectedOption.stopEV.toFixed(1)})`
				)}
			{/if}
		{:else}
			<p class="hint">Mandatory bank: {advice.points} pts ({advice.diceUsed} dice).</p>
			{@render stopOrReroll(advice, `Stop — bank turn (EV ${advice.stopEV.toFixed(1)})`)}
		{/if}
	</div>

	<div class="card status-card">
		<div class="score-row">
			<strong>Total score</strong><span>{self.totalScore} / 10,000</span>
		</div>
		<div class="score-row">
			<strong>On the board</strong><span
				>{self.onBoard ? 'yes' : 'no (need 1000+ in one turn)'}</span
			>
		</div>
		<div class="score-row">
			<strong>Turn score so far</strong><span>{self.turnScore}</span>
		</div>
	</div>

	<div class="card opponents-card">
		<div class="section-label">// opponents</div>
		{#each match.opponents as opponent, index (index)}
			<div class="score-row">
				<span>{opponent.name}</span>
				<span class="opponent-controls">
					<input
						type="number"
						inputmode="numeric"
						value={opponent.score}
						oninput={(e) => setOpponentScore(index, e.currentTarget.value)}
					/>
					<button
						type="button"
						class="die-clear"
						aria-label={`Remove ${opponent.name}`}
						onclick={() => (match = removeOpponent(match, index))}>×</button
					>
				</span>
			</div>
		{/each}
		<button
			type="button"
			class="btn btn-secondary"
			onclick={() => (match = addOpponent(match, `Player ${match.opponents.length + 2}`))}
			>Add opponent</button
		>
	</div>

	<div class="card history-card">
		<div class="section-label">// turn history</div>
		{#if self.turnHistory.length === 0}
			<p class="hint">No completed turns yet.</p>
		{:else}
			<ol class="history-list">
				{#each self.turnHistory as banked, index (index)}
					<li>Turn {index + 1}: {banked} pts</li>
				{/each}
			</ol>
		{/if}
	</div>
</UtilPage>

<style>
	.ruleset-card {
		display: flex;
		gap: 8px;
	}
	.btn-active {
		border-color: var(--accent);
		color: var(--accent);
	}
	.rules-list li {
		margin-bottom: 6px;
	}
	.kept-dice-card {
		background: var(--bg2);
	}
	.kept-label {
		font-size: 12px;
		color: var(--muted);
		margin-bottom: 8px;
	}
	.dice-row {
		display: flex;
		gap: 10px;
		margin-bottom: 14px;
		flex-wrap: wrap;
	}
	.dice-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.bust-message {
		font-size: 14px;
		color: var(--accent3);
		margin-bottom: 8px;
	}
	.score-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 3px 0;
		font-size: 13px;
		gap: 8px;
	}
	.opponent-controls {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.score-row input {
		width: 72px;
		font-size: 13px;
		padding: 2px 6px;
	}
	.die-clear {
		width: 18px;
		height: 18px;
		border-radius: 50%;
		border: 1px solid var(--border);
		background: var(--bg2);
		color: var(--muted);
		font-size: 11px;
		line-height: 1;
		padding: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}
	.die-clear:hover {
		border-color: var(--accent3);
		color: var(--accent3);
	}
	.history-list {
		font-size: 13px;
		color: var(--muted);
		padding-left: 18px;
		margin: 0;
	}
</style>
