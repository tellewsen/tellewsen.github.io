import type { Post } from '#lib/posts.ts';
import { EASTER_EGGS } from './easterEggs.ts';
import { UTILS } from '#lib/utils.ts';
import { base64Decode, base64Encode } from '#lib/tools/b64.ts';
import { parseIpRange } from '#lib/tools/cidr.ts';
import { decodeJwt } from '#lib/tools/jwt.ts';
import { generateUuid } from '#lib/tools/uuid.ts';
import { dayLength, daysSinceJ2000, sunPosition, sunState } from '#lib/sun/sun.ts';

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

interface Command {
	usage: string;
	desc: string;
	/** `arg` is everything after the command name, unquoted. */
	run: (arg: string, posts: Post[]) => Output | Promise<Output>;
}

const PROFILE_FILE = 'profile.json';
const OSLO = { latitude: 59.91, longitude: 10.75 };

const plain = (text: string): Line => [{ text }];
const copyable = (text: string): Output => ({ lines: text.split('\n').map(plain), copy: text });
const row = (key: string, value: string): Line => [
	{ text: key.padEnd(12), kind: 'key' },
	{ text: value }
];
const usageError = (name: string) => new Error(`usage: ${COMMANDS[name].usage}`);

const str = (text: string): Segment => ({ text: `"${text}"`, kind: 'string' });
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
	{ text: ',' }
];
const list = (items: string[]): Segment[] => [
	{ text: '[' },
	...items.flatMap((item, i) => (i ? [{ text: ', ' }, str(item)] : [str(item)])),
	{ text: ']' }
];

export const PROFILE: Line[] = [
	plain('{'),
	field('name', str('Andreas Ellewsen'), { text: ',' }),
	field('education', str('MSc Astronomy, University of Oslo (2018)'), { text: ',' }),
	field('current', ...employer('Software Developer', 'Itera', 'https://itera.com')),
	field('prev', ...employer('5+ years', 'University of Oslo', 'https://uio.no')),
	field('stack', ...list(['Python', 'React', 'Svelte']), { text: ',' }),
	field('interests', ...list(['backend arch', 'API design', 'video games'])),
	plain('}')
];

const cleanPath = (path: string) => path.replace(/^~?\/+|^~$/, '').replace(/\/+$/, '');

/** Site path for `posts/20261101`, `~/utils/qr`, or a bare `20261101` / `qr`. */
function resolvePage(arg: string, posts: Post[]): string | null {
	const path = cleanPath(arg);
	if (path === '' || path === 'home') return '/';
	if (path === 'posts' || path === 'utils') return `/${path}`;
	for (const { slug } of posts) {
		if (path === slug || path === `posts/${slug}`) return `/posts/${slug}`;
	}
	for (const { name } of UTILS) {
		if (path === name || path === `utils/${name}`) return `/utils/${name}`;
	}
	return null;
}

const postLine = (post: Post): Line => [
	{ text: `${post.date.slice(0, 10)}  `, kind: 'muted' },
	{ text: post.title, href: `/posts/${post.slug}` }
];
const utilLine = ({ name, desc }: (typeof UTILS)[number]): Line => [
	{ text: name, href: `/utils/${name}` },
	{ text: ' '.repeat(Math.max(1, 15 - name.length)) },
	{ text: desc, kind: 'desc' }
];

function open(arg: string, posts: Post[]): Output {
	const page = resolvePage(arg, posts);
	if (!page) throw new Error(`no such page: ${arg}`);
	return { lines: [[{ text: `opening ${page}`, kind: 'muted' }]], navigate: page };
}

const clock = (ms: number) =>
	new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function sun(arg: string): Output {
	const nums = arg ? arg.split(/[\s,]+/).map(Number) : [OSLO.latitude, OSLO.longitude];
	const [latitude, longitude] = nums;
	if (nums.length !== 2 || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) {
		throw usageError('sun');
	}
	const now = new Date();
	const { altitude, azimuth } = sunPosition(now, { latitude, longitude });

	// Solar noon is where the hour angle is zero; sunrise and sunset sit half a day length away.
	const midnight = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	const { eot, delta } = sunState(
		daysSinceJ2000(new Date(midnight + (12 - longitude / 15) * 3.6e6))
	);
	const noon = midnight + (12 - longitude / 15 - eot / 60) * 3.6e6;
	const hours = dayLength(latitude, delta);
	const minutes = Math.round(hours * 60);

	const lines = [
		row('place', arg ? `${latitude}, ${longitude}` : 'Oslo'),
		row('now', `${altitude.toFixed(1)}° above the horizon, azimuth ${azimuth.toFixed(0)}°`)
	];
	if (altitude < 0) {
		lines[1] = row(
			'now',
			`${(-altitude).toFixed(1)}° below the horizon, azimuth ${azimuth.toFixed(0)}°`
		);
	}
	if (hours === 24) lines.push(row('today', 'midnight sun'));
	else if (hours === 0) lines.push(row('today', 'polar night'));
	else {
		lines.push(
			row('sunrise', clock(noon - hours * 1.8e6)),
			row('sunset', clock(noon + hours * 1.8e6)),
			row('day length', `${Math.floor(minutes / 60)}h ${minutes % 60}m`)
		);
	}
	lines.push([
		{ text: 'times are in your time zone · ', kind: 'muted' },
		{ text: 'more', href: '/utils/sun' }
	]);
	return { lines };
}

