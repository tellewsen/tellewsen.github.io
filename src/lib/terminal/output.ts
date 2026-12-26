// What a command hands back to the terminal: plain data, so commands can be
// tested without a DOM and the component decides how it all looks.

export interface Segment {
	text: string;
	/** `desc` is a second column that drops below the first on narrow screens. */
	kind?: 'key' | 'string' | 'muted' | 'error' | 'desc';
	/** Renders as a link. */
	href?: string;
	/** Renders as a button that runs this command. */
	run?: string;
}
export type Line = Segment[];

export interface Output {
	lines: Line[];
	/** Text offered by the copy button. */
	copy?: string;
	image?: { src: string; alt: string };
	/** ASCII art, never wrapped. `moving` drives it across the screen once. */
	art?: { text: string; alt: string; moving?: boolean };
	/** Site path to go to. */
	navigate?: string;
	clear?: boolean;
}

/** Thrown by a command given arguments it can't use; reported as its usage line. */
export class UsageError extends Error {}

export const plain = (text: string): Line => [{ text }];
export const muted = (text: string): Line => [{ text, kind: 'muted' }];
export const error = (text: string): Line => [{ text, kind: 'error' }];

/** A labelled value, in two columns. */
export const row = (key: string, value: string): Line => [
	{ text: key.padEnd(12), kind: 'key' },
	{ text: value }
];

/** Text shown as is, with a copy button. */
export const copyable = (text: string): Output => ({
	lines: text.split('\n').map(plain),
	copy: text
});
