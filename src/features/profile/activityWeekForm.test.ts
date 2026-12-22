import { assignWeekday, switchActivityWeek, toActivityWeek, toActivityWeekForm } from './activityWeekForm';
import { DEFAULT_PROFILE_FORM, isFullDay, toProfileFormValues, totalActivityHours, validateProfileForm } from './profileForm';
import type { UserProfile } from '@core/storage/types';

const NORMAL = DEFAULT_PROFILE_FORM.activities;

describe('the weekdays of the profile form (#401)', () => {
    it('suggests an hour more training and a rest day without any, each a whole day', () => {
        const week = switchActivityWeek(null, true, NORMAL);
        expect(week.training).toMatchObject({ sit: '8', stressful: '3' });
        expect(week.rest).toMatchObject({ sit: '11', stressful: '0' });
        expect(isFullDay(totalActivityHours(week.training)) && isFullDay(totalActivityHours(week.rest))).toBe(true);
        expect(week.days).toEqual(Array(7).fill('normal'));
    });

    it('keeps what was set up while switched off', () => {
        const week = assignWeekday(switchActivityWeek(null, true, NORMAL), 1, 'training');
        expect(switchActivityWeek(week, false, NORMAL)).toEqual({ ...week, on: false });
    });

    it('makes a weekday the edited kind, and normal again on a second tap', () => {
        const training = assignWeekday(switchActivityWeek(null, true, NORMAL), 1, 'training');
        expect(training.days[1]).toBe('training');
        expect(assignWeekday(training, 1, 'rest').days[1]).toBe('rest');
        expect(assignWeekday(training, 1, 'training').days[1]).toBe('normal');
        expect(assignWeekday(training, 1, 'normal').days[1]).toBe('normal');
    });

    it('is stored with the profile and read back, and must make up whole days', () => {
        const activityWeek = assignWeekday(switchActivityWeek(null, true, NORMAL), 3, 'rest');
        const values = { ...DEFAULT_PROFILE_FORM, name: 'Sam', height: '180', activityWeek };
        const result = validateProfileForm(values, false, new Date(), { goalPhase: 'bulk' });
        if ('problem' in result) throw new Error(result.problem);
        expect(result.profile.settings).toMatchObject({ goalPhase: 'bulk', activityWeek: toActivityWeek(activityWeek) });
        expect(toActivityWeekForm(result.profile.settings)).toEqual(activityWeek);
        expect(toProfileFormValues(result.profile as UserProfile).activityWeek).toEqual(activityWeek);

        const short = { ...activityWeek, rest: { ...activityWeek.rest, sleep: '7' } };
        expect(validateProfileForm({ ...values, activityWeek: short }, false, new Date())).toEqual({ problem: 'hoursNotFullDay' });
        expect(validateProfileForm({ ...values, activityWeek: { ...short, on: false } }, false, new Date())).toHaveProperty('profile');
    });
});
