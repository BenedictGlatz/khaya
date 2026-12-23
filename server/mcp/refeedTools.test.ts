/**
 * @jest-environment node
 */
// Claude sees and takes the cut's refeed days (#446), by the app's own rule.
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import { setPhase } from './phaseTools';
import { setRefeedDays } from './refeedTools';
import { getTargets, loadTargets } from './targetTools';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = Date.parse('2026-12-16T12:00:00Z');
let context: ToolContext;

// A cut since 1 December: day 15 is the 15th, so two days are saved on the 16th.
const seed = async (settings: Record<string, unknown> = {}): Promise<void> => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    const profile = {
        name: 'Me', birthday: '1996-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0,
        activities: { sleep: 8, sitLie: 2, sit: 8, sitWalk: 3, walkStand: 2, stressful: 1 },
        settings: { goalPhase: 'cut', refeedOn: true, phaseStartDate: '2026-12-01T12:00:00.000Z', phaseEndDate: '2027-02-28T12:00:00.000Z', ...settings },
    };
    await pushRecords(db, ME, [{ key: DATA_KEYS.profile, part: WHOLE_ENTRY, value: JSON.stringify(profile), updatedAt: 1000 }]);
};
const storedDays = async (): Promise<unknown> =>
    ((await readParts(context, DATA_KEYS.profile)).get(WHOLE_ENTRY) as { settings: Record<string, unknown> }).settings.refeedDays;

beforeEach(() => seed());

describe('set_refeed_days', () => {
    it('takes a saved day, raises that day\'s target, and gives it back', async () => {
        expect(await getTargets(context)).toMatchObject({ refeed: { savedDays: 2, planned: [] } });
        expect(await setRefeedDays(context, { date: '2026-12-19' })).toMatchObject({ savedDays: 1, planned: ['2026-12-19'] });
        const { targets, targetsOn } = await loadTargets(context);
        expect(targetsOn('2026-12-19').calories).toBeGreaterThan(targets.calories);
        expect(targetsOn('2026-12-20')).toEqual(targets);
        expect(await setRefeedDays(context, { date: '2026-12-19', taken: false })).toMatchObject({ savedDays: 2, planned: [] });
    });

    it('refuses a day in the past, a week not saved up, and refeeds outside a cut', async () => {
        await expect(setRefeedDays(context, { date: '2026-12-15' })).rejects.toThrow('cannot be taken');
        await expect(setRefeedDays(context, { date: '2026-12-15', taken: false })).rejects.toThrow('is over');
        await expect(setRefeedDays(context, { date: '2026-12-19', wholeWeek: true })).rejects.toThrow('7 saved days');
        await seed({ goalPhase: 'bulk' });
        await expect(setRefeedDays(context, { date: '2026-12-19' })).rejects.toThrow('only exist in a cut');
        expect(await getTargets(context)).not.toHaveProperty('refeed');
    });

    it('takes a whole week once seven are saved', async () => {
        await seed({ phaseStartDate: '2026-10-01T12:00:00.000Z' });
        expect(await setRefeedDays(context, { date: '2026-12-19', wholeWeek: true })).toMatchObject({ savedDays: 0 });
        expect(await storedDays()).toHaveLength(7);
    });

    it('expires when the phase changes', async () => {
        await setRefeedDays(context, { date: '2026-12-19' });
        await setPhase(context, { phase: 'maintenance' });
        expect(await storedDays()).toEqual([]);
    });
});