export const COMMANDS: Record<string, Command> = {
	help: {
		usage: 'help',
		desc: 'list commands',
		run: () => ({
			lines: [
				...Object.entries(COMMANDS).map(([name, { usage, desc }]): Line => [
					{ text: name, run: usage.includes('<') ? undefined : name, kind: 'key' },
					{ text: usage.slice(name.length).padEnd(27 - name.length) },
					{ text: desc, kind: 'desc' }
				]),
				[{ text: 'tab completes, ↑/↓ recall. Everything runs in your browser.', kind: 'muted' }],
				[{ text: 'Not every command is on this list.', kind: 'muted' }]
			]
		})
	},
	ls: {
		usage: 'ls [posts|utils]',
		desc: 'list pages',
		run: (arg, posts) => {
			switch (cleanPath(arg)) {
				case '':
					return {
						lines: [
							[{ text: 'posts/', run: 'ls posts' }],
							[{ text: 'utils/', run: 'ls utils' }],
							[{ text: PROFILE_FILE, run: `cat ${PROFILE_FILE}` }]
						]
					};
				case 'posts':
					return { lines: posts.map(postLine) };
				case 'utils':
					return { lines: UTILS.map(utilLine) };
				default:
					throw new Error(`no such directory: ${arg}`);
			}
		}
	},
	open: { usage: 'open <page>', desc: 'go to a page (also: cd)', run: open },
	cat: {
		usage: 'cat <file|post>',
		desc: 'print the profile or a post summary',
		run: (arg, posts) => {
			if (!arg) throw usageError('cat');
			if (cleanPath(arg) === PROFILE_FILE) return { lines: PROFILE };
			const page = resolvePage(arg, posts);
			const post = posts.find(({ slug }) => page === `/posts/${slug}`);
			if (!post) throw new Error(`no such file: ${arg}`);
			return { lines: [postLine(post), ...(post.summary ? [plain(post.summary)] : [])] };
		}
	},
	grep: {
		usage: 'grep <text>',
		desc: 'search post titles, summaries and utils',
		run: (arg, posts) => {
			if (!arg) throw usageError('grep');
			const hit = (...texts: (string | undefined)[]) =>
				texts.some((text) => text?.toLowerCase().includes(arg.toLowerCase()));
			const lines = [
				...posts.filter((p) => hit(p.title, p.summary)).map(postLine),
				...UTILS.filter((u) => hit(u.name, u.desc)).map(utilLine)
			];
			return { lines: lines.length ? lines : [[{ text: 'no matches', kind: 'muted' }]] };
		}
	},
	uuid: {
		usage: 'uuid [count]',
		desc: 'random v4 UUIDs',
		run: (arg) => {
			const count = arg ? Number(arg) : 1;
			if (!Number.isInteger(count) || count < 1 || count > 100) {
				throw new Error('count must be 1–100');
			}
			return copyable(Array.from({ length: count }, generateUuid).join('\n'));
		}
	},
	b64: {
		usage: 'b64 [-d] <text>',
		desc: 'base64 encode, or decode with -d',
		run: (arg) => {
			const decode = /^-d(\s|$)/.test(arg);
			const text = decode ? unquote(arg.slice(2).trim()) : arg;
			if (!text) throw usageError('b64');
			if (!decode) return copyable(base64Encode(text));
			try {
				return copyable(base64Decode(text));
			} catch {
				throw new Error('not valid base64');
			}
		}
	},
	jwt: {
		usage: 'jwt <token>',
		desc: 'decode a JWT (signature not checked)',
		run: (arg) => {
			if (!arg) throw usageError('jwt');
			const { header, payload } = decodeJwt(arg);
			const out = copyable(JSON.stringify({ header, payload }, null, 2));
			const exp = typeof payload?.exp === 'number' ? new Date(payload.exp * 1000) : null;
			if (exp && !isNaN(exp.getTime())) {
				const expired = exp.getTime() <= Date.now();
				out.lines.push([
					{
						text: `${expired ? 'expired' : 'expires'} ${exp.toISOString()}`,
						kind: expired ? 'error' : 'muted'
					}
				]);
			}
			return out;
		}
	},
	cidr: {
		usage: 'cidr <ip/prefix>',
		desc: 'network range, IPv4 or IPv6',
		run: (arg) => {
			if (!arg) throw usageError('cidr');
			const r = parseIpRange(arg);
			const lines = [row('network', `${r.network}/${r.cidr}`)];
			if (r.broadcast) lines.push(row('broadcast', r.broadcast));
			lines.push(row('first', r.firstUsable), row('last', r.lastUsable));
			if (r.usableCount !== undefined) lines.push(row('usable', String(r.usableCount)));
			return { lines };
		}
	},
	qr: {
		usage: 'qr <text>',
		desc: 'make a QR code',
		run: async (arg) => {
			if (!arg) throw usageError('qr');
			const { default: QRCode } = await import('qrcode');
			const svg = await QRCode.toString(arg, { type: 'svg', margin: 2 });
			return {
				lines: [],
				image: { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: `QR code for ${arg}` }
			};
		}
	},
	fnr: {
		usage: 'fnr <dd/mm/yyyy>',
		desc: 'a valid test fødselsnummer for a date',
		run: async (arg) => {
			const [{ default: moment }, { getValidFnrs }] = await Promise.all([
				import('moment'),
				import('#lib/tools/fnr.ts')
			]);
			const date = moment(arg, ['DD/MM/YYYY', 'DD.MM.YYYY', 'YYYY-MM-DD'], true);
			if (!date.isValid()) throw usageError('fnr');
			const fnrs = getValidFnrs(date);
			if (!fnrs.length) throw new Error('the year must be 1854–2039');
			return copyable(fnrs[Math.floor(Math.random() * fnrs.length)]);
		}
	},
	sun: { usage: 'sun [lat lon]', desc: 'where the sun is now (default: Oslo)', run: sun },
	clear: { usage: 'clear', desc: 'clear the screen', run: () => ({ lines: [], clear: true }) }
};

