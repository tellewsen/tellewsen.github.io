/** The middle value, or the lower of the two middle values. */
export function median(values: number[]): number {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[(sorted.length - 1) >> 1];
}

export function mean(values: number[]): number {
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** How far everyone walks in total to meet at `point`. */
export function totalDistance(values: number[], point: number): number {
	return values.reduce((sum, value) => sum + Math.abs(value - point), 0);
}

/** The same with each distance squared, which punishes the long walks. */
export function totalSquared(values: number[], point: number): number {
	return values.reduce((sum, value) => sum + (value - point) ** 2, 0);
}
