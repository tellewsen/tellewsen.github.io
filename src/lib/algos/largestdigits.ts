/**
 * The largest number that can be made by keeping `keep` of the digits, in
 * their original order.
 */
export function largest(digits: string, keep: number): string {
	let spare = digits.length - keep;
	const kept: string[] = [];
	for (const digit of digits) {
		// A bigger digit is worth more than any smaller digit in front of it,
		// so throw those out for as long as there are digits to spare.
		while (spare > 0 && kept.length && kept.at(-1)! < digit) {
			kept.pop();
			spare--;
		}
		kept.push(digit);
	}
	// Digits that never rose, such as 9876, leave the spare ones at the end.
	return kept.slice(0, keep).join('');
}

/** The same choice as positions: which of the digits are kept. */
export function keptPositions(digits: string, keep: number): number[] {
	let spare = digits.length - keep;
	const kept: number[] = [];
	for (let i = 0; i < digits.length; i++) {
		while (spare > 0 && kept.length && digits[kept.at(-1)!] < digits[i]) {
			kept.pop();
			spare--;
		}
		kept.push(i);
	}
	return kept.slice(0, keep);
}
