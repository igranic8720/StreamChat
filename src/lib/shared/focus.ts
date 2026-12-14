export type SoundId = 'pop' | 'ding' | 'chime' | 'blip' | 'whoosh' | 'neon' | 'none';

export const SOUNDS: { id: SoundId; label: string }[] = [
	{ id: 'pop', label: 'Pop' },
	{ id: 'ding', label: 'Ding' },
	{ id: 'chime', label: 'Chime' },
	{ id: 'blip', label: 'Blip' },
	{ id: 'whoosh', label: 'Whoosh' },
	{ id: 'neon', label: 'Pull cord' },
	{ id: 'none', label: 'Silent' }
];

export const isSoundId = (v: unknown): v is SoundId => SOUNDS.some((s) => s.id === v);

/** Settings for the focused message: its sound, and how many seconds it stays up. */
export type FocusSettings = { sound: SoundId; volume: number; seconds: number };

export const DEFAULT_FOCUS: FocusSettings = { sound: 'pop', volume: 0.8, seconds: 10 };
export const MIN_SECONDS = 2;
export const MAX_SECONDS = 60;

/** Validates focused-message settings from untrusted input; null if anything is out of range. */
export function validateFocus(v: any): FocusSettings | null {
	if (!isSoundId(v?.sound)) return null;
	const volume = Number(v.volume);
	const seconds = Number(v.seconds);
	if (!(volume >= 0 && volume <= 1)) return null;
	if (!(seconds >= MIN_SECONDS && seconds <= MAX_SECONDS)) return null;
	return { sound: v.sound, volume, seconds };
}
