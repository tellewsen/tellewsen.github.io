<script lang="ts">
	import code from '#lib/algos/congruences.ts?highlight';
	import { solve, type Congruence, type Solution } from '#lib/algos/congruences.ts';
	import T from '#lib/Tex.svelte';

	interface Light {
		period: string;
		first: string;
	}

	/** One stage of the sieve: the light it brought into line, and how. */
	interface Stage {
		light: number;
		/** Distance between the candidates tried. */
		stride: bigint;
		/** The candidates, in order; the last one is the hit. Null when none fits. */
		tried: bigint[] | null;
		count: bigint;
	}

	const MAX_LIGHTS = 6;
	/** Candidates listed per stage before the rest are elided. */
	const MAX_LISTED = 7;
	/** The timeline is drawn when the answer is at most this many seconds. */
	const MAX_TIMELINE = 400;
	const WIDTH = 680;
	const ROW = 24;
	const PAD = 12;

	let lights = $state<Light[]>([
		{ period: '5', first: '3' },
		{ period: '7', first: '1' },
		{ period: '9', first: '4' }
	]);

	const parsed = $derived.by((): { error?: string; congruences?: Congruence[] } => {
		const out: Congruence[] = [];
		for (const [i, { period, first }] of lights.entries()) {
			if (!/^\d{1,6}$/.test(period) || !/^\d{1,6}$/.test(first)) {
				return { error: `Light ${i + 1}: use whole numbers of at most 6 digits.` };
			}
			const modulus = BigInt(period);
			const remainder = BigInt(first);
			if (modulus < 1n) return { error: `Light ${i + 1}: the period must be at least 1.` };
			if (remainder >= modulus) {
				return { error: `Light ${i + 1}: the first flash must come before second ${period}.` };
			}
			out.push({ remainder, modulus });
		}
		return { congruences: out };
	});

	const stages = $derived.by(() => {
		const out: Stage[] = [];
		let before: Solution = { value: 0n, period: 1n };
		for (const light of (parsed.congruences ?? []).keys()) {
			const after = solve(parsed.congruences!.slice(0, light + 1));
			if (!after) {
				out.push({ light, stride: before.period, tried: null, count: 0n });
				break;
			}
			const count = (after.value - before.value) / before.period + 1n;
			const listed = count > BigInt(MAX_LISTED) ? MAX_LISTED - 1 : Number(count) - 1;
			const tried = Array.from(
				{ length: listed },
				(_, k) => before.value + BigInt(k) * before.period
			);
			out.push({ light, stride: before.period, tried: [...tried, after.value], count });
			before = after;
		}
		return out;
	});

	const answer = $derived(parsed.congruences ? solve(parsed.congruences) : null);
	const checks = $derived(stages.reduce((sum, { count }) => sum + count, 0n));

	const timeline = $derived.by(() => {
		if (!answer || !parsed.congruences || answer.value > BigInt(MAX_TIMELINE)) return null;
		const end = Math.max(Number(answer.value), 1);
		const x = (t: number | bigint) => PAD + (Number(t) / end) * (WIDTH - 2 * PAD);
		const rows = parsed.congruences.map(({ remainder, modulus }, i) => {
			const flashes = [];
			for (let t = Number(remainder); t <= end; t += Number(modulus)) flashes.push(x(t));
			return { y: PAD + i * ROW + ROW / 2, flashes, tried: (stages[i]?.tried ?? []).map(x) };
		});
		return { rows, hit: x(answer.value), height: 2 * PAD + rows.length * ROW };
	});

	const group = (n: bigint) => n.toLocaleString('en-US');

	function listTried({ tried, count }: Stage): string {
		if (!tried) return 'none fits';
		const shown = tried.map(group);
		if (count > BigInt(tried.length)) shown.splice(-1, 0, '…');
		return shown.join(', ');
	}
</script>

<h2>The problem</h2>
<p>
	Three lights blink. The first flashes every 5 seconds, starting at second 3. The second flashes
	every 7 seconds, starting at second 1. The third flashes every 9 seconds, starting at second 4.
	When do all three first flash in the same second?
</p>
<p>
	Written as congruences, the question is for the smallest <T tex="x" /> that leaves the right remainder
	for every period at once:
</p>
<T d tex={String.raw`x \equiv 3 \pmod 5, \qquad x \equiv 1 \pmod 7, \qquad x \equiv 4 \pmod 9`} />

<h2>The obvious way, and why it fails</h2>
<p>
	Try every second in turn and check all the lights. The answer can be as large as the periods
	multiplied together, though. For these three that is at most 315, which is fine. For ten lights
	with periods around 40 it is about 10<sup>16</sup> seconds to check.
</p>

<h2>The idea</h2>
<p>Bring the lights into line one at a time, and never give up what you already have.</p>
<ol>
	<li>
		Find a second when the first light flashes. Every later flash of that light is a whole number of
		its periods further on.
	</li>
	<li>
		So look only at those seconds, stepping by the first period, until the second light flashes too.
		From there, the moments when both flash are spaced by the two periods combined.
	</li>
	<li>Step by that combined period until the third light joins, and so on.</li>
</ol>
<p>
	The stride grows with every light brought in, and a light with period <T tex="m" /> needs at most
	<T tex="m" /> tries, because the candidates' remainders start repeating after that. The work is at most
	the periods <em>added</em> together, instead of multiplied.
</p>

