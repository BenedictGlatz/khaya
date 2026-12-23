import { soundsBetween } from './lickCues';
import type { LickSound } from './lickCues';
import type { LickRelease } from './lickMotion';
import type { LickKind } from './lickOdds';

const FRAME = 1 / 60;

// Everything heard from the start to the end, frame by frame, as LickHost asks for it.
const heard = (kind: LickKind, release: LickRelease | null): LickSound[] => {
    const sounds: LickSound[] = [];
    let before = -1;
    for (let time = 0; time < 10; time += FRAME) {
        sounds.push(...soundsBetween(kind, release && before >= release.at ? release : null, before, time));
        before = time;
    }
    return sounds;
};
// A touch comes between two frames and is noted with the time of the first of them.
const onFrame = (at: number): number => {
    let time = 0;
    while (time + FRAME <= at) time += FRAME;
    return time;
};
const release = (by: LickRelease['by'], at: number): LickRelease => ({ by, at: onFrame(at), drag: { x: 0, y: 0 } });

describe('soundsBetween', () => {
    it.each(['time', 'tap', 'swipe'] as const)('plays every sound of a lick once, in order (%s)', (by) => {
        expect(heard('flower', release(by, 2.71))).toEqual(['curious', 'shoot', 'splat', 'unstick', 'hearts']);
    });

    it('breaks the glass with the hit and drops it when the tongue comes off', () => {
        const sounds = heard('glass', release('tap', 3));
        expect(sounds.indexOf('glass-hit')).toBeGreaterThan(sounds.indexOf('shoot'));
        expect(sounds.filter((sound) => sound === 'glass-fall')).toHaveLength(1);
        expect(heard('glass', release('swipe', 3))).toContain('glass-fall');
    });

    it('has one track for the black hole, and another end when it is cut short', () => {
        expect(heard('blackHole', null)).toEqual(['black-hole']);
        expect(heard('blackHole', release('tap', 4))).toEqual(['black-hole', 'back']);
    });
});
