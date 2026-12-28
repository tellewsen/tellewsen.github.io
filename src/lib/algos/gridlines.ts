export type Point = readonly [x: number, y: number];

function gcd(a: number, b: number): number {
	while (b) [a, b] = [b, a % b];
	return Math.abs(a);
}

/**
 * The smallest step along the line from `a` to `b` that lands on grid points:
 * the difference between them with every common factor divided out.
 */
export function stride(a: Point, b: Point): Point {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const shared = gcd(dx, dy) || 1;
	return [dx / shared, dy / shared];
}

/** Every grid point on the segment from `a` to `b`, both ends included. */
export function pointsBetween(a: Point, b: Point): Point[] {
	const [sx, sy] = stride(a, b);
	const points: Point[] = [a];
	while (points.at(-1)![0] !== b[0] || points.at(-1)![1] !== b[1]) {
		const [x, y] = points.at(-1)!;
		points.push([x + sx, y + sy]);
	}
	return points;
}

/**
 * Every grid point on the whole line through `a` and `b` that lies inside a
 * grid of the given size, in order along the line.
 */
export function pointsOnLine(a: Point, b: Point, width: number, height: number): Point[] {
	const [sx, sy] = stride(a, b);
	if (!sx && !sy) return [a];
	const inside = ([x, y]: Point) => x >= 0 && x < width && y >= 0 && y < height;
	// Walk back to where the line enters the grid, then forward to where it leaves.
	let [x, y] = a;
	while (inside([x - sx, y - sy])) [x, y] = [x - sx, y - sy];
	const points: Point[] = [];
	for (; inside([x, y]); [x, y] = [x + sx, y + sy]) points.push([x, y]);
	return points;
}
