export type RangeResult = {
	version: 4 | 6;
	ip: string;
	cidr: number;
	network: string;
	broadcast?: string;
	firstUsable: string;
	lastUsable: string;
	usableCount?: number;
	error?: string;
};

// IPv4 helpers
function isIpv4(ip: string): boolean {
	const octets = ip.split('.');
	return octets.length === 4 && octets.every((o) => /^\d{1,3}$/.test(o) && Number(o) <= 255);
}

function ipToInt(ip: string): number {
	return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
}

function intToIp(int: number): string {
	return [(int >>> 24) & 0xff, (int >>> 16) & 0xff, (int >>> 8) & 0xff, int & 0xff].join('.');
}

function ipv4Range(ip: string, cidr: number): RangeResult {
	const ipInt = ipToInt(ip);
	const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
	const network = ipInt & mask;
	const broadcast = network | (~mask >>> 0);
	const usableCount = cidr === 32 ? 0 : cidr === 31 ? 2 : 2 ** (32 - cidr) - 2;

	const first = cidr >= 31 ? network : network + 1;
	const last = cidr >= 31 ? broadcast : broadcast - 1;

	return {
		version: 4,
		ip,
		cidr,
		network: intToIp(network),
		broadcast: intToIp(broadcast),
		firstUsable: intToIp(first),
		lastUsable: intToIp(last),
		usableCount
	};
}

// IPv6 helpers
function isIpv6(ip: string): boolean {
	return /^[0-9a-f:]+$/i.test(ip) && URL.canParse(`http://[${ip}]`);
}

function expandIpv6(ip: string): string {
	const parts = ip.split('::');
	const head = parts[0]?.split(':') ?? [];
	const tail = parts[1]?.split(':') ?? [];
	const missing = 8 - (head.length + tail.length);
	const full = [...head, ...Array(missing).fill('0'), ...tail];
	return full.map((part) => part.padStart(4, '0')).join(':');
}

function ipv6ToBigInt(ip: string): bigint {
	return expandIpv6(ip)
		.split(':')
		.reduce((acc, part) => (acc << 16n) + BigInt(`0x${part}`), 0n);
}

function bigIntToIpv6(big: bigint): string {
	const parts: string[] = [];
	for (let i = 0; i < 8; i++) {
		const shift = BigInt((7 - i) * 16);
		parts.push(((big >> shift) & 0xffffn).toString(16));
	}
	// Compress zeros
	return parts.join(':').replace(/(:0)+(:|$)/, '::');
}

function ipv6Range(ip: string, cidr: number): RangeResult {
	const ipBig = ipv6ToBigInt(ip);
	const mask = (1n << 128n) - (1n << BigInt(128 - cidr));
	const network = ipBig & mask;
	const last = network | (~mask & ((1n << 128n) - 1n));

	return {
		version: 6,
		ip,
		cidr,
		network: bigIntToIpv6(network),
		firstUsable: bigIntToIpv6(network),
		lastUsable: bigIntToIpv6(last)
	};
}

/** Throws on anything that is not a valid address and prefix length. */
export function parseIpRange(input: string): RangeResult {
	const match = input.trim().match(/^([^/]+)\/(\d{1,3})$/);
	if (!match) throw new Error('Expected address/prefix');
	const ip = match[1];
	const cidr = parseInt(match[2]);

	if (ip.includes(':')) {
		// IPv6
		if (cidr > 128) throw new Error('Invalid CIDR');
		if (!isIpv6(ip)) throw new Error('Invalid IPv6 address');
		return ipv6Range(ip, cidr);
	} else {
		// IPv4
		if (cidr > 32) throw new Error('Invalid CIDR');
		if (!isIpv4(ip)) throw new Error('Invalid IPv4 address');
		return ipv4Range(ip, cidr);
	}
}
