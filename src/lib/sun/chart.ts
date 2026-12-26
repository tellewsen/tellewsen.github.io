// Axis and day-of-year helpers shared by the sun page's SVG charts.

const DAY_MS = 86_400_000;

/** Day-of-year index (0 = 1 January) of the first day of each month. */
export function monthStarts(year: number): number[] {
	const newYear = Date.UTC(year, 0, 1);
	return Array.from({ length: 12 }, (_, month) => (Date.UTC(year, month, 1) - newYear) / DAY_MS);
}

/** "21 Jun" for a day-of-year index. */
export function dateLabel(year: number, day: number): string {
	return new Date(Date.UTC(year, 0, 1 + day)).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});
}

const KEY_STEPS: Record<string, number> = {
	ArrowLeft: -1,
	ArrowRight: 1,
	PageDown: -30,
	PageUp: 30
};

/**
 * The day a key press moves the selection to, wrapping round the year, or
 * null for keys that don't move it. Lets a chart double as a date slider.
 */
export function steppedDay(key: string, selected: number, days: number): number | null {
	if (!Object.hasOwn(KEY_STEPS, key)) return null;
	return (((selected + KEY_STEPS[key]) % days) + days) % days;
}

/** Evenly spaced values from `from` to `to` inclusive. */
export function range(from: number, to: number, step: number): number[] {
	const out = [];
	for (let v = from; v <= to; v += step) out.push(v);
	return out;
}

/** About five round-numbered ticks that cover [min, max]. */
export function niceTicks(min: number, max: number): number[] {
	if (max - min < 1e-9) [min, max] = [min - 1, max + 1];
	const raw = (max - min) / 5;
	const magnitude = 10 ** Math.floor(Math.log10(raw));
	const step = [1, 2, 2.5, 5, 10].map((f) => f * magnitude).find((s) => s >= raw) ?? raw;
	const out: number[] = [];
	for (let v = Math.floor(min / step) * step; v <= max + step * 0.999; v += step) {
		out.push(Math.round(v * 1e6) / 1e6);
	}
	return out;
}
