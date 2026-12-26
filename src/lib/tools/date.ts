/** A day on the calendar, with no time or time zone attached. */
export interface CalendarDate {
	year: number;
	/** 1–12. */
	month: number;
	day: number;
}

const FORMATS: { pattern: RegExp; order: (keyof CalendarDate)[] }[] = [
	{ pattern: /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/, order: ['day', 'month', 'year'] },
	{ pattern: /^(\d{4})-(\d{2})-(\d{2})$/, order: ['year', 'month', 'day'] }
];

function exists({ year, month, day }: CalendarDate): boolean {
	const date = new Date(Date.UTC(year, month - 1, day));
	// Years 0–99 would land in the 1900s; nothing here needs them.
	return (
		date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
	);
}

/** Reads `dd/mm/yyyy`, `dd.mm.yyyy` or `yyyy-mm-dd`. Null for anything else, or a day that doesn't exist. */
export function parseDate(text: string): CalendarDate | null {
	for (const { pattern, order } of FORMATS) {
		const match = text.trim().match(pattern);
		if (!match) continue;
		const date = Object.fromEntries(
			order.map((part, i) => [part, Number(match[i + 1])])
		) as unknown as CalendarDate;
		return exists(date) ? date : null;
	}
	return null;
}

/** `dd/mm/yyyy`. */
export function formatDate({ year, month, day }: CalendarDate): string {
	return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/** The calendar day of an instant, in the local time zone. */
export function toCalendarDate(date: Date): CalendarDate {
	return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}
