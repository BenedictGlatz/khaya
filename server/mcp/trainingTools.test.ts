/**
 * @jest-environment node
 */
// Claude's tools for the training: plans with their weekly sets, exercises and the log (#485).
import type { TrainingSplit, Workout } from '@core/training';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { ToolInputError } from './toolInput';
import { deleteTrainingPlan, getTrainingPlans, getWorkouts, listExercises, saveTrainingPlan } from './trainingTools';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = Date.UTC(2026, 11, 20, 12);
const stored = (key: string, part: string, value: unknown): SyncRecordIn => ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

const plan: TrainingSplit = {
    id: 'plan', name: 'Hybrid', createdAt: '2026-12-01T10:00:00.000Z',
    days: [
        { id: 'push', name: 'Push', weekdays: [1, 4], exercises: [{ id: 'e1', exerciseId: 'butterfly', sets: 4, reps: 10, drops: 1, restSeconds: 90 }] },
        { id: 'legs', name: 'Legs', weekdays: [2], exercises: [{ id: 'e2', exerciseId: 'legExtensionMachine', sets: 3, reps: 12, drops: 0 }] },
    ],
};
const workout = (id: string, date: string): Workout => ({
    id, date, startedAt: `${date}T18:00:00.000Z`, endedAt: `${date}T19:00:00.000Z`, dayId: 'push', dayName: 'Push',
    exercises: [
        { id: 'e1', exerciseId: 'butterfly', name: 'Butterfly', rest: 90, sets: [{ kg: 50, reps: 10, at: 60 }, { kg: 40, reps: 8, at: 90, drop: true }, { kg: 50, reps: 9, at: null }] },
        { id: 'e3', exerciseId: 'pushups', name: 'Push-ups', rest: 90, sets: [{ kg: null, reps: 20, at: 200 }] },
    ],
});

let context: ToolContext;
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.trainingPlans, 'plan', plan),
        stored(DATA_KEYS.exercises, 'own-1', { id: 'own-1', name: 'My pull', muscles: { lats: 1 } }),
        stored(DATA_KEYS.workouts, 'w2', workout('w2', '2026-12-18')),
        stored(DATA_KEYS.workouts, 'w1', workout('w1', '2026-12-10')),
        stored(DATA_KEYS.workouts, 'old', workout('old', '2026-10-01')),
        stored(DATA_KEYS.profile, WHOLE_ENTRY, { settings: { trainingSince: '2025-01-01' } }),
        stored(DATA_KEYS.muscleFocus, WHOLE_ENTRY, { chest: 'weak' }),
    ]);
});

const savedPlans = async (): Promise<TrainingSplit[]> => [...(await readParts(context, DATA_KEYS.trainingPlans)).values()] as TrainingSplit[];
const activeId = async (): Promise<unknown> => (await readParts(context, DATA_KEYS.activePlan)).get(WHOLE_ENTRY);

describe('get_training_plans', () => {
    it('shows the days by weekday name and the weekly sets beside what the level and focus ask for', async () => {
        const answer = await getTrainingPlans(context);
        expect(answer).toMatchObject({
            activePlanId: 'plan',
            trainingLevel: 'intermediate',
            plans: [{ planId: 'plan', name: 'Hybrid', days: [
                { dayId: 'push', weekdays: ['mon', 'thu'], exercises: [{ exerciseId: 'butterfly', name: 'Butterfly', sets: 4, reps: 10, drops: 1, restSeconds: 90 }] },
                { dayId: 'legs', weekdays: ['tue'], exercises: [{ name: 'Leg extension (machine)', germanName: 'Beinstrecker (Maschine)', restSeconds: 120 }] },
            ] }],
        });
        const { weeklySets } = (answer as { plans: { weeklySets: { bodyPart: string }[] }[] }).plans[0]!;
        expect(weeklySets.find(count => count.bodyPart === 'chest')).toEqual({ bodyPart: 'chest', sets: 10, minimum: 3, best: { min: 12, max: 20 }, focus: 'weak' });
        expect(weeklySets.find(count => count.bodyPart === 'forearms')).toEqual({ bodyPart: 'forearms', sets: 0, optional: true });
    });

    it('answers without any plan', async () => {
        expect(await getTrainingPlans({ ...context, user: 'new@example.org' })).toEqual({ activePlanId: null, trainingLevel: 'unknown', plans: [] });
    });
});

