<script lang="ts">
	import code from '#lib/algos/rotation.ts?highlight';
	import robotCode from '#lib/algos/robot.ts?highlight';
	import { obey, START, type Command } from '#lib/algos/robot.ts';
	import type { Vec } from '#lib/algos/rotation.ts';
	import T from '#lib/Tex.svelte';

	/** The grid always shows at least this far from the origin. */
	const MIN_REACH = 4;
	const CELL = 28;

	let commands = $state<Command[]>([2, 'L', 3, 'L', 1]);

	const trail = $derived.by(() => {
		const robots = [START];
		for (const command of commands) robots.push(obey(robots.at(-1)!, command));
		return robots;
	});
	const robot = $derived(trail.at(-1)!);
	const reach = $derived(
		Math.max(MIN_REACH, ...trail.flatMap(({ position }) => position.map(Math.abs))) + 1
	);
	const ticks = $derived(Array.from({ length: 2 * reach + 1 }, (_, i) => (i - reach) * CELL));
	const path = $derived(trail.map(({ position: [x, y] }) => `${x * CELL},${-y * CELL}`).join(' '));
	// Screen angle of the heading: SVG's y axis points down.
	const angle = $derived((Math.atan2(-robot.heading[1], robot.heading[0]) * 180) / Math.PI);

	/** (3, -2) as "3 − 2i". */
	function complex([x, y]: Vec): string {
		const imaginary = Math.abs(y) === 1 ? 'i' : `${Math.abs(y)}i`;
		if (!y) return `${x + 0}`.replace('-', '−');
		if (!x) return `${y < 0 ? '−' : ''}${imaginary}`;
		return `${x} ${y < 0 ? '−' : '+'} ${imaginary}`.replace('-', '−');
	}
</script>

<h2>The problem</h2>
<p>
	A robot on a grid follows instructions: go forward so many squares, turn left, turn right. Where
	does it end up, and which way is it facing?
</p>

<h2>The obvious way, and what is wrong with it</h2>
<p>
	Keep the heading as a name or a number, north, east, south, west, and a table saying which comes
	after which when you turn. Moving forward then needs a second table, from heading to a change in x
	and y.
</p>
<p>
	It works, but it is two tables that have to agree, and it stops working when the thing to turn is
	not one of four directions. If the instruction is "swing the point 10 east and 1 north of you a
	quarter turn to the left", the tables have nothing to say, and the usual result is a block of
	cases with signs swapped by trial and error.
</p>

<h2>The idea</h2>
<p>
	Read a point <T tex="(x, y)" /> as the complex number <T tex="x + yi" />. Multiplying by
	<T tex="i" /> gives
</p>
<T d tex={String.raw`i\,(x + yi) = -y + xi`} />
<p>
	which is the point <T tex="(-y, x)" />: the same point, a quarter turn to the left about the
	origin. East becomes north, north becomes west. Do it four times and you are back, because
	<T tex="i^4 = 1" />. A right turn is a multiplication by <T tex="-i" />.
</p>
<p>
	So the heading is a number, turning is a multiplication, and going forward is an addition:
	position plus distance times heading. No tables, and no cases.
</p>

<div class="card demo">
	<div class="controls">
		<button type="button" onclick={() => commands.push(1)}>Forward</button>
		<button type="button" onclick={() => commands.push('L')}>Left</button>
		<button type="button" onclick={() => commands.push('R')}>Right</button>
		<button type="button" onclick={() => (commands = [])}>Reset</button>
	</div>

	<div class="view">
		<svg
			viewBox="{-reach * CELL} {-reach * CELL} {2 * reach * CELL} {2 * reach * CELL}"
			role="img"
			aria-label="The robot's path on the grid"
		>
			{#each ticks as t (t)}
				<line
					class="grid"
					class:axis={t === 0}
					x1={t}
					x2={t}
					y1={-reach * CELL}
					y2={reach * CELL}
				/>
				<line
					class="grid"
					class:axis={t === 0}
					y1={t}
					y2={t}
					x1={-reach * CELL}
					x2={reach * CELL}
				/>
			{/each}
			<polyline class="path" points={path} />
			<polygon
				class="robot"
				points="11,0 -7,7 -7,-7"
				transform="translate({robot.position[0] * CELL} {-robot.position[1] *
					CELL}) rotate({angle})"
			/>
		</svg>

		<dl>
			<dt>Position</dt>
			<dd data-testid="position">{complex(robot.position)}</dd>
			<dt>Heading</dt>
			<dd data-testid="heading">{complex(robot.heading)}</dd>
		</dl>
	</div>
	<p class="note">East is 1 and north is i. Left multiplies the heading by i, right by −i.</p>
</div>

<h2>Beyond quarter turns</h2>
<p>
	Nothing above needed the vector to be one of the four directions. The point 10 east and 1 north
	turns left to 1 west and 10 north by the same multiplication.
</p>
<p>
	Nor does the turn have to be a quarter. Multiplying by
	<T tex={String.raw`\cos\theta + i\sin\theta`} /> turns by any angle <T
		tex={String.raw`\theta`}
	/>, and multiplying two such numbers adds their angles. Quarter turns are the special case where
	the cosine and sine are 0 and ±1, which is why they keep whole numbers whole.
</p>
<p>
	One thing to watch: this assumes y points up. On a screen, or in a grid read from a file, y
	usually points down, and then multiplying by <T tex="i" /> turns right.
</p>

<h2>The code</h2>
<p>
	Some languages have complex numbers built in, and there a turn is literally
	<code>heading *= 1j</code>. Without them, the multiplication is one line:
</p>
{@html code}
<p>The robot is then:</p>
{@html robotCode}

<style>
	.view {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 20px;
	}

	svg {
		width: 100%;
		max-width: 320px;
		height: auto;
	}

	.grid {
		stroke: var(--border);
	}

	.grid.axis {
		stroke: var(--dim);
	}

	.path {
		fill: none;
		stroke: var(--accent2);
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.robot {
		fill: var(--accent);
	}

	dl {
		font-size: 13px;
	}

	dt {
		color: var(--muted);
		font-size: 11px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	dd {
		color: var(--bright);
		margin-bottom: 12px;
		font-size: 16px;
	}
</style>
