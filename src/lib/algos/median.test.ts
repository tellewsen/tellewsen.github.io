import { describe, it, expect } from 'vitest';
import { mean, median, totalDistance, totalSquared } from './median.ts';

let seed = 17;
const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;

describe('median', () => {
	it('picks the middle value without changing the input', () => {
		const values = [9, 1, 5];
		expect(median(values)).toBe(5);
		expect(values).toEqual([9, 1, 5]);
		expect(median([4, 1, 3, 2])).toBe(2);
		expect(median([7])).toBe(7);
	});

	it('is where the total distance is smallest', () => {
		for (let round = 0; round < 100; round++) {
			const values = Array.from({ length: 1 + random(12) }, () => random(60));
			const best = Math.min(...Array.from({ length: 60 }, (_, p) => totalDistance(values, p)));
			expect(totalDistance(values, median(values))).toBe(best);
		}
	});

	it('is not moved by how far away the outliers are', () => {
		expect(median([1, 2, 3, 4, 1000])).toBe(median([1, 2, 3, 4, 5]));
	});
});

describe('mean', () => {
	it('is where the total squared distance is smallest', () => {
		for (let round = 0; round < 100; round++) {
			const values = Array.from({ length: 1 + random(12) }, () => random(60));
			const m = mean(values);
			const best = totalSquared(values, m);
			for (const nudge of [-1, -0.01, 0.01, 1]) {
				expect(totalSquared(values, m + nudge)).toBeGreaterThan(best);
			}
		}
	});
});
