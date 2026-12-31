import { normalizeStepsGoal, parseCount, readStepsDay, stepsProgress, takeHealthSteps } from './steps';

describe('steps and cycling', () => {
    it('says what is missing both ways, and doing either reaches the goal', () => {
        expect(stepsProgress({ steps: 5200, cyclingMinutes: 0 }, 8000)).toEqual({ walked: 0.65, cycled: 0, isReached: false, missingSteps: 2800, missingMinutes: 20 });
        expect(stepsProgress({ steps: 0, cyclingMinutes: 0 }, 8000)).toMatchObject({ missingSteps: 8000, missingMinutes: 56 });
        for (let steps = 0; steps < 8000; steps += 37) {
            const { missingSteps, missingMinutes } = stepsProgress({ steps, cyclingMinutes: 0 }, 8000);
            expect(stepsProgress({ steps: steps + missingSteps, cyclingMinutes: 0 }, 8000).isReached).toBe(true);
            expect(stepsProgress({ steps, cyclingMinutes: missingMinutes }, 8000).isReached).toBe(true);
        }
    });

    it('counts cycling after the steps, never past the goal', () => {
        const { walked, cycled, isReached } = stepsProgress({ steps: 6000, cyclingMinutes: 60 }, 8000);
        expect([walked, cycled, isReached]).toEqual([0.75, 0.25, true]);
        expect(stepsProgress({ steps: 12000, cyclingMinutes: 10 }, 8000)).toEqual({ walked: 1, cycled: 0, isReached: true, missingSteps: 0, missingMinutes: 0 });
        // Just short of it there is still something to do.
        expect(stepsProgress({ steps: 7999, cyclingMinutes: 0 }, 8000)).toMatchObject({ isReached: false, missingSteps: 100, missingMinutes: 1 });
    });

    it('counts the higher of the typed number and Apple Health\'s total (#546)', () => {
        expect(takeHealthSteps(undefined, 5000)).toEqual({ steps: 5000, healthSteps: 5000 });
        expect(takeHealthSteps({ steps: 3000 }, 5000)).toEqual({ steps: 5000, healthSteps: 5000 });
        // Lower than what was typed: only noted.
        expect(takeHealthSteps({ steps: 9000 }, 5000)).toEqual({ steps: 9000, healthSteps: 5000 });
        // A newer total takes the older one's place; the two are never added.
        expect(takeHealthSteps({ steps: 5000, healthSteps: 5000 }, 6000)).toEqual({ steps: 6000, healthSteps: 6000 });
    });

    it('leaves a number lowered by hand until Apple Health has a higher total', () => {
        const lowered = { steps: 4000, healthSteps: 5000 };
        expect(takeHealthSteps(lowered, 5000)).toBeNull();
        expect(takeHealthSteps(lowered, 4800)).toBeNull();
        expect(takeHealthSteps({ healthSteps: 5000 }, 5000)).toBeNull();
        expect(takeHealthSteps(lowered, 5100)).toEqual({ steps: 5100, healthSteps: 5100 });
        expect([takeHealthSteps({}, 0), takeHealthSteps({}, Number.NaN)]).toEqual([null, null]);
    });

    it('reads stored days and goals safely', () => {
        expect(readStepsDay(undefined)).toEqual({ steps: 0, cyclingMinutes: 0 });
        expect(readStepsDay({ steps: 'many', cyclingMinutes: -5 })).toEqual({ steps: 0, cyclingMinutes: 0 });
        expect(readStepsDay({ steps: 5200.4, cyclingMinutes: 99999 })).toEqual({ steps: 5200, cyclingMinutes: 1440 });
        expect([normalizeStepsGoal(null), normalizeStepsGoal(10000), normalizeStepsGoal(1)]).toEqual([8000, 10000, 2000]);
    });

    it('reads typed numbers with and without separators', () => {
        expect(['', '5200', '5.200', '5,200', '12 345'].map(text => parseCount(text, 100000))).toEqual([0, 5200, 5200, 5200, 12345]);
        expect(['abc', '5.2', '-3', '100001'].map(text => parseCount(text, 100000))).toEqual([null, null, null, null]);
    });
});
