import { useCallback, useState } from 'react';
import { loadUserProfile, getLatestWeight, loadWeightHistory, saveUserProfile, loadDayActivities, loadRhythmDays, saveDayActivity } from '@core/storage';
import type { ISODate, UserProfile } from '@core/storage/types';
import {
    DEFAULT_GOAL_PHASE, activeRefeedDays, addRefeed, activeActivityWeek, activityHoursFor, dayTypeOn, withDayHours, withDayType, sameActivityHours, currentBodyFat, datePlannedPhases, weightPlanLine, normalizePlannedPhases, phasePaces, phaseSpans, startPlannedPhase, dailyTargets, normalizeProfileSettings, normalizeSmartTracker, resetTrackerChange,
} from '@core/calculations';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { ActivityHours, DailyTargets, DayActivity, DayType, ForecastPoint, GoalPhase, PhaseSpan, PlannedPhase, RefeedPlan, WeighInPoint } from '@core/calculations';
import type { RhythmDays } from '@core/training';
import { createLogger } from '@core/logger';
import { defaultPhaseRange, readStoredDate } from '@core/utils/phaseDates';
import type { PhaseRange } from '@core/utils/phaseDates';

const logger = createLogger('useGoalProfile');

/** Today's activity, for Start's activity card: as the profile has it, or changed for today. */
export interface TodaysActivity {
    hours: ActivityHours;
    /** The kind of day; null while every weekday is the same. */
    type: DayType | null;
    /** The kind the user made of today, also while every weekday is the same; null for the planned one. */
    chosenType: DayType | null;
    /** Whether today is not as the profile has it. */
    changed: boolean;
    /** How many kcal today's target is above or below the one without the change. */
    calorieChange: number;
    /** Makes today another kind of day, or with null the planned one; what was entered on top stays. Like the next two, stored at once. */
    setType: (type: DayType | null) => void;
    setHours: (hours: ActivityHours) => void;
    /** Back to what the profile says. */
    reset: () => void;
}

/** The cut's refeed days (#446), and taking them; each change is stored at once. */
export interface RefeedState {
    plan: RefeedPlan;
    /** Makes a day, or the seven days from it, refeed days. */
    take: (date: ISODate, wholeWeek: boolean) => void;
    takeBack: (date: ISODate) => void;
}

