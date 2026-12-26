<script lang="ts">
	import { onMount } from 'svelte';
	import Morphix3D from '#lib/cube/Morphix3D.svelte';
	import SolvePanel from '#lib/cube/SolvePanel.svelte';
	import ViewControls from '#lib/cube/ViewControls.svelte';
	import { type CubieCube, randomCube, solvedCube } from '#lib/cube/cubie.ts';
	import { CENTER_SLOT, SLOT_POSITIONS, pieceAt, slotKind } from '#lib/cube/geometry.ts';
	import {
		checkMorphix,
		pieceColors,
		pieceName,
		slotLook,
		slotOptions
	} from '#lib/cube/morphix.ts';
	import { marksToFlash, type Problem } from '#lib/cube/problems.ts';
	import { createSolveSession } from '#lib/cube/solveSession.svelte.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const PRESETS: Record<string, string> = {
		red: '#d32f2f',
		orange: '#ff6d00',
		yellow: '#ffd500',
		green: '#089b48',
		blue: '#0b4fb3',
		purple: '#7b3fbf',
		pink: '#ff5fa2',
		white: '#f4f4f4',
		black: '#3a3a3a',
		silver: '#b8bcc2',
		gold: '#d4a017'
	};
	const STORAGE_KEY = 'mastermorphix-colors';
	const LAYER_WORDS = ['top', 'right', 'front', 'bottom', 'left', 'back'];
	// Tips are much bigger than the other pieces; scale thumbnails to fit.
	const THUMB_PX = { corner: 24, edge: 36, center: 48 };

	const session = createSolveSession();

	let colorNames = $state.raw(['red', 'yellow', 'green', 'blue']);
	let cube = $state.raw<CubieCube>(solvedCube());
	/** Slot being edited. */
	let selected = $state<number | null>(null);
	let rx = $state(-15);
	let ry = $state(0);
	let focusedProblem = $state<number | null>(null);

	const colors = $derived(colorNames.map((n) => PRESETS[n]));
	const check = $derived(checkMorphix(cube, colorNames));
	const problems = $derived<Problem[]>(
		check.ok ? [] : check.errors.map((e) => ({ message: e.message, marks: e.slots }))
	);
	const highlight = $derived(session.solution ? [] : marksToFlash(problems, focusedProblem));
	const shown = $derived(session.position ?? cube);
	const options = $derived(selected === null ? [] : slotOptions(cube, selected));
	const currentLook = $derived(selected === null ? '' : slotLook(cube, selected));
	const optionLabels = $derived(labelOptions(options, selected, colorNames));
	const optionView = $derived(selected === null ? { rx: 0, ry: 0 } : outsideView(selected));

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
			if (Array.isArray(saved) && saved.length === 4 && saved.every((n) => n in PRESETS)) {
				colorNames = saved;
			}
		} catch {
			// Storage unavailable; keep the defaults.
		}
	});

	function setColorName(index: number, name: string) {
		colorNames = colorNames.with(index, name);
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(colorNames));
		} catch {
			// Not remembered, which is fine.
		}
	}

	function edit(next: CubieCube) {
		session.cancel();
		cube = next;
	}

	function reset(next: CubieCube) {
		session.clear();
		selected = null;
		edit(next);
	}

	function solve() {
		if (!check.ok) return;
		selected = null;
		session.solve(check.candidates, { centers: true, timeoutMs: 500 }, 1500);
	}

	/** Names a two-colour edge (a 3x3 center) by its colours, e.g. "yellow-blue". */
	function centerName(face: number): string {
		return pieceColors(CENTER_SLOT + face)
			.map((c) => colorNames[c])
			.join('-');
	}

	// View angles that look straight at a slot from outside (front kept
	// downwards when looking at the top), so every coloured side it can show
	// is visible, whatever the main view is.
	function outsideView(slot: number): { rx: number; ry: number } {
		const [x, y, z] = SLOT_POSITIONS[slot];
		const deg = 180 / Math.PI;
		return { rx: -Math.atan2(y, Math.hypot(x, z)) * deg, ry: -Math.atan2(x, z) * deg };
	}

	// "red tip", or "red tip, way 2" when one piece fits a spot several ways.
	function labelOptions(options: CubieCube[], slot: number | null, names: string[]): string[] {
		if (slot === null) return [];
		const bases = options.map((o) => pieceName(pieceAt(o, slot).home, names));
		return bases.map((b, k) => {
			const same = bases.filter((x) => x === b).length;
			return same > 1 ? `${b}, way ${bases.slice(0, k + 1).filter((x) => x === b).length}` : b;
		});
	}

	function describeMove(m: number): string {
		const face = Math.floor(m / 3);
		const layer = `${LAYER_WORDS[face]} layer (${centerName(face)} edge)`;
		const power = m % 3;
		if (power === 1) return `turn the ${layer} a quarter turn twice (either way)`;
		return `turn the ${layer} a quarter turn ${power === 0 ? 'clockwise' : 'counter-clockwise'}, looking at that edge`;
	}
