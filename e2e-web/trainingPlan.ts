/** The training plan of the design's pictures, for the tests of the Training tab: Tuesday, 22 December 2026. */
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PROFILE, openApp, openTab, settled } from './app';

/** Noon of the day the tests play on, in the browser's time zone (Berlin). */
export const TUESDAY = Date.parse('2026-12-22T12:00:00+01:00');
const [SATURDAY, MONDAY, TODAY] = ['2026-12-19', '2026-12-21', '2026-12-22'];

const entry = (exerciseId: string, sets: number, reps = 8) => ({ id: `e-${exerciseId}`, exerciseId, sets, reps, drops: 0 });
const day = (id: string, name: string, weekdays: number[], exercises: object[]) => ({ id, name, weekdays, exercises });

/** Boxing and stretching on Tuesdays, strength on three other days. */
export const PLAN = {
    id: 'plan', name: 'Hybrid 4', createdAt: '2026-01-01', days: [
        day('upper', 'Upper body', [1], [entry('lateralRaises', 6), entry('bbBenchpress1ct', 5), entry('cableFacepull', 6)]),
        day('boxing', 'Boxing', [2], [{ ...entry('heavyBag', 3, 0), seconds: 180 }]),
        day('stretching', 'Stretching', [2], [{ ...entry('hipFlexorStretch', 2, 0), seconds: 45 }]),
        day('back', 'Chest & back', [4], [entry('bbBenchpress1ct', 6), entry('butterfly', 4), entry('pushups', 4)]),
        day('legs', 'Legs', [6], [entry('squat', 5), entry('legpress', 4)]),
    ],
};

/**
 * A workout logged with one tap.
 * @param id - Its id
 * @param date - Its day
 * @param dayId - The training of the plan
 * @param dayName - That training's name
 * @returns The workout as it is stored
 */
export const quickWorkout = (id: string, date: string, dayId: string, dayName: string) =>
    ({ id, date, startedAt: `${date}T11:00:00.000Z`, endedAt: `${date}T11:00:00.000Z`, dayId, dayName, quick: true, exercises: [] });

/** What a test changes about the plan. */
export interface TrainingSeed {
    /** The plan's days in place of those of {@link PLAN}. */
    days?: object[];
    /** The workouts in place of the ones done up to today. */
    workouts?: (Omit<ReturnType<typeof quickWorkout>, 'exercises'> & { exercises: object[] })[];
    /** The day the tree was last seen on, today unless given. */
    treeSeen?: string;
    /** The time the app is opened, that noon unless given. */
    now?: number;
    storage?: Record<string, unknown>;
}

/**
 * Opens the Training tab on Tuesday, 22 December 2026, with a plan and what was done of it.
 * @param page - The page
 * @param seed - What is different, see {@link TrainingSeed}
 */
export const openTraining = async (page: Page, seed: TrainingSeed = {}): Promise<void> => {
    const plan = { ...PLAN, days: seed.days ?? PLAN.days };
    const workouts = seed.workouts ?? [
        quickWorkout('w1', SATURDAY ?? '', 'legs', 'Legs'), quickWorkout('w2', MONDAY ?? '', 'upper', 'Upper body'), quickWorkout('w3', TODAY ?? '', 'boxing', 'Boxing'),
    ];
    // The clock starts at that day and runs on: a fixed one would stop the app's animations.
    await page.addInitScript(start => {
        const RealDate = Date;
        const ahead = start - RealDate.now();
        window.Date = class extends RealDate {
            constructor(...args: unknown[]) {
                super(...((args.length === 0 ? [RealDate.now() + ahead] : args) as [number]));
            }

            static now(): number {
                return RealDate.now() + ahead;
            }
        } as DateConstructor;
    }, seed.now ?? TUESDAY);
    await openApp(page, {
        storage: {
            '@fit_fuel_user_profile': { ...PROFILE, settings: { weekStartDay: 6 } },
            '@fit_fuel_training_splits': { plan },
            '@fit_fuel_setting_active_split': 'plan',
            '@fit_fuel_setting_training_plan_history': [{ from: '2026-12-01', plan }],
            '@fit_fuel_workouts': Object.fromEntries(workouts.map(workout => [workout.id, workout])),
            training_tree_day: seed.treeSeen ?? '2026-12-22',
            ...seed.storage,
        },
    });
    await openTab(page, 'training', 'screen-training');
};

/**
 * Opens the plan's sheet at one of its tabs.
 * @param page - The page, on the Training tab
 * @param tab - The tab
 */
export const openPlan = async (page: Page, tab: 'plan' | 'flow' | 'muscles'): Promise<void> => {
    await page.getByTestId('training-plans').click();
    await settled(page.getByTestId(`plan-tab-${tab}`));
    await page.getByTestId(`plan-tab-${tab}`).click();
};

/**
 * Opens a training of the plan in the sheet.
 * @param page - The page, on the Training tab
 * @param number - Which one, from 1
 */
export const openPlannedDay = async (page: Page, number: number): Promise<void> => {
    await openPlan(page, 'flow');
    const placed = page.locator('[data-testid^="weekday-"][data-testid$="-1"]').first();
    await settled(page.getByTestId('weekday-mon'));
    if (await placed.count() === 0) {
        // An example plan has no weekdays yet: its first training goes onto tomorrow, so that nothing is due today.
        const tomorrow = await page.evaluate(() => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][(new Date().getDay() + 1) % 7]);
        await page.getByTestId(`weekday-${tomorrow}`).click();
        await page.getByTestId('unit-1').click();
        await page.getByTestId(`weekday-${tomorrow}`).click();
    }
    await placed.click();
    await page.getByTestId('day-choose').click();
    await page.getByTestId(`day-choose-${number}`).click();
    await expect(page.getByTestId('day-choose-menu')).toHaveCount(0);
};

/**
 * Closes the plan's sheet with a tap above it.
 * @param page - The page
 */
export const closePlan = async (page: Page): Promise<void> => {
    await page.getByTestId('plan-sheet-backdrop').click({ position: { x: 20, y: 20 } });
    await expect(page.getByTestId('plan-sheet')).toHaveCount(0);
};

/**
 * Starts the training that the plan's sheet shows, from its menu.
 * @param page - The page, with a training open
 */
export const startFromPlan = async (page: Page): Promise<void> => {
    await settled(page.getByTestId('day-more'));
    await page.getByTestId('day-more').click();
    await page.getByTestId('day-more-start').click();
};
