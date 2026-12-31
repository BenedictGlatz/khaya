/**
 * @jest-environment node
 */
// Claude reads a day and logs on Start's cards (#560), on the records the devices sync.
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pullRecords, pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { TOOLS } from './tools';
import { DATA_KEYS, WHOLE_ENTRY, changePart } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const DAY = '2026-12-30';
const NOW = Date.parse('2026-12-30T18:00:00Z');

const profile = {
    name: 'Me', birthday: '1996-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0,
    activities: { sleep: 8, sitLie: 2, sit: 8, sitWalk: 3, walkStand: 2, stressful: 1 },
    settings: { goalPhase: 'cut' },
};

let context: ToolContext;

const push = (key: string, part: string, value: unknown, updatedAt = 1000): Promise<unknown> => {
    const record: SyncRecordIn = { key, part, value: JSON.stringify(value), updatedAt };
    return pushRecords(context.db, ME, [record]);
};
const stored = async (date = DAY): Promise<unknown> => {
    const { records } = await pullRecords(context.db, ME, 0);
    const record = records.find(({ key, part }) => key === DATA_KEYS.dailyData && part === date);
    return record?.value ? JSON.parse(record.value) : undefined;
};
const call = async (name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const tool = TOOLS.find(candidate => candidate.name === name);
    if (!tool) throw new Error(`No tool ${name}`);
    return await tool.run(context, args) as Record<string, unknown>;
};
const sendHealthSteps = (steps: number): Promise<unknown> =>
    context.db.prepare('INSERT INTO health_steps (user, day, steps, received_at) VALUES (?, ?, ?, ?)').bind(ME, DAY, steps, '').run();
const sendHealthNight = (): Promise<unknown> =>
    context.db.prepare('INSERT INTO health_sleep (user, day, asleep, awake, minutes, span, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(ME, DAY, '23:10', '06:50', 431, 460, '').run();

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await push(DATA_KEYS.profile, WHOLE_ENTRY, profile);
    await push(DATA_KEYS.dailyData, DAY, { waterGlasses: 3, somethingNewer: 'kept' });
});

describe('log_water', () => {
    it('adds glasses or sets the total, and keeps what else the day holds', async () => {
        expect(await call('log_water', { date: DAY, add: 2 })).toEqual({ date: DAY, glasses: 5 });
        expect(await stored()).toEqual({ waterGlasses: 5, somethingNewer: 'kept' });
        expect(await call('log_water', { date: DAY, total: 1 })).toEqual({ date: DAY, glasses: 1 });
    });

    it('refuses both or neither, too much, a day to come, and a card that only shows the goal', async () => {
        await expect(call('log_water', { date: DAY })).rejects.toThrow('either');
        await expect(call('log_water', { date: DAY, add: 1, total: 1 })).rejects.toThrow('either');
        await expect(call('log_water', { date: DAY, add: 38 })).rejects.toThrow('40');
        await expect(call('log_water', { date: '2027-01-01', add: 1 })).rejects.toThrow('still to come');
        await push(DATA_KEYS.homeCards, WHOLE_ENTRY, { order: ['water'], hidden: [], active: [] });
        await expect(call('log_water', { date: DAY, add: 1 })).rejects.toThrow('passive');
        expect(await stored()).toMatchObject({ waterGlasses: 3 });
    });

    it('takes the day that has begun east of the server', async () => {
        context = { ...context, now: () => Date.parse('2026-12-30T23:30:00Z') };
        expect(await call('log_water', { date: '2026-12-31', add: 1 })).toEqual({ date: '2026-12-31', glasses: 1 });
    });
});

