import type { Line, Output } from './commands.ts';

// Left out of `help` and tab completion on purpose.

const say = (...lines: string[]): Output => ({ lines: lines.map((text): Line => [{ text }]) });
const fail = (text: string): Output => ({ lines: [[{ text, kind: 'error' }]] });
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const SYNODIC_MONTH = 29.530588;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = [
	'🌑 new moon',
	'🌒 waxing crescent',
	'🌓 first quarter',
	'🌔 waxing gibbous',
	'🌕 full moon',
	'🌖 waning gibbous',
	'🌗 last quarter',
	'🌘 waning crescent'
];

/** Mean phase, which strays up to about 14 hours from the real one. */
export function moon(date: Date): Output {
	const days = (date.getTime() - NEW_MOON) / 86_400_000;
	const cycle = (((days / SYNODIC_MONTH) % 1) + 1) % 1;
	const lit = Math.round(((1 - Math.cos(2 * Math.PI * cycle)) / 2) * 100);
	const untilFull = ((((0.5 - cycle) % 1) + 1) % 1) * SYNODIC_MONTH;
	return say(
		`${PHASES[Math.round(cycle * 8) % 8]}, about ${lit}% lit`,
		`next full moon in about ${Math.round(untilFull)} days`
	);
}

const FORTUNES = [
	'You will find the bug one minute after asking for help.',
	'It works on my machine. Your machine is not my machine.',
	'The light from that star left before your framework was invented. Both may be gone now.',
	'In astronomy, being within a factor of ten counts as agreement.',
	'Everything heavier than helium is a metal. Do not tell the chemists.',
	'There is no cloud tonight. Good for telescopes, bad for backends.',
	'A cache invalidation is in your future. Or was it your past?',
	'Clear skies.'
];

function wrap(text: string, width: number): string[] {
	const lines = [''];
	for (const word of text.split(/\s+/)) {
		for (const part of word.match(new RegExp(`.{1,${width}}`, 'gu')) ?? []) {
			const last = lines[lines.length - 1];
			if (!last) lines[lines.length - 1] = part;
			else if (last.length + 1 + part.length <= width) lines[lines.length - 1] += ` ${part}`;
			else lines.push(part);
		}
	}
	return lines;
}

function cowsay(arg: string): Output {
	const said = arg || 'moo';
	const lines = wrap(said, 28);
	const width = Math.max(...lines.map((line) => line.length));
	const text = [
		` ${'_'.repeat(width + 2)}`,
		...lines.map((line) => `| ${line.padEnd(width)} |`),
		` ${'-'.repeat(width + 2)}`,
		'    \\   ^__^',
		'     \\  (oo)\\_______',
		'        (__)\\       )\\/\\',
		'            ||----w |',
		'            ||     ||'
	].join('\n');
	return { lines: [], art: { text, alt: `A cow saying: ${said}` } };
}

const TRAIN = String.raw`
      ====        ________
  _D _|  |_______/        \__I_I_____
   |(_)---  |   H\________/ |   |
   /     |  |   H  |  |     |   |
  |      |  |   H  |__--------------|
  | ________|___H__/__|_____/[][]~\_|
  |/ |   |-----------I_____I [][] []|
__/ =| o |=-~~\  /~~\  /~~\  /~~\ __|
 |/-=|___|=    ||    ||    ||    |__|
  \_/      \O=====O=====O=====O/  \_/`.slice(1);

const editor = () =>
	pick([
		() => say('Opened. Now try to leave.'),
		() => say('This site is read-only, which makes quitting much easier.'),
		() => say('No editor here, so at least you are not stuck in one. Hint: :q')
	])();
const quit = () => say('You were not in vim. Good reflexes, though.');
const leave = () => say('There is no exit. There is, however, a tab with an × on it.');
const greet = () => say('Hello, guest.');

export const EASTER_EGGS: Record<string, (arg: string) => Output> = {
	sudo: (arg) =>
		arg === 'make me a sandwich'
			? say('Okay.')
			: fail('guest is not in the sudoers file. This incident will be reported.'),
	make: (arg) =>
		arg === 'me a sandwich'
			? say('What? Make it yourself.')
			: fail(`make: *** No rule to make target '${arg || 'all'}'. Stop.`),
	rm: (arg) =>
		/^-\w*r/.test(arg)
			? say('Deleting everything…', 'Done. Luckily it is a static site. Refresh to restore.')
			: fail('rm: read-only file system'),
	whoami: () => say('guest'),
	pwd: () => say('/home/guest'),
	echo: (arg) => say(arg),
	ping: () => say('pong'),
	hello: greet,
	hi: greet,
	hei: () => say('Hei hei.'),
	vim: editor,
	vi: editor,
	nano: editor,
	emacs: editor,
	':q': quit,
	':q!': quit,
	':wq': quit,
	exit: leave,
	logout: leave,
	coffee: () => fail("418 I'm a teapot"),
	42: () => say('Yes, but what was the question?'),
	xyzzy: () => say('Nothing happens.'),
	curl: () => say('Run this one in your own terminal: curl https://ellewsen.no'),
	moon: () => moon(new Date()),
	fortune: () => say(pick(FORTUNES)),
	cowsay,
	sl: () => ({
		lines: [[{ text: 'You probably meant ' }, { text: 'ls', run: 'ls' }]],
		art: { text: TRAIN, alt: 'A steam locomotive driving past', moving: true }
	})
};
