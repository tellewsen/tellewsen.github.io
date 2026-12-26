import { base64Decode } from './b64.ts';

export interface DecodedJwt {
	header: Record<string, unknown>;
	payload: Record<string, unknown>;
}

function base64UrlDecode(str: string): string {
	// Fix padding and URL-safe characters
	str = str.replace(/-/g, '+').replace(/_/g, '/');
	while (str.length % 4 !== 0) str += '=';
	return base64Decode(str);
}

/** Decodes without verifying the signature. Throws with a readable message. */
export function decodeJwt(jwt: string): DecodedJwt {
	const parts = jwt.trim().split('.');
	if (parts.length !== 3) throw new Error('Invalid JWT format (must have 3 parts)');
	try {
		return {
			header: JSON.parse(base64UrlDecode(parts[0])),
			payload: JSON.parse(base64UrlDecode(parts[1]))
		};
	} catch (e) {
		throw new Error('Failed to decode JWT: ' + (e as Error).message);
	}
}
