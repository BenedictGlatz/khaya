import { activityHoursFor, carryOverHours, dayTypeOn, readActivityWeek, sameActivityHours, stepDayActivity, withDayHours, withDayType } from './activityWeek';
import { dailyTargets, profileTdee } from './dailyTargets';
import { normalizeProfileSettings } from './calculations';
import type { UserProfile } from '@core/storage/types';

const NORMAL = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
const TRAINING = { ...NORMAL, sit: 8, stressful: 3 };
const REST = { ...NORMAL, sit: 11, stressful: 0 };
// Training on Monday, Wednesday and Friday, rest on Sunday.
const WEEK = { on: true, training: TRAINING, rest: REST, days: ['rest', 'training', 'normal', 'training', 'normal', 'training', 'normal'] };
const profileWith = (activityWeek?: unknown): UserProfile => ({
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: { ...normalizeProfileSettings({ goalPhase: 'maintenance' }), activityWeek }, activities: NORMAL,
});
const MONDAY = '2026-12-21';
const SUNDAY = '2026-12-20';

describe('readActivityWeek', () => {
    it('keeps a whole week, and nothing whose hours are no whole day', () => {
        expect(readActivityWeek(WEEK)).toEqual(WEEK);
        expect(readActivityWeek({ ...WEEK, on: 'yes', days: ['party'] })).toEqual({ ...WEEK, on: false, days: Array(7).fill('normal') });
        for (const stored of [null, 'week', {}, { ...WEEK, rest: { ...REST, sit: 3 } }, { ...WEEK, training: { sleep: 24 } }]) {
            expect(readActivityWeek(stored)).toBeNull();
        }
    });
});

describe('the hours of a day', () => {
    it('follow the weekday, unless the user made the day another kind', () => {
        const profile = profileWith(WEEK);
        expect(activityHoursFor(profile, { date: MONDAY })).toEqual(TRAINING);
        expect(activityHoursFor(profile, { date: SUNDAY })).toEqual(REST);
        expect(activityHoursFor(profile, { date: MONDAY, type: 'rest' })).toEqual(REST);
        expect(activityHoursFor(profile, { date: MONDAY, type: 'normal' })).toEqual(NORMAL);
    });

    it('are the same every day without a week, or with it switched off', () => {
        for (const week of [undefined, { ...WEEK, on: false }]) {
            expect(activityHoursFor(profileWith(week), { date: MONDAY, type: 'rest' })).toEqual(NORMAL);
            expect(activityHoursFor(profileWith(week), null)).toEqual(NORMAL);
        }
        expect(dayTypeOn(null, { date: MONDAY, type: 'training' })).toBe('normal');
    });
});

describe('a training rhythm (ADR 0060)', () => {
    const profile = profileWith(WEEK);

    it('wins over the weekday, and what the user made of the day over both', () => {
        expect(activityHoursFor(profile, { date: MONDAY, planned: 'rest' })).toEqual(REST);
        expect(activityHoursFor(profile, { date: MONDAY, planned: 'rest', type: null })).toEqual(REST);
        expect(activityHoursFor(profile, { date: MONDAY, planned: 'rest', type: 'training' })).toEqual(TRAINING);
    });

    it('has an average day by its share of trainings, unless every day is the same', () => {
        expect(activityHoursFor(profile, { trainingShare: 1 })).toEqual(TRAINING);
        const half = activityHoursFor(profile, { trainingShare: 0.5 });
        expect(half?.stressful).toBeCloseTo((TRAINING.stressful + REST.stressful) / 2);
        expect(activityHoursFor(profileWith(), { trainingShare: 0.5 })).toEqual(NORMAL);
        expect(activityHoursFor(profileWith(), { date: MONDAY, planned: 'rest' })).toEqual(NORMAL);
    });
});

