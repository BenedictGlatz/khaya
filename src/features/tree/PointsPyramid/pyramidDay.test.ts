import type { ExplainedScore } from '@core/dayPoints';
import { dayScore } from '@core/score';
import type { DayScoreInput } from '@core/score';
import { NO_FOOD, goodDay, sameNights } from '@core/score/scoreExamples.test-helper';
import { pyramidDay } from './pyramidDay';

const of = (change: Partial<DayScoreInput> = {}): ExplainedScore => {
    const input = { ...goodDay(), ...change };
    return { input, score: dayScore(input) };
};
const sum = (values: readonly { points: number }[]): number => values.reduce((total, { points }) => total + points, 0);

describe('what the points pyramid shows of a day (#623)', () => {
    it('shows a full day without a loss, and what a sauna could give', () => {
        const day = pyramidDay(of());
        expect(day).toMatchObject({ total: 100, loss: null, bonus: { hasSauna: false, points: 0, max: 5 }, foundation: { smokeFree: 1, alcohol: 1, water: 1 } });
        expect(day.layers.map(({ key, points, max }) => [key, points, max])).toEqual([['contacts', 15, 15], ['sleep', 20, 20], ['food', 25, 25], ['movement', 40, 40]]);
        expect(day.layers[3]?.rows.map(({ key }) => key)).toEqual(['training', 'steps', 'heart']);
        expect(day.layers[2]?.rows.map(({ key }) => key)).toEqual(['energy', 'water', 'macros', 'micronutrients']);
        expect(day.layers[1]?.rows.map(({ key }) => key)).toEqual(['regularity', 'duration']);
        expect(day.layers[0]?.rows).toEqual([{ key: 'contacts', points: 15, max: 15 }]);
    });

    it('adds up in whole numbers, rows to layers and layers with the bonus to the total', () => {
        const movement = { ...goodDay().movement, steps: { steps: 5300, cyclingMinutes: 0 } };
        for (const contacts of [0, 1, null]) for (const hasSauna of [true, false]) for (const heart of [null, 0.45]) {
            const day = pyramidDay(of({ movement, contacts, heart, hasSauna, nights: sameNights(goodDay().date, { asleep: '01:10', awake: '06:20' }) }));
            expect(sum(day.layers) + day.bonus.points).toBe(day.total);
            for (const layer of day.layers) expect(sum(layer.rows)).toBe(layer.points);
        }
    });

    it('leaves out what is not counted', () => {
        const day = pyramidDay(of({ contacts: null, nights: null, heart: null }));
        expect(day.layers.map(({ key }) => key)).toEqual(['food', 'movement']);
        expect(day.layers[1]?.rows.map(({ key }) => key)).toEqual(['training', 'steps']);
        expect(day.layers.reduce((total, { max }) => total + max, 0)).toBe(100);
    });

    it('names one cause for points that do not count, the strongest first', () => {
        const drunk = { glasses: 3, goal: 10 };
        expect(pyramidDay(of({ water: drunk })).loss).toEqual({ cause: 'water', missingGlasses: 3 });
        expect(pyramidDay(of({ alcoholFactor: 0.5 })).loss).toEqual({ cause: 'alcoholPart', share: 0.5 });
        expect(pyramidDay(of({ water: drunk, alcoholFactor: 0.5 })).loss).toEqual({ cause: 'waterAndAlcohol', missingGlasses: 3, share: 0.5 });
        expect(pyramidDay(of({ water: drunk, alcoholFactor: 0 })).loss).toEqual({ cause: 'alcoholAll' });
        expect(pyramidDay(of({ water: drunk, alcoholFactor: 0, hasSmoked: true })).loss).toEqual({ cause: 'smoking' });
    });

    it('says so on a day without an entry, but only when that costs something', () => {
        expect(pyramidDay(of({ hasEntries: false })).loss).toEqual({ cause: 'noEntry', most: 20 });
        const little = of({ hasEntries: false, food: NO_FOOD, nights: null, heart: 0, contacts: 0, movement: { ...goodDay().movement, planHistory: [], workouts: [], steps: { steps: 500, cyclingMinutes: 0 } } });
        expect(pyramidDay(little).loss).toBeNull();
    });

    it('tells water that is counted from water that is not', () => {
        const waterOf = (change: Partial<DayScoreInput>): unknown => pyramidDay(of(change)).foundation.waterDrunk;
        expect(waterOf({ water: { glasses: 7, goal: 10 } })).toEqual({ amount: 7, goal: 6 });
        expect(waterOf({ water: { glasses: 3, goal: 4 } })).toEqual({ amount: 3, goal: 4 });
        expect(waterOf({ water: null })).toBe('notCountedYet');
        expect(waterOf({ assumed: { steps: false, water: true } })).toBe('assumed');
        expect(waterOf({ water: { glasses: null, goal: 10 } })).toBe('unknown');
        expect(pyramidDay(of({ assumed: { steps: true, water: true } }))).toMatchObject({ steps: null, water: null });
        expect(pyramidDay(of())).toMatchObject({ steps: { amount: 9000, goal: 8000 }, water: { amount: 10, goal: 10 } });
    });

    it('gives the sauna only what it filled up', () => {
        expect(pyramidDay(of({ hasSauna: true })).bonus).toEqual({ hasSauna: true, points: 0, max: 5 });
        expect(pyramidDay(of({ hasSauna: true, contacts: 0 })).bonus).toEqual({ hasSauna: true, points: 5, max: 5 });
    });
});
