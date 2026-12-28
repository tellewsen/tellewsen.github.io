const CLOSER: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const CLOSERS = new Set(Object.values(CLOSER));

export type Check =
	/** Every bracket is closed, or `missing` is what it takes to close the open ones. */
	| { ok: true; missing: string }
	/** The bracket at `position` closes something that is not open. */
	| { ok: false; position: number; found: string; expected: string | null };

/**
 * Checks that brackets are closed in the reverse of the order they were
 * opened. The stack holds the brackets still open; only its top can be
 * closed next.
 */
export function check(text: string): Check {
	const open: string[] = [];
	for (let position = 0; position < text.length; position++) {
		const found = text[position];
		if (found in CLOSER) {
			open.push(found);
		} else if (CLOSERS.has(found)) {
			const expected = open.length ? CLOSER[open.at(-1)!] : null;
			if (found !== expected) return { ok: false, position, found, expected };
			open.pop();
		}
	}
	// What is left was opened and never closed: close the newest first.
	return {
		ok: true,
		missing: open
			.reverse()
			.map((bracket) => CLOSER[bracket])
			.join('')
	};
}
