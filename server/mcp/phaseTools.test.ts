/**
 * @jest-environment node
 */
// Claude switches the goal phase and its dates (#223), from that day on.
import { dailyTargets, normalizeProfileSettings } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { phaseDateToStore } from '@core/utils/phaseDates';
import { setPhase } from './phaseTools';
import { getTargets } from './targetTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = Date.parse('2026-12-16T12:00:00Z');

const profile = {
    name: 'Me', birthday: '1996-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0,
    activities: { sleep: 8, sitLie: 2, sit: 8, sitWalk: 3, walkStand: 2, stressful: 1 },
    settings: { goalPhase: 'maintenance', weekStartDay: 5, phaseStartDate: '2026-10-01T12:00:00.000Z', phaseEndDate: '2026-12-31T12:00:00.000Z' },
};
const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

const caloriesIn = (phase: 'bulk' | 'cut' | 'maintenance'): number =>
    dailyTargets({ ...profile, settings: normalizeProfileSettings(profile.settings) } as unknown as UserProfile, 81, phase).calories;

const storedSettings = async (): Promise<Record<string, unknown>> =>
    ((await readParts(context, DATA_KEYS.profile)).get(WHOLE_ENTRY) as { settings: Record<string, unknown> }).settings;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.profile, WHOLE_ENTRY, profile),
        stored(DATA_KEYS.weightHistory, '2026-12-15', { weight: 81, timestamp: '2026-12-15T07:00:00.000Z' }),
    ]);
});

describe('phaseDateToStore', () => {
    it('stores a day that reads back as the same day', () => {
        expect(toLocalISODate(new Date(phaseDateToStore('2027-01-04')))).toBe('2027-01-04');
    });
});

describe('set_phase', () => {
    it('switches the phase with new dates, keeps the other settings, and gives the target before and after', async () => {
        expect(await setPhase(context, { phase: 'cut', start: '2027-01-04', end: '2027-03-28' })).toEqual({
            phase: 'cut', previousPhase: 'maintenance', start: '2027-01-04', end: '2027-03-28',
            dailyCaloriesBefore: caloriesIn('maintenance'), dailyCaloriesAfter: caloriesIn('cut'),
        });
        expect(caloriesIn('cut')).toBeLessThan(caloriesIn('maintenance'));
        expect(await storedSettings()).toMatchObject({
            goalPhase: 'cut', weekStartDay: 5, phaseStartDate: '2027-01-04T12:00:00.000Z', phaseEndDate: '2027-03-28T12:00:00.000Z',
        });
    });

    it('keeps the stored dates when none are given', async () => {
        expect(await setPhase(context, { phase: 'bulk' })).toMatchObject({ start: '2026-10-01', end: '2026-12-31' });
        expect(await storedSettings()).toMatchObject({ goalPhase: 'bulk', phaseStartDate: profile.settings.phaseStartDate });
    });

    it('drops the smart target\'s change for a new phase (#316)', async () => {
        const smartTracker = { mode: 'auto', adjustment: { phase: 'maintenance', kcal: 100, changedOn: '2026-12-10' } };
        await pushRecords(context.db, ME, [
            { ...stored(DATA_KEYS.profile, WHOLE_ENTRY, { ...profile, settings: { ...profile.settings, smartTracker } }), updatedAt: NOW },
        ]);
        await setPhase(context, { phase: 'cut' });
        expect(await storedSettings()).toMatchObject({ goalPhase: 'cut', smartTracker: { mode: 'auto', adjustment: null } });
    });

    it('refuses an unknown phase, an end before the start, or a missing profile', async () => {
        await expect(setPhase(context, { phase: 'shred' })).rejects.toThrow(ToolInputError);
        await expect(setPhase(context, { phase: 'cut', end: '2026-09-01' })).rejects.toThrow('cannot end before it starts');
        await pushRecords(context.db, ME, [{ key: DATA_KEYS.profile, part: WHOLE_ENTRY, value: null, updatedAt: NOW + 1 }]);
        await expect(setPhase(context, { phase: 'cut' })).rejects.toThrow('no profile yet');
    });
});

