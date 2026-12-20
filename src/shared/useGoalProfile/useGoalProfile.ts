import { useCallback, useState } from 'react';
import { loadUserProfile, getLatestWeight, loadWeightHistory, saveUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { DEFAULT_GOAL_PHASE, currentBodyFat, dailyTargets, normalizeProfileSettings } from '@core/calculations';
import { toLocalISODate } from '@core/utils/dates';
import type { DailyTargets, GoalPhase } from '@core/calculations';
import { createLogger } from '@core/logger';
import { defaultPhaseRange, readStoredDate } from '@core/utils/phaseDates';
import type { PhaseRange } from '@core/utils/phaseDates';

const logger = createLogger('useGoalProfile');

/** What {@link useGoalProfile} hands the dashboard. */
export interface GoalProfile {
    profile: UserProfile | null;
    /** Current body weight in kg: the latest weigh-in, else the weight given at setup. */
    weight: number | null;
    /** Body fat in % of the latest weigh-in that has one, if recent (#319); null when unknown. */
    bodyFat: number | null;
    phase: GoalPhase;
    range: PhaseRange;
    targets: DailyTargets;
    /** How many kcal off the target still count as on target, in the current phase (Settings → Profile & goals). */
    calorieTolerance: number;
    /** Start counts the day's planned meals as eaten, not only the ticked ones (Settings → General, #245). */
    countsPlanned: boolean;
    /** The daily calorie target another phase would give, with the same profile and weight. */
    caloriesFor: (phase: GoalPhase) => number;
    /** Re-reads the profile and the latest weigh-in. */
    reload: () => Promise<void>;
    setPhase: (phase: GoalPhase) => void;
    setPhaseStart: (date: Date) => void;
    setPhaseEnd: (date: Date) => void;
}

/**
 * The profile side of the dashboard: who the user is, their current weight,
 * the goal phase with its dates, and the day's targets that follow from them.
 * Changes to the phase or its dates are stored in the profile's settings.
 * @returns The current values and the handlers that change them
 */
export const useGoalProfile = (): GoalProfile => {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [weight, setWeight] = useState<number | null>(null);
    const [bodyFat, setBodyFat] = useState<number | null>(null);
    const [phase, setPhaseState] = useState<GoalPhase>(DEFAULT_GOAL_PHASE);
    // A phase with no stored dates starts today and runs twelve weeks.
    const [fallbackRange] = useState(() => defaultPhaseRange(new Date()));
    const [range, setRange] = useState<PhaseRange>(fallbackRange);

    const reload = useCallback(async (): Promise<void> => {
        try {
            const stored = await loadUserProfile();
            const latest = await getLatestWeight();
            const settings = normalizeProfileSettings(stored?.settings);

            setProfile(stored ? { ...stored, settings } : null);
            setPhaseState(settings.goalPhase);
            setRange({
                start: readStoredDate(settings.phaseStartDate, fallbackRange.start),
                end: readStoredDate(settings.phaseEndDate, fallbackRange.end),
            });
            // The latest weigh-in wins: the profile's weight is the one given at setup.
            setWeight(latest?.weight ?? stored?.weight ?? null);
            setBodyFat(currentBodyFat(await loadWeightHistory(), toLocalISODate(new Date())));
        } catch (error) {
            logger.error('Failed to load the profile:', error);
        }
    }, [fallbackRange]);

    // Writes one setting into the stored profile; nothing to store before setup.
    const storeSetting = (key: 'goalPhase' | 'phaseStartDate' | 'phaseEndDate', value: string): void => {
        if (!profile) return;
        const updated: UserProfile = {
            ...profile,
            settings: { ...normalizeProfileSettings(profile.settings), [key]: value },
            updatedAt: new Date().toISOString(),
        };
        setProfile(updated);
        saveUserProfile(updated).catch(error => logger.error('Failed to save the phase:', error));
    };

    const setPhase = (next: GoalPhase): void => {
        setPhaseState(next);
        storeSetting('goalPhase', next);
    };

    const setPhaseStart = (date: Date): void => {
        setRange(current => ({ ...current, start: date }));
        storeSetting('phaseStartDate', date.toISOString());
    };

    const setPhaseEnd = (date: Date): void => {
        setRange(current => ({ ...current, end: date }));
        storeSetting('phaseEndDate', date.toISOString());
    };

    return {
        profile,
        weight,
        bodyFat,
        phase,
        range,
        targets: dailyTargets(profile, weight, phase, bodyFat),
        calorieTolerance: normalizeProfileSettings(profile?.settings).rangeLimiters[phase],
        countsPlanned: profile?.settings.startCountsPlanned === true,
        caloriesFor: (other: GoalPhase) => dailyTargets(profile, weight, other, bodyFat).calories,
        reload,
        setPhase,
        setPhaseStart,
        setPhaseEnd,
    };
};
