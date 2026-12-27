import { armPath } from './armShape';
import { DAY_CHANGE_MS, TICK_MS, TICK_TO_NEXT_MS, dayChangeFrame, rollingLabel, tickFrame, untickFrame, untickLength, untickStart } from './treeMotion';

const steps = (length: number): number[] => Array.from({ length: Math.ceil(length / 16) + 1 }, (_, index) => Math.min(length, index * 16));

describe('the change of day', () => {
    it('starts as yesterday was and ends as today is', () => {
        expect(dayChangeFrame(0, 2)).toMatchObject({ shift: 0, branch: 1, twig: 0, oldTwig: { scale: 1, opacity: 1 }, name: 0, gone: 1, ring: 0, button: 0, chameleon: { tail: 0, head: 0, arm: 0 } });
        expect(dayChangeFrame(DAY_CHANGE_MS, 2)).toMatchObject({ shift: 152, branch: 0, twig: 1, oldTwig: { opacity: 0 }, bark: 1, name: 1, gone: 0, ring: 1, button: 1, chameleon: { tail: 1, head: 1, arm: 1 } });
    });

    it('moves without a jump from one frame to the next', () => {
        const frames = steps(DAY_CHANGE_MS).map(ms => dayChangeFrame(ms, 1));
        frames.slice(1).forEach((frame, index) => {
            const before = frames[index];
            if (!before) return;
            expect(Math.abs(frame.shift - before.shift)).toBeLessThan(5);
            expect(frame.chameleon.head - before.chameleon.head).toBeGreaterThanOrEqual(0);
            expect(frame.chameleon.arm - before.chameleon.arm).toBeGreaterThanOrEqual(0);
            expect(frame.chameleon.arm - before.chameleon.arm).toBeLessThan(0.09);
        });
    });

    it('rolls each label a little later than the one above', () => {
        expect(rollingLabel(0, 0)).toEqual({ before: { y: 0, opacity: 1 }, after: { y: 20, opacity: 0 } });
        expect(rollingLabel(700, 2).after.opacity).toBeLessThan(rollingLabel(700, 0).after.opacity);
        expect(rollingLabel(DAY_CHANGE_MS, 4)).toMatchObject({ before: { opacity: 0 }, after: { y: 0, opacity: 1 } });
    });
});

describe('the tick', () => {
    it('makes the chameleon happy, sends it off, grows the branch and brings it to the next training', () => {
        expect(tickFrame(0)).toMatchObject({ branch: 0, hole: 1, here: { head: 1 }, next: { head: 0 } });
        expect(tickFrame(300).hearts.some(({ opacity }) => opacity > 0)).toBe(true);
        expect(tickFrame(TICK_MS)).toMatchObject({ branch: 1, leaves: 1, hole: 0, here: { tail: 0, head: 0, arm: 0 } });
        expect(tickFrame(TICK_MS).hearts.every(({ opacity }) => opacity === 0)).toBe(true);
        expect(tickFrame(TICK_TO_NEXT_MS).next).toEqual({ tail: 1, head: 1, arm: 1 });
    });

    it('never grows the branch through the arm, and has the chameleon in one place at a time', () => {
        for (const { branch, here, next } of steps(TICK_TO_NEXT_MS).map(tickFrame)) {
            if (branch > 0) expect(here.arm).toBe(0);
            if (next.head > 0 || next.tail > 0) expect(here.head).toBe(0);
        }
    });
});

describe('taking back', () => {
    const start = untickStart(null);

    it('begins with the whole branch and ends with the chameleon holding on beside an open hole', () => {
        const first = untickFrame(0, start);
        expect(first).toMatchObject({ branch: 1, hole: 0, here: { head: 0 }, next: { head: 1 }, hearts: [] });
        expect(first.leaves).toBeGreaterThan(0.95);
        expect(untickFrame(untickLength(start), start)).toMatchObject({ branch: 0, leaves: 0, hole: 1, here: { tail: 1, head: 1, arm: 1 }, next: { head: 0 } });
    });

    it('never lets the arm and the branch, or two chameleons, be there at once', () => {
        for (const { branch, here, next } of steps(untickLength(start)).map(ms => untickFrame(ms, start))) {
            if (here.arm > 0) expect(branch).toBe(0);
            if (here.head > 0 || here.tail > 0) expect(next.head).toBe(0);
        }
    });

    it('turns round where a tick is right now', () => {
        for (const ms of [100, 500, 900, 1200]) {
            const turned = untickStart(ms);
            const { hearts: _, ...now } = tickFrame(ms);
            expect(untickFrame(0, turned)).toMatchObject(now);
            expect(untickFrame(untickLength(turned), turned)).toMatchObject({ branch: 0, hole: 1, here: { arm: 1 } });
        }
    });
});

it('draws the arm in one piece that only gets longer', () => {
    expect(armPath(0)).toBe('');
    expect(armPath(0.1)).toMatch(/^M[^M]*Z$/);
    // Shoulder, hand and what is between them.
    expect(armPath(1).match(/M/g)).toHaveLength(3);
    expect(armPath(1)).not.toMatch(/NaN/);
});
