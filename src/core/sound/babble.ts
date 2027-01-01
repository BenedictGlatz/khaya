// How the chameleon babbles while its answer is read (#559): a few small syllables, chosen by the letters, so
// that a sentence always sounds the same.
import type { Sound } from './soundList';

/** One syllable: which sound, when, and how high. */
export interface Syllable {
    sound: Sound;
    /** After how many milliseconds it starts. */
    at: number;
    rate: number;
}

const SOUNDS = ['say-1', 'say-2', 'say-3', 'say-4'] as const;
const VOWELS = 'aeiouyäöü';
const VOWELS_PER_SYLLABLE = 3.6;
const FEWEST = 2;
const MOST = 6;
// A purr lasts 120 ms, so there is a short rest after each.
const STEP_MS = 155;
const STEP_SPREAD_MS = 20;
// A question rises over its last two syllables, a statement sinks at its end.
const QUESTION_RISE = [1.16, 1.38] as const;
const STATEMENT_FALL = 0.86;

/**
 * The syllables for a text; it takes a second at most.
 * @param text - What the chameleon says
 * @returns The syllables in order, none for a text without letters
 */
export const syllablesOf = (text: string): Syllable[] => {
    const vowels = [...text.toLowerCase()].filter(letter => VOWELS.includes(letter));
    if (vowels.length === 0) return [];
    const count = Math.max(FEWEST, Math.min(MOST, Math.round(vowels.length / VOWELS_PER_SYLLABLE)));
    const isQuestion = text.trim().endsWith('?');
    const syllables: Syllable[] = [];
    let at = 0;
    for (let index = 0; index < count; index++) {
        const letter = vowels[Math.floor((index * vowels.length) / count)]?.charCodeAt(0) ?? 0;
        // Between 0.92 and 1.22, as the letter has it.
        let rate = 0.92 + ((letter * 7) % 13) / 40;
        const fromEnd = count - 1 - index;
        if (isQuestion && fromEnd < QUESTION_RISE.length) rate *= fromEnd === 0 ? QUESTION_RISE[1] : QUESTION_RISE[0];
        else if (fromEnd === 0) rate *= STATEMENT_FALL;
        syllables.push({ sound: SOUNDS[(letter + index) % SOUNDS.length] ?? 'say-1', at, rate });
        at += STEP_MS + (letter % 3) * STEP_SPREAD_MS;
    }
    return syllables;
};
