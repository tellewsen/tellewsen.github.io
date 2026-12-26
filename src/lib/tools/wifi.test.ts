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
});
