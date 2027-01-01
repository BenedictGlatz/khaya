import { LONGEST_MS, QUIET_MS, WAIT_MS, createSpeechEnd } from './speechEnd';
import type { SpeechState } from './speechEnd';

const STEP = 50;
// Runs a level over time and tells when and how it ended.
const run = (levelAt: (at: number) => number): { at: number; state: SpeechState } => {
    const hear = createSpeechEnd();
    for (let at = 0; ; at += STEP) {
        const state = hear(levelAt(at), at);
        if (state !== 'goOn') return { at, state };
    }
};

describe('createSpeechEnd (#559)', () => {
    it('ends a while after the last word, and lets short pauses pass', () => {
        const spoken = (at: number): number => ((at > 600 && at < 1200) || (at > 2000 && at < 3000) ? 0.1 : 0.002);
        const { at, state } = run(spoken);
        expect(state).toBe('finished');
        expect(at).toBeGreaterThanOrEqual(3000 + QUIET_MS - STEP);
        expect(at).toBeLessThan(3000 + QUIET_MS + STEP);
    });

    it('hears someone who speaks at once, and over the noise of a room', () => {
        expect(run(at => (at < 900 ? 0.1 : 0.002)).state).toBe('finished');
        expect(run(at => (at > 500 && at < 1500 ? 0.15 : 0.02))).toMatchObject({ state: 'finished' });
    });

    it('gives up when nobody speaks, and when it never gets quiet', () => {
        expect(run(() => 0.002)).toEqual({ at: WAIT_MS, state: 'nothing' });
        expect(run(at => 0.05 + (at % 100) / 1000)).toEqual({ at: LONGEST_MS, state: 'finished' });
    });
});