describe('a change while a device pushes', () => {
    it('is worked out again on what the device just pushed, and is newer than it', async () => {
        let tries = 0;
        const changed = await changePart(context, DATA_KEYS.dailyData, DAY, before => {
            tries += 1;
            return { ...(before as object), stressLevel: 4 };
        });
        expect([tries, changed]).toEqual([1, { waterGlasses: 3, somethingNewer: 'kept', stressLevel: 4 }]);

        // The phone, whose clock runs ahead, notes a glass between Claude's reading and writing.
        const original = context.db;
        const batch = original.batch.bind(original);
        let isFirst = true;
        context = { ...context, db: Object.assign(Object.create(original) as D1Database, {
            batch: async (statements: D1PreparedStatement[]) => {
                if (isFirst) {
                    isFirst = false;
                    await pushRecords(original, ME, [{ key: DATA_KEYS.dailyData, part: DAY, value: '{"waterGlasses":4}', updatedAt: NOW + 60_000 }]);
                }
                return batch(statements);
            },
        }) };
        expect(await call('log_water', { date: DAY, add: 1 })).toEqual({ date: DAY, glasses: 5 });
        expect(await stored()).toEqual({ waterGlasses: 5 });
        const { records } = await pullRecords(original, ME, 0);
        expect(records.find(record => record.part === DAY)?.updatedAt).toBe(NOW + 60_001);
    });

    it('writes nothing when nothing changes', async () => {
        const { cursor } = await pullRecords(context.db, ME, 0);
        await call('log_water', { date: DAY, total: 3 });
        expect((await pullRecords(context.db, ME, cursor)).records).toEqual([]);
    });
});

describe('caffeine', () => {
    it('is filed under the user\'s own day and taken back by its id alone', async () => {
        const first = await call('log_caffeine', { at: '2026-12-30T00:30+01:00', drink: 'espresso' });
        expect(first).toMatchObject({ date: DAY, logged: { atUtc: '2026-12-29T23:30:00.000Z', mg: 80, drink: 'espresso' }, totalMg: 80 });
        const second = await call('log_caffeine', { at: '2026-12-30T14:00+01:00', drink: 'coffee', mg: 120 });
        expect(second).toMatchObject({ totalMg: 200 });
        const { id } = first.logged as { id: string };

        await expect(call('delete_day_entry', { date: DAY, entry: 'caffeine' })).rejects.toThrow('"id"');
        await expect(call('delete_day_entry', { date: DAY, entry: 'caffeine', id: 'other' })).rejects.toThrow('nothing was deleted');
        expect(await call('delete_day_entry', { date: DAY, entry: 'caffeine', id })).toEqual({ date: DAY, deleted: 'caffeine', id });
        expect(await stored()).toEqual({ waterGlasses: 3, somethingNewer: 'kept', caffeineIntakes: [expect.objectContaining({ mg: 120, drink: 'coffee' })] });
    });

    it('needs the user\'s offset, a time that has been, and an amount', async () => {
        await expect(call('log_caffeine', { at: '2026-12-30T13:00:00Z', drink: 'coffee' })).rejects.toThrow('offset');
        await expect(call('log_caffeine', { at: '2026-02-30T13:00+01:00', drink: 'coffee' })).rejects.toThrow();
        await expect(call('log_caffeine', { at: '2026-12-30T20:00+01:00', drink: 'coffee' })).rejects.toThrow('still to come');
        await expect(call('log_caffeine', { at: '2026-12-30T13:00+01:00' })).rejects.toThrow('mg');
        await expect(call('log_caffeine', { at: '2026-12-30T13:00+01:00', drink: 'cola' })).rejects.toThrow('drink');
    });
});

describe('what Apple Health measured', () => {
    it('is never replaced: neither steps nor nights, also before the app took them in', async () => {
        await sendHealthSteps(9000);
        await sendHealthNight();
        await expect(call('log_steps', { date: DAY, steps: 12000 })).rejects.toThrow('9000');
        await expect(call('log_sleep', { date: DAY, asleep: '22:00', awake: '07:00' })).rejects.toThrow('23:10');
        await push(DATA_KEYS.dailyData, DAY, { steps: 9000, healthSteps: 9000, healthSleep: { asleep: '23:10', awake: '06:50' } }, 2000);
        await expect(call('log_steps', { date: DAY, steps: 1, cyclingMinutes: 10 })).rejects.toThrow('not overwritten');
        await expect(call('delete_day_entry', { date: DAY, entry: 'sleep' })).rejects.toThrow('typed night');
        // Cycling is typed, so it can be logged beside them.
        expect(await call('log_steps', { date: DAY, cyclingMinutes: 20 })).toEqual({ date: DAY, steps: 9000, cyclingMinutes: 20 });
        expect(await stored()).toEqual({ steps: 9000, healthSteps: 9000, cyclingMinutes: 20, healthSleep: { asleep: '23:10', awake: '06:50' } });
    });
});

