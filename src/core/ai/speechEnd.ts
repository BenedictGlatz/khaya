// Notices when the user has finished speaking (#559), from how loud the microphone is.

const START_MS = 250;
const LOUDER_THAN_ROOM = 2.5;
const LEAST_LEVEL = 0.012;
/** So long it must be quiet after something was said. */
export const QUIET_MS = 1300;
/** So long it waits for the first word. */
export const WAIT_MS = 7000;
/** The longest recording: in a noisy room it is never quiet. */
export const LONGEST_MS = 30_000;

/** What the last level meant: go on, the user has finished, or nobody said anything. */
export type SpeechState = 'goOn' | 'finished' | 'nothing';

/**
 * Starts listening for the end of speech.
 * @returns A function that takes the level (0 to 1) and the milliseconds since the start
 */
export const createSpeechEnd = (): ((level: number, at: number) => SpeechState) => {
    let room = Number.POSITIVE_INFINITY;
    let lastSpeech: number | null = null;
    return (level, at) => {
        // The quietest moment of the start is the room; someone may speak at once.
        if (at < START_MS) room = Math.min(room, level);
        const threshold = Math.max(LEAST_LEVEL, Number.isFinite(room) ? Math.min(room * LOUDER_THAN_ROOM, LEAST_LEVEL * 5) : 0);
        if (level > threshold) lastSpeech = at;
        if (at >= LONGEST_MS) return lastSpeech === null ? 'nothing' : 'finished';
        if (lastSpeech === null) return at >= WAIT_MS ? 'nothing' : 'goOn';
        return at - lastSpeech >= QUIET_MS ? 'finished' : 'goOn';
    };
};
