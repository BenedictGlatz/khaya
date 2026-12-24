import { useEffect, useState } from 'react';
import { loadRhythmDays, saveUserProfile, loadUserProfile, saveWeightEntry } from '@core/storage';
import { DEFAULT_PROFILE_FORM, toProfileFormValues, validateProfileForm } from '../profileForm';
import type { ActivityKey, ProfileFormProblem, ProfileFormValues } from '../profileForm';
import { toLocalISODate } from '@core/utils/dates';
import type { RawProfileSettings } from '@core/calculations';

/** How a save attempt ended. */
export type ProfileSaveOutcome = 'saved' | 'saveFailed' | ProfileFormProblem;

/** The profile form's state and actions. */
export interface ProfileForm {
    values: ProfileFormValues;
    /** True until a stored profile is found; then the starting weight is not asked. */
    isFirstSetup: boolean;
    saving: boolean;
    /** Whether the training plan's rhythm decides the training and rest days (ADR 0060). */
    followsRhythm: boolean;
    setField: <Field extends Exclude<keyof ProfileFormValues, 'activities'>>(field: Field, value: ProfileFormValues[Field]) => void;
    setActivity: (key: ActivityKey, text: string) => void;
    /** What keeps the form from being saved, or null. */
    problem: ProfileFormProblem | null;
    /** Validates and saves; on a first setup also records the starting weight. */
    save: () => Promise<ProfileSaveOutcome>;
}

/**
 * The profile form: filled from the stored profile if there is one, validated
 * and saved on demand.
 * @returns The form state and its actions
 */
export const useProfileForm = (): ProfileForm => {
    const [values, setValues] = useState<ProfileFormValues>(DEFAULT_PROFILE_FORM);
    const [isFirstSetup, setIsFirstSetup] = useState(true);
    const [saving, setSaving] = useState(false);
    const [followsRhythm, setFollowsRhythm] = useState(false);
    // The stored settings, so saving the form changes only the week start among them.
    const [storedSettings, setStoredSettings] = useState<RawProfileSettings | null>(null);

    useEffect(() => {
        const fillFromStoredProfile = async (): Promise<void> => {
            const storedProfile = await loadUserProfile();
            setFollowsRhythm(await loadRhythmDays() !== null);
            if (storedProfile) {
                setIsFirstSetup(false);
                setStoredSettings(storedProfile.settings);
                setValues(toProfileFormValues(storedProfile));
            }
        };
        fillFromStoredProfile();
    }, []);

    const setField: ProfileForm['setField'] = (field, value) => {
        setValues(previous => ({ ...previous, [field]: value }));
    };

    const setActivity = (key: ActivityKey, text: string): void => {
        setValues(previous => ({ ...previous, activities: { ...previous.activities, [key]: text } }));
    };

    const save = async (): Promise<ProfileSaveOutcome> => {
        const now = new Date();
        const result = validateProfileForm(values, isFirstSetup, now, storedSettings);
        if ('problem' in result) {
            return result.problem;
        }

        setSaving(true);
        const saved = await saveUserProfile(result.profile);
        if (result.initialWeightKg !== null) {
            // The UTC calendar date, as the weight modal writes it too (see #31).
            await saveWeightEntry(toLocalISODate(now), result.initialWeightKg);
        }
        setSaving(false);
        return saved ? 'saved' : 'saveFailed';
    };

    const check = validateProfileForm(values, isFirstSetup, new Date(), storedSettings);
    return { problem: 'problem' in check ? check.problem : null, values, isFirstSetup, saving, followsRhythm, setField, setActivity, save };
};
