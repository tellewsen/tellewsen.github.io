import { describe, it, expect } from 'vitest';
import { I, multiply, turn, type Vec } from './rotation.ts';
import { obey, START, type Command } from './robot.ts';

// 0 and -0 are the same place.
const tidy = (v: Vec) => v.map((n) => n + 0);

describe('rotation', () => {
	it('has i squared equal to -1', () => {
		expect(tidy(multiply(I, I))).toEqual([-1, 0]);
	});

	it('turns east to north to west to south and back', () => {
		const seen = [0, 1, 2, 3, 4].map((quarters) => tidy(turn([1, 0], quarters)));
		expect(seen).toEqual([
			[1, 0],
			[0, 1],
			[-1, 0],
			[0, -1],
			[1, 0]
		]);
	});

	it('turns right with negative quarters, and any vector, not just unit ones', () => {
		expect(tidy(turn([10, 1], -1))).toEqual([1, -10]);
		expect(tidy(turn([10, 1], 2))).toEqual([-10, -1]);
		expect(tidy(turn([10, 1], -7))).toEqual(tidy(turn([10, 1], 1)));
	});

	it('agrees with sines and cosines', () => {
		for (let quarters = -5; quarters <= 5; quarters++) {
			const angle = (quarters * Math.PI) / 2;
			const [x, y] = turn([3, 2], quarters);
			expect(x).toBeCloseTo(3 * Math.cos(angle) - 2 * Math.sin(angle));
			expect(y).toBeCloseTo(3 * Math.sin(angle) + 2 * Math.cos(angle));
		}
	});

	it('drives a robot', () => {
		const commands: Command[] = [3, 'L', 2, 'L', 5, 'R', 1];
		const end = commands.reduce(obey, START);
		expect(tidy(end.position)).toEqual([-2, 3]);
		expect(tidy(end.heading)).toEqual([0, 1]);
	});
});
