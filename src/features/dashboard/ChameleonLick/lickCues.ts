// Which sound belongs to which moment of a lick. Pure arithmetic; the sounds themselves are played by
// lickSound. The black hole has one long track that is cut to the show in suction.ts, second by second.
import { HIT_AT, LAUNCH_AT, releaseTimes } from './lickMotion';
import type { LickRelease } from './lickMotion';
import type { LickKind } from './lickOdds';

/** Every sound there is. */
export type LickSound = 'pat' | 'curious' | 'shoot' | 'splat' | 'unstick' | 'hearts' | 'glass-hit' | 'glass-fall' | 'black-hole' | 'back';

/** A sound at its moment. */
export interface LickCue {
    sound: LickSound;
    /** Seconds since the start of the lick. */
    at: number;
}

const TURNS_AT = 0.12;
// The pop in `unstick` comes this long after the start of it.
const POP_AFTER = 0.1;
const HEARTS_AFTER = 0.15;
// A touch lets go at the time of the frame before it, whose sounds have been played already.
const JUST_AFTER = 0.001;

const cuesOf = (kind: LickKind, release: LickRelease | null): LickCue[] => {
    if (kind === 'blackHole') return release ? [{ sound: 'black-hole', at: 0 }, { sound: 'back', at: release.at + JUST_AFTER }] : [{ sound: 'black-hole', at: 0 }];
    const { off, back } = releaseTimes(release);
    const isGlass = kind === 'glass';
    const cues: LickCue[] = [{ sound: 'curious', at: TURNS_AT }, { sound: 'shoot', at: LAUNCH_AT }, { sound: 'splat', at: HIT_AT }];
    if (isGlass) cues.push({ sound: 'glass-hit', at: HIT_AT });
    if (release) {
        cues.push({ sound: 'unstick', at: Math.max(release.at + JUST_AFTER, off - POP_AFTER) }, { sound: 'hearts', at: back + HEARTS_AFTER });
        if (isGlass) cues.push({ sound: 'glass-fall', at: off + JUST_AFTER });
    }
    return cues;
};

/**
 * The sounds that begin in a stretch of time, so that each is played once.
 * @param kind - Which lick
 * @param release - What made it let go, or null
 * @param from - Seconds since the start, this moment not included
 * @param to - Up to and including this moment
 * @returns The sounds
 */
export const soundsBetween = (kind: LickKind, release: LickRelease | null, from: number, to: number): LickSound[] =>
    cuesOf(kind, release).filter(({ at }) => at > from && at <= to).map(({ sound }) => sound);
