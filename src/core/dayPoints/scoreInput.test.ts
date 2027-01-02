import { dayScore } from '@core/score';
import { WATER_COUNTS_FROM } from '@core/constants/dayScore';
import { REST_DAY, TARGETS, daysBefore } from '@core/score/scoreExamples.test-helper';
import type { DailyData, DayMealPlan, UserProfile } from '@core/storage/types';
import { DEFAULT_HOME_CARDS } from '@core/utils/homeCards';
import { scoreInput } from './scoreInput';
import type { DaySources, ScoreSources } from './scoreInput';

const DAY = REST_DAY;
const NOTHING = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
const profile = { gender: 'M', birthday: '1996-01-01', settings: {} } as unknown as UserProfile;
const sources = (today: DailyData | undefined, change: Partial<ScoreSources> = {}): ScoreSources => ({
    profile, days: today ? { [DAY]: today } : {}, cards: { ...DEFAULT_HOME_CARDS, active: [] }, stepsGoal: 8000, waterGoal: 10, saunaWeekdays: [], bedtime: null,
    planHistory: [], workouts: [], dishes: [], ingredients: [], ...change,
});
const day: DaySources = { targets: { ...TARGETS, phase: 'maintenance' }, plan: {}, planned: NOTHING, consumed: NOTHING };
const activeCards = { ...DEFAULT_HOME_CARDS, hidden: [], active: ['steps', 'contacts', 'sleep', 'smoking'] } as ScoreSources['cards'];

describe('scoreInput (#564)', () => {
    it('takes what passive cards assume, and nothing for active ones', () => {
        const passive = scoreInput(DAY, sources(undefined), day);
        expect(passive).toMatchObject({ contacts: 1, hasSmoked: false, alcoholFactor: 1, heart: null, nights: null, hasEntries: false });
        expect(passive.movement.steps.steps).toBe(8000);
        const active = scoreInput(DAY, sources(undefined, { cards: activeCards }), day);
        expect(active).toMatchObject({ contacts: 0, hasSmoked: false });
        expect(active.movement.steps.steps).toBe(0);
        // So a day nobody did anything on hardly grows the tree.
        expect(dayScore(passive).total).toBeLessThanOrEqual(20);
    });

    it('puts what was measured or said before what is assumed', () => {
        const input = scoreInput(DAY, sources({ steps: 3000, contacts: false, smokeFree: false }), day);
        expect(input).toMatchObject({ contacts: 0, hasSmoked: true, hasEntries: true });
        expect(input.movement.steps.steps).toBe(3000);
        expect(scoreInput(DAY, sources({ stepsMissed: true }), day).movement.steps.steps).toBe(0);
    });

    it('takes the usual bedtime for a night a passive sleep card knows nothing of', () => {
        const night = { asleep: '01:00', awake: '06:00' };
        const nights = scoreInput(DAY, sources({ sleep: night }, { bedtime: '23:00' }), day).nights;
        expect(nights?.[DAY]).toEqual(night);
        expect(nights?.[daysBefore(DAY, 1)]).toEqual({ asleep: '23:00', awake: '06:00' });
        expect(scoreInput(DAY, sources(undefined, { bedtime: '23:00', cards: activeCards }), day).nights?.[DAY]).toBeNull();
    });

    it('counts only meals ticked off, unless the user lets the plan count', () => {
        const meal = { entryId: 'e', dishId: null, servingsEaten: 1, consumedAt: null, oneOff: { name: 'Soup', calories: 500, protein: 20, carbs: 50, fat: 10 } };
        const plan = { lunch: [meal] } as unknown as DayMealPlan;
        const planned = { ...NOTHING, calories: 500 };
        const ticked = scoreInput(DAY, sources(undefined), { ...day, plan, planned });
        expect(ticked.food.eaten.calories).toBe(0);
        expect(ticked.food.sugarFibre.mealCount).toBe(0);
        const counting = { ...profile, settings: { startCountsPlanned: true } } as unknown as UserProfile;
        const all = scoreInput(DAY, sources(undefined, { profile: counting }), { ...day, plan, planned });
        expect(all.food.eaten.calories).toBe(500);
        expect(all).toMatchObject({ hasEntries: true });
    });

    it('counts the water by how it is tracked, from the day on it was said (#622)', () => {
        const from = WATER_COUNTS_FROM;
        const waterOn = (date: string, tracked: DailyData, cards = activeWater): unknown => scoreInput(date, { ...sources(undefined, { cards }), days: { [date]: tracked } }, day).water;
        const activeWater = { ...DEFAULT_HOME_CARDS, hidden: [], active: ['water'] } as ScoreSources['cards'];
        const passive = { ...DEFAULT_HOME_CARDS, active: [] };
        expect(waterOn(daysBefore(from, 1), { waterGlasses: 2 })).toBeNull();
        expect(waterOn(from, { waterGlasses: 4 })).toEqual({ glasses: 4, goal: 10 });
        expect(waterOn(from, {})).toEqual({ glasses: 0, goal: 10 });
        expect(waterOn(from, {}, passive)).toEqual({ glasses: 10, goal: 10 });
        expect(waterOn(from, { waterMissed: true }, passive)).toEqual({ glasses: null, goal: 10 });
        expect(waterOn(from, { waterMissed: true, waterGlasses: 5 }, passive)).toEqual({ glasses: 5, goal: 10 });
    });

    it('knows a sauna day from the day itself or from the weekly ones (#623)', () => {
        const thursdays = { saunaWeekdays: [4] };
        expect(scoreInput(DAY, sources(undefined, thursdays), day).hasSauna).toBe(true);
        expect(scoreInput(DAY, sources({ saunaDay: false }, thursdays), day).hasSauna).toBe(false);
        expect(scoreInput(DAY, sources({ saunaDay: true }), day).hasSauna).toBe(true);
        const active = { ...DEFAULT_HOME_CARDS, hidden: [], active: ['sauna'] } as ScoreSources['cards'];
        expect(scoreInput(DAY, sources(undefined, { ...thursdays, cards: active }), day).hasSauna).toBe(false);
    });

    it('does not take its own note for an entry', () => {
        expect(scoreInput(DAY, sources({ missedPoints: 70 }), day).hasEntries).toBe(false);
    });
});
