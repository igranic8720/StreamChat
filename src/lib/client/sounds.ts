import type { SoundId } from '../shared/focus.ts';

/** Short synthesized sounds, so there are no audio files to host. */
export function playSound(ctx: AudioContext, id: SoundId, volume: number) {
	if (id === 'none' || volume <= 0) return;
	if (ctx.state === 'suspended') ctx.resume();
	const t = ctx.currentTime;
	const out = ctx.createGain();
	out.gain.value = Math.min(1, Math.max(0, volume));
	out.connect(ctx.destination);

	/** A tone with an attack/decay envelope, optionally gliding between two pitches. */
	const tone = (type: OscillatorType, from: number, to: number, start: number, dur: number, peak: number) => {
		const osc = ctx.createOscillator();
		const g = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(from, t + start);
		if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + start + Math.min(dur, 0.14));
		g.gain.setValueAtTime(0.0001, t + start);
		g.gain.exponentialRampToValueAtTime(peak, t + start + 0.015);
		g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
		osc.connect(g).connect(out);
		osc.start(t + start);
		osc.stop(t + start + dur + 0.05);
	};

	/** White noise, `seconds` long. */
	const noise = (seconds: number) => {
		const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
		const data = buf.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
		const src = ctx.createBufferSource();
		src.buffer = buf;
		return src;
	};

	/** A very short burst of filtered noise: metal on metal. */
	const tick = (start: number, hz: number, q: number, dur: number, peak: number) => {
		const src = noise(dur);
		const filter = ctx.createBiquadFilter();
		filter.type = 'bandpass';
		filter.frequency.value = hz;
		filter.Q.value = q;
		const g = ctx.createGain();
		g.gain.setValueAtTime(peak, t + start);
		g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
		src.connect(filter).connect(g).connect(out);
		src.start(t + start);
	};

	/** A pull-cord switch: the chain rattles as it is drawn, the switch clunks, then snaps back. */
	const pull = () => {
		[0, 0.018, 0.031, 0.049].forEach((at, i) => tick(at, 4200 + i * 300, 4, 0.012, 0.25));
		// The clunk, timed to the Neon look's first flash, with a little body and ring.
		tick(0.085, 2100, 1.5, 0.035, 1.2);
		tone('sine', 190, 90, 0.085, 0.07, 0.4);
		tone('triangle', 2900, 2900, 0.085, 0.09, 0.07);
		// The cord let go.
		tick(0.23, 3100, 2, 0.025, 0.7);
		tone('triangle', 3900, 3900, 0.23, 0.18, 0.04);
	};

	switch (id) {
		case 'pop':
			tone('sine', 420, 760, 0, 0.35, 0.35);
			tone('sine', 630, 1140, 0.07, 0.3, 0.3);
			break;
		case 'ding':
			tone('sine', 1318, 1318, 0, 0.8, 0.4);
			tone('sine', 2637, 2637, 0, 0.4, 0.12);
			break;
		case 'chime':
			[1047, 1319, 1568].forEach((f, i) => tone('triangle', f, f, i * 0.09, 0.55, 0.28));
			break;
		case 'blip':
			tone('square', 880, 880, 0, 0.09, 0.14);
			tone('square', 1320, 1320, 0.09, 0.11, 0.14);
			break;
		case 'whoosh': {
			const src = noise(0.5);
			const filter = ctx.createBiquadFilter();
			filter.type = 'bandpass';
			filter.Q.value = 1.2;
			filter.frequency.setValueAtTime(300, t);
			filter.frequency.exponentialRampToValueAtTime(3500, t + 0.4);
			const g = ctx.createGain();
			g.gain.setValueAtTime(0.0001, t);
			g.gain.exponentialRampToValueAtTime(0.5, t + 0.15);
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
			src.connect(filter).connect(g).connect(out);
			src.start(t);
			break;
		}
		case 'neon':
			pull();
			break;
	}
}