<div class="card demo">
	<div class="lights">
		{#each lights as light, i (i)}
			<div class="light">
				<span class="name">Light {i + 1}</span>
				<label>
					every
					<input inputmode="numeric" bind:value={light.period} aria-label="Light {i + 1} period" />
					s
				</label>
				<label>
					first at
					<input
						inputmode="numeric"
						bind:value={light.first}
						aria-label="Light {i + 1} first flash"
					/>
					s
				</label>
				{#if lights.length > 1}
					<button
						type="button"
						onclick={() => lights.splice(i, 1)}
						aria-label="Remove light {i + 1}">×</button
					>
				{/if}
			</div>
		{/each}
		{#if lights.length < MAX_LIGHTS}
			<button type="button" onclick={() => lights.push({ period: '4', first: '0' })}
				>+ add a light</button
			>
		{/if}
	</div>

	{#if parsed.error}
		<p class="error" role="alert">{parsed.error}</p>
	{:else}
		<table>
			<thead>
				<tr>
					<th scope="col">Bringing in</th>
					<th scope="col">Stepping by</th>
					<th scope="col">Seconds tried</th>
				</tr>
			</thead>
			<tbody>
				{#each stages as stage (stage.light)}
					<tr>
						<th scope="row">Light {stage.light + 1}</th>
						<td>{group(stage.stride)}</td>
						<td data-testid="tried-{stage.light}">{listTried(stage)}</td>
					</tr>
				{/each}
			</tbody>
		</table>

		{#if answer}
			<p class="result">
				All flash at second <strong data-testid="answer">{group(answer.value)}</strong>, and every
				<span data-testid="period">{group(answer.period)}</span> seconds after. The sieve checked
				<strong>{group(checks)}</strong>
				{checks === 1n ? 'second' : 'seconds'}; trying every second would have checked
				{group(answer.value + 1n)}.
			</p>
		{:else}
			<p class="result" data-testid="never">
				These lights never all flash in the same second: light {stages.length} never flashes at any moment
				the earlier ones share.
			</p>
		{/if}

		{#if timeline}
			<svg
				viewBox="0 0 {WIDTH} {timeline.height}"
				role="img"
				aria-label="Timeline of each light's flashes up to the answer"
			>
				<line class="hit" x1={timeline.hit} x2={timeline.hit} y1="4" y2={timeline.height - 4} />
				{#each timeline.rows as { y, flashes, tried }, i (i)}
					<line class="axis" x1={PAD} x2={WIDTH - PAD} y1={y} y2={y} />
					{#each flashes as x (x)}
						<line class="flash" x1={x} x2={x} y1={y - 6} y2={y + 6} />
					{/each}
					{#each tried as x (x)}
						<circle class="tried" cx={x} cy={y} r="3.5" />
					{/each}
				{/each}
			</svg>
			<p class="caption">
				One row per light, a tick per flash. The dots are the seconds the sieve tried for that
				light.
			</p>
		{/if}
	{/if}
</div>

<h2>Why it works</h2>
<p>
	Suppose <T tex="x" /> and <T tex="x'" /> both suit the first few lights. Then their difference is a
	multiple of each of those periods, so it is a multiple of their least common multiple
	<T tex="L" />. And adding <T tex="L" /> to a moment that suits them gives another that does. So the
	moments that suit the lights so far are exactly
</p>
<T d tex={String.raw`x,\quad x + L,\quad x + 2L,\quad x + 3L,\quad \dots`} />
<p>
	and those are the only candidates worth trying for the next light. Among them, the remainders for
	the next period <T tex="m" /> repeat after <T tex={String.raw`m / \gcd(L, m)`} /> steps. If none of
	those fits, none ever will.
</p>
<p>
	When no two periods share a factor, every remainder turns up among the candidates, so there is
	always an answer and it is unique below the product of the periods. That is the
	<a href="https://en.wikipedia.org/wiki/Chinese_remainder_theorem">Chinese remainder theorem</a>.
	When periods do share a factor there may be no answer at all: a light that flashes on every 4th
	second starting at 0 is only ever on at even seconds, and one that flashes every 6th second
	starting at 1 only at odd ones. Try it above.
</p>

<h2>Variations</h2>
<ul>
	<li>
		If the condition is "light <T tex="i" /> flashes <T tex="k" /> seconds <em>after</em>
		<T tex="x" />", that is <T tex={String.raw`x \equiv -k`} />. The code takes negative remainders
		for this.
	</li>
	<li>
		Stepping costs up to <T tex="m" /> tries per light. That is nothing for periods in the hundreds, but
		for periods in the billions, use the extended Euclidean algorithm to compute how many steps are needed
		instead of taking them.
	</li>
</ul>

<h2>The code</h2>
{@html code}

<style>
	.demo {
		margin: 20px 0 8px;
	}

	.lights {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		margin-bottom: 18px;
	}

	.light {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px 14px;
		font-size: 13px;
	}

	.name {
		min-width: 56px;
		color: var(--bright);
	}

	.light label {
		color: var(--muted);
	}

	.light input {
		width: 76px;
		padding: 5px 8px;
		margin: 0 4px;
	}

	.light button {
		padding: 3px 9px;
	}

	.error {
		color: var(--accent3);
		margin: 0;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 12px;
		margin-bottom: 14px;
	}

	th,
	td {
		text-align: left;
		padding: 5px 14px 5px 0;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
	}

	thead th {
		font-weight: 400;
		color: var(--muted);
		white-space: nowrap;
	}

	tbody th {
		font-weight: 400;
		color: var(--bright);
		white-space: nowrap;
	}

	td {
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}

	.result {
		font-size: 13px;
		margin-bottom: 12px;
	}

	.result strong {
		color: var(--accent);
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.axis {
		stroke: var(--border);
	}

	.flash {
		stroke: var(--dim);
		stroke-width: 1.5;
	}

	.tried {
		fill: var(--accent2);
	}

	.hit {
		stroke: var(--accent);
		stroke-dasharray: 3 3;
	}

	.caption {
		color: var(--muted);
		font-size: 12px;
		margin: 6px 0 0;
	}
</style>
