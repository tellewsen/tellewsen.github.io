import { describe, it, expect } from 'vitest';
import { ALGOS, TAGS } from './algos.ts';

describe('ALGOS', () => {
	it('has unique slugs', () => {
		expect(new Set(ALGOS.map((algo) => algo.slug)).size).toBe(ALGOS.length);
	});

	it('lists tags in the order of TAGS', () => {
		for (const { tags } of ALGOS) {
			const order = tags.map((tag) => TAGS.indexOf(tag));
			expect(order).toEqual([...order].sort((a, b) => a - b));
			expect(tags.length).toBeGreaterThan(0);
		}
	});

	it('lists puzzles oldest first', () => {
		for (const { seenIn } of ALGOS) {
			const dates = seenIn.map(({ year, day }) => year * 100 + day);
			expect(dates).toEqual([...dates].sort((a, b) => a - b));
		}
		expect(ALGOS.find((algo) => algo.slug === 'buckets')!.seenIn.map((p) => p.year)).toEqual([
			2020, 2021, 2021, 2023, 2025
		]);
	});
});
