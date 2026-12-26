// The profile the terminal opens with, drawn as syntax-highlighted JSON.
import { plain, type Line, type Segment } from './output.ts';

export const PROFILE_FILE = 'profile.json';

const str = (text: string): Segment => ({ text: `"${text}"`, kind: 'string' });
const comma: Segment = { text: ',' };
const field = (key: string, ...value: Segment[]): Line => [
	{ text: '  ' },
	{ text: `"${key}"`, kind: 'key' },
	{ text: ': ' },
	...value
];
const employer = (role: string, name: string, href: string): Segment[] => [
	{ text: `"${role} @ `, kind: 'string' },
	{ text: name, href },
	{ text: '"', kind: 'string' },
	comma
];
const list = (items: string[]): Segment[] => [
	{ text: '[' },
	...items.flatMap((item, i) => (i ? [{ text: ', ' }, str(item)] : [str(item)])),
	{ text: ']' }
];

export const PROFILE: Line[] = [
	plain('{'),
	field('name', str('Andreas Ellewsen'), comma),
	field('education', str('MSc Astronomy, University of Oslo (2018)'), comma),
	field('current', ...employer('Software Developer', 'Itera', 'https://itera.com')),
	field('prev', ...employer('5+ years', 'University of Oslo', 'https://uio.no')),
	field('stack', ...list(['Python', 'React', 'Svelte']), comma),
	field('interests', ...list(['backend arch', 'API design', 'video games'])),
	plain('}')
];
