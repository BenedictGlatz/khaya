/**
 * @jest-environment node
 */
// The rule Claude plans by (#242): protein at least the target, kcal within 50 of it.
import { FALLBACK_TARGETS } from '@core/calculations';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { checkPlanTargets, getTargets } from './targetTools';
import { TOOLS } from './tools';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;
// Without a weight the app's fallback targets apply: 2500 kcal, 140 g protein.
const TARGETS = FALLBACK_TARGETS;

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

// A day holding one one-off dinner with these amounts.
const dayOf = (calories: number, protein: number): Record<string, unknown> => ({
    dinner: [{ entryId: `e${calories}`, oneOff: { name: 'Meal', calories, protein, carbs: 0, fat: 0 }, servingsEaten: 1, consumedAt: null }],
});

const run = (name: string, args: Record<string, unknown>): Promise<unknown> => {
    const tool = TOOLS.find(candidate => candidate.name === name);
    if (!tool) throw new Error(`No tool ${name}`);
    return tool.run(context, args);
};

let context: ToolContext;

// 21 Dec meets the rule, 22 Dec is short on both, 23 Dec is empty.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.profile, '', { name: 'Me', settings: { goalPhase: 'cut' } }),
        stored(DATA_KEYS.mealPlans, '2026-12-21', dayOf(TARGETS.calories - 20, TARGETS.protein + 5)),
        stored(DATA_KEYS.mealPlans, '2026-12-22', dayOf(TARGETS.calories - 300, TARGETS.protein - 20)),
    ]);
});

describe('get_targets', () => {
    it('gives Claude its tolerance of 50 kcal, apart from how the app colours a day', async () => {
        expect(await getTargets(context)).toMatchObject({
            calories: TARGETS.calories, protein: TARGETS.protein, calorieTolerance: 50, plannerCalorieTolerance: 100,
        });
    });

    it('gives each weekday its own targets, and checks a changed day by what it became (#401)', async () => {
        const hours = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const days = ['rest', 'training', 'normal', 'training', 'normal', 'training', 'normal'];
        const activityWeek = { on: true, training: { ...hours, sit: 7, stressful: 4 }, rest: { ...hours, sit: 11, stressful: 0 }, days };
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.profile, '', { name: 'Me', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, settings: { goalPhase: 'maintenance', activityWeek }, activities: hours }),
            stored(DATA_KEYS.weightHistory, '2026-12-01', { date: '2026-12-01', weight: 80 }),
            stored(DATA_KEYS.dailyData, '2026-12-21', { dayType: 'rest' }),
        ]);
        const { byWeekday } = await getTargets(context) as unknown as { byWeekday: { weekday: string; dayType: string; calories: number }[] };
        expect(byWeekday.map(day => day.dayType)).toEqual(days);
        const [sunday, monday, tuesday] = byWeekday;
        expect(monday?.calories).toBeGreaterThan(tuesday?.calories ?? Infinity);
        // 21 Dec 2026 is a Monday whose training was left out, so it counts as a rest day.
        const checked = await checkPlanTargets(context, { start: '2026-12-21', days: 2 }) as unknown as { days: { targetCalories: number }[] };
        expect(checked.days.map(day => day.targetCalories)).toEqual([sunday?.calories, tuesday?.calories]);
        // Hours of its own win over the kind of day (#420): here those of a training day.
        await pushRecords(context.db, ME, [stored(DATA_KEYS.dailyData, '2026-12-22', { activityHours: activityWeek.training })]);
        const again = await checkPlanTargets(context, { start: '2026-12-22', days: 1 }) as unknown as { days: { targetCalories: number }[] };
        expect(again.days[0]?.targetCalories).toBe(monday?.calories);

        // A training plan in a rhythm decides instead of the weekdays (ADR 0060): a day trained, a day off.
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.trainingPlans, 'plan', { id: 'plan', name: 'Rhythm', createdAt: '', rhythm: true, rhythmFrom: { date: new Date(NOW).toISOString().slice(0, 10), dayId: 'a' }, days: [{ id: 'a', name: 'A', exercises: [], restAfter: 1 }] }),
        ]);
        const { byDate, ...others } = await getTargets(context) as unknown as { byDate: { date: string; dayType: string; calories: number }[] };
        expect(others).not.toHaveProperty('byWeekday');
        expect(byDate).toHaveLength(14);
        expect(byDate.slice(0, 3).map(day => day.dayType)).toEqual(['training', 'rest', 'training']);
        expect(byDate.slice(0, 2).map(day => day.calories)).toEqual([monday?.calories, sunday?.calories]);
    });

    it('works from the fat-free mass when a recent body fat is known, as the app does (#319)', async () => {
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.profile, '', {
                name: 'Me', birthday: '1990-01-01', gender: 'M', height: 180, settings: { goalPhase: 'cut' },
                activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
            }),
            stored(DATA_KEYS.weightHistory, '2027-01-10', {
                weight: 80, timestamp: '2027-01-10T07:00:00.000Z', bodyFat: { percent: 20, source: 'caliper' },
            }),
        ]);
        // 64 kg fat-free mass: 2.2 g protein per kg of the 75.3 kg it would weigh at 15 % body fat, 64 × 1 g fat.
        expect(await getTargets(context)).toMatchObject({ weight: 80, bodyFat: 20, protein: 166, fat: 64, profileComplete: true });
    });
});

