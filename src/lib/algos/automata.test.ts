import { describe, it, expect } from 'vitest';
import { around, settle, step } from './automata.ts';
import { moss, scatter } from './moss.ts';

const grid = (text: string) =>
	text.split('\n').map((line) => [...line.trim()].map((c) => c === '#'));
const show = (g: boolean[][]) =>
	g.map((line) => line.map((v) => (v ? '#' : '.')).join('')).join('\n');

describe('automata', () => {
	it('gives corners three neighbours, edges five and the rest eight', () => {
		const g = grid(`...
		                ...
		                ...`);
		expect(around(g, 0, 0)).toHaveLength(3);
		expect(around(g, 0, 1)).toHaveLength(5);
		expect(around(g, 1, 1)).toHaveLength(8);
	});

	it('changes every square at once, from the old grid', () => {
		// Every square takes the old value of the square to its left (the first
		// has only a right neighbour). Updating in place would smear the 1 along.
		const before = [[1, 2, 3, 4]];
		expect(step(before, (_, near) => near[0])).toEqual([[2, 1, 2, 3]]);
		expect(before).toEqual([[1, 2, 3, 4]]);
	});

	it('blinks a row of three under the game of life rule', () => {
		const life = (alive: boolean, near: boolean[]) => {
			const n = near.filter(Boolean).length;
			return n === 3 || (alive && n === 2);
		};
		const row = grid(`.....
		                  .###.
		                  .....`);
		const column = step(row, life);
		expect(show(column)).toBe('..#..\n..#..\n..#..');
		expect(show(step(column, life))).toBe(show(row));
		expect(settle(row, life, 20)).toMatchObject({ rounds: 20, settled: false });
	});

	it('settles moss into patches and reports how long it took', () => {
		const wall = scatter(12, 20, 42);
		const { grid: end, rounds, settled } = settle(wall, moss);
		expect(settled).toBe(true);
		expect(rounds).toBeGreaterThan(1);
		expect(step(end, moss)).toEqual(end);
		let state = wall;
		for (let i = 0; i < rounds; i++) state = step(state, moss);
		expect(state).toEqual(end);
		expect(scatter(12, 20, 42)).toEqual(wall);
	});
});