describe('set_phase with phases planned ahead (#333)', () => {
    it('starts the phase planned next with its planned length and takes it off the plan', async () => {
        const planned = { ...profile, settings: { ...profile.settings, plannedPhases: [{ phase: 'cut', weeks: 2 }, { phase: 'bulk', weeks: 8 }] } };
        await pushRecords(context.db, ME, [{ ...stored(DATA_KEYS.profile, WHOLE_ENTRY, planned), updatedAt: 2000 }]);
        expect(await setPhase(context, { phase: 'cut' })).toMatchObject({ start: '2026-12-16', end: '2026-12-29' });
        expect(await storedSettings()).toMatchObject({ goalPhase: 'cut', plannedPhases: [{ phase: 'bulk', weeks: 8 }] });
    });
});

describe('a planned phase whose day has come (#637)', () => {
    it('runs for Claude too, also before the app was opened', async () => {
        const settings = { ...profile.settings, goalPhase: 'maintenance', phaseEndDate: phaseDateToStore('2026-12-15'), plannedPhases: [{ phase: 'cut', weeks: 2 }, { phase: 'bulk', weeks: 8 }] };
        await pushRecords(context.db, ME, [{ ...stored(DATA_KEYS.profile, WHOLE_ENTRY, { ...profile, settings }), updatedAt: 2000 }]);
        expect(await getTargets(context)).toMatchObject({ goalPhase: 'cut', calories: caloriesIn('cut') });
        expect(await setPhase(context, { phase: 'cut' })).toMatchObject({ previousPhase: 'cut', start: '2026-12-16', end: '2026-12-29' });
    });
});

describe('set_phase with a goal of its own (#611)', () => {
    it('gives a phase a goal weight, and says what it means', async () => {
        const answer = await setPhase(context, { phase: 'cut', end: '2027-03-10', goalWeight: 76 });
        // 5 kg in 84 days from 81 kg: 0.42 kg a week.
        expect(answer).toMatchObject({ phaseGoal: { goalWeight: 76, kgPerWeek: -0.42, pace: 'good', expectedEndWeight: 76, setOn: '2026-12-16' } });
        expect(await storedSettings()).toMatchObject({ phaseGoal: { phase: 'cut', goal: { kind: 'weight', weight: 76 }, from: { date: '2026-12-16', weight: 81 } } });
        expect(await getTargets(context)).toMatchObject({ goalPhase: 'cut', calories: (answer as { dailyCaloriesAfter: number }).dailyCaloriesAfter, phaseGoal: { goalWeight: 76 } });
        // The running phase again, with other calories, and back.
        expect(await setPhase(context, { phase: 'cut', goalPercent: -30 })).toMatchObject({ phaseGoal: { percentOfTdee: -30 } });
        const reset = await setPhase(context, { phase: 'cut', resetGoal: true });
        expect(reset).not.toHaveProperty('phaseGoal');
        expect(reset).toMatchObject({ dailyCaloriesAfter: caloriesIn('cut') });
    });

    it('takes the goal of the phase planned next along', async () => {
        const plannedPhases = [{ phase: 'bulk', weeks: 20, goal: { kind: 'weight', weight: 85 } }];
        await pushRecords(context.db, ME, [{ ...stored(DATA_KEYS.profile, WHOLE_ENTRY, { ...profile, settings: { ...profile.settings, plannedPhases } }), updatedAt: 2000 }]);
        expect(await setPhase(context, { phase: 'bulk' })).toMatchObject({ phaseGoal: { goalWeight: 85 } });
    });

    it('heads for the goal weight anew when the end moves', async () => {
        await setPhase(context, { phase: 'cut', end: '2027-03-10', goalWeight: 76 });
        expect(await setPhase(context, { phase: 'cut', end: '2027-06-02' })).toMatchObject({ phaseGoal: { goalWeight: 76, kgPerWeek: -0.21, pace: 'gentle' } });
    });

    it('refuses a goal that makes no sense', async () => {
        const refused = (args: object, message: string) => expect(setPhase(context, args as Parameters<typeof setPhase>[1])).rejects.toThrow(message);
        await refused({ phase: 'maintenance', goalWeight: 80 }, 'no goal of its own');
        await refused({ phase: 'cut', goalWeight: 85 }, 'cannot end at 85 kg');
        await refused({ phase: 'cut', goalWeight: 76, goalPercent: -20 }, 'only one');
        await refused({ phase: 'cut', goalPercent: 20 }, 'goalPercent');
        await refused({ phase: 'cut', end: '2026-12-16', goalWeight: 76 }, 'after today');
    });
});
