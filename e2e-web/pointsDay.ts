/** A day with points for the tests of the points pyramid: Tuesday, 12 January 2027, when water counts. */
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PROFILE, openApp, settled, startClockAt } from './app';
import { quickWorkout } from './trainingPlan';

/** The evening of that day, in the browser's time zone (Berlin). */
const EVENING = Date.parse('2027-01-12T18:00:00+01:00');
/** The day itself. */
export const POINTS_DAY = '2027-01-12';
const WEEK = ['2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11'];
const CARDS = ['tree', 'today', 'water', 'steps', 'sleep', 'heart', 'contacts', 'alcohol', 'smoking', 'sauna'];
const plan = { id: 'plan', name: 'Plan', createdAt: '2026-12-01', days: [{ id: 'upper', name: 'Upper body', weekdays: [2, 4], exercises: [] }] };
const meal = (calories: number) => ({
    entryId: 'lunch', servingsEaten: 1, consumedAt: '2027-01-12T12:00:00.000Z',
    oneOff: { name: 'Curry', calories, protein: 150, carbs: 200, fat: 80, sugarFibre: { sugar: { amount: 40, origin: 'typed' }, fibre: { amount: 32, origin: 'typed' } } },
});

/** What a test changes about the day. */
export interface PointsSeed {
    /** Fields of the day's tracking data. */
    day?: Record<string, unknown>;
    /** What was eaten, in kcal; 0 for nothing. */
    calories?: number;
    /** Whether the training of the day was done. */
    hasTrained?: boolean;
    /** Cards switched off. */
    hidden?: string[];
    /** Cards that wait for an entry; the others count by themselves. */
    active?: string[];
    /** Whether there are nights and a pulse of the days before. */
    hasWeek?: boolean;
    storage?: Record<string, unknown>;
}

/** Like the day in the design: trained, half the steps, nobody met, and a sauna. */
export const ORDINARY_DAY = { steps: 4200, waterGlasses: 10, saunaDay: true, contacts: false, sleep: { asleep: '00:20', awake: '06:40' }, healthPulse: 52 };
/** Everything reached without a sauna. */
export const FULL_DAY = { steps: 11000, waterGlasses: 11, contacts: true, sleep: { asleep: '23:00', awake: '07:00' }, healthPulse: 52 };

/**
 * Opens Start on that day, with a planted tree.
 * @param page - The page
 * @param seed - What the day is like, see {@link PointsSeed}
 */
export const openPointsDay = async (page: Page, seed: PointsSeed = {}): Promise<void> => {
    const { day = ORDINARY_DAY, calories = 2000, hasTrained = true, hidden = [], active = ['water', 'steps', 'contacts', 'sleep', 'heart', 'alcohol', 'sauna'], hasWeek = true, storage } = seed;
    const before = hasWeek ? WEEK.map(date => [date, { sleep: { asleep: '23:00', awake: '07:00' }, healthPulse: 52, steps: 9000 }]) : [];
    await startClockAt(page, EVENING);
    await openApp(page, {
        storage: {
            '@fit_fuel_user_profile': PROFILE,
            '@fit_fuel_tree_plantings': { phone: { seed: 'lantern', plantedAt: '2026-12-01T08:00:00.000Z' } },
            '@fit_fuel_setting_home_cards': { order: CARDS, hidden, compact: CARDS.filter(card => card !== 'tree'), active },
            '@fit_fuel_setting_steps_goal': 9000,
            '@fit_fuel_setting_water_goal_glasses': 11,
            '@fit_fuel_training_splits': { plan },
            '@fit_fuel_setting_active_split': 'plan',
            '@fit_fuel_setting_training_plan_history': [{ from: '2026-12-01', plan }],
            '@fit_fuel_workouts': hasTrained ? { done: quickWorkout('done', POINTS_DAY, 'upper', 'Upper body') } : {},
            '@fit_fuel_daily_data': { ...Object.fromEntries(before), [POINTS_DAY]: day },
            '@fit_fuel_meal_plans': calories > 0 ? { [POINTS_DAY]: { lunch: [meal(calories)] } } : {},
            ...storage,
        },
    });
    await expect(page.getByTestId('tree-card-metres')).toBeVisible();
};

/**
 * Opens the pyramid from the tree card, and waits until its sheet stands still.
 * @param page - The page, on Start
 */
export const openPyramid = async (page: Page): Promise<void> => {
    await page.getByTestId('points-help').click();
    await settled(page.getByTestId('pyramid-movement'));
};
