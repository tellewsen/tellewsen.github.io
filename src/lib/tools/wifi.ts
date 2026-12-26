export interface WifiNetwork {
	ssid: string;
	password: string;
	encryption: 'WPA' | 'WEP' | 'None';
	hidden: boolean;
}

/**
 * The text a phone reads from a "join this Wi-Fi" QR code.
 * Format: section 7 of the WPA3 specification.
 */
export function wifiQrPayload({ ssid, password, encryption, hidden }: WifiNetwork): string {
	const type = encryption === 'None' ? 'nopass' : encryption;
	return `WIFI:T:${type};S:${ssid};P:${password};${hidden ? 'H:true;' : ''};`;
}
