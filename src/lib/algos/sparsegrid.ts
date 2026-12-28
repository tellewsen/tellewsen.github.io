/** A rectangle of whole squares: its corner nearest the origin, and its size. */
export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A square's name in the map. A Map compares arrays by identity, so use text. */
export const at = (x: number, y: number) => `${x},${y}`;

/**
 * How many rectangles cover each square. Only squares that are covered get
 * an entry, so where the rectangles are costs nothing, only how big they are.
 */
export function coverage(rects: Rect[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const { x, y, width, height } of rects) {
		for (let dx = 0; dx < width; dx++) {
			for (let dy = 0; dy < height; dy++) {
				const square = at(x + dx, y + dy);
				counts.set(square, (counts.get(square) ?? 0) + 1);
			}
		}
	}
	return counts;
}

/** The smallest rectangle around everything stored, for when it has to be drawn. */
export function bounds(squares: Iterable<string>): Rect | null {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const square of squares) {
		const [x, y] = square.split(',').map(Number);
		minX = Math.min(minX, x);
		minY = Math.min(minY, y);
		maxX = Math.max(maxX, x);
		maxY = Math.max(maxY, y);
	}
	if (minX === Infinity) return null;
	return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
