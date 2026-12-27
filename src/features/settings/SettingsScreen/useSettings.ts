import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { DEFAULT_WEEK_START_DAY } from '@core/utils/dates';
import { loadUserProfile, saveUserProfile, getLatestWeight, loadRhythmDays } from '@core/storage';
import type { UserProfile, WeightEntry } from '@core/storage/types';
import {
    DEFAULT_PHASE_PERCENTS, DEFAULT_RANGE_LIMITERS, convertRate, normalizeProteinPerKg, normalizeSmartTracker, stepRate,
} from '@core/calculations';
import type { AverageDay, GoalPhase, PerPhase, PlannedPhase, ProfileSettings, RateUnit, SmartTrackerSettings, TrackerMode } from '@core/calculations';
import { createLogger } from '@core/logger';
import { defaultPhaseRange, readStoredDate } from '@core/utils/phaseDates';
import {
    mergeSettings,
    resolvePhasePercent,
    resolveRangeLimiter,
    stepProteinPerKg,
    sanitizePercentText,
    sanitizeRangeText,
    toEditableSettings,
    userTdee,
} from '@features/settings/phaseSettings';
import type { AdjustablePhase, SettingsChange } from '@features/settings/phaseSettings';
import { setSoundsOn } from '@core/sound';

const logger = createLogger('useSettings');

/** The text of each adjustable phase's field, possibly mid-edit. */
export type PhaseTexts = Record<AdjustablePhase, string>;

/** What {@link useSettings} hands the settings screen. */
export interface SettingsState {
    notifications: boolean;
    weekStartDay: number;
    /** Start counts the planned meals as eaten (#245). */
    startCountsPlanned: boolean;
    /** The app's own sounds (#450). */
    appSounds: boolean;
    /** The chameleon makes sounds. */
    chameleonSounds: boolean;
    /** The rest after a set comes as a small capsule. */
    restStartsSmall: boolean;
    /** The percents last stored; the preview and resting sliders use these. */
    phasePercents: PerPhase<number>;
    percentTexts: PhaseTexts;
    rangeTexts: PhaseTexts;
    /** Protein in g per kg of body weight per phase (#323). */
    proteinPerKg: PerPhase<number>;
    /** The smart calorie target (#316). */
    smartTracker: SmartTrackerSettings;
    /** The phases planned after the current one, and the last day of the current one (#333). */
    plannedPhases: PlannedPhase[];
    phaseEnd: Date;
    /** Whether a cut earns refeed days (#446). */
    refeedOn: boolean;
    /** Current body weight in kg, for the paces in % and kg; null before the first. */
    weight: number | null;
    /** The user's TDEE, or null while the profile or a weigh-in is missing. */
    tdee: number | null;
    setNotifications: (enabled: boolean) => void;
    setWeekStartDay: (day: number) => void;
    setStartCountsPlanned: (enabled: boolean) => void;
    setAppSounds: (enabled: boolean) => void;
    setChameleonSounds: (enabled: boolean) => void;
    setRestStartsSmall: (enabled: boolean) => void;
    setPercentText: (phase: AdjustablePhase, text: string) => void;
    commitPercent: (phase: AdjustablePhase, input: number | string) => Promise<void>;
    setRangeText: (phase: AdjustablePhase, text: string) => void;
    commitRange: (phase: AdjustablePhase, text: string) => Promise<void>;
    /** One tap on a phase's protein − or +, stored at once. */
    stepProtein: (phase: GoalPhase, direction: 1 | -1) => void;
    setPlannedPhases: (planned: PlannedPhase[]) => void;
    setRefeedOn: (isOn: boolean) => void;
    setTrackerMode: (mode: TrackerMode) => void;
    /** One tap on a phase's pace − or +, stored at once. */
    stepTrackerRate: (phase: GoalPhase, direction: 1 | -1) => void;
    /** Shows a phase's pace in % or in kg per week, keeping its meaning. */
    setTrackerUnit: (phase: GoalPhase, unit: RateUnit) => void;
}

// The field texts of both adjustable phases for a set of values.
const toPhaseTexts = (values: PerPhase<number>): PhaseTexts => ({
    bulk: String(values.bulk),
    cut: String(values.cut),
});

