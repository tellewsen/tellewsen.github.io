export interface WifiNetwork {
	ssid: string;
	password: string;
	encryption: 'WPA' | 'WEP' | 'None';
	hidden: boolean;
}

/** Backslash-escapes the characters the format gives a meaning to. */
const escape = (value: string) => value.replace(/[\\;,:"]/g, '\\$&');

/**
 * The text a phone reads from a "join this Wi-Fi" QR code.
 * Format: section 7 of the WPA3 specification.
 */
export function wifiQrPayload({ ssid, password, encryption, hidden }: WifiNetwork): string {
	const type = encryption === 'None' ? 'nopass' : encryption;
	return `WIFI:T:${type};S:${escape(ssid)};P:${escape(password)};${hidden ? 'H:true;' : ''};`;
}
