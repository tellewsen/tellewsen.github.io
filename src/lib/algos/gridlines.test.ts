import { describe, it, expect } from 'vitest';
import { pointsBetween, pointsOnLine, stride } from './gridlines.ts';

describe('grid lines', () => {
	it('reduces the step to its smallest form', () => {
		expect(stride([0, 0], [6, 4])).toEqual([3, 2]);
		expect(stride([5, 5], [1, 5])).toEqual([-1, 0]);
		expect(stride([2, 9], [2, 3])).toEqual([0, -1]);
		expect(stride([0, 0], [7, 3])).toEqual([7, 3]);
		expect(stride([4, 4], [4, 4])).toEqual([0, 0]);
	});

	it('lists the grid points on a segment', () => {
		expect(pointsBetween([0, 0], [6, 4])).toEqual([
			[0, 0],
			[3, 2],
			[6, 4]
		]);
		expect(pointsBetween([3, 1], [0, 4])).toHaveLength(4);
		expect(pointsBetween([0, 0], [7, 3])).toHaveLength(2);
		expect(pointsBetween([2, 2], [2, 2])).toEqual([[2, 2]]);
	});

	it('agrees with testing every nearby point against the definition', () => {
		for (let dx = -6; dx <= 6; dx++) {
			for (let dy = -6; dy <= 6; dy++) {
				if (!dx && !dy) continue;
				const points = pointsBetween([10, 10], [10 + dx, 10 + dy]);
				// Check against the definition: on the segment and on the grid.
				let expected = 0;
				for (let x = 4; x <= 16; x++) {
					for (let y = 4; y <= 16; y++) {
						const cross = (x - 10) * dy - (y - 10) * dx;
						const along = (x - 10) * dx + (y - 10) * dy;
						if (cross === 0 && along >= 0 && along <= dx * dx + dy * dy) expected++;
					}
				}
				expect(points).toHaveLength(expected);
			}
		}
	});

	it('extends the line to the edges of the grid', () => {
		expect(pointsOnLine([4, 3], [6, 4], 10, 6)).toEqual([
			[0, 1],
			[2, 2],
			[4, 3],
			[6, 4],
			[8, 5]
		]);
		expect(pointsOnLine([1, 1], [1, 1], 5, 5)).toEqual([[1, 1]]);
		expect(pointsOnLine([0, 2], [3, 2], 4, 4)).toHaveLength(4);
	});
});
