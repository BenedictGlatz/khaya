// Which sound something gets, and how high. The pitch tells how far along one is: every tick of a list
// is a step higher than the last, and a glass sounds fuller the fuller the day is. Pure arithmetic.
import type { Sound } from './soundList';

// The steps of a pentatonic scale over one octave, in semitones: any of them sound well after another.
const SCALE = [0, 2, 4, 7, 9, 12] as const;
const SEMITONES = 12;
const EMPTIEST_GLASS = 0.82;
const FULLEST_GLASS = 1.35;

/** A sound and how fast and high to play it, 1 as recorded. */
export interface SoundChoice {
    sound: Sound;
    rate: number;
}

/**
 * The sound of ticking something off, or back on.
 * @param before - How many of the list were ticked before
 * @param after - How many are now
 * @param total - How many there are
 * @returns A tick that climbs with the list, `done` with the last one, or `untick`; null when nothing changed
 */
export const tickSound = (before: number, after: number, total: number): SoundChoice | null => {
    if (after === before) return null;
    if (after < before) return { sound: 'untick', rate: 1 };
    // One thing alone is no list to be finished.
    if (after >= total && total > 1) return { sound: 'done', rate: 1 };
    const share = total > 1 ? (after - 1) / (total - 1) : 0;
    const step = SCALE[Math.round(share * (SCALE.length - 1))] ?? 0;
    return { sound: 'tick', rate: 2 ** (step / SEMITONES) };
};

/**
 * The sound of a glass of water more or less.
 * @param before - The glasses before
 * @param after - The glasses now
 * @param goal - The day's goal in glasses
 * @param isRunning - Whether it fills or empties by itself, glass by glass: then each is only a bubble
 * @returns The sound, higher the fuller it is; null when nothing changed
 */
export const waterSound = (before: number, after: number, goal: number, isRunning = false): SoundChoice | null => {
    if (after === before) return null;
    if (after > before && before < goal && after >= goal) return { sound: 'water-goal', rate: 1 };
    const fill = goal > 0 ? Math.min(1, after / goal) : 1;
    const rate = EMPTIEST_GLASS + (FULLEST_GLASS - EMPTIEST_GLASS) * fill;
    if (isRunning) return { sound: 'bubble', rate };
    return { sound: after > before ? 'glass' : 'glass-back', rate };
};
