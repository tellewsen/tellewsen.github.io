import { describe, it, expect } from 'vitest';
import { evolve, step, tally, total } from './buckets.ts';

/** The slow way: keep every item. */
function naive<S>(items: S[], next: (state: S) => S[], generations: number): S[] {
	for (let i = 0; i < generations; i++) items = items.flatMap(next);
	return items;
}

// A cell divides when its timer runs out; the newborn starts two higher.
const divide = (timer: number) => (timer > 0 ? [timer - 1] : [2, 4]);

describe('buckets', () => {
	it('tallies items by state', () => {
		expect(tally([3, 1, 3, 3])).toEqual(
			new Map([
				[3, 3n],
				[1, 1n]
			])
		);
	});

	it('agrees with keeping the whole list', () => {
		const start = [4, 0, 2, 2];
		for (let generations = 0; generations <= 18; generations++) {
			expect(evolve(start, divide, generations)).toEqual(
				tally(naive(start, divide, generations).sort())
			);
		}
	});

	it('breeds Fibonacci rabbits', () => {
		const breed = (pair: string) => (pair === 'young' ? ['adult'] : ['adult', 'young']);
		const months = [1, 2, 3, 4, 5, 6, 7].map((n) => total(evolve(['young'], breed, n)));
		expect(months).toEqual([1n, 2n, 3n, 5n, 8n, 13n, 21n]);
	});

	it('stays exact far beyond what a list could hold', () => {
		// Every item doubles: 2^200 items in one bucket.
		expect(total(evolve(['x'], (s) => [s, s], 200))).toBe(2n ** 200n);
	});

	it('merges items that reach the same state by different routes', () => {
		const counts = step(tally(['ab', 'cb']), (pair) => [pair[1] + 'x']);
		expect(counts).toEqual(new Map([['bx', 2n]]));
	});
});
