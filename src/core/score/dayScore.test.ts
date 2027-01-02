import { NO_STEPS } from '@core/utils/steps';
import { dayScore } from './dayScore';
import type { DayScoreInput } from './dayScore';
import {
    GOOD_FOOD, NO_FOOD, PLAN, REST_DAY, TARGETS, TRAINING_DAY, allWorkouts, daysBefore, goodDay, micronutrientsAt, partOf, sameNights, sugarFibreOf,
} from './scoreExamples.test-helper';

// The columns of the table below: the total, then the points of each part.
const COLUMNS = ['training', 'steps', 'heart', 'energy', 'water', 'macros', 'micronutrients', 'regularity', 'duration', 'contacts'] as const;
const rowOf = (input: DayScoreInput): number[] => {
    const { total, parts } = dayScore(input);
    return [total, ...COLUMNS.map(key => partOf(parts, key).points)];
};

// Weekdays from 23:15 to 6:45, the weekend about an hour and a half later.
const ordinaryNights = (date: string): DayScoreInput['nights'] => ({
    ...sameNights(date, { asleep: '23:15', awake: '06:30' }),
    [daysBefore(date, 3)]: { asleep: '00:45', awake: '08:30' },
    [daysBefore(date, 4)]: { asleep: '00:45', awake: '08:30' },
});

const ordinaryDay: DayScoreInput = {
    ...goodDay(),
    movement: { ...goodDay().movement, steps: { steps: 5500, cyclingMinutes: 0 } },
    food: {
        eaten: { calories: 2850, protein: 115, carbs: 330, fat: 105 },
        targets: TARGETS, sugarFibre: sugarFibreOf(125, 21), micronutrients: micronutrientsAt(0.65),
    },
    nights: ordinaryNights(TRAINING_DAY),
    contacts: 0,
};

const badDay: DayScoreInput = {
    ...goodDay(),
    movement: { planHistory: PLAN, workouts: allWorkouts(daysBefore(TRAINING_DAY, 1)).slice(4), steps: { steps: 2000, cyclingMinutes: 0 }, stepsGoal: 8000 },
    food: {
        eaten: { calories: 3400, protein: 80, carbs: 420, fat: 150 },
        targets: TARGETS, sugarFibre: sugarFibreOf(190, 12), micronutrients: micronutrientsAt(0.4),
    },
    nights: {
        [TRAINING_DAY]: { asleep: '02:30', awake: '07:30' },
        [daysBefore(TRAINING_DAY, 1)]: { asleep: '23:00', awake: '06:30' },
        [daysBefore(TRAINING_DAY, 2)]: { asleep: '01:30', awake: '07:00' },
        [daysBefore(TRAINING_DAY, 3)]: { asleep: '03:30', awake: '11:30' },
        [daysBefore(TRAINING_DAY, 4)]: { asleep: '02:00', awake: '10:00' },
    },
    heart: 0,
    contacts: 0,
};

const emptyDay: DayScoreInput = {
    ...goodDay(),
    movement: { planHistory: [], workouts: [], steps: NO_STEPS, stepsGoal: 8000 },
    food: NO_FOOD, nights: null, heart: null, contacts: null, water: null, hasSmoked: null, alcoholFactor: null,
};

const restDayInCut: DayScoreInput = {
    ...goodDay(REST_DAY),
    food: {
        eaten: { calories: 1850, protein: 160, carbs: 165, fat: 62 },
        targets: { calories: 1900, protein: 165, carbs: 130, fat: 70 }, sugarFibre: sugarFibreOf(55, 28), micronutrients: micronutrientsAt(0.8),
    },
};

