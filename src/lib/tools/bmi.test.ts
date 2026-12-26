import { describe, expect, it } from 'vitest';
import { bmi, bmiCategory } from './bmi.ts';

describe('bmi', () => {
	it('divides weight by height squared, in metres', () => {
		expect(bmi(200, 80)).toBeCloseTo(20);
		expect(bmi(180, 81)).toBeCloseTo(25);
	});
});

describe('bmiCategory', () => {
	it('puts each boundary in the higher category', () => {
		expect(bmiCategory(18.4).label).toMatch(/^Underweight/);
		expect(bmiCategory(18.5).label).toMatch(/^Normal/);
		expect(bmiCategory(24.9).label).toMatch(/^Normal/);
		expect(bmiCategory(25).label).toMatch(/^Overweight/);
		expect(bmiCategory(30).label).toMatch(/^Obese/);
		expect(bmiCategory(60).label).toMatch(/^Obese/);
	});
});
