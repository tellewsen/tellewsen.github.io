/** A point or a direction (x, y), read as the complex number x + yi. */
export type Vec = readonly [x: number, y: number];

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];

/** Complex multiplication: the angles add, the lengths multiply. */
export const multiply = (a: Vec, b: Vec): Vec => [
	a[0] * b[0] - a[1] * b[1],
	a[0] * b[1] + a[1] * b[0]
];

/** The number i: one step up. Multiplying by it is a quarter turn to the left. */
export const I: Vec = [0, 1];

/** `v` turned left by a number of quarter turns. Negative turns right. */
export function turn(v: Vec, quarters: number): Vec {
	for (let n = ((quarters % 4) + 4) % 4; n > 0; n--) v = multiply(v, I);
	return v;
}
