import type { UserProfile, WeightHistory } from '@core/storage/types';
import { phaseDateToStore, storedPhaseDay } from '@core/utils/phaseDates';
import { changePlan, hasDuePhase, profileOnDay } from './phasePlan';
import type { PlannedPhase } from './plannedPhases';

const GOAL = { kind: 'weight', weight: 89 } as const;
const PLANNED: PlannedPhase[] = [{ phase: 'cut', weeks: 12, goal: GOAL }, { phase: 'bulk', weeks: 2 }];
const history: WeightHistory = { '2026-12-29': { weight: 95.5, timestamp: '' } };
const profileWith = (settings: Record<string, unknown>): UserProfile => ({
    weight: 97, settings: { goalPhase: 'maintenance', phaseStartDate: phaseDateToStore('2026-12-19'), phaseEndDate: phaseDateToStore('2027-01-01'), ...settings },
}) as unknown as UserProfile;
const daysOf = ({ settings }: UserProfile): unknown[] => [settings.goalPhase, storedPhaseDay(settings.phaseStartDate), storedPhaseDay(settings.phaseEndDate)];

describe('profileOnDay', () => {
    const profile = profileWith({ plannedPhases: PLANNED, refeedDays: ['2026-12-30'] });

    it('keeps a phase through its last day', () => {
        expect(profileOnDay(profile, '2027-01-01', history)).toBe(profile);
    });

    it('starts the next one the day after, with its weeks, its goal and the weight then', () => {
        const next = profileOnDay(profile, '2027-01-02', history);
        expect(daysOf(next)).toEqual(['cut', '2027-01-02', '2027-03-26']);
        expect(next.settings).toMatchObject({
            plannedPhases: [PLANNED[1]], refeedDays: [], phaseGoal: { phase: 'cut', goal: GOAL, from: { date: '2027-01-02', weight: 95.5 } },
        });
        // Looked at later, or once it is stored, it is the same.
        expect(profileOnDay(profile, '2027-02-10', history)).toEqual(next);
        expect(profileOnDay(next, '2027-02-10', history)).toBe(next);
    });

    it('goes through all that came while the app was closed, and stays in the last one', () => {
        expect(daysOf(profileOnDay(profile, '2027-06-01', history))).toEqual(['bulk', '2027-03-27', '2027-04-09']);
    });

    it('takes the weight given at setup without a weigh-in by then', () => {
        expect(profileOnDay(profile, '2027-01-02', { '2027-01-05': { weight: 94, timestamp: '' } }).settings).toMatchObject({ phaseGoal: { from: { weight: 97 } } });
    });

    it('goes on with the same kind of phase too', () => {
        const same = profileWith({ plannedPhases: [{ phase: 'maintenance', weeks: 1 }] });
        expect(daysOf(profileOnDay(same, '2027-01-02', history))).toEqual(['maintenance', '2027-01-02', '2027-01-08']);
    });
});

describe('hasDuePhase', () => {
    it('needs an end that has passed and something planned', () => {
        const phaseEndDate = phaseDateToStore('2027-01-01');
        expect(hasDuePhase({ phaseEndDate, plannedPhases: PLANNED }, '2027-01-02')).toBe(true);
        expect(hasDuePhase({ phaseEndDate, plannedPhases: PLANNED }, '2027-01-01')).toBe(false);
        expect(hasDuePhase({ phaseEndDate, plannedPhases: [] }, '2027-01-02')).toBe(false);
        expect(hasDuePhase({ plannedPhases: PLANNED }, '2027-01-02')).toBe(false);
        expect(hasDuePhase(null, '2027-01-02')).toBe(false);
    });
});

describe('changePlan', () => {
    const today = new Date(2027, 0, 20);
    const range = { start: new Date(2026, 11, 19), end: new Date(2027, 0, 1) };
    const { settings } = profileWith({});

    it('starts a phase planned long after the last one ended today, not weeks ago', () => {
        const { changes, dates } = changePlan(settings, PLANNED, range, today);
        expect(dates).toEqual({ end: new Date(2027, 0, 19) });
        const stored = profileWith({ ...changes, phaseEndDate: phaseDateToStore('2027-01-19') });
        expect(daysOf(profileOnDay(stored, '2027-01-20', history))[1]).toBe('2027-01-20');
    });

    it('leaves the days of a phase that runs alone, and those of one with nothing after it', () => {
        expect(changePlan(settings, PLANNED, { ...range, end: new Date(2027, 1, 1) }, today).dates).toEqual({});
        expect(changePlan(settings, [], range, today)).toEqual({ changes: { plannedPhases: [] }, dates: {} });
    });

    it('stores the end shown where there was none, or the phase would never end', () => {
        expect(changePlan({}, PLANNED, range, today).dates).toEqual({ end: range.end });
    });
});
