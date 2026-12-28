import { describe, it, expect } from 'vitest';
import { compareKeys, sortBy } from './sortkeys.ts';
import { bestFirst, rank, shape } from './dicehands.ts';

describe('sort keys', () => {
	it('compares position by position, the shorter first on a tie', () => {
		expect(compareKeys([1, 2], [1, 3])).toBeLessThan(0);
		expect(compareKeys([2], [1, 9, 9])).toBeGreaterThan(0);
		expect(compareKeys([1, 2], [1, 2])).toBe(0);
		expect(compareKeys([1], [1, 0])).toBeLessThan(0);
		expect(compareKeys(['b', 1], ['a', 9])).toBeGreaterThan(0);
	});

	it('sorts by several things at once and leaves the input alone', () => {
		const people = [
			{ name: 'Kari', age: 41 },
			{ name: 'Ola', age: 29 },
			{ name: 'Anne', age: 41 }
		];
		const sorted = sortBy(people, (p) => [-p.age, p.name]);
		expect(sorted.map((p) => p.name)).toEqual(['Anne', 'Kari', 'Ola']);
		expect(people[0].name).toBe('Kari');
	});

	it('works the key out once per item', () => {
		let calls = 0;
		sortBy(
			Array.from({ length: 200 }, (_, i) => (i * 37) % 200),
			(n) => {
				calls++;
				return [n];
			}
		);
		expect(calls).toBe(200);
	});
});

describe('dice hands', () => {
	it('gives each kind of roll its shape', () => {
		expect(shape([4, 4, 4, 4, 4])).toEqual([5]);
		expect(shape([2, 5, 2, 5, 2])).toEqual([3, 2]);
		expect(shape([1, 6, 3, 6, 1])).toEqual([2, 2, 1]);
		expect(shape([1, 2, 3, 4, 6])).toEqual([1, 1, 1, 1, 1]);
	});

	it('ranks shapes in the usual order', () => {
		const rolls = [
			[1, 2, 3, 4, 6],
			[3, 3, 5, 5, 5],
			[2, 2, 2, 2, 2],
			[6, 6, 1, 2, 3],
			[4, 4, 4, 4, 1],
			[1, 1, 6, 6, 3],
			[5, 5, 5, 1, 2]
		];
		expect(bestFirst(rolls).map((roll) => shape(roll).join(''))).toEqual([
			'5',
			'41',
			'32',
			'311',
			'221',
			'2111',
			'11111'
		]);
	});

	it('splits rolls of the same shape by their dice', () => {
		expect(rank([3, 3, 3, 6, 6])).toEqual([3, 2, 3, 3, 3, 6, 6]);
		const [first, second, third] = bestFirst([
			[2, 2, 2, 6, 6],
			[5, 5, 5, 1, 1],
			[5, 1, 5, 2, 5].map((d) => (d === 1 ? 2 : d))
		]);
		expect(first).toEqual([5, 2, 5, 2, 5]);
		expect(second).toEqual([5, 5, 5, 1, 1]);
		expect(third).toEqual([2, 2, 2, 6, 6]);
	});
});