describe('the other cards', () => {
    it('note steps, stress and a night, and say what was replaced', async () => {
        expect(await call('log_steps', { date: DAY, steps: 4000 })).toEqual({ date: DAY, steps: 4000, cyclingMinutes: 0 });
        expect(await call('log_stress', { date: DAY, level: 4 })).toEqual({ date: DAY, stress: 4, replaced: null });
        expect(await call('log_stress', { date: DAY, level: 2 })).toEqual({ date: DAY, stress: 2, replaced: 4 });
        expect(await call('log_sleep', { date: DAY, asleep: '23:00', awake: '06:30' })).toEqual({ date: DAY, asleep: '23:00', awake: '06:30', minutes: 450, replaced: null });
        await expect(call('log_stress', { date: DAY, level: 6 })).rejects.toThrow('level');
        await expect(call('log_sleep', { date: DAY, asleep: '7', awake: '06:30' })).rejects.toThrow('HH:MM');
        await expect(call('log_steps', { date: DAY })).rejects.toThrow('cyclingMinutes');
        await call('delete_day_entry', { date: DAY, entry: 'stress' });
        await call('delete_day_entry', { date: DAY, entry: 'sleep' });
        expect(await stored()).toEqual({ waterGlasses: 3, somethingNewer: 'kept', steps: 4000 });
        await expect(call('delete_day_entry', { date: DAY, entry: 'water' })).rejects.toThrow('right number');
    });

    it('keep of a sauna only what differs from the weekly days and the usual session, as the app', async () => {
        expect(await call('log_sauna', { date: DAY })).toEqual({ date: DAY, sauna: { minutes: 20, temperature: 90, extraGlasses: 2 } });
        expect(await stored()).toMatchObject({ saunaDay: true });
        expect(await call('log_sauna', { date: DAY, minutes: 45 })).toMatchObject({ sauna: { minutes: 45, temperature: 90 } });
        // 2026-12-30 is a Wednesday.
        await push(DATA_KEYS.saunaWeekdays, WHOLE_ENTRY, [3]);
        await call('delete_day_entry', { date: DAY, entry: 'sauna' });
        expect(await stored()).toEqual({ waterGlasses: 3, somethingNewer: 'kept', saunaDay: false });
        await expect(call('delete_day_entry', { date: DAY, entry: 'sauna' })).rejects.toThrow('nothing was deleted');
        await call('log_sauna', { date: DAY });
        expect(await stored()).toEqual({ waterGlasses: 3, somethingNewer: 'kept' });
        await expect(call('log_sauna', { date: DAY, minutes: 500 })).rejects.toThrow('90');
    });

    it('change a day\'s hours and with them its target, and bring the planned day back', async () => {
        const before = (await call('get_day', { date: DAY })).targets as { calories: number };
        const hours = { sleep: 8, sitLie: 2, sit: 6, sitWalk: 3, walkStand: 2, stressful: 3 };
        const changed = await call('log_activity', { date: DAY, hours });
        expect(changed).toMatchObject({ activity: { kind: 'normal', hours, changedForThisDay: true } });
        expect(changed.targetCalories).toBeGreaterThan(before.calories);
        await call('delete_day_entry', { date: DAY, entry: 'activity' });
        expect(await stored()).toEqual({ waterGlasses: 3, somethingNewer: 'kept' });
        // A training left out; the profile's own hours need no remembering.
        await call('log_activity', { date: DAY, kind: 'rest', hours: profile.activities });
        expect(await stored()).toMatchObject({ dayType: 'rest' });
        expect(await stored()).not.toHaveProperty('activityHours');
        await expect(call('log_activity', { date: DAY, hours: { ...hours, sleep: 9 } })).rejects.toThrow('together 24');
        await expect(call('log_activity', { date: DAY })).rejects.toThrow('kind');
    });
});