// Writes a change into the stored profile; the new settings, or null if saving failed.
const saveSettingsChange = async (change: SettingsChange): Promise<ProfileSettings | null> => {
    try {
        const profile: Partial<UserProfile> = (await loadUserProfile()) ?? {};
        const settings = mergeSettings(profile.settings, change);
        await saveUserProfile({ ...profile, settings, updatedAt: new Date().toISOString() });
        return settings;
    } catch (error) {
        logger.error('Error saving settings:', error);
        return null;
    }
};

/**
 * The settings screen's state: loads the stored settings, the profile and the
 * latest weigh-in each time the screen is shown, keeps the number fields as text while they are being
 * edited, and stores each change as it is committed.
 * @returns The current values and the handlers that change them
 */
export const useSettings = (): SettingsState => {
    const [notifications, setNotificationsState] = useState(true);
    const [weekStartDay, setWeekStartDayState] = useState(DEFAULT_WEEK_START_DAY);
    const [startCountsPlanned, setStartCountsPlannedState] = useState(false);
    const [appSounds, setAppSoundsState] = useState(true);
    const [chameleonSounds, setChameleonSoundsState] = useState(true);
    const [restStartsSmall, setRestStartsSmallState] = useState(false);
    const [phasePercents, setPhasePercents] = useState<PerPhase<number>>(DEFAULT_PHASE_PERCENTS);
    const [percentTexts, setPercentTexts] = useState<PhaseTexts>(toPhaseTexts(DEFAULT_PHASE_PERCENTS));
    const [rangeTexts, setRangeTexts] = useState<PhaseTexts>(toPhaseTexts(DEFAULT_RANGE_LIMITERS));
    const [proteinPerKg, setProteinPerKg] = useState<PerPhase<number>>(() => normalizeProteinPerKg(null));
    const [smartTracker, setSmartTracker] = useState<SmartTrackerSettings>(() => normalizeSmartTracker(null));
    const [plannedPhases, setPlannedPhasesState] = useState<PlannedPhase[]>([]);
    const [refeedOn, setRefeedOnState] = useState(false);
    const [fallbackEnd] = useState(() => defaultPhaseRange(new Date()).end);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [average, setAverage] = useState<AverageDay | null>(null);
    const [latestWeight, setLatestWeight] = useState<WeightEntry | null>(null);

    // Loaded again on coming back from the profile form, which stores its changes itself. The flag stops a late answer from updating an unmounted screen.
    useFocusEffect(useCallback(() => {
        let isActive = true;
        const load = async (): Promise<void> => {
            const storedProfile = await loadUserProfile();
            const weight = await getLatestWeight();
            const rhythm = await loadRhythmDays();
            if (!isActive) return;

            const settings = toEditableSettings(storedProfile?.settings);
            setProfile(storedProfile);
            setLatestWeight(weight);
            setAverage(rhythm?.average ?? null);
            setNotificationsState(settings.notifications);
            setWeekStartDayState(settings.weekStartDay);
            setStartCountsPlannedState(settings.startCountsPlanned);
            setAppSoundsState(settings.appSounds);
            setChameleonSoundsState(settings.chameleonSounds);
            setRestStartsSmallState(settings.restStartsSmall);
            setPhasePercents(settings.phasePercents);
            setPercentTexts(toPhaseTexts(settings.phasePercents));
            setRangeTexts(toPhaseTexts(settings.rangeLimiters));
            setProteinPerKg(settings.proteinPerKg);
            setSmartTracker(settings.smartTracker);
            setPlannedPhasesState(settings.plannedPhases);
            setRefeedOnState(settings.refeedOn);
        };
        load().catch(error => logger.error('Error loading settings:', error));
        return () => {
            isActive = false;
        };
    }, []));

    const setNotifications = (enabled: boolean): void => {
        setNotificationsState(enabled);
        void saveSettingsChange({ notifications: enabled });
    };

    const setWeekStartDay = (day: number): void => {
        setWeekStartDayState(day);
        void saveSettingsChange({ weekStartDay: day });
    };

    const setStartCountsPlanned = (enabled: boolean): void => {
        setStartCountsPlannedState(enabled);
        void saveSettingsChange({ startCountsPlanned: enabled });
    };

    const setAppSounds = (enabled: boolean): void => {
        setAppSoundsState(enabled);
        setSoundsOn('app', enabled);
        void saveSettingsChange({ appSounds: enabled });
    };

    const setChameleonSounds = (enabled: boolean): void => {
        setChameleonSoundsState(enabled);
        setSoundsOn('chameleon', enabled);
        void saveSettingsChange({ chameleonSounds: enabled });
    };

    const setRestStartsSmall = (enabled: boolean): void => {
        setRestStartsSmallState(enabled);
        void saveSettingsChange({ restStartsSmall: enabled });
    };

    const setPercentText = (phase: AdjustablePhase, text: string): void => {
        setPercentTexts(previous => ({ ...previous, [phase]: sanitizePercentText(text) }));
    };

    const setRangeText = (phase: AdjustablePhase, text: string): void => {
        setRangeTexts(previous => ({ ...previous, [phase]: sanitizeRangeText(text) }));
    };

    // After a commit the fields show what was stored, so a clamped or
    // defaulted value replaces whatever was typed.
    const commitPercent = async (phase: AdjustablePhase, input: number | string): Promise<void> => {
        const saved = await saveSettingsChange({ phasePercents: { [phase]: resolvePhasePercent(phase, input) } });
        if (!saved) return;
        const stored = toEditableSettings(saved).phasePercents;
        setPhasePercents(stored);
        setPercentTexts(toPhaseTexts(stored));
    };

    const commitRange = async (phase: AdjustablePhase, text: string): Promise<void> => {
        const saved = await saveSettingsChange({ rangeLimiters: { [phase]: resolveRangeLimiter(phase, text) } });
        if (!saved) return;
        setRangeTexts(toPhaseTexts(toEditableSettings(saved).rangeLimiters));
    };

    const stepProtein = (phase: GoalPhase, direction: 1 | -1): void => {
        const next = stepProteinPerKg(proteinPerKg[phase], direction);
        setProteinPerKg(current => ({ ...current, [phase]: next }));
        void saveSettingsChange({ proteinPerKg: { [phase]: next } });
    };

    const setPlannedPhases = (planned: PlannedPhase[]): void => {
        setPlannedPhasesState(planned);
        void saveSettingsChange({ plannedPhases: planned });
    };

    const setRefeedOn = (isOn: boolean): void => {
        setRefeedOnState(isOn);
        void saveSettingsChange({ refeedOn: isOn });
    };

    const weight = latestWeight?.weight ?? profile?.weight ?? null;

    // The tracker is stored whole, so a change keeps its state and the other phases.
    const changeTracker = (next: SmartTrackerSettings): void => {
        setSmartTracker(next);
        void saveSettingsChange({ smartTracker: next });
    };
    const setTrackerMode = (mode: TrackerMode): void => changeTracker({ ...smartTracker, mode });
    const stepTrackerRate = (phase: GoalPhase, direction: 1 | -1): void =>
        changeTracker({ ...smartTracker, rates: { ...smartTracker.rates, [phase]: stepRate(phase, smartTracker.rates[phase], direction) } });
    const setTrackerUnit = (phase: GoalPhase, unit: RateUnit): void => {
        const rate = convertRate(phase, smartTracker.rates[phase], unit, weight ?? 0);
        changeTracker({ ...smartTracker, rates: { ...smartTracker.rates, [phase]: rate } });
    };

    return {
        notifications,
        weekStartDay,
        startCountsPlanned,
        appSounds,
        chameleonSounds,
        restStartsSmall,
        phasePercents,
        percentTexts,
        rangeTexts,
        proteinPerKg,
        smartTracker,
        plannedPhases,
        refeedOn,
        phaseEnd: readStoredDate(profile?.settings?.phaseEndDate, fallbackEnd),
        weight,
        tdee: userTdee(profile, latestWeight, average),
        setNotifications,
        setWeekStartDay,
        setStartCountsPlanned,
        setAppSounds,
        setChameleonSounds,
        setRestStartsSmall,
        setPercentText,
        commitPercent,
        setRangeText,
        commitRange,
        stepProtein,
        setPlannedPhases,
        setRefeedOn,
        setTrackerMode,
        stepTrackerRate,
        setTrackerUnit,
    };
};