function unquote(text: string): string {
	const match = text.match(/^(["'])(.*)\1$/s);
	return match ? match[2] : text;
}

/** Runs one command line. Failures come back as an error line, never as a rejection. */
export async function execute(input: string, posts: Post[]): Promise<Output> {
	const [, name, rest] = input.trim().match(/^(\S*)\s*(.*)$/s)!;
	if (!name) return { lines: [] };
	try {
		if (name === 'cd') return open(unquote(rest), posts);
		if (Object.hasOwn(COMMANDS, name)) return await COMMANDS[name].run(unquote(rest), posts);
		if (Object.hasOwn(EASTER_EGGS, name)) return EASTER_EGGS[name](unquote(rest));
		// Utilities too big for a prompt, such as yatzy, open their page.
		if (!rest && UTILS.some((util) => util.name === name)) return open(name, posts);
		return {
			lines: [
				[
					{ text: `command not found: ${name}. Try `, kind: 'error' },
					{ text: 'help', run: 'help' }
				]
			]
		};
	} catch (e) {
		return { lines: [[{ text: `${name}: ${(e as Error).message}`, kind: 'error' }]] };
	}
}

/** Tab completion: the extended input, plus the candidates when it is ambiguous. */
export function complete(input: string, posts: Post[]): { input: string; options: string[] } {
	const [, head, word] = input.match(/^(.*?)(\S*)$/s)!;
	const command = head.trim();
	let pool: string[] = [];
	if (!command) {
		pool = [...new Set([...Object.keys(COMMANDS), 'cd', ...UTILS.map((u) => u.name)])];
	} else if (command === 'ls') {
		pool = ['posts', 'utils'];
	} else if (['open', 'cd', 'cat'].includes(command)) {
		const postPaths = posts.map((p) => `posts/${p.slug}`);
		pool =
			command === 'cat'
				? [PROFILE_FILE, ...postPaths]
				: ['posts', 'utils', ...postPaths, ...UTILS.map((u) => `utils/${u.name}`)];
	}
	const options = pool.filter((option) => option.startsWith(word));
	if (!options.length) return { input, options };
	if (options.length === 1) return { input: `${head}${options[0]} `, options: [] };
	let prefix = options[0];
	for (const option of options) {
		while (!option.startsWith(prefix)) prefix = prefix.slice(0, -1);
	}
	return { input: head + prefix, options };
}
