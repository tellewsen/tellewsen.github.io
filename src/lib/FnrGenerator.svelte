<script lang="ts">
	import moment from 'moment';
	import { getValidFnrs } from '#lib/tools/fnr.ts';

	const toRows = (fnrs: string[]) => {
		const chunkSize = 8;
		let fnr_rows: string[][] = [];
		for (let i = 0; i < fnrs.length; i += chunkSize) {
			fnr_rows.push(fnrs.slice(i, i + chunkSize));
		}
		return fnr_rows;
	};
	const getRandomDate = () => {
		const start = new Date('1854-01-01');
		const end = new Date('2039-12-31');
		return moment(
			new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
		).format('DD/MM/YYYY');
	};
	let fdate = '';
	$: validfnrs = toRows(getValidFnrs(moment(fdate, 'DD/MM/YYYY')));
</script>

<div>
	<div>
		<input bind:value={fdate} placeholder="DD/MM/YYYY" />
		<button
			on:click={() => {
				fdate = moment().format('DD/MM/YYYY');
			}}>Today</button
		>
		<button
			on:click={() => {
				fdate = getRandomDate();
			}}>Random</button
		>
	</div>
</div>

<table>
	<tbody>
		{#each validfnrs as fnr_row}
			<tr>
				{#each fnr_row as fnr}
					<td>{fnr}</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
