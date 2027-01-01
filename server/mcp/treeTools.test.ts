/**
 * @jest-environment node
 */
// Claude reads the tree and where the points came from (#560).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import { getTree } from './treeTools';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
let context: ToolContext;

const push = (key: string, part: string, value: unknown, user = ME): Promise<unknown> =>
    pushRecords(context.db, user, [{ key, part, value: JSON.stringify(value), updatedAt: 1000 }]);

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse('2027-01-10T12:00:00Z') };
});

describe('get_tree', () => {
    it('has no tree before a seed is planted', async () => {
        await push(DATA_KEYS.treePlantings, 'phone', { seed: 'moon', plantedAt: '2027-01-01T08:00:00Z' }, 'friend@example.org');
        expect(await getTree(context, {})).toEqual({ tree: null, from: '2027-01-04', to: '2027-01-10', days: [] });
    });

    it('gives height, stage, waiting points and where the points came from', async () => {
        await push(DATA_KEYS.treePlantings, 'phone', { seed: 'curl', plantedAt: '2027-01-01T08:00:00Z' });
        await push(DATA_KEYS.treeWaterings, '2027-01-09_phone', { date: '2027-01-09', points: 100 });
        await push(DATA_KEYS.treePoints, '2027-01-02', 90);
        await push(DATA_KEYS.treePoints, '2027-01-09', 60);
        await push(DATA_KEYS.treePoints, '2027-01-10', 20);
        await push(DATA_KEYS.treePoints, 'smokeFree', 300);
        await push(DATA_KEYS.dailyData, '2027-01-09', { scoreParts: { training: [30, 40], sleep: [30, 30] } });
        expect(await getTree(context, {})).toEqual({
            tree: {
                seed: 'curl', plantedAt: '2027-01-01T08:00:00Z', heightMetres: 1, stage: { number: 2, of: 9, name: 'sprout' },
                metresToNextStage: 4, pointsToWater: 370, smokeFreeBonusPoints: 300,
            },
            from: '2027-01-04',
            to: '2027-01-10',
            days: [
                { date: '2027-01-09', points: 60, from: { training: { points: 30, most: 40 }, sleep: { points: 30, most: 30 } } },
                { date: '2027-01-10', points: 20 },
            ],
        });
    });

    it('leaves out records it cannot read, and refuses a wrong range', async () => {
        await push(DATA_KEYS.treePlantings, 'phone', { seed: 'moon', plantedAt: '2027-01-01T08:00:00Z' });
        await push(DATA_KEYS.treeWaterings, 'x', 'broken');
        await push(DATA_KEYS.treePoints, '2027-01-09', 'many');
        expect(await getTree(context, {})).toMatchObject({ tree: { heightMetres: 0, pointsToWater: 0 }, days: [] });
        await expect(getTree(context, { from: '2027-01-10', to: '2027-01-09' })).rejects.toThrow('after');
        await expect(getTree(context, { from: '2026-11-01', to: '2027-01-09' })).rejects.toThrow('At most');
    });
});