describe('example days', () => {
    it.each([
        // total, training, steps, heart, energy, water, macros, micronutrients, regularity, duration, contacts
        ['very good', goodDay(), [100, 20, 15, 5, 12, 3, 7.5, 2.5, 12, 8, 15]],
        ['ordinary', ordinaryDay, [74, 20, 10.3, 5, 9.4, 3, 6.2, 2.2, 10.3, 8, 0]],
        ['bad', badDay, [21, 0, 3.8, 0, 2.5, 3, 3.8, 1.3, 4.3, 2.7, 0]],
        ['empty', emptyDay, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
        ['rest day in a cut', restDayInCut, [100, 20, 15, 5, 12, 3, 7.4, 2.5, 12, 8, 15]],
        ['ordinary, without the heart and contacts cards', { ...ordinaryDay, heart: null, contacts: null }, [87, 26.9, 13.9, 0, 11, 3.5, 7.4, 2.5, 12.1, 9.4, 0]],
        ['rest day, nothing entered, all other cards off', { ...emptyDay, date: REST_DAY, movement: { ...goodDay(REST_DAY).movement, steps: NO_STEPS } }, [35, 35.1, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
        ['rest day with a good night only, all cards on', { ...emptyDay, date: REST_DAY, nights: goodDay(REST_DAY).nights, heart: 0, contacts: 0, movement: { ...goodDay(REST_DAY).movement, steps: NO_STEPS } }, [40, 20, 0, 0, 0, 0, 0, 0, 12, 8, 0]],
    ])('%s', (_name, input, row) => {
        expect(rowOf(input)).toEqual(row);
    });
});

describe('dayScore', () => {
    it('gives at most 20 on a day without any entry, whatever the cards assume (#577)', () => {
        expect(dayScore({ ...goodDay(REST_DAY), hasEntries: false })).toMatchObject({ total: 20, earned: 20 });
        expect(dayScore({ ...emptyDay, hasEntries: false }).total).toBe(0);
    });

    it('adds the parts up to 100, whichever cards are switched off', () => {
        for (const heart of [1, null]) {
            for (const contacts of [1, null]) {
                for (const nights of [goodDay().nights, null]) {
                    const { total, parts } = dayScore({ ...goodDay(), heart, contacts, nights });
                    expect(total).toBe(100);
                    expect(parts.reduce((sum, part) => sum + Math.round(part.max * 10), 0)).toBe(1000);
                }
            }
        }
    });

    it('leaves the points of the heart to training and steps', () => {
        const { parts } = dayScore({ ...goodDay(), heart: null });
        expect(partOf(parts, 'movement').max).toBe(40);
        expect(partOf(parts, 'activity').max).toBe(40);
        expect(partOf(parts, 'heart')).toMatchObject({ isCounted: false, points: 0, max: 0 });
    });

    it('gives nothing on a day with smoking, and keeps what it would have been', () => {
        const { total, earned, parts } = dayScore({ ...goodDay(), hasSmoked: true });
        expect({ total, earned }).toEqual({ total: 0, earned: 100 });
        expect(partOf(parts, 'food').points).toBe(25);
    });

    it('takes what alcohol leaves as it is given', () => {
        expect(dayScore({ ...goodDay(), alcoholFactor: 0.5 })).toMatchObject({ total: 50, earned: 100 });
        expect(dayScore({ ...goodDay(), alcoholFactor: 0 }).total).toBe(0);
        expect(dayScore({ ...goodDay(), alcoholFactor: 7 }).total).toBe(100);
    });

    it('carries everything by the water of the foundation (#622)', () => {
        expect(dayScore({ ...goodDay(), water: { glasses: 3, goal: 10 } })).toMatchObject({ total: 49, earned: 97, foundation: { smokeFree: 1, alcohol: 1, water: 0.5 } });
        expect(dayScore({ ...goodDay(), water: { glasses: 6, goal: 10 } }).total).toBe(97);
        // Too little water and alcohol add up.
        expect(dayScore({ ...goodDay(), water: { glasses: 3, goal: 10 }, alcoholFactor: 0.5 }).total).toBe(24);
    });

    it('fills missing points up with a sauna, never beyond 100 (#623)', () => {
        expect(dayScore({ ...goodDay(), hasSauna: true })).toMatchObject({ total: 100, bonus: { points: 0, max: 5 } });
        expect(dayScore({ ...goodDay(), water: { glasses: 6, goal: 10 }, hasSauna: true })).toMatchObject({ total: 100, bonus: { points: 3 } });
        expect(dayScore({ ...goodDay(), contacts: 0, hasSauna: true })).toMatchObject({ total: 90, bonus: { points: 5 } });
        // It carries nothing by itself: the foundation counts for it too.
        expect(dayScore({ ...goodDay(), contacts: 0, hasSauna: true, hasSmoked: true }).total).toBe(0);
    });

    it('gives nothing when nothing was entered', () => {
        expect(dayScore(emptyDay)).toMatchObject({ total: 0, earned: 0 });
    });

    it('never gives more for eating less', () => {
        const eating = (share: number): number => {
            const { eaten } = GOOD_FOOD;
            const food = {
                ...GOOD_FOOD,
                eaten: { calories: eaten.calories * share, protein: eaten.protein * share, carbs: eaten.carbs * share, fat: eaten.fat * share },
                sugarFibre: sugarFibreOf(60 * share, 34 * share),
                micronutrients: micronutrientsAt(share),
            };
            return partOf(dayScore({ ...goodDay(), food, water: null }).parts, 'food').points;
        };
        const points = [0, 0.2, 0.4, 0.6, 0.8, 1].map(eating);
        expect(points).toEqual([...points].sort((one, other) => one - other));
        expect(points[0]).toBe(0);
        expect(points[2]).toBeLessThan(4);
    });
});
