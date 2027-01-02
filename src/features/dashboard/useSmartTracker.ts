import { useCallback, useState } from 'react';
import { getLatestWeight, loadRhythmDays, loadStressLevels, loadUserProfile, loadWeightHistory, saveUserProfile } from '@core/storage';
import type { ISODate, UserProfile } from '@core/storage/types';
import {
    TREND_WINDOW_DAYS,
    activeRefeedDays,
    applyTrackerChange,
    currentBodyFat,
    dismissTrackerChange,
    normalizeProfileSettings,
    normalizeSmartTracker,
    phasePaces,
    runningOwnPace,
    runningPhaseGoal,
    suggestTrackerChange,
} from '@core/calculations';
import type { SmartTrackerSettings, TrackerChangeNote, TrackerSuggestion } from '@core/calculations';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { createLogger } from '@core/logger';

const logger = createLogger('useSmartTracker');

const NO_SUGGESTION: TrackerSuggestion = { kind: 'none' };

/** What {@link useSmartTracker} hands Start. */
export interface SmartTrackerState {
    /** A change to confirm, or why the tracker waits; 'none' when there is nothing to say. */
    suggestion: TrackerSuggestion;
    /** A change the tracker made by itself that the user has not read yet. */
    unseenChange: TrackerChangeNote | null;
    /** Reads the weigh-ins and stress again; in automatic mode, makes a due change. */
    reload: () => Promise<void>;
    /** Takes the suggested change. */
    accept: () => Promise<void>;
    /** Turns the suggestion down; the next comes in a week. */
    dismiss: () => Promise<void>;
    /** Hides the note about a change made by itself. */
    markSeen: () => Promise<void>;
}

// The days the trend looks at: today and the three weeks before.
const trendDays = (today: ISODate): ISODate[] => {
    const days: ISODate[] = [];
    for (let back = TREND_WINDOW_DAYS; back >= 0; back--) days.push(toLocalISODate(addDays(fromLocalISODate(today), -back)));
    return days;
};

// Stores new tracker settings in the profile they came from.
const storeTracker = async (profile: UserProfile, tracker: SmartTrackerSettings): Promise<void> => {
    await saveUserProfile({
        ...profile,
        settings: { ...normalizeProfileSettings(profile.settings), smartTracker: tracker },
        updatedAt: new Date().toISOString(),
    });
};

/**
 * The smart calorie target on Start (#316): compares the weigh-ins of the last
 * three weeks with the pace the phase aims at. Asking first, it offers the
 * change to confirm or turn down; automatic, it makes the change itself and
 * leaves a note. Every stored change calls `onTargetChanged`, so the screen
 * reads the new target.
 * @param today - Today, as 'YYYY-MM-DD'
 * @param onTargetChanged - Called after the tracker stored a change
 * @returns The suggestion or note, and what the user can do with it
 */
export const useSmartTracker = (today: ISODate, onTargetChanged: () => Promise<void>): SmartTrackerState => {
    const [suggestion, setSuggestion] = useState<TrackerSuggestion>(NO_SUGGESTION);
    const [unseenChange, setUnseenChange] = useState<TrackerChangeNote | null>(null);

    // Reads the profile with its tracker as stored right now, since Settings or
    // another device may have changed it meanwhile.
    const readTracker = async (): Promise<{ profile: UserProfile; tracker: SmartTrackerSettings } | null> => {
        const profile = await loadUserProfile();
        if (!profile) return null;
        return { profile, tracker: normalizeSmartTracker(normalizeProfileSettings(profile.settings).smartTracker) };
    };

    const reload = useCallback(async (): Promise<void> => {
        try {
            const profile = await loadUserProfile();
            if (!profile) return;
            const settings = normalizeProfileSettings(profile.settings);
            const tracker = normalizeSmartTracker(settings.smartTracker);
            setUnseenChange(tracker.mode === 'off' ? null : tracker.unseenChange);
            if (tracker.mode === 'off') {
                setSuggestion(NO_SUGGESTION);
                return;
            }

            const [history, latest, stress, rhythm] = await Promise.all([loadWeightHistory(), getLatestWeight(), loadStressLevels(trendDays(today)), loadRhythmDays()]);
            const weightKg = latest?.weight ?? profile.weight ?? 0;
            // A goal of the phase's own sets the pace (#611), in place of the one in the settings.
            const own = runningOwnPace(settings);
            const goalPace = own && phasePaces(profile, weightKg, currentBodyFat(history, today), rhythm?.average)(settings.goalPhase, weightKg, own);
            const since = runningPhaseGoal(settings)?.from.date;
            const next = suggestTrackerChange({
                tracker,
                phase: settings.goalPhase,
                history,
                stress,
                today,
                weightKg,
                refeedDays: activeRefeedDays(settings),
                goal: goalPace !== null && since ? { kgPerWeek: goalPace, since } : null,
            });

            // Automatic: the change is made at once, and Start says what changed.
            if (tracker.mode === 'auto' && next.kind === 'change') {
                const changed = applyTrackerChange(tracker, next, true);
                await storeTracker(profile, changed);
                setUnseenChange(changed.unseenChange);
                setSuggestion(NO_SUGGESTION);
                await onTargetChanged();
                return;
            }
            setSuggestion(next);
        } catch (error) {
            logger.error('Failed to check the smart target:', error);
        }
    }, [today, onTargetChanged]);

    const accept = async (): Promise<void> => {
        if (suggestion.kind !== 'change') return;
        setSuggestion(NO_SUGGESTION);
        const stored = await readTracker();
        if (!stored) return;
        await storeTracker(stored.profile, applyTrackerChange(stored.tracker, suggestion, false));
        await onTargetChanged();
    };

    const dismiss = async (): Promise<void> => {
        setSuggestion(NO_SUGGESTION);
        const stored = await readTracker();
        if (stored) await storeTracker(stored.profile, dismissTrackerChange(stored.tracker, today));
    };

    const markSeen = async (): Promise<void> => {
        setUnseenChange(null);
        const stored = await readTracker();
        if (stored) await storeTracker(stored.profile, { ...stored.tracker, unseenChange: null });
    };

    return { suggestion, unseenChange, reload, accept, dismiss, markSeen };
};
