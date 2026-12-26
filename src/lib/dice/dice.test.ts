import { describe, expect, it } from 'vitest';
import { nextFace, rollDie } from './dice.ts';

describe('nextFace', () => {
	it('starts a blank die at 1', () => {
		expect(nextFace(null)).toBe(1);
	});

	it('counts up and wraps from 6 to 1', () => {
		expect(nextFace(1)).toBe(2);
		expect(nextFace(5)).toBe(6);
		expect(nextFace(6)).toBe(1);
	});
});

describe('rollDie', () => {
	it('maps the random range onto the six faces', () => {
		expect(rollDie(() => 0)).toBe(1);
		expect(rollDie(() => 0.5)).toBe(4);
		expect(rollDie(() => 0.999)).toBe(6);
	});
});
