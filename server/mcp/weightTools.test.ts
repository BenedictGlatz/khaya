/**
 * @jest-environment node
 */
// Claude reads the weight history and its trend (#222).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { getWeightHistory, weeklyTrend } from './weightTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const TODAY = '2026-12-16';

const stored = (date: string, weight: number): SyncRecordIn =>
    ({ key: DATA_KEYS.weightHistory, part: date, value: JSON.stringify({ weight, timestamp: `${date}T07:00:00.000Z` }), updatedAt: 1000 });

let context: ToolContext;

// Four weekly weigh-ins losing 0.5 kg a week, one in October, and today's from Apple Health not yet in the app.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse(`${TODAY}T12:00:00Z`) };
    await pushRecords(db, ME, [
        stored('2026-10-01', 84),
        stored('2026-11-18', 82),
        stored('2026-11-25', 81.5),
        stored('2026-12-02', 81),
        stored('2026-12-09', 80.5),
    ]);
    await db.prepare('INSERT INTO health_weights (user, measured_at, kg, received_at) VALUES (?, ?, ?, ?)')
        .bind(ME, `${TODAY}T06:30:00.000Z`, 80.1, `${TODAY}T06:31:00.000Z`).run();
});

describe('weeklyTrend', () => {
    it('gives the kg per week of a straight line through the weigh-ins', () => {
        expect(weeklyTrend([{ date: '2026-12-01', kg: 80 }, { date: '2026-12-15', kg: 81 }])).toBe(0.5);
        // Days 0, 1, 7, 8: a line through the swings falls 0.1 kg a day.
        expect(weeklyTrend([
            { date: '2026-12-01', kg: 80 }, { date: '2026-12-02', kg: 82 }, { date: '2026-12-08', kg: 79 }, { date: '2026-12-09', kg: 81 },
        ])).toBe(-0.7);
    });

    it('gives none for fewer than two weigh-ins or ones less than a week apart', () => {
        expect(weeklyTrend([])).toBeNull();
        expect(weeklyTrend([{ date: '2026-12-01', kg: 80 }])).toBeNull();
        expect(weeklyTrend([{ date: '2026-12-01', kg: 80 }, { date: '2026-12-05', kg: 79 }])).toBeNull();
    });
});

describe('get_weight_history', () => {
    it('returns the last 90 days with Apple Health weigh-ins, the monthly averages and the trend', async () => {
        const result = await getWeightHistory(context, {}) as Record<string, unknown>;
        expect(result).toMatchObject({
            from: '2026-09-18',
            to: TODAY,
            latest: { date: TODAY, kg: 80.1 },
            monthlyAverages: [
                { month: '2026-10', averageKg: 84, weighIns: 1 },
                { month: '2026-11', averageKg: 81.75, weighIns: 2 },
                { month: '2026-12', averageKg: 80.53, weighIns: 3 },
            ],
        });
        expect(result.weighIns).toHaveLength(6);
        // The last four weeks (from 2026-11-19): about half a kilogram a week down.
        expect(result.kgPerWeekLast4Weeks).toBeCloseTo(-0.45, 1);
    });

    it('gives the body fat of the days it was measured (#319)', async () => {
        await pushRecords(context.db, ME, [{
            key: DATA_KEYS.weightHistory,
            part: '2026-12-09',
            value: JSON.stringify({ weight: 80.5, timestamp: '2026-12-09T07:00:00.000Z', bodyFat: { percent: 18.5, source: 'tape' } }),
            updatedAt: 1001,
        }]);
        const result = await getWeightHistory(context, {}) as { weighIns: unknown[] };
        expect(result.weighIns).toContainEqual({ date: '2026-12-09', kg: 80.5, bodyFatPercent: 18.5 });
        expect(result.weighIns).toContainEqual({ date: '2026-12-02', kg: 81 });
    });

    it('gives the body fat Apple Health sent with a weigh-in the app has not taken in yet', async () => {
        await context.db.prepare('INSERT INTO health_body_fat (user, measured_at, percent) VALUES (?, ?, ?)')
            .bind(ME, `${TODAY}T06:30:00.000Z`, 19.2).run();
        const result = await getWeightHistory(context, {}) as { latest: unknown };
        expect(result.latest).toEqual({ date: TODAY, kg: 80.1, bodyFatPercent: 19.2 });
    });

    it('leaves out an Apple Health weigh-in of a day the user deleted after it was measured (#259)', async () => {
        await pushRecords(context.db, ME, [
            { key: DATA_KEYS.weightDeletions, part: TODAY, value: JSON.stringify(`${TODAY}T07:00:00.000Z`), updatedAt: 1001 },
        ]);
        const result = await getWeightHistory(context, {}) as { latest: unknown; weighIns: unknown[] };
        expect(result.latest).toEqual({ date: '2026-12-09', kg: 80.5 });
        expect(result.weighIns).toHaveLength(5);
    });

    it('takes a range of its own, and refuses one the wrong way round', async () => {
        const result = await getWeightHistory(context, { from: '2026-11-20', to: '2026-12-05' }) as { weighIns: unknown[]; latest: unknown };
        expect(result.weighIns).toEqual([{ date: '2026-11-25', kg: 81.5 }, { date: '2026-12-02', kg: 81 }]);
        expect(result.latest).toEqual({ date: '2026-12-02', kg: 81 });
        await expect(getWeightHistory(context, { from: '2026-12-05', to: '2026-11-20' })).rejects.toThrow(ToolInputError);
    });
});
