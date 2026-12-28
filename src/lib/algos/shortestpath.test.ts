import { describe, it, expect } from 'vitest';
import { cheapestRoute, MinHeap } from './shortestpath.ts';
import { easiestWalk } from './terrain.ts';

describe('MinHeap', () => {
	it('pops in priority order', () => {
		const heap = new MinHeap<number>();
		let seed = 11;
		const values = Array.from({ length: 500 }, () => (seed = (seed * 48271) % 2147483647) % 1000);
		values.forEach((value) => heap.push(value, value));
		expect(heap.size).toBe(500);
		const popped = values.map(() => heap.pop());
		expect(popped).toEqual([...values].sort((a, b) => a - b));
		expect(heap.pop()).toBeUndefined();
	});
});

describe('cheapestRoute', () => {
	const roads: Record<string, [string, number][]> = {
		a: [
			['b', 7],
			['c', 2]
		],
		b: [['d', 1]],
		c: [
			['b', 3],
			['d', 8]
		],
		d: [],
		island: []
	};
	const edges = (town: string) => roads[town];

	it('prefers a cheap detour to an expensive direct road', () => {
		expect(cheapestRoute('a', 'd', edges)).toEqual({ cost: 6, path: ['a', 'c', 'b', 'd'] });
	});

	it('handles a route to itself and no route at all', () => {
		expect(cheapestRoute('a', 'a', edges)).toEqual({ cost: 0, path: ['a'] });
		expect(cheapestRoute('a', 'island', edges)).toBeNull();
		expect(cheapestRoute('d', 'a', edges)).toBeNull();
	});
});

describe('easiestWalk', () => {
	it('goes round high ground', () => {
		const walk = easiestWalk([
			[1, 9, 1, 1],
			[1, 9, 1, 9],
			[1, 1, 1, 1]
		]);
		expect(walk?.cost).toBe(5);
		expect(walk?.path.map(String)).toEqual(['0,0', '1,0', '2,0', '2,1', '2,2', '2,3']);
	});

	it('agrees with trying every walk on small random maps', () => {
		let seed = 3;
		const random = () => ((seed = (seed * 48271) % 2147483647) % 9) + 1;
		for (let round = 0; round < 30; round++) {
			const effort = Array.from({ length: 4 }, () => Array.from({ length: 4 }, random));
			// Bellman-Ford style: relax every square until nothing improves.
			const best = effort.map((row) => row.map(() => Infinity));
			best[0][0] = 0;
			for (let changed = true; changed;) {
				changed = false;
				for (let r = 0; r < 4; r++) {
					for (let c = 0; c < 4; c++) {
						for (const [nr, nc] of [
							[r - 1, c],
							[r + 1, c],
							[r, c - 1],
							[r, c + 1]
						]) {
							if (best[nr]?.[nc] === undefined) continue;
							if (best[nr][nc] + effort[r][c] < best[r][c]) {
								best[r][c] = best[nr][nc] + effort[r][c];
								changed = true;
							}
						}
					}
				}
			}
			const walk = easiestWalk(effort)!;
			expect(walk.cost).toBe(best[3][3]);
			expect(walk.path.slice(1).reduce((sum, [r, c]) => sum + effort[r][c], 0)).toBe(walk.cost);
		}
	});
});