describe('check_plan_targets', () => {
    it('lists the failing days with how far off they are, and the empty days apart', async () => {
        expect(await checkPlanTargets(context, { start: '2026-12-21', days: 3 })).toEqual({
            rule: { calories: TARGETS.calories, calorieTolerance: 50, proteinAtLeast: TARGETS.protein },
            days: [
                { date: '2026-12-21', calories: TARGETS.calories - 20, protein: TARGETS.protein + 5, caloriesOffBy: -20, proteinMissing: 0, meetsTargets: true },
                { date: '2026-12-22', calories: TARGETS.calories - 300, protein: TARGETS.protein - 20, caloriesOffBy: -300, proteinMissing: 20, meetsTargets: false },
            ],
            emptyDays: ['2026-12-23'],
            failingDays: ['2026-12-22'],
            allPlannedDaysMeetTargets: false,
        });
    });

    it('checks a past day by the targets it had (ADR 0058)', async () => {
        const kept = { calories: TARGETS.calories - 300, protein: TARGETS.protein - 20, carbs: 100, fat: 50, phase: 'cut' };
        await pushRecords(context.db, ME, [stored(DATA_KEYS.dayTargets, '2026-12-22', kept)]);
        expect(await checkPlanTargets(context, { start: '2026-12-22', days: 1 })).toMatchObject({
            days: [{ targetCalories: kept.calories, caloriesOffBy: 0, meetsTargets: true }], failingDays: [],
        });
    });
});

describe('the target check in other tools', () => {
    it('get_week_plan checks each planned day, and leaves empty days unchecked', async () => {
        const plan = await run('get_week_plan', { start: '2026-12-21', days: 3 }) as { days: Record<string, unknown>[] };
        expect(plan.days.map(day => day.targetCheck)).toEqual([
            { caloriesOffBy: -20, proteinMissing: 0, meetsTargets: true },
            { caloriesOffBy: -300, proteinMissing: 20, meetsTargets: false },
            undefined,
        ]);
    });

    it('a meal-changing tool answers with how the changed day now stands', async () => {
        const result = await run('add_one_off_meal', {
            date: '2026-12-22', slot: 'snack1', name: 'Shake', calories: 290, protein: 25, carbs: 10, fat: 5,
        }) as { name: string; targetCheck: unknown };
        expect(result.name).toBe('Shake');
        expect(result.targetCheck).toEqual([{
            date: '2026-12-22', calories: TARGETS.calories - 10, protein: TARGETS.protein + 5,
            caloriesOffBy: -10, proteinMissing: 0, meetsTargets: true,
        }]);
    });

    it('a day cleared of every meal is no longer checked', async () => {
        const result = await run('clear_meal', { date: '2026-12-21' }) as { targetCheck: unknown[] };
        expect(result.targetCheck).toEqual([]);
    });
});
