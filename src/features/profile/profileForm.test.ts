import {
    DEFAULT_PROFILE_FORM,
    isFullDay,
    stepActivityHours,
    toProfileFormValues,
    totalActivityHours,
    validateProfileForm,
} from './profileForm';
import type { ProfileFormValues } from './profileForm';
import type { UserProfile } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';

const NOW = new Date('2026-05-01T10:00:00Z');

const completeForm: ProfileFormValues = {
    ...DEFAULT_PROFILE_FORM,
    name: ' Alex ',
    birthday: '1990-02-01',
    gender: 'F',
    height: '170',
    initialWeight: '65.5',
    kcalAdjustment: '-200',
    gymCost: '29.90',
    weekStartDay: 5,
};

describe('activity hours', () => {
    it('adds up the six fields, empty ones as 0', () => {
        expect(totalActivityHours(DEFAULT_PROFILE_FORM.activities)).toBe(24);
        expect(totalActivityHours({ ...DEFAULT_PROFILE_FORM.activities, sleep: '' })).toBe(16);
    });

    it('accepts 24 hours despite floating-point noise', () => {
        expect(isFullDay(7.1 + 16.9)).toBe(true);
        expect(isFullDay(23.5)).toBe(false);
    });

    it('steps an activity by an hour, within 0 and 24, keeping half hours', () => {
        expect(stepActivityHours('8', 1)).toBe('9');
        expect(stepActivityHours('7.5', -1)).toBe('6.5');
        expect(stepActivityHours('0', -1)).toBe('0');
        expect(stepActivityHours('0.5', -1)).toBe('0');
        expect(stepActivityHours('24', 1)).toBe('24');
        expect(stepActivityHours('', 1)).toBe('1');
    });
});

describe('validateProfileForm', () => {
    it('builds the profile and the starting weight on a first setup', () => {
        const result = validateProfileForm(completeForm, true, NOW);
        expect(result).toEqual({
            profile: {
                name: 'Alex',
                birthday: '1990-02-01',
                gender: 'F',
                height: 170,
                kcalAdjustment: -200,
                gymCost: 29.9,
                settings: { weekStartDay: 5 },
                activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
                createdAt: NOW.toISOString(),
                updatedAt: NOW.toISOString(),
            },
            initialWeightKg: 65.5,
        });
    });

    it('keeps the other stored settings and changes only the week start', () => {
        const stored = { goalPhase: 'cut', weekStartDay: 1, notifications: false };
        const result = validateProfileForm(completeForm, false, NOW, stored);
        expect('profile' in result && result.profile.settings).toEqual({ goalPhase: 'cut', weekStartDay: 5, notifications: false });
    });

    it('does not ask for the weight once a profile exists', () => {
        const result = validateProfileForm({ ...completeForm, initialWeight: '' }, false, NOW);
        expect('profile' in result && result.initialWeightKg).toBeNull();
    });

    it.each([
        [{ name: '  ' }, true, 'missingName'],
        [{ height: '' }, true, 'missingHeight'],
        [{ initialWeight: '' }, true, 'missingWeight'],
        [{ activities: { ...DEFAULT_PROFILE_FORM.activities, sleep: '7' } }, false, 'hoursNotFullDay'],
    ] as const)('rejects %p (first setup: %p) with %s', (change, isFirstSetup, problem) => {
        expect(validateProfileForm({ ...completeForm, ...change }, isFirstSetup, NOW)).toEqual({ problem });
    });

    it('treats an empty offset and gym cost as 0', () => {
        const result = validateProfileForm({ ...completeForm, kcalAdjustment: '', gymCost: '' }, true, NOW);
        expect('profile' in result && result.profile).toMatchObject({ kcalAdjustment: 0, gymCost: 0 });
    });
});

describe('birthday', () => {
    it('stores a birthday typed by an older version as YYYY-MM-DD', () => {
        const result = validateProfileForm({ ...completeForm, birthday: '01.02.1990' }, true, NOW);
        expect('profile' in result && result.profile.birthday).toBe('1990-02-01');
    });

    it('keeps text that is no date as it is rather than losing it', () => {
        const result = validateProfileForm({ ...completeForm, birthday: 'spring' }, true, NOW);
        expect('profile' in result && result.profile.birthday).toBe('spring');
    });
});

describe('toProfileFormValues', () => {
    const stored: UserProfile = {
        name: 'Sam',
        birthday: '24.12.1995',
        gender: 'D',
        height: 182,
        weight: 80,
        kcalAdjustment: 150,
        gymCost: null,
        settings: { ...normalizeProfileSettings(null), weekStartDay: 0 },
        activities: { sleep: 7, sitLie: 1, sit: 10, sitWalk: 2, walkStand: 2, stressful: 2 },
    };

    it('fills the fields from a stored profile', () => {
        expect(toProfileFormValues(stored)).toEqual({
            name: 'Sam',
            // Stored as typed by an older version, read as the date it names.
            birthday: '1995-12-24',
            gender: 'M',
            height: '182',
            initialWeight: '',
            kcalAdjustment: '150',
            gymCost: '',
            weekStartDay: 0,
            activities: { sleep: '7', sitLie: '1', sit: '10', sitWalk: '2', walkStand: '2', stressful: '2' },
            trainingSince: null,
            activityWeek: null,
        });
    });

    it('keeps the start of the training through form and saving', () => {
        const values = toProfileFormValues({ ...stored, settings: { ...stored.settings, trainingSince: '2022-05-01' } });
        expect(values.trainingSince).toBe('2022-05-01');
        const result = validateProfileForm(values, false, NOW);
        expect('profile' in result && result.profile.settings?.trainingSince).toBe('2022-05-01');
    });

    it('falls back to the defaults for missing activities and an unknown week start', () => {
        const values = toProfileFormValues({ ...stored, activities: null, settings: { ...stored.settings, weekStartDay: 'Someday' } });
        expect(values.activities).toEqual(DEFAULT_PROFILE_FORM.activities);
        expect(values.weekStartDay).toBe(DEFAULT_PROFILE_FORM.weekStartDay);
    });
});
