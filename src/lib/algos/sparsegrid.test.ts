import { describe, it, expect } from 'vitest';
import { at, bounds, coverage, type Rect } from './sparsegrid.ts';

const contested = (rects: Rect[]) => [...coverage(rects).values()].filter((n) => n > 1).length;

describe('sparse grid', () => {
	it('counts how often each square is covered', () => {
		const counts = coverage([
			{ x: 0, y: 0, width: 3, height: 2 },
			{ x: 2, y: 1, width: 2, height: 2 }
		]);
		expect(counts.size).toBe(9);
		expect(counts.get(at(2, 1))).toBe(2);
		expect(counts.get(at(0, 0))).toBe(1);
		expect(counts.get(at(3, 0))).toBeUndefined();
	});

	it('does not care where the rectangles are', () => {
		const rects: Rect[] = [
			{ x: 1, y: 1, width: 4, height: 4 },
			{ x: 3, y: 3, width: 4, height: 4 },
			{ x: 4, y: 0, width: 2, height: 9 }
		];
		const far = rects.map((r) => ({ ...r, x: r.x - 5e9, y: r.y + 7e9 }));
		expect(contested(far)).toBe(contested(rects));
		expect(coverage(far).size).toBe(coverage(rects).size);
	});

	it('finds the box around the stored squares, negative ones included', () => {
		expect(bounds([at(-2, 5), at(3, -1), at(0, 0)])).toEqual({ x: -2, y: -1, width: 6, height: 7 });
		expect(bounds([])).toBeNull();
	});
});
