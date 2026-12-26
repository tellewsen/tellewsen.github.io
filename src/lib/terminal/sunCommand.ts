import { dayLength, daysSinceJ2000, sunPosition, sunState } from '#lib/sun/sun.ts';
import { row, UsageError, type Output } from './output.ts';

const OSLO = { latitude: 59.91, longitude: 10.75 };
const HOUR_MS = 3.6e6;

const clock = (ms: number) =>
	new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** Where the sun is right now, and today's sunrise and sunset, for `lat lon` or Oslo. */
export function sun(arg: string): Output {
	const nums = arg ? arg.split(/[\s,]+/).map(Number) : [OSLO.latitude, OSLO.longitude];
	const [latitude, longitude] = nums;
	if (nums.length !== 2 || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) {
		throw new UsageError();
	}
	const now = new Date();
	const { altitude, azimuth } = sunPosition(now, { latitude, longitude });

	// Solar noon is where the hour angle is zero; sunrise and sunset sit half a day length away.
	const midnight = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	const meanNoon = midnight + (12 - longitude / 15) * HOUR_MS;
	const { eot, delta } = sunState(daysSinceJ2000(new Date(meanNoon)));
	const noon = meanNoon - (eot / 60) * HOUR_MS;
	const hours = dayLength(latitude, delta);
	const minutes = Math.round(hours * 60);

	const height =
		altitude < 0
			? `${(-altitude).toFixed(1)}° below the horizon`
			: `${altitude.toFixed(1)}° above the horizon`;
	const lines = [
		row('place', arg ? `${latitude}, ${longitude}` : 'Oslo'),
		row('now', `${height}, azimuth ${azimuth.toFixed(0)}°`)
	];
	if (hours === 24) lines.push(row('today', 'midnight sun'));
	else if (hours === 0) lines.push(row('today', 'polar night'));
	else {
		lines.push(
			row('sunrise', clock(noon - (hours / 2) * HOUR_MS)),
			row('sunset', clock(noon + (hours / 2) * HOUR_MS)),
			row('day length', `${Math.floor(minutes / 60)}h ${minutes % 60}m`)
		);
	}
	lines.push([
		{ text: 'times are in your time zone · ', kind: 'muted' },
		{ text: 'more', href: '/utils/sun' }
	]);
	return { lines };
}