it('list_exercises names the library in both languages, and the user\'s own', async () => {
    const { exercises } = (await listExercises(context)) as { exercises: { exerciseId: string }[] };
    expect(exercises.find(item => item.exerciseId === 'squat')).toMatchObject({ name: 'Squat', germanName: 'Kniebeugen', group: 'legs' });
    expect(exercises.find(item => item.exerciseId === 'own-1')).toEqual({ exerciseId: 'own-1', name: 'My pull', sport: 'strength', measure: 'sets', group: 'back', muscles: { lats: 1 }, own: true });
});

describe('save_training_plan', () => {
    it('creates a plan, and activates it only when asked', async () => {
        const args = { name: 'New', days: [{ name: 'Pull', weekdays: ['fri', 'mon'], exercises: [{ exerciseId: 'own-1', sets: 3, reps: 8 }] }] };
        await saveTrainingPlan(context, args);
        const created = (await savedPlans()).find(item => item.name === 'New');
        expect(created?.days[0]).toMatchObject({ name: 'Pull', weekdays: [1, 5], exercises: [{ exerciseId: 'own-1', sets: 3, reps: 8, drops: 0 }] });
        expect(created?.days[0]?.exercises[0]).not.toHaveProperty('restSeconds');
        expect(await activeId()).toBeUndefined();

        await saveTrainingPlan(context, { ...args, planId: created?.id, activate: true });
        expect(await savedPlans()).toHaveLength(2);
        expect(await activeId()).toBe(created?.id);
    });

    it('plans cardio and boxing by time, and keeps the time that is not given (#501)', async () => {
        const exercises = [{ exerciseId: 'treadmill', sets: 3, minutes: 25 }, { exerciseId: 'heavyBag', sets: 6 }];
        expect(await saveTrainingPlan(context, { name: 'Boxing', days: [{ name: 'Box', exercises }] })).toMatchObject({ saved: { days: [{ exercises: [
            { exerciseId: 'treadmill', sets: 1, minutes: 25 }, { exerciseId: 'heavyBag', germanName: 'Sandsack', sets: 6, minutes: 3, restSeconds: 60 },
        ] }] } });
        const created = (await savedPlans()).find(item => item.name === 'Boxing')!;
        expect(created.days[0]?.exercises[1]).toEqual({ id: expect.any(String), exerciseId: 'heavyBag', sets: 6, reps: 0, drops: 0, seconds: 180 });
        const again = [{ dayId: created.days[0]?.id, name: 'Box', exercises: [{ exerciseId: 'treadmill', sets: 1 }] }];
        await saveTrainingPlan(context, { planId: created.id, name: 'Boxing', days: again });
        expect((await savedPlans()).find(item => item.name === 'Boxing')?.days[0]?.exercises).toMatchObject([{ seconds: 1500 }]);
    });

    it('keeps ids, weekdays and rests of what stays, also where a new day shares a weekday (#508)', async () => {
        await saveTrainingPlan(context, { planId: 'plan', name: 'Hybrid', days: [
            { dayId: 'push', name: 'Push', exercises: [{ exerciseId: 'butterfly', sets: 5, reps: 10 }] },
            { name: 'Arms', weekdays: ['thu'], exercises: [] },
        ] });
        const [saved] = await savedPlans();
        expect(saved?.createdAt).toBe(plan.createdAt);
        expect(saved?.days).toEqual([
            { id: 'push', name: 'Push', weekdays: [1, 4], exercises: [{ id: 'e1', exerciseId: 'butterfly', sets: 5, reps: 10, drops: 0, restSeconds: 90 }] },
            { id: expect.any(String), name: 'Arms', weekdays: [4], exercises: [] },
        ]);
    });

    it('sets a rhythm with its rest days, and keeps both when they are left out (#489)', async () => {
        const days = [{ dayId: 'push', name: 'Push', exercises: [] }, { dayId: 'legs', name: 'Legs', exercises: [] }];
        const first = days.map((day, index) => ({ ...day, restDaysAfter: index }));
        expect(await saveTrainingPlan(context, { planId: 'plan', name: 'Hybrid', schedule: 'rhythm', days: first }))
            .toMatchObject({ saved: { schedule: 'rhythm', days: [{ restDaysAfter: 0, timesPerWeek: 2.33 }, { restDaysAfter: 1 }] } });
        await saveTrainingPlan(context, { planId: 'plan', name: 'Hybrid', days });
        expect((await savedPlans())[0]).toMatchObject({ rhythm: true, rhythmFrom: { date: '2026-12-20', dayId: 'push' }, days: [{ restAfter: 0 }, { restAfter: 1 }] });
        await expect(saveTrainingPlan(context, { name: 'X', days: [], schedule: 'daily' })).rejects.toThrow(ToolInputError);
    });

    it('plans sets that are held, per side, and a day with two trainings (#508)', async () => {
        const exercises = [{ exerciseId: 'planks', sets: 3, by: 'time', seconds: 45 }, { exerciseId: 'hipFlexorStretch', sets: 2 }, { exerciseId: 'squat', sets: 3, reps: 8, eachSide: true }];
        const days = [{ name: 'Core', exercises }, { name: 'Run', sameDay: true, exercises: [] }];
        const answer = await saveTrainingPlan(context, { name: 'Two', schedule: 'rhythm', days });
        expect(answer).toMatchObject({ saved: { days: [{ exercises: [
            { by: 'time', seconds: 45, sets: 3, restSeconds: 10 }, { by: 'time', eachSide: true }, { reps: 8, eachSide: true },
        ] }, { sameDay: true }] } });
        const created = (await savedPlans()).find(item => item.name === 'Two')!;
        const kept = created.days.map(({ id, name }, index) => ({ dayId: id, name, exercises: index === 0 ? [{ exerciseId: 'planks', sets: 4 }] : [] }));
        await saveTrainingPlan(context, { planId: created.id, name: 'Two', days: kept });
        expect((await savedPlans()).find(item => item.name === 'Two')?.days).toMatchObject([{ exercises: [{ sets: 4, by: 'time', seconds: 45 }] }, { sameDay: true }]);
    });

    it('keeps the order of the trainings on a shared weekday, and names it', async () => {
        await pushRecords(context.db, ME, [{ ...stored(DATA_KEYS.trainingPlans, 'plan', {
            ...plan, days: plan.days.map(item => ({ ...item, weekdays: [1] })), unitOrder: { 1: ['legs', 'push'] },
        }), updatedAt: 2000 }]);
        const days = ['push', 'legs'].map(dayId => ({ dayId, name: dayId, exercises: [] }));
        expect(await saveTrainingPlan(context, { planId: 'plan', name: 'Hybrid', days })).toMatchObject({ saved: { sharedWeekdays: { mon: ['legs', 'push'] } } });
        expect((await savedPlans())[0]?.unitOrder).toEqual({ 1: ['legs', 'push'] });
    });

    it('sets a progression, keeps it when it is left out, and switches it off (#529)', async () => {
        const save = async (progression?: unknown): Promise<unknown> => {
            await saveTrainingPlan(context, { planId: 'plan', name: 'Hybrid', days: [{ dayId: 'push', name: 'Push', exercises: [{ exerciseId: 'butterfly', sets: 4, reps: 10, ...(progression ? { progression } : {}) }] }] });
            return (await savedPlans())[0]?.days[0]?.exercises[0]?.progression;
        };
        const range = { kind: 'reps', min: 6, max: 10, step: 5 };
        expect(await save({ kind: 'reps', minReps: 6, maxReps: 10, weightStep: 5 })).toEqual(range);
        expect(await save()).toEqual(range);
        expect((await savedPlans())[0]?.days[0]?.exercises[0]?.reps).toBe(6);
        // The 20th is a Sunday, the end of the week that began on the 14th.
        const cycle = { kind: 'percent', max: 200, start: 75, increase: 2.5, weeks: 6, rounding: 2.5, from: '2026-12-14' };
        expect(await save({ kind: 'percent', calculationMax: 200 })).toEqual(cycle);
        expect(await save({ kind: 'percent', week: 3, startPercent: 70 })).toEqual({ ...cycle, start: 70, from: '2026-11-30' });
        expect(await getTrainingPlans(context)).toMatchObject({ plans: [{ days: [{ exercises: [{ progression: { kind: 'percent', calculationMax: 200, week: 3, thisWeek: { percent: 75, kg: 150 } } }] }] }] });
        expect(await save({ kind: 'off' })).toBeUndefined();
    });

    const day = { name: 'A', exercises: [] };
    const withProgression = (progression: unknown, more = {}) => ({ name: 'X', days: [{ name: 'A', exercises: [{ exerciseId: 'squat', sets: 3, reps: 8, progression, ...more }] }] });
    it.each([
        ['an unknown plan', { planId: 'gone', name: 'X', days: [] }],
        ['an unknown day', { planId: 'plan', name: 'X', days: [{ ...day, dayId: 'gone' }] }],
        ['a day given twice', { planId: 'plan', name: 'X', days: [{ ...day, dayId: 'push' }, { ...day, dayId: 'push' }] }],
        ['five trainings on a weekday', { name: 'X', days: Array.from({ length: 5 }, () => ({ ...day, weekdays: ['mon'] })) }],
        ['five on one day of a rhythm', { name: 'X', schedule: 'rhythm', days: [day, ...Array.from({ length: 4 }, () => ({ ...day, sameDay: true }))] }],
        ['a first training on the day before it', { name: 'X', days: [{ ...day, sameDay: true }] }],
        ['another unit', { name: 'X', days: [{ name: 'A', exercises: [{ exerciseId: 'planks', sets: 3, by: 'laps' }] }] }],
        ['an unknown weekday', { name: 'X', days: [{ ...day, weekdays: ['Montag'] }] }],
        ['an unknown exercise', { name: 'X', days: [{ name: 'A', exercises: [{ exerciseId: 'gone', sets: 3, reps: 8 }] }] }],
        ['a range upside down', withProgression({ kind: 'reps', minReps: 12, maxReps: 8 })],
        ['an unknown progression', withProgression({ kind: 'waves' })],
        ['a cycle without a max', withProgression({ kind: 'percent' })],
        ['a start above 100 percent', withProgression({ kind: 'percent', calculationMax: 100, startPercent: 110 })],
        ['a week the cycle does not have', withProgression({ kind: 'percent', calculationMax: 100, weeks: 4, week: 6 })],
        ['a progression for sets by time', withProgression({ kind: 'reps' }, { by: 'time' })],
        ['a progression for a stretch by reps', withProgression({ kind: 'reps' }, { exerciseId: 'hipFlexorStretch', by: 'reps' })],
        ['half a set', { name: 'X', days: [{ name: 'A', exercises: [{ exerciseId: 'squat', sets: 2.5, reps: 8 }] }] }],
    ])('refuses %s and saves nothing', async (_what, args) => {
        await expect(saveTrainingPlan(context, args)).rejects.toThrow(ToolInputError);
        expect(await savedPlans()).toEqual([plan]);
    });
});

