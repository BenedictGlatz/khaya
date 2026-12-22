import { activityHoursFor, dayTypeOn, readActivityWeek } from './activityWeek';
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
        expect(activityHoursFor(profile, { date: MONDAY, chosen: 'rest' })).toEqual(REST);
        expect(activityHoursFor(profile, { date: MONDAY, chosen: 'normal' })).toEqual(NORMAL);
    });

    it('are the same every day without a week, or with it switched off', () => {
        for (const week of [undefined, { ...WEEK, on: false }]) {
            expect(activityHoursFor(profileWith(week), { date: MONDAY, chosen: 'rest' })).toEqual(NORMAL);
            expect(activityHoursFor(profileWith(week), null)).toEqual(NORMAL);
        }
        expect(dayTypeOn(null, { date: MONDAY, chosen: 'training' })).toBe('normal');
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
