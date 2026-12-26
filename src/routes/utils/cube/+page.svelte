<script lang="ts">
	import Cube3D from '#lib/cube/Cube3D.svelte';
	import SolvePanel from '#lib/cube/SolvePanel.svelte';
	import ViewControls from '#lib/cube/ViewControls.svelte';
	import { randomCube, solvedCube } from '#lib/cube/cubie.ts';
	import {
		type Facelets,
		blankFacelets,
		toFacelets,
		fromFacelets,
		COLOR_NAMES
	} from '#lib/cube/facelet.ts';
	import { marksToFlash, type Problem } from '#lib/cube/problems.ts';
	import { createSolveSession } from '#lib/cube/solveSession.svelte.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const COLORS = ['#f4f4f4', '#d32f2f', '#089b48', '#ffd500', '#ff6d00', '#0b4fb3'];
	const FACE_WORDS = ['top', 'right', 'front', 'bottom', 'left', 'back'];

	const session = createSolveSession();

	let facelets = $state.raw<Facelets>(blankFacelets());
	/** Colour being painted, or null for the eraser. */
	let selected = $state<number | null>(0);
	let rx = $state(-25);
	let ry = $state(-35);
	let focusedProblem = $state<number | null>(null);

	const parsed = $derived(fromFacelets(facelets));
	const problems = $derived<Problem[]>(
		parsed.ok ? [] : parsed.errors.map((e) => ({ message: e.message, marks: e.facelets }))
	);
	const highlight = $derived(session.solution ? [] : marksToFlash(problems, focusedProblem));
	const shown = $derived(session.position ? toFacelets(session.position) : facelets);

	function paint(index: number) {
		session.cancel();
		facelets = facelets.with(index, selected);
	}

	function setFacelets(next: Facelets) {
		session.cancel();
		session.clear();
		facelets = next;
	}

	function solve() {
		if (parsed.ok) session.solve([parsed.cube]);
	}

	function describeMove(m: number): string {
		const face = FACE_WORDS[Math.floor(m / 3)];
		const power = m % 3;
		if (power === 1) return `turn the ${face} face a quarter turn twice (either way)`;
		return `turn the ${face} face a quarter turn ${power === 0 ? 'clockwise' : 'counter-clockwise'}`;
	}
</script>

<UtilPage name="cube" title="Cube solver">
	<p class="intro">
		Rubik's cube (3x3) solver. Hold your cube with the <strong>white</strong> center on top and the
		<strong>green</strong> center facing you, then paint the stickers to match: pick a colour and
		click stickers. Drag the cube to see the other sides. Runs entirely in your browser. Got a
		<a href="/utils/mastermorphix">Master Pyramorphix</a>? It has its own solver.
	</p>

	<div class="card palette-card">
		{#each COLORS as color, c}
			<button
				type="button"
				class="swatch"
				class:swatch-active={selected === c}
				style:background={color}
				aria-label="Paint {COLOR_NAMES[c]}"
				aria-pressed={selected === c}
				onclick={() => (selected = c)}
			></button>
		{/each}
		<button
			type="button"
			class="swatch swatch-eraser"
			class:swatch-active={selected === null}
			aria-label="Erase"
			aria-pressed={selected === null}
			onclick={() => (selected = null)}>✕</button
		>
	</div>

	<Cube3D
		facelets={shown}
		colors={COLORS}
		colorNames={COLOR_NAMES}
		editable={!session.solution}
		{highlight}
		bind:rx
		bind:ry
		onpaint={paint}
	/>

	<div class="card actions-card">
		<ViewControls bind:rx bind:ry topTilt={-25} bottomTilt={25} />
		<div class="row">
			<button type="button" class="btn btn-secondary" onclick={() => setFacelets(blankFacelets())}
				>Clear</button
			>
			<button
				type="button"
				class="btn btn-secondary"
				onclick={() => setFacelets(toFacelets(solvedCube()))}>Solved</button
			>
			<button
				type="button"
				class="btn btn-secondary"
				onclick={() => setFacelets(toFacelets(randomCube()))}>Random</button
			>
		</div>
	</div>

	<SolvePanel
		{session}
		{problems}
		bind:focused={focusedProblem}
		describe={describeMove}
		editLabel="Edit cube"
		onsolve={solve}
	>
		{#if highlight.length}
			<p class="hint">
				Problem stickers are flashing on the cube — hover an error to see only its stickers.
			</p>
		{/if}
	</SolvePanel>

	<div class="card">
		<details>
			<summary>Move notation</summary>
			<ul class="rules-list">
				<li>
					Letters name a face: U (up/top), D (down/bottom), F (front), B (back), R (right), L
					(left).
				</li>
				<li>
					A letter alone means turn that face a quarter turn clockwise, as seen looking at it.
				</li>
				<li>' (prime) means counter-clockwise; 2 means two quarter turns.</li>
				<li>Keep holding the cube the same way (white top, green front) the whole time.</li>
			</ul>
		</details>
	</div>
</UtilPage>

<style>
	.intro strong {
		color: var(--bright);
	}
	.palette-card {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		justify-content: center;
		margin-top: 20px;
	}
	.swatch {
		width: 36px;
		height: 36px;
		border-radius: 6px;
		border: 2px solid var(--border);
		cursor: pointer;
	}
	.swatch-active {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent);
	}
	.swatch-eraser {
		background: var(--dim);
		color: var(--muted);
		font-family: var(--mono);
	}
	.row {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.hint {
		margin: 10px 0;
	}
</style>