it('delete_training_plan removes the plan and leaves the log', async () => {
    expect(await deleteTrainingPlan(context, { planId: 'plan' })).toEqual({ deleted: 'Hybrid' });
    expect(await savedPlans()).toEqual([]);
    expect((await readParts(context, DATA_KEYS.workouts)).size).toBe(3);
});

describe('get_workouts', () => {
    it('gives the last weeks\' workouts with the sets that were done', async () => {
        const answer = (await getWorkouts(context, {})) as { from: string; workouts: { date: string; exercises: unknown[] }[] };
        expect(answer.from).toBe('2026-11-23');
        expect(answer.workouts.map(item => item.date)).toEqual(['2026-12-10', '2026-12-18']);
        expect(answer.workouts[0]?.exercises).toEqual([
            { exerciseId: 'butterfly', name: 'Butterfly', sets: [{ kg: 50, reps: 10 }, { kg: 40, reps: 8, drop: true }] },
            { exerciseId: 'pushups', name: 'Push-ups', sets: [{ kg: null, reps: 20 }] },
        ]);
    });

    it('can be asked for a range and one exercise', async () => {
        const { workouts } = (await getWorkouts(context, { from: '2026-09-01', to: '2026-10-31', exerciseId: 'pushups' })) as { workouts: { exercises: unknown[] }[] };
        expect(workouts).toHaveLength(1);
        expect(workouts[0]?.exercises).toHaveLength(1);
        await expect(getWorkouts(context, { from: '2026-10-02', to: '2026-10-01' })).rejects.toThrow(ToolInputError);
    });

    it('tells about endurance apart from the sets, and nothing of it in a plan without', async () => {
        const boxing = { ...plan, id: 'box', name: 'Box', createdAt: '2026-12-02T10:00:00.000Z', days: [{ id: 'b', name: 'Boxing', weekdays: [1, 4, 6], exercises: [{ id: 'x', exerciseId: 'heavyBag', sets: 6, reps: 0, drops: 0, seconds: 180 }] }] };
        await pushRecords(context.db, ME, [stored(DATA_KEYS.trainingPlans, 'box', boxing)]);
        const { plans } = await getTrainingPlans(context) as { plans: Record<string, unknown>[] };
        expect(plans[0]).not.toHaveProperty('weeklyEndurance');
        expect(plans[1]).toMatchObject({ weeklyEndurance: { minutes: 69, sports: ['boxing'], minutesMissingForWho: 14 } });
        expect((plans[1]?.enduranceDemands as unknown[])[0]).toEqual({ bodyPart: 'shoulders', level: 'high' });
        const { exercises } = await listExercises(context) as { exercises: Record<string, unknown>[] };
        expect(exercises.find(({ exerciseId }) => exerciseId === 'heavyBag')).toMatchObject({ trains: 'endurance', effort: 'hard' });
        expect(exercises.find(({ exerciseId }) => exerciseId === 'squat')).not.toHaveProperty('trains');
    });
});
