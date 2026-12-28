import { describe, it, expect } from 'vitest';
import { contains, merge, size, type Range } from './intervals.ts';

describe('intervals', () => {
	it('joins overlapping, nested and touching ranges', () => {
		expect(
			merge([
				[10, 14],
				[1, 3],
				[12, 20],
				[4, 5],
				[30, 30],
				[13, 13]
			])
		).toEqual([
			[1, 5],
			[10, 20],
			[30, 30]
		]);
	});

	it('keeps ranges with a gap between them apart', () => {
		expect(
			merge([
				[1, 3],
				[5, 6]
			])
		).toEqual([
			[1, 3],
			[5, 6]
		]);
	});

	it('ignores empty ranges and leaves the input alone', () => {
		const input: Range[] = [
			[5, 2],
			[3, 4],
			[1, 3]
		];
		expect(merge(input)).toEqual([[1, 4]]);
		expect(input[1]).toEqual([3, 4]);
		expect(merge([])).toEqual([]);
	});

	it('agrees with marking every number, on random ranges', () => {
		let seed = 7;
		const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
		for (let round = 0; round < 200; round++) {
			const ranges = Array.from({ length: random(8) }, (): Range => {
				const start = random(40);
				return [start, start + random(8) - 1];
			});
			const marked = new Set<number>();
			for (const [start, end] of ranges) for (let n = start; n <= end; n++) marked.add(n);
			const merged = merge(ranges);
			expect(size(ranges)).toBe(marked.size);
			for (let n = -1; n < 50; n++) expect(contains(merged, n)).toBe(marked.has(n));
			for (let i = 1; i < merged.length; i++) {
				expect(merged[i][0]).toBeGreaterThan(merged[i - 1][1] + 1);
			}
		}
	});

	it('counts ranges far too long to mark', () => {
		expect(
			size([
				[1, 4e15],
				[2e15, 5e15]
			])
		).toBe(5e15);
	});
});
