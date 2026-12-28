import { describe, it, expect } from 'vitest';
import { fill, neighbours, regions } from './floodfill.ts';

const grid = (text: string) => text.split('\n').map((line) => [...line.trim()]);

const MAP = grid(`..##.
	                 .#...
	                 ##.#.
	                 ...##`);

describe('flood fill', () => {
	it('lists the neighbours inside the grid', () => {
		expect(neighbours(MAP, [0, 0])).toEqual([
			[1, 0],
			[0, 1]
		]);
		expect(neighbours(MAP, [1, 2])).toHaveLength(4);
		expect(neighbours(MAP, [3, 4])).toEqual([
			[2, 4],
			[3, 3]
		]);
	});

	it('fills along edges, not across corners', () => {
		expect(fill(MAP, [0, 0]).map(String).sort()).toEqual(['0,0', '0,1', '1,0']);
		expect(fill(MAP, [1, 2])).toHaveLength(9);
		expect(fill(MAP, [3, 0])).toHaveLength(9);
		expect(fill(MAP, [1, 1])).toHaveLength(3);
	});

	it('splits a grid into regions that cover it exactly once', () => {
		const found = regions(MAP);
		expect(found.map((region) => region.length).sort()).toEqual([2, 3, 3, 3, 9]);
		const cells = found.flat().map(String);
		expect(new Set(cells).size).toBe(20);
		expect(cells).toHaveLength(20);
	});

	it('fills a region too deep for recursion', () => {
		const size = 400;
		const big = Array.from({ length: size }, () => new Array<number>(size).fill(0));
		expect(fill(big, [0, 0])).toHaveLength(size * size);
		expect(regions(big)).toHaveLength(1);
	});
});