/** What {@link useGoalProfile} hands the dashboard. */
export interface GoalProfile {
    profile: UserProfile | null;
    /** Current body weight in kg: the latest weigh-in, else the weight given at setup. */
    weight: number | null;
    /** Body fat in % of the latest weigh-in that has one, if recent (#319); null when unknown. */
    bodyFat: number | null;
    phase: GoalPhase;
    range: PhaseRange;
    /** Today's targets. */
    targets: DailyTargets;
    /** Today's activity (#401, #420); null while the profile has no hours. */
    activity: TodaysActivity | null;
    /** The refeed days; null while they are switched off or outside a cut. */
    refeed: RefeedState | null;
    /** How many kcal off the target still count as on target, in the current phase (Settings → Profile & goals). */
    calorieTolerance: number;
    /** Start counts the day's planned meals as eaten, not only the ticked ones (Settings → General, #245). */
    countsPlanned: boolean;
    /** Today's calorie target in another phase, with the same profile and weight. */
    caloriesFor: (phase: GoalPhase) => number;
    /** The weight as planned, from the chart's first day through this phase and the planned ones (#333, #398). */
    planLine: (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number) => ForecastPoint[];
    /** The phases planned after this one (#333), in order. */
    plannedPhases: PlannedPhase[];
    /** This phase and the planned ones with their days (#611). */
    phaseSpans: PhaseSpan[];
    /** Re-reads the profile and the latest weigh-in. */
    reload: () => Promise<void>;
    /** Switches the phase, with its planned dates if it was the next one planned (#333), and drops the smart target's change (#316); resolves once stored. */
    setPhase: (phase: GoalPhase) => Promise<void>;
    setPhaseStart: (date: Date) => void;
    setPhaseEnd: (date: Date) => void;
    setPlannedPhases: (planned: PlannedPhase[]) => void;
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
    // What the user changed about today's activity (#401, #420).
    const [dayActivity, setDayActivity] = useState<DayActivity>({});
    // The days of the training plan's rhythm (ADR 0060), or null without one.
    const [rhythm, setRhythm] = useState<RhythmDays | null>(null);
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
            const todayKey = toLocalISODate(new Date());
            setBodyFat(currentBodyFat(await loadWeightHistory(), todayKey));
            setRhythm(await loadRhythmDays());
            setDayActivity((await loadDayActivities())[todayKey] ?? {});
        } catch (error) {
            logger.error('Failed to load the profile:', error);
        }
    }, [fallbackRange]);

    // Writes settings into the stored profile; nothing to store before setup.
    const storeSettings = async (changes: Record<string, unknown>): Promise<void> => {
        if (!profile) return;
        const updated: UserProfile = {
            ...profile,
            settings: { ...normalizeProfileSettings(profile.settings), ...changes },
            updatedAt: new Date().toISOString(),
        };
        setProfile(updated);
        try {
            await saveUserProfile(updated);
        } catch (error) {
            logger.error('Failed to save the phase:', error);
        }
    };
    const storeSetting = (key: 'phaseStartDate' | 'phaseEndDate', value: string): void => {
        void storeSettings({ [key]: value });
    };

    // A new phase starts from its calculated target: the smart target's change
    // belonged to the phase before (#316).
    const setPhase = async (next: GoalPhase): Promise<void> => {
        setPhaseState(next);
        // Refeed days belong to their cut and expire with it (#446).
        const refeed = next !== phase && profile?.settings.refeedDays !== undefined ? { refeedDays: [] } : {};
        const stored = profile?.settings.smartTracker;
        const tracker = next !== phase && stored !== undefined ? { smartTracker: resetTrackerChange(normalizeSmartTracker(stored)) } : {};
        // The phase planned next starts today and runs its planned weeks (#333).
        const started = startPlannedPhase(profile?.settings, next, new Date());
        if (started) {
            const planned = { start: fromLocalISODate(started.start), end: fromLocalISODate(started.end) };
            setRange(planned);
            await storeSettings({
                goalPhase: next, ...tracker, ...refeed, plannedPhases: started.plannedPhases,
                phaseStartDate: planned.start.toISOString(), phaseEndDate: planned.end.toISOString(),
            });
            return;
        }
        await storeSettings({ goalPhase: next, ...tracker, ...refeed });
    };

    const setPhaseStart = (date: Date): void => {
        setRange(current => ({ ...current, start: date }));
        storeSetting('phaseStartDate', date.toISOString());
    };

    const setPhaseEnd = (date: Date): void => {
        setRange(current => ({ ...current, end: date }));
        storeSetting('phaseEndDate', date.toISOString());
    };

    const plannedPhases = normalizePlannedPhases(profile?.settings.plannedPhases);
    const phaseStart = profile?.settings.phaseStartDate ? range.start : null;

    const planLine = (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number): ForecastPoint[] => {
        const today = new Date();
        const planned = datePlannedPhases(plannedPhases, range.end, today);
        return weightPlanLine({
            weighIns, chartStart, today, phase, planned, days,
            phaseStart, phaseEnd: range.end,
            paceOf: phasePaces(profile, weight, bodyFat, rhythm?.average),
            refeedDays: activeRefeedDays(profile?.settings),
        });
    };

    const todayKey = toLocalISODate(new Date());
    // Today without what the user changed, and with it.
    const asPlanned = { date: todayKey, planned: rhythm?.typeOn(todayKey) };
    const today = { ...asPlanned, ...dayActivity };
    const targets = dailyTargets(profile, weight, phase, bodyFat, today);

    const changeActivity = (next: DayActivity): void => {
        setDayActivity(next);
        void saveDayActivity(today.date, next);
    };
    const describeActivity = (): TodaysActivity | null => {
        const hours = profile && activityHoursFor(profile, today);
        if (!profile || !hours) return null;
        const activityWeek = activeActivityWeek(profile);
        const plannedType = dayTypeOn(activityWeek, asPlanned);
        const type = dayTypeOn(activityWeek, today);
        const plannedHours = activityHoursFor(profile, asPlanned);
        return {
            hours,
            chosenType: dayActivity.type ?? null,
            type: activityWeek ? type : null,
            changed: type !== plannedType || (plannedHours !== null && !sameActivityHours(hours, plannedHours)),
            calorieChange: targets.calories - dailyTargets(profile, weight, phase, bodyFat, asPlanned).calories,
            setType: chosen => changeActivity(withDayType(profile, asPlanned, dayActivity, chosen)),
            setHours: next => changeActivity(withDayHours(profile, asPlanned, dayActivity, next)),
            reset: () => changeActivity({}),
        };
    };

    const describeRefeed = (): RefeedState | null => {
        if (phase !== 'cut' || profile?.settings.refeedOn !== true) return null;
        const days = activeRefeedDays(profile.settings);
        return {
            plan: { start: toLocalISODate(range.start), end: toLocalISODate(range.end), today: today.date, days },
            take: (date, wholeWeek) => { void storeSettings({ refeedDays: addRefeed(days, date, wholeWeek) }); },
            takeBack: date => { void storeSettings({ refeedDays: days.filter(day => day !== date) }); },
        };
    };

    return {
        profile,
        weight,
        bodyFat,
        phase,
        range,
        targets,
        activity: describeActivity(),
        refeed: describeRefeed(),
        calorieTolerance: normalizeProfileSettings(profile?.settings).rangeLimiters[phase],
        countsPlanned: profile?.settings.startCountsPlanned === true,
        caloriesFor: (other: GoalPhase) => dailyTargets(profile, weight, other, bodyFat, today).calories,
        planLine,
        plannedPhases,
        phaseSpans: phaseSpans({
            phase, start: phaseStart, end: range.end, today: new Date(), planned: datePlannedPhases(plannedPhases, range.end, new Date()),
        }),
        reload,
        setPhase,
        setPhaseStart,
        setPhaseEnd,
        setPlannedPhases: planned => { void storeSettings({ plannedPhases: planned }); },
    };
};