describe('the targets of a day', () => {
    it('are higher on a training day, and the average over the week without a day', () => {
        const profile = profileWith(WEEK);
        const caloriesOn = (date: string): number => dailyTargets(profile, 80, 'maintenance', null, { date }).calories;
        const week = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].map(caloriesOn);
        expect(caloriesOn(MONDAY)).toBeGreaterThan(caloriesOn('2026-12-22'));
        expect(caloriesOn(SUNDAY)).toBeLessThan(caloriesOn('2026-12-22'));
        const average = week.reduce((sum, calories) => sum + calories, 0) / 7;
        expect(Math.abs(dailyTargets(profile, 80, 'maintenance').calories - average)).toBeLessThan(3);
        expect(profileTdee(profile, 80, null)).toBeGreaterThan(0);
    });
});

describe('the hours of a single day (#420)', () => {
    it('win over the weekday and its kind, also without a week', () => {
        const lazy = { ...NORMAL, sit: 11, stressful: 0 };
        expect(activityHoursFor(profileWith(WEEK), { date: MONDAY, type: 'training', hours: lazy })).toEqual(lazy);
        expect(activityHoursFor(profileWith(), { date: MONDAY, hours: lazy })).toEqual(lazy);
        const caloriesWith = (hours: typeof NORMAL | null): number => dailyTargets(profileWith(), 80, 'maintenance', null, { date: MONDAY, hours }).calories;
        expect(caloriesWith(lazy)).toBeLessThan(caloriesWith(null));
    });

    it('stay 24 when one is changed: the time comes from sitting or goes there', () => {
        expect(stepDayActivity(NORMAL, 'stressful', -1)).toEqual({ ...NORMAL, stressful: 1.5, sit: 9.5 });
        expect(stepDayActivity(NORMAL, 'sitLie', 1)).toEqual({ ...NORMAL, sitLie: 0.5, sit: 8.5 });
        // Sitting itself trades with the most of the other sitting.
        expect(stepDayActivity(NORMAL, 'sit', 1)).toEqual({ ...NORMAL, sit: 9.5, sitWalk: 2.5 });
        // Nothing sat: sleep gives the time.
        const busy = { sleep: 8, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 8, stressful: 8 };
        expect(stepDayActivity(busy, 'stressful', 1)).toEqual({ ...busy, stressful: 8.5, sleep: 7.5 });
        expect(stepDayActivity(NORMAL, 'sitLie', -1)).toBe(NORMAL);
        expect(sameActivityHours(stepDayActivity(stepDayActivity(NORMAL, 'stressful', -1), 'stressful', 1), NORMAL)).toBe(true);
    });

    it('keep what was done on top when the kind of day changes (#500)', () => {
        const training = { ...NORMAL, sit: 8, stressful: 3 };
        const rest = { ...NORMAL, sit: 11, stressful: 0 };
        // An hour walked besides the training is still walked when the training is left out.
        const walked = { ...training, sit: 7, walkStand: 3 };
        expect(carryOverHours(walked, training, rest)).toEqual({ ...rest, sit: 10, walkStand: 3 });
        // A shorter training cannot be taken off a day without one.
        expect(carryOverHours({ ...training, stressful: 2, sit: 9 }, training, rest)).toEqual(rest);
    });
});

describe('what is stored about a changed day', () => {
    // 2026-12-21 is a Monday, a training day.
    const monday = { date: '2026-12-21' };

    it('is the kind only where it is not the planned one, with what was done on top', () => {
        const profile = profileWith(WEEK);
        expect(withDayType(profile, monday, {}, 'rest')).toEqual({ type: 'rest', hours: null });
        expect(withDayType(profile, monday, { type: 'rest' }, null)).toEqual({ type: null, hours: null });
        const walked = { ...TRAINING, sit: 7, walkStand: 3 };
        expect(withDayType(profile, monday, { hours: walked }, 'rest')).toEqual({ type: 'rest', hours: { ...REST, sit: 10, walkStand: 3 } });
    });

    it('is the hours only where they are not those of its kind', () => {
        const profile = profileWith(WEEK);
        expect(withDayHours(profile, monday, {}, TRAINING)).toEqual({ type: null, hours: null });
        expect(withDayHours(profile, monday, { type: 'rest' }, TRAINING)).toEqual({ type: 'rest', hours: TRAINING });
    });
});
