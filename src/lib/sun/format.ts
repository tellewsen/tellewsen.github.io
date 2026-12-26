// Time formatting for the sun page.

/** Clock time "13:05" for minutes after midnight, wrapped into one day. */
export function hhmm(minutes: number): string {
	const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Signed offset "+3:41" or "−14:12" for a number of minutes. */
export function mmss(minutes: number): string {
	const s = Math.round(Math.abs(minutes) * 60);
	return `${minutes < 0 ? '−' : '+'}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Duration "18 h 49 min" for a number of hours. */
export function hoursMinutes(hours: number): string {
	const m = Math.round(hours * 60);
	return `${Math.floor(m / 60)} h ${m % 60} min`;
}
