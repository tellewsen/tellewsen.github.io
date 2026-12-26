import { describe, expect, it } from 'vitest';
import { wifiQrPayload } from './wifi.ts';

describe('wifiQrPayload', () => {
	it('encodes a WPA network', () => {
		expect(
			wifiQrPayload({ ssid: 'home', password: 'secret', encryption: 'WPA', hidden: false })
		).toBe('WIFI:T:WPA;S:home;P:secret;;');
	});

	it('marks open and hidden networks', () => {
		expect(wifiQrPayload({ ssid: 'cafe', password: '', encryption: 'None', hidden: true })).toBe(
			'WIFI:T:nopass;S:cafe;P:;H:true;;'
		);
	});

	it('escapes the characters the format reserves', () => {
		expect(
			wifiQrPayload({
				ssid: 'Tom; Jerry',
				password: 'a:b,c"d\\e',
				encryption: 'WPA',
				hidden: false
			})
		).toBe('WIFI:T:WPA;S:Tom\\; Jerry;P:a\\:b\\,c\\"d\\\\e;;');
	});
});
