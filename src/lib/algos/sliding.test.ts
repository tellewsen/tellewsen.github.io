import { describe, it, expect } from 'vitest';
import { firstDistinctRun, runWithSum, windowSums } from './sliding.ts';

let seed = 5;
const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('windowSums', () => {
	it('sums every window', () => {
		expect(windowSums([1, 2, 3, 4, 5], 2)).toEqual([3, 5, 7, 9]);
		expect(windowSums([1, 2, 3], 3)).toEqual([6]);
		expect(windowSums([1, 2, 3], 4)).toEqual([]);
		expect(windowSums([4, -1, 7], 1)).toEqual([4, -1, 7]);
	});

	it('agrees with adding each window up from scratch', () => {
		for (let round = 0; round < 50; round++) {
			const values = Array.from({ length: random(30) }, () => random(21) - 10);
			const width = 1 + random(8);
			const slow = [];
			for (let i = 0; i + width <= values.length; i++) slow.push(sum(values.slice(i, i + width)));
			expect(windowSums(values, width)).toEqual(slow);
		}
	});
});

describe('firstDistinctRun', () => {
	it('finds the first run without repeats', () => {
		expect(firstDistinctRun([...'aabcbd'], 3)).toBe(1);
		expect(firstDistinctRun([...'aabcbd'], 4)).toBe(-1);
		expect(firstDistinctRun([...'abab'], 3)).toBe(-1);
		expect(firstDistinctRun([...'abc'], 1)).toBe(0);
	});

	it('agrees with checking each window as a set', () => {
		for (let round = 0; round < 100; round++) {
			const items = Array.from({ length: random(25) }, () => random(6));
			const width = 1 + random(5);
			let slow = -1;
			for (let i = 0; i + width <= items.length && slow < 0; i++) {
				if (new Set(items.slice(i, i + width)).size === width) slow = i;
			}
			expect(firstDistinctRun(items, width)).toBe(slow);
		}
	});
});

describe('runWithSum', () => {
	it('finds a run adding up to the target', () => {
		expect(runWithSum([4, 2, 7, 1, 3, 9], 11)).toEqual([2, 5]);
		expect(runWithSum([4, 2, 7], 4)).toEqual([0, 1]);
		expect(runWithSum([4, 2, 7], 5)).toBeNull();
		expect(runWithSum([], 3)).toBeNull();
	});

	it('agrees with trying every run', () => {
		for (let round = 0; round < 200; round++) {
			const values = Array.from({ length: random(15) }, () => 1 + random(9));
			const target = 1 + random(30);
			let slow: [number, number] | null = null;
			for (let end = 1; end <= values.length && !slow; end++) {
				for (let start = 0; start < end && !slow; start++) {
					if (sum(values.slice(start, end)) === target) slow = [start, end];
				}
			}
			expect(runWithSum(values, target)).toEqual(slow);
		}
	});
});
