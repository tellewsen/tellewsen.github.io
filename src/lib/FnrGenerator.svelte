<script lang="ts">
	import { formatDate, parseDate, toCalendarDate } from '#lib/tools/date.ts';
	import { getValidFnrs } from '#lib/tools/fnr.ts';

	const COLUMNS = 8;
	const FIRST_DAY = new Date('1854-01-01').getTime();
	const LAST_DAY = new Date('2039-12-31').getTime();

	let input = $state('');

	const rows = $derived.by(() => {
		const date = parseDate(input);
		const fnrs = date ? getValidFnrs(date) : [];
		return Array.from({ length: Math.ceil(fnrs.length / COLUMNS) }, (_, row) =>
			fnrs.slice(row * COLUMNS, (row + 1) * COLUMNS)
		);
	});

	function randomDay(): Date {
		return new Date(FIRST_DAY + Math.random() * (LAST_DAY - FIRST_DAY));
	}

	function fill(date: Date) {
		input = formatDate(toCalendarDate(date));
	}
</script>

<div>
	<input bind:value={input} placeholder="DD/MM/YYYY" aria-label="Birth date" />
	<button type="button" onclick={() => fill(new Date())}>Today</button>
	<button type="button" onclick={() => fill(randomDay())}>Random</button>
</div>

<table>
	<tbody>
		{#each rows as row}
			<tr>
				{#each row as fnr}
					<td>{fnr}</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