describe('get_day', () => {
    it('gives targets, meals, training and the cards the user keeps', async () => {
        await push(DATA_KEYS.homeCards, WHOLE_ENTRY, { order: ['phase', 'today', 'water', 'steps', 'sleep', 'stress'], hidden: ['stress'] });
        await push(DATA_KEYS.mealPlans, DAY, {
            breakfast: [{ entryId: 'e1', oneOff: { name: 'Muesli', calories: 500, protein: 20, carbs: 70, fat: 12, sugarFibre: { fibre: { amount: 8, origin: 'typed' } } }, consumedAt: '2026-12-30T07:00:00.000Z' }],
            dinner: [{ entryId: 'e2', oneOff: { name: 'Curry', calories: 700, protein: 40, carbs: 80, fat: 20 }, consumedAt: null }],
        });
        await push(DATA_KEYS.trainingPlans, 'p1', { id: 'p1', name: 'Plan', createdAt: '2026-12-01', days: [{ id: 'd1', name: 'Push', exercises: [], weekdays: [3] }] });
        await push(DATA_KEYS.workouts, 'w1', { id: 'w1', date: DAY, dayId: 'd1', dayName: 'Push', startedAt: '2026-12-30T16:00:00.000Z', endedAt: '2026-12-30T17:00:00.000Z', exercises: [] });
        await sendHealthNight();

        const day = await call('get_day', { date: DAY });
        expect(day).toMatchObject({
            date: DAY, goalPhase: 'cut', weight: 80,
            eaten: { calories: 500, protein: 20, carbs: 70, fat: 12, fibre: { grams: 8 } },
            planned: { calories: 1200, protein: 60, meetsTargets: false },
            meals: [{ slot: 'breakfast', name: 'Muesli', eaten: true }, { slot: 'dinner', name: 'Curry', eaten: false }],
            training: { planned: [{ name: 'Push', done: true }] },
            cards: {
                water: { glasses: 3 },
                steps: { steps: 0, goalSteps: 8000, goalReached: false, fromAppleHealth: false },
                sleep: { asleep: '23:10', awake: '06:50', minutes: 431, source: 'appleHealth' },
            },
        });
        expect(Object.keys(day.cards as object)).toEqual(['water', 'steps', 'sleep']);
        await expect(call('get_day', {})).rejects.toThrow('"date"');
    });

    it('marks what a passive card only assumes, until it is measured or taken back (#565)', async () => {
        await push(DATA_KEYS.homeCards, WHOLE_ENTRY, { order: ['water', 'steps'], hidden: [], active: [] });
        await push(DATA_KEYS.dailyData, DAY, {});
        const cardsOf = async () => (await call('get_day', { date: DAY })).cards;
        expect(await cardsOf()).toMatchObject({
            water: { goalReached: true, assumed: true },
            steps: { steps: 0, goalReached: true, missingSteps: 0, assumed: true },
        });
        // Nothing was logged, so a list of days leaves it out.
        expect(await call('get_day_log', {})).toMatchObject({ days: [] });
        await push(DATA_KEYS.dailyData, DAY, { waterMissed: true, stepsMissed: true });
        expect(await cardsOf()).toMatchObject({ water: { goalReached: false, assumed: false }, steps: { goalReached: false } });
        await push(DATA_KEYS.dailyData, DAY, { steps: 3000 });
        const measured = await cardsOf();
        expect(measured).toMatchObject({ steps: { steps: 3000, goalReached: false } });
        expect(measured).not.toHaveProperty('steps.assumed');
    });

    it('works for a user without anything yet', async () => {
        context = { ...context, user: 'new@example.org' };
        expect(await call('get_day', { date: DAY })).toMatchObject({ eaten: { calories: 0 }, meals: [], training: { planned: [] }, cards: {} });
    });
});

describe('get_day_log', () => {
    it('lists the days with an entry, of all cards or some', async () => {
        await push(DATA_KEYS.dailyData, '2026-12-28', { stressLevel: 5, sleep: { asleep: '23:00', awake: '07:00' }, waterGlasses: 0 });
        await sendHealthSteps(5000);
        const all = await call('get_day_log', {});
        expect(all).toMatchObject({ from: '2026-12-24', to: DAY, days: [
            { date: '2026-12-28', stress: 5, sleep: { minutes: 480, source: 'typed' } },
            { date: DAY, water: { glasses: 3 }, steps: { steps: 5000, fromAppleHealth: true } },
        ] });
        expect(await call('get_day_log', { cards: ['stress'], from: '2026-12-01' })).toMatchObject({ days: [{ date: '2026-12-28', stress: 5 }] });
        await expect(call('get_day_log', { from: '2026-11-01' })).rejects.toThrow('31');
        await expect(call('get_day_log', { from: '2026-12-31', to: DAY })).rejects.toThrow('after');
        await expect(call('get_day_log', { cards: ['mood'] })).rejects.toThrow('cards');
    });
});