</script>

<UtilPage name="mastermorphix" title="Master Pyramorphix solver">
	<p class="intro">
		Master Pyramorphix (Mastermorphix) solver. It turns like a 3x3 <a href="/utils/cube"
			>Rubik's cube</a
		>, just with a different shape. Hold yours with the <strong>{centerName(0)}</strong> edge on top
		and the
		<strong>{centerName(2)}</strong> edge facing you. The two-colour edges never leave their place, they
		only rotate, so this fixes which way is which.
	</p>
	<p class="intro">
		Then click each piece on the model and pick what that spot looks like on your puzzle. Pieces do
		move around: a tip spot can hold any tip or a flat face center, and side pieces swap with each
		other. Drag the model to see the other sides.
	</p>

	<div class="card colors-card">
		<span class="hint">Your puzzle's colours:</span>
		{#each colorNames as name, i}
			<select
				aria-label="Colour {i + 1}"
				value={name}
				onchange={(e) => setColorName(i, e.currentTarget.value)}
			>
				{#each Object.keys(PRESETS) as preset}
					<option value={preset}>{preset}</option>
				{/each}
			</select>
		{/each}
	</div>

	<Morphix3D
		cube={shown}
		{colors}
		editable={!session.solution}
		{selected}
		{highlight}
		bind:rx
		bind:ry
		onselect={(slot) => (selected = slot === selected ? null : slot)}
	/>

	<div class="card actions-card">
		<ViewControls bind:rx bind:ry topTilt={-15} bottomTilt={30} />
		<div class="row">
			<button type="button" class="btn btn-secondary" onclick={() => reset(solvedCube())}
				>Solved</button
			>
			<button
				type="button"
				class="btn btn-secondary"
				onclick={() => reset(randomCube(Math.random, true))}>Random</button
			>
		</div>
	</div>

	{#if !session.solution}
		<div class="card edit-card">
			{#if selected === null}
				<p class="hint">Click a piece on the model to change it.</p>
			{:else}
				<p class="hint">
					Now <strong>{pieceName(pieceAt(cube, selected).home, colorNames)}</strong>. Pick the one
					that looks like this spot on your puzzle, looking straight at it from outside:
				</p>
				<div class="options">
					{#each options as option, k}
						{@const active = slotLook(option, selected) === currentLook}
						<button
							type="button"
							class="option"
							class:option-active={active}
							aria-label={optionLabels[k]}
							aria-pressed={active}
							title={optionLabels[k]}
							onclick={() => edit(option)}
						>
							<Morphix3D
								cube={option}
								{colors}
								only={selected}
								rx={optionView.rx}
								ry={optionView.ry}
								px={THUMB_PX[slotKind(selected)]}
								size={88}
							/>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	<SolvePanel
		{session}
		{problems}
		bind:focused={focusedProblem}
		describe={describeMove}
		editLabel="Edit puzzle"
		onsolve={solve}
	/>

	<div class="card">
		<details>
			<summary>Move notation</summary>
			<ul class="rules-list">
				<li>
					Each letter names a layer by its two-colour edge: U (top), D (bottom), F (front), B
					(back), R (right), L (left). The letters are shown on the model's edges.
				</li>
				<li>A letter alone means a quarter turn clockwise, as seen looking at that edge.</li>
				<li>' (prime) means counter-clockwise; 2 means two quarter turns.</li>
				<li>
					Keep holding the puzzle the same way the whole time — it will change shape as you turn.
				</li>
			</ul>
		</details>
	</div>
</UtilPage>

<style>
	.intro strong,
	.hint strong {
		color: var(--bright);
	}
	.colors-card {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		align-items: center;
		margin-top: 20px;
	}
	select {
		font-family: var(--mono);
		font-size: 12px;
		background: var(--bg);
		color: var(--text);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 4px 6px;
	}
	.row {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.options {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.option {
		padding: 0;
		background: var(--bg);
		border: 2px solid var(--border);
		border-radius: 6px;
		cursor: pointer;
	}
	.option:hover {
		border-color: var(--muted);
	}
	.option-active,
	.option-active:hover {
		border-color: var(--accent);
	}
	.hint {
		margin: 10px 0;
	}
</style>
