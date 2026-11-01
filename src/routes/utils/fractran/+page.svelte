<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		createMachine,
		factorsValue,
		formatFactors,
		FractranError,
		parseNumber,
		parseProgram,
		PRESETS,
		run,
		stateFactors,
		step,
		toText,
		type Factors,
		type Fraction,
		type Machine,
		type Preset
	} from '#lib/fractran/fractran.ts';

	/** Steps per animation frame while running: large enough to be fast, small enough to stay responsive. */
	const STEPS_PER_FRAME = 50_000;
	const DEFAULT_STEP_LIMIT = 1_000_000;
	/** Above this many digits the state is shown only by its factorization. */
	const MAX_DECIMAL_DIGITS = 120;
	/** Fractions with longer decimals are shown factored (e.g. 2^229/3). */
	const MAX_FRACTION_DIGITS = 12;
	const MAX_SHOWN_OUTPUTS = 2000;

	let source = $state(PRESETS[0].source);
	let start = $state(PRESETS[0].start);
	let outputPrime = $state(PRESETS[0].outputPrime);
	let flagPrime = $state(PRESETS[0].flagPrime);
	let textMode = $state(PRESETS[0].textMode);
	let stepLimit = $state(DEFAULT_STEP_LIMIT);

	let machine: Machine | null = null;
	let fractions = $state<Fraction[]>([]);
	let error = $state<string | null>(null);
	let running = $state(false);
	let frame = 0;

	// Snapshot of the machine for rendering; the machine itself is mutated in place.
	let steps = $state(0);
	let halted = $state(false);
	let lastFired = $state(-1);
	let nFactors = $state<Factors>(new Map());
	let outputs = $state<number[]>([]);

	const stateDecimal = $derived.by(() => {
		const s = factorsValue(nFactors).toString();
		return s.length > MAX_DECIMAL_DIGITS ? `(${s.length} digits)` : s;
	});
	const shownOutputs = $derived(outputs.slice(-MAX_SHOWN_OUTPUTS));
	const hiddenOutputs = $derived(outputs.length - shownOutputs.length);
	const atLimit = $derived(!halted && steps >= stepLimit);

	function formatPart(f: Factors): string {
		const s = factorsValue(f).toString();
		return s.length > MAX_FRACTION_DIGITS ? formatFactors(f).replaceAll(' · ', '·') : s;
	}

	function formatFraction(f: Fraction): string {
		return f.den.size === 0 ? formatPart(f.num) : `${formatPart(f.num)}/${formatPart(f.den)}`;
	}

	function snapshot(m: Machine): void {
		steps = m.steps;
		halted = m.halted;
		lastFired = m.lastFired;
		nFactors = stateFactors(m);
		outputs = [...m.outputs];
	}

	function stop(): void {
		running = false;
		// Only touch the browser API when a frame is pending: stop() also runs during prerender.
		if (frame !== 0) {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	}

	function parseWhole(text: string): bigint | null {
		return /^\s*\d+\s*$/.test(text) ? BigInt(text.trim()) : null;
	}

	/** Build a fresh machine from the inputs. Returns null (and shows why) if they don't parse. */
	function reset(): Machine | null {
		stop();
		machine = null;
		try {
			const program = parseProgram(source);
			const prime = parseWhole(outputPrime);
			if (prime === null) throw new FractranError('Output prime must be a whole number');
			const flag = flagPrime.trim() === '' ? null : parseWhole(flagPrime);
			if (flag === null && flagPrime.trim() !== '') {
				throw new FractranError('Print flag must be a whole number, or empty for off');
			}
			machine = createMachine(program, parseNumber(start), prime, flag);
			fractions = program;
			error = null;
			snapshot(machine);
		} catch (e) {
			if (!(e instanceof FractranError)) throw e;
			error = e.message;
			fractions = [];
		}
		return machine;
	}

	function current(): Machine | null {
		return machine ?? reset();
	}

	function tick(): void {
		const m = machine;
		if (!m || !running) return;
		run(m, Math.min(STEPS_PER_FRAME, stepLimit - m.steps));
		snapshot(m);
		if (m.halted || m.steps >= stepLimit) {
			running = false;
			return;
		}
		frame = requestAnimationFrame(tick);
	}

	function startRun(): void {
		const m = current();
		if (!m || m.halted || m.steps >= stepLimit) return;
		running = true;
		frame = requestAnimationFrame(tick);
	}

	function stepOnce(): void {
		const m = current();
		if (!m) return;
		stop();
		step(m);
		snapshot(m);
	}

	function loadPreset(p: Preset): void {
		source = p.source;
		start = p.start;
		outputPrime = p.outputPrime;
		flagPrime = p.flagPrime;
		textMode = p.textMode;
		reset();
	}

	// Editing the inputs invalidates the current run.
	$effect(() => {
		void [source, start, outputPrime, flagPrime];
		stop();
		machine = null;
	});

	onDestroy(stop);
	reset();
</script>

<svelte:head>
	<title>FRACTRAN — ellewsen.no</title>
</svelte:head>

<section class="fractran">
	<div class="section-label">// fractran</div>
	<p class="intro">
		<a href="https://en.wikipedia.org/wiki/FRACTRAN">FRACTRAN</a> is John Conway's programming
		language with nothing but fractions. Start with a number n. On each step, multiply n by the
		first fraction in the list that gives a whole number. If none does, the program halts. Think of
		n's prime factorization as registers: 2<sup>3</sup>·3<sup>5</sup> holds 3 in register 2 and 5 in register
		3.
	</p>
	<p class="intro">
		<strong>Output:</strong> whenever n is exactly p<sup>k</sup> for the output prime p, the program
		outputs k (PRIMEGAME's convention). With a <strong>print flag</strong> prime f set, it instead
		outputs the output register every time f is in n, so the program can keep other registers while
		printing; raise f for one step per output. In text mode, each output is read as a Unicode code
		point, so 72 is <code>H</code> and 248 is <code>ø</code>.
	</p>

	<div class="card presets">
		{#each PRESETS as p (p.name)}
			<button
				type="button"
				class="btn btn-secondary"
				title={p.description}
				onclick={() => loadPreset(p)}>{p.name}</button
			>
		{/each}
	</div>

	<div class="card inputs">
		<div class="field">
			<label for="fr-source">Fractions</label>
			<textarea
				id="fr-source"
				bind:value={source}
				rows="4"
				spellcheck="false"
				placeholder="17/91, 78/85, 19/51 …"></textarea>
			<small
				>Separate with commas, spaces or newlines. Powers allowed: 2^5·3/7. # starts a comment.</small
			>
		</div>
		<div class="row">
			<label class="field">
				<span>Start</span>
				<textarea bind:value={start} rows="1" spellcheck="false" class="start"></textarea>
			</label>
			<label class="field narrow">
				<span>Output prime</span>
				<input bind:value={outputPrime} inputmode="numeric" />
			</label>
			<label class="field narrow">
				<span>Print flag</span>
				<input bind:value={flagPrime} inputmode="numeric" placeholder="off" />
			</label>
			<label class="field narrow">
				<span>Step limit</span>
				<input type="number" min="1" bind:value={stepLimit} />
			</label>
		</div>
		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}
		<div class="controls">
			{#if running}
				<button type="button" class="btn btn-primary" onclick={stop}>Pause</button>
			{:else}
				<button type="button" class="btn btn-primary" onclick={startRun}>Run</button>
			{/if}
			<button type="button" class="btn btn-secondary" onclick={stepOnce}>Step</button>
			<button type="button" class="btn btn-secondary" onclick={reset}>Reset</button>
		</div>
	</div>

	{#if fractions.length > 0}
		<div class="card">
			<div class="label">Program</div>
			<ol class="fractions">
				{#each fractions as f, i (i)}
					<li class:fired={i === lastFired}>{formatFraction(f)}</li>
				{/each}
			</ol>
		</div>

		<div class="card">
			<div class="status">
				<span>step <strong>{steps.toLocaleString('en-US')}</strong></span>
				{#if halted}
					<span class="tag halted">halted</span>
				{:else if atLimit}
					<span class="tag">step limit reached</span>
				{:else if running}
					<span class="tag running">running</span>
				{/if}
			</div>
			<div class="label">State</div>
			<div class="mono state" data-testid="state">{formatFactors(nFactors)}</div>
			<div class="mono muted">= {stateDecimal}</div>
		</div>

		<div class="card">
			<div class="output-head">
				<div class="label">Output ({outputs.length})</div>
				<div class="toggle" role="group" aria-label="Output mode">
					<button type="button" class:active={!textMode} onclick={() => (textMode = false)}
						>Numbers</button
					>
					<button type="button" class:active={textMode} onclick={() => (textMode = true)}
						>Text</button
					>
				</div>
			</div>
			<pre class="output" data-testid="output">{#if hiddenOutputs > 0}… {hiddenOutputs} earlier
				{/if}{textMode ? toText(shownOutputs) : shownOutputs.join(', ')}</pre>
		</div>
	{/if}
</section>

<style>
	.fractran {
		padding: 56px 0;
	}
	.intro {
		color: var(--muted);
		font-size: 13px;
		max-width: 680px;
		line-height: 1.6;
	}
	.intro strong {
		color: var(--text);
	}
	.card {
		margin-bottom: 16px;
	}
	.presets,
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.inputs {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		flex: 1 1 200px;
		min-width: 0;
	}
	.field.narrow {
		flex: 0 1 140px;
	}
	.field span,
	.field > label,
	.label {
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.field small {
		font-size: 11px;
		color: var(--muted);
	}
	textarea.start {
		field-sizing: content;
		max-height: 12em;
		overflow-wrap: anywhere;
	}
	textarea {
		resize: vertical;
		width: 100%;
		box-sizing: border-box;
	}
	.error {
		color: var(--accent3);
		font-size: 13px;
		margin: 0;
	}
	.fractions {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 10px 0 0;
		padding: 0;
	}
	.fractions li {
		font-family: var(--mono);
		font-size: 12px;
		padding: 4px 8px;
		border: 1px solid var(--border);
		border-radius: 4px;
		color: var(--text);
		overflow-wrap: anywhere;
	}
	.fractions li.fired {
		border-color: var(--accent);
		color: var(--accent);
	}
	.status {
		display: flex;
		gap: 10px;
		align-items: center;
		font-size: 13px;
		margin-bottom: 12px;
	}
	.tag {
		font-size: 11px;
		padding: 2px 8px;
		border-radius: 4px;
		border: 1px solid var(--dim);
		color: var(--muted);
	}
	.tag.halted {
		border-color: var(--accent3);
		color: var(--accent3);
	}
	.tag.running {
		border-color: var(--accent);
		color: var(--accent);
	}
	.mono {
		font-family: var(--mono);
		font-size: 13px;
		overflow-wrap: anywhere;
	}
	.state {
		color: var(--bright);
		margin-top: 6px;
	}
	.muted {
		color: var(--muted);
		margin-top: 4px;
	}
	.output-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
	}
	.toggle {
		display: flex;
	}
	.toggle button {
		border-radius: 0;
	}
	.toggle button:first-child {
		border-radius: 4px 0 0 4px;
	}
	.toggle button:last-child {
		border-radius: 0 4px 4px 0;
		border-left: none;
	}
	.toggle button.active {
		color: var(--accent);
		border-color: var(--accent);
	}
	.output {
		font-family: var(--mono);
		font-size: 13px;
		color: var(--bright);
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 10px 12px;
		margin: 10px 0 0;
		min-height: 1.6em;
		max-height: 320px;
		overflow: auto;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
