<script lang="ts">
	import code from '#lib/algos/machine.ts?highlight';
	import {
		createMachine,
		feed,
		parseProgram,
		ProgramError,
		run,
		step,
		type Machine
	} from '#lib/algos/machine.ts';

	const STEP_LIMIT = 10_000;

	const PRESETS = [
		{
			name: 'Countdown',
			source: `set a 5
out a       # print a
sub a 1
jnz a -2    # back two lines while a is not 0`
		},
		{
			name: 'Multiply',
			source: `in a        # two numbers to multiply
in b
add c a     # add a to c, b times
sub b 1
jnz b -2
out c`
		},
		{
			name: 'Fibonacci',
			source: `set a 0
set b 1
set d 10    # how many to print
out b
set c b     # next = a + b
add c a
set a b
set b c
sub d 1
jnz d -6`
		}
	];

	function build(text: string): { machine: Machine | null; error: string | null } {
		try {
			return { machine: createMachine(parseProgram(text)), error: null };
		} catch (e) {
			if (e instanceof ProgramError) return { machine: null, error: e.message };
			throw e;
		}
	}

	let source = $state(PRESETS[0].source);
	let entered = $state('6');
	let steps = $state(0);
	// Kept raw and replaced by a copy after every change: the functions in
	// machine.ts change the machine they are given.
	let machine = $state.raw(build(PRESETS[0].source).machine);

	const error = $derived(build(source).error);

	/** The source lines that hold instructions, to mark the one about to run. */
	const lines = $derived(
		source
			.split('\n')
			.map((text) => ({ text, isCode: text.replace(/#.*/, '').trim() !== '' }))
			.map((line, i, all) => ({
				...line,
				index: all.slice(0, i).filter((earlier) => earlier.isCode).length
			}))
	);

	function restart(): void {
		machine = build(source).machine;
		steps = 0;
	}

	function stepOnce(): void {
		if (!machine) return;
		step(machine);
		steps++;
		machine = { ...machine };
	}

	function runAll(): void {
		if (!machine) return;
		steps += run(machine, STEP_LIMIT);
		machine = { ...machine };
	}

	function give(): void {
		if (!machine || !/^-?\d{1,9}$/.test(entered)) return;
		feed(machine, Number(entered));
		machine = { ...machine };
	}

	function load(preset: (typeof PRESETS)[number]): void {
		source = preset.source;
		restart();
	}
</script>

<h2>The problem</h2>
<p>
	You are handed a program written for a computer that does not exist: a list of simple
	instructions, and a description of what each one does. What does the program print?
</p>
<p>
	It sounds like a puzzle, and it is one, but the same job turns up for real: running a small
	scripting language inside a larger program, replaying the instructions of an old games console, or
	evaluating rules that users have written.
</p>

<h2>The idea</h2>
<p>A machine like this has very little to it:</p>
<ul>
	<li><strong>The program:</strong> the list of instructions, which does not change.</li>
	<li>
		<strong>A line counter:</strong> which instruction is next. It is usually called the program counter.
	</li>
	<li><strong>Some storage:</strong> here, four numbers named a, b, c and d.</li>
</ul>
<p>And running it is one loop:</p>
<ol>
	<li><strong>Fetch</strong> the instruction the counter points at.</li>
	<li><strong>Decode</strong> it: which operation, and what its arguments stand for.</li>
	<li><strong>Execute</strong> it, changing the storage.</li>
	<li>Move the counter to the next line, unless the instruction was a jump that moved it.</li>
</ol>
<p>
	A jump is the only thing that makes this more than a calculator. Jumping backwards repeats lines,
	which is a loop. Jumping only when a number is not zero is a decision.
</p>

<div class="card demo">
	<div class="controls">
		{#each PRESETS as preset (preset.name)}
			<button type="button" onclick={() => load(preset)}>{preset.name}</button>
		{/each}
	</div>

	<div class="panes">
		<div>
			<label for="program">Program</label>
			<textarea id="program" rows="10" spellcheck="false" bind:value={source} oninput={restart}
			></textarea>
		</div>

		<div>
			{#if error}
				<p class="error" role="alert">{error}</p>
			{:else if machine}
				<ol class="listing" aria-label="Program with the next line marked">
					{#each lines as line, i (i)}
						<li
							class:next={line.isCode && line.index === machine.pc && machine.status !== 'halted'}
						>
							{line.text || ' '}
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	</div>

	{#if machine}
		<div class="controls">
			<button type="button" onclick={stepOnce} disabled={machine.status !== 'running'}>Step</button>
			<button type="button" onclick={runAll} disabled={machine.status !== 'running'}>Run</button>
			<button type="button" onclick={restart}>Reset</button>
			<span data-testid="status">
				{machine.status === 'waiting' ? 'waiting for input' : machine.status}, after
				<strong>{steps}</strong>
				{steps === 1 ? 'step' : 'steps'}
			</span>
		</div>

		{#if machine.status === 'waiting'}
			<div class="controls">
				<label for="entered">Input</label>
				<input id="entered" inputmode="numeric" bind:value={entered} />
				<button type="button" onclick={give}>Give</button>
			</div>
		{/if}

		<dl>
			{#each Object.entries(machine.registers) as [name, value] (name)}
				<div>
					<dt>{name}</dt>
					<dd data-testid="register-{name}">{value}</dd>
				</div>
			{/each}
			<div class="output">
				<dt>output</dt>
				<dd data-testid="output">{machine.outputs.join(', ') || '—'}</dd>
			</div>
		</dl>
	{/if}
</div>

<h2>The state is all there is</h2>
<p>
	Everything about a run is in the line counter and the storage. Because of that, the machine can
	stop between any two instructions and nothing is lost, and several useful things follow.
</p>
<ul>
	<li>
		<strong>Stepping.</strong> One trip round the loop at a time, looking at the storage in between, is
		a debugger.
	</li>
	<li>
		<strong>Waiting for input.</strong> When a program asks for input and there is none, do not fail and
		do not block. Leave the counter where it is, say that the machine is waiting, and return. Whoever
		is running it can supply a value and start it again. Try the Multiply program above.
	</li>
	<li>
		<strong>Machines talking to each other.</strong> With that, the output of one machine can be fed to
		another, and that one's output to a third or back to the first. Each runs until it needs something,
		then the next takes its turn. None of them knows the others exist.
	</li>
	<li>
		<strong>Copies.</strong> Copy the state and you have a second machine at the same point, which can
		try something the first does not have to live with.
	</li>
</ul>

<h2>Programs that never end</h2>
<p>A program can loop for ever, and in general there is no way to tell beforehand. Two defences:</p>
<ul>
	<li>A limit on the number of steps, as the Run button here has.</li>
	<li>
		Remembering every state the machine has been in. If the exact same counter and storage come up
		twice, it is in a <a href="/algos/cycles">cycle</a> and will never get out. For a machine with no
		storage beyond the counter, that is as simple as noticing a line being run a second time.
	</li>
</ul>

<h2>The code</h2>
{@html code}

<style>
	.panes {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 16px;
		margin-bottom: 16px;
	}

	.panes label {
		display: block;
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
		margin-bottom: 4px;
	}

	textarea {
		width: 100%;
		resize: vertical;
		line-height: 1.5;
		tab-size: 4;
	}

	.listing {
		list-style: none;
		margin: 22px 0 0;
		font-size: 13px;
		line-height: 1.5;
		white-space: pre;
		overflow-x: auto;
	}

	.listing li {
		padding: 0 8px;
		border-left: 2px solid transparent;
		color: var(--muted);
	}

	.listing .next {
		border-left-color: var(--accent);
		color: var(--bright);
		background: rgba(57, 211, 83, 0.06);
	}

	.controls input {
		width: 110px;
	}

	button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	dl {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 24px;
	}

	dt {
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}

	dd {
		color: var(--bright);
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}

	.output {
		flex-basis: 100%;
	}
</style>
