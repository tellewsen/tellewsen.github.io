<script lang="ts">
	import 'katex/dist/katex.min.css';
	import {
		EARTH,
		daysSinceJ2000,
		dayLength,
		hourAngle,
		sunPosition,
		sunState,
		toHorizon,
		type Orbit,
		type Vec3
	} from '#lib/sun/sun.ts';
	import SkyDome from '#lib/sun/SkyDome.svelte';
	import YearChart from '#lib/sun/YearChart.svelte';
	import AnalemmaChart from '#lib/sun/AnalemmaChart.svelte';
	import Derivation from '#lib/sun/Derivation.svelte';
	import { hhmm, hoursMinutes, mmss } from '#lib/sun/format.ts';
	import UtilPage from '#lib/UtilPage.svelte';

	const COLORS = { helix: '#3987e5', day: '#d95926', analemma: '#199e70' };

	const PLACES = [
		{ name: 'Oslo', latitude: 59.91, longitude: 10.75, tz: 1 },
		{ name: 'Tromsø', latitude: 69.65, longitude: 18.96, tz: 1 },
		{ name: 'Greenwich', latitude: 51.48, longitude: 0, tz: 0 },
		{ name: 'Quito (equator)', latitude: -0.18, longitude: -78.47, tz: -5 },
		{ name: 'Sydney', latitude: -33.87, longitude: 151.21, tz: 10 },
		{ name: 'North Pole', latitude: 90, longitude: 0, tz: 0 }
	];

	const DAY_MS = 86_400_000;

	let latitude = $state(59.91);
	let longitude = $state(10.75);
	/** Clock offset from UT, hours (standard time; no daylight saving). */
	let tz = $state(1);
	let year = $state(new Date().getUTCFullYear());
	/** Clock time, minutes after local midnight. */
	let minutes = $state(12 * 60);
	let obliquity = $state(EARTH.obliquity);
	let eccentricity = $state(EARTH.eccentricity);
	let showHelix = $state(true);
	let showDay = $state(true);
	let showAnalemma = $state(true);

	// The date and turn sliders hold what was picked; `day` and `turns` are
	// those values kept inside the chosen year, which may be a day shorter.
	let pickedDay = $state(
		Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 1)) / DAY_MS)
	);
	let pickedTurns = $state(365);

	const daysInYear = $derived((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS);
	/** Day of the year, 0 = 1 January. */
	const day = $derived(Math.min(pickedDay, daysInYear - 1));
	/** Turns of the year helix; equal to the number of days for the real sky. */
	const turns = $derived(Math.min(pickedTurns, daysInYear));

	const lat = $derived(clamp(Number(latitude) || 0, -90, 90));
	const lon = $derived(clamp(Number(longitude) || 0, -180, 180));
	const obs = $derived({ latitude: lat, longitude: lon });
	const orbit = $derived<Orbit>({
		obliquity: Number(obliquity),
		eccentricity: Number(eccentricity)
	});

	// The year as a helix: the orbit advances over the year while the sky
	// spins `turns` times. With turns = days in the year this is the real sky.
	const helix = $derived.by((): Vec3[] => {
		const steps = turns * 72;
		const n0 = daysSinceJ2000(instant(0, 0));
		const pts: Vec3[] = [];
		for (let k = 0; k <= steps; k++) {
			const s = k / steps;
			const st = sunState(n0 + s * daysInYear, orbit);
			const clock = (s * turns * 24) % 24;
			pts.push(toHorizon(hourAngle(clock - tz, lon, st.eot), st.delta, lat));
		}
		return pts;
	});

	const dayPath = $derived(
		Array.from({ length: 145 }, (_, k) => sunPosition(instant(day, k * 10), obs, orbit).vec)
	);
	const yearAtClock = $derived(
		Array.from({ length: daysInYear }, (_, d) => sunPosition(instant(d, minutes), obs, orbit))
	);
	const analemma = $derived(yearAtClock.map((p) => p.vec));
	const now = $derived(sunPosition(instant(day, minutes), obs, orbit));
	const length = $derived(dayLength(lat, now.delta));
	const solarNoon = $derived(12 * 60 + tz * 60 - lon * 4 - now.eot);

	const delta = $derived(yearAtClock.map((p) => p.delta));
	const eotSeries = $derived([
		{ name: 'Equation of time', color: COLORS.helix, values: yearAtClock.map((p) => p.eot) },
		{
			name: 'Eccentricity part (L − λ)',
			color: COLORS.day,
			values: yearAtClock.map((p) => p.eotEccentricity),
			minor: true
		},
		{
			name: 'Tilt part (λ − α)',
			color: COLORS.analemma,
			values: yearAtClock.map((p) => p.eotObliquity),
			minor: true
		}
	]);

	const dateText = $derived(
		instant(day, 0).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
	);
	const tzText = $derived(`UTC${tz >= 0 ? '+' : '−'}${Math.abs(tz)}`);

	function clamp(v: number, lo: number, hi: number) {
		return Math.max(lo, Math.min(hi, v));
	}

	/** UT instant for a day of the year and a local clock time. */
	function instant(d: number, min: number): Date {
		return new Date(Date.UTC(year, 0, 1 + d) + (min - tz * 60) * 60_000);
	}

	function pickPlace(p: (typeof PLACES)[number]) {
		latitude = p.latitude;
		longitude = p.longitude;
		tz = p.tz;
	}

	function resetOrbit() {
		obliquity = EARTH.obliquity;
		eccentricity = EARTH.eccentricity;
	}
</script>

<UtilPage name="sun" title="Sun path">
	<p class="intro">
		The path of the sun across your sky through a day and a year. Each day the sun moves along a
		circle, and over a year those circles join into a helix that winds up and down between the
		tropics. If you look at the same clock time every day you get a figure-8, the analemma. The full
		derivation is below the charts. Drag the dome to turn it.
	</p>

	<div class="card controls">
		<div class="places">
			{#each PLACES as p (p.name)}
				<button
					type="button"
					class="chip"
					class:on={lat === p.latitude && lon === p.longitude}
					onclick={() => pickPlace(p)}>{p.name}</button
				>
			{/each}
		</div>
		<div class="fields">
			<label>
				<span>Latitude °</span>
				<input type="number" min="-90" max="90" step="0.01" bind:value={latitude} />
			</label>
			<label>
				<span>Longitude °E</span>
				<input type="number" min="-180" max="180" step="0.01" bind:value={longitude} />
			</label>
			<label>
				<span>Clock UTC±h</span>
				<input type="number" min="-12" max="14" step="0.5" bind:value={tz} />
			</label>
			<label>
				<span>Year</span>
				<input type="number" min="1950" max="2100" step="1" bind:value={year} />
			</label>
		</div>
		<label class="slider">
			<span>Date <b>{dateText}</b></span>
			<input type="range" min="0" max={daysInYear - 1} step="1" bind:value={pickedDay} />
		</label>
		<label class="slider">
			<span>Clock time <b>{hhmm(minutes)}</b> {tzText}</span>
			<input type="range" min="0" max="1435" step="5" bind:value={minutes} />
		</label>
	</div>

	<div class="card dome-card">
		<div class="toggles">
			<label class="toggle"
				><input type="checkbox" bind:checked={showDay} /><span
					class="swatch"
					style:background={COLORS.day}
				></span>This day</label
			>
			<label class="toggle"
				><input type="checkbox" bind:checked={showHelix} /><span
					class="swatch"
					style:background={COLORS.helix}
				></span>Whole year (helix)</label
			>
			<label class="toggle"
				><input type="checkbox" bind:checked={showAnalemma} /><span
					class="swatch"
					style:background={COLORS.analemma}
				></span>Analemma at {hhmm(minutes)}</label
			>
			<span class="toggle"><span class="sun-dot"></span>Sun now</span>
			<span class="toggle"
				><span class="swatch" style:background="#6e7681"></span>Celestial equator</span
			>
		</div>
		<SkyDome
			latitude={lat}
			helix={showHelix ? helix : []}
			dayPath={showDay ? dayPath : []}
			analemma={showAnalemma ? analemma : []}
			analemmaIndex={day}
			sun={now.vec}
		/>
		<p class="hint">
			Faint lines are below the horizon or on the far side of the dome. The grey axis through you
			points at the celestial pole, and every daily circle is centred on it.
		</p>
	</div>

	<div class="stats">
		<div class="card stat">
			<div class="stat-label">Altitude</div>
			<div class="stat-value">{now.altitude.toFixed(1)}°</div>
		</div>
		<div class="card stat">
			<div class="stat-label">Azimuth</div>
			<div class="stat-value">{now.azimuth.toFixed(1)}°</div>
		</div>
		<div class="card stat">
			<div class="stat-label">Declination <span class="sym">δ</span></div>
			<div class="stat-value">{now.delta.toFixed(2)}°</div>
		</div>
		<div class="card stat">
			<div class="stat-label">Equation of time</div>
			<div class="stat-value">{mmss(now.eot)}</div>
		</div>
		<div class="card stat">
			<div class="stat-label">Solar noon</div>
			<div class="stat-value">{hhmm(solarNoon)}</div>
		</div>
		<div class="card stat">
			<div class="stat-label">Day length</div>
			<div class="stat-value">
				{length === 24 ? 'midnight sun' : length === 0 ? 'polar night' : hoursMinutes(length)}
			</div>
		</div>
	</div>

	<div class="card what-if">
		<div class="what-if-head">
			<span>What if? Change the orbit</span>
			<button type="button" onclick={resetOrbit}>Reset to Earth</button>
		</div>
		<label class="slider">
			<span>Axial tilt ε <b>{Number(obliquity).toFixed(2)}°</b></span>
			<input type="range" min="0" max="45" step="0.01" bind:value={obliquity} />
		</label>
		<label class="slider">
			<span>Eccentricity e <b>{Number(eccentricity).toFixed(4)}</b></span>
			<input type="range" min="0" max="0.2" step="0.0001" bind:value={eccentricity} />
		</label>
		<label class="slider">
			<span
				>Helix turns per year <b>{turns}</b>
				{turns === daysInYear ? '(real: one per day)' : '(spaced out to show the spiral)'}</span
			>
			<input type="range" min="4" max={daysInYear} step="1" bind:value={pickedTurns} />
		</label>
	</div>

	<div class="card">
		<YearChart
			series={[{ name: 'Declination', color: COLORS.helix, values: delta }]}
			{year}
			selected={day}
			label="Declination δ (°): sin δ = sin ε sin λ"
			format={(v) => `${v.toFixed(2)}°`}
			onpick={(d) => (pickedDay = d)}
		/>
	</div>
	<div class="card" id="eot-chart">
		<YearChart
			series={eotSeries}
			{year}
			selected={day}
			label="Equation of time (min): sundial ahead of clock"
			format={mmss}
			onpick={(d) => (pickedDay = d)}
		/>
	</div>
	<div class="card">
		<AnalemmaChart
			eot={eotSeries[0].values}
			{delta}
			{year}
			selected={day}
			color={COLORS.analemma}
			onpick={(d) => (pickedDay = d)}
		/>
	</div>

	<div class="card">
		<Derivation />
	</div>
</UtilPage>

<style>
	.intro {
		max-width: 680px;
	}
	.places {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 14px;
	}
	.chip {
		background: transparent;
	}
	.chip.on {
		border-color: var(--accent);
		color: var(--accent);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
		gap: 10px;
		margin-bottom: 14px;
	}
	.fields label {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 11px;
		color: var(--muted);
	}
	.fields input {
		width: 100%;
	}
	.slider {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 12px;
		color: var(--muted);
		margin-bottom: 10px;
	}
	.slider b {
		color: var(--bright);
		font-weight: 600;
	}
	.slider input {
		padding: 0;
		accent-color: var(--accent);
	}
	.toggles {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 18px;
		font-size: 12px;
		margin-bottom: 8px;
	}
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--text);
	}
	.toggle input {
		accent-color: var(--accent);
	}
	.swatch {
		display: inline-block;
		width: 12px;
		height: 3px;
		border-radius: 2px;
	}
	.sun-dot {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #f2cc60;
	}
	.hint {
		font-size: 11px;
		color: var(--muted);
		margin: 8px 0 0;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 10px;
		margin-bottom: 16px;
	}
	.stats .card {
		margin: 0;
		padding: 12px 14px;
	}
	.stat-label {
		font-size: 10px;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	/* Uppercasing would turn δ into Δ. */
	.sym {
		text-transform: none;
	}
	.stat-value {
		font-size: 16px;
		color: var(--bright);
		font-variant-numeric: tabular-nums;
	}
	.what-if-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		font-size: 13px;
		color: var(--bright);
		margin-bottom: 10px;
	}
</style>
