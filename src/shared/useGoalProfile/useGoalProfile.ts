import { useCallback, useState } from 'react';
import { loadUserProfile, getLatestWeight, loadWeightHistory, saveUserProfile, loadDayActivities, loadRhythmDays, saveDayActivity } from '@core/storage';
import type { ISODate, UserProfile } from '@core/storage/types';
import {
    DEFAULT_GOAL_PHASE, activeRefeedDays, addRefeed, activeActivityWeek, activityHoursFor, dayTypeOn, withDayHours, withDayType, sameActivityHours, currentBodyFat, datePlannedPhases, weightPlanLine, normalizePlannedPhases, phasePaces, phaseSpans, dailyTargets, normalizeProfileSettings,
    changePhaseGoal, changePlan, phaseEndMoved, profileTdee, runningOwnPace, runningPhaseGoal, steadyWeight,
} from '@core/calculations';
import { toLocalISODate } from '@core/utils/dates';
import type { ActivityHours, DailyTargets, DayActivity, DayType, ForecastPoint, GoalPhase, PerPhase, PhaseGoal, PhaseSettingsChange, PhaseSpan, PlannedPhase, RefeedPlan, RunningPhaseGoal, WeighInPoint } from '@core/calculations';
import type { RhythmDays } from '@core/training';
import { createLogger } from '@core/logger';
import { defaultPhaseRange, phaseDateToStore, readStoredDate } from '@core/utils/phaseDates';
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

/** What a phase's goal is worked out from (#611). */
export interface GoalBasis {
    /** kcal a day on the average day; 0 while the profile is incomplete. */
    tdee: number;
    /** The weight to start from in kg, steadier than the latest weigh-in, or null when unknown. */
    weight: number | null;
    /** The general percentage of each phase. */
    phasePercents: PerPhase<number>;
    /** The profile's manual offset in kcal. */
    manualOffset: number;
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
    /** The running phase's own goal (#611), or null while it goes by the general percentage. */
    phaseGoal: RunningPhaseGoal | null;
    goalBasis: GoalBasis;
    /** Gives the running phase a goal, or with null the general percentage again, and its last day. */
    setPhaseGoal: (goal: PhaseGoal | null, end: Date) => Promise<void>;
    /** The weight as planned, from the chart's first day through this phase and the planned ones (#333, #398). */
    planLine: (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number) => ForecastPoint[];
    /** The phases planned after this one (#333), in order. */
    plannedPhases: PlannedPhase[];
    /** This phase and the planned ones with their days (#611). */
    phaseSpans: PhaseSpan[];
    /** Re-reads the profile and the latest weigh-in. */
    reload: () => Promise<void>;
    /** The running phase's last day. With a goal weight the calories follow the new end, so it resolves once stored. */
    setPhaseEnd: (date: Date) => Promise<void>;
    /** Changes the phases to come. One whose day has come starts with the next {@link GoalProfile.reload}, so that it can be changed first. */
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
    // The weight a phase's goal starts from (#611).
    const [startWeight, setStartWeight] = useState<number | null>(null);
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
            const history = await loadWeightHistory();
            setBodyFat(currentBodyFat(history, todayKey));
            setStartWeight(steadyWeight(history, todayKey) ?? latest?.weight ?? stored?.weight ?? null);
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
    // Stores changed settings together with the phase's first and last day, each where given.
    const storePhase = async (changes: PhaseSettingsChange, dates: { start?: Date; end?: Date } = {}): Promise<void> => {
        setRange(current => ({ ...current, ...dates }));
        await storeSettings({
            ...changes,
            ...(dates.start ? { phaseStartDate: phaseDateToStore(toLocalISODate(dates.start)) } : {}),
            ...(dates.end ? { phaseEndDate: phaseDateToStore(toLocalISODate(dates.end)) } : {}),
        });
    };

    // With a goal weight the calories follow the new end.
    const setPhaseEnd = (date: Date): Promise<void> => storePhase(phaseEndMoved(profile?.settings, new Date(), startWeight), { end: date });

    const setPhaseGoal = (goal: PhaseGoal | null, end: Date): Promise<void> =>
        storePhase(changePhaseGoal(profile?.settings, goal, new Date(), startWeight), { end });

    const plannedPhases = normalizePlannedPhases(profile?.settings.plannedPhases);
    const phaseStart = profile?.settings.phaseStartDate ? range.start : null;

    const planLine = (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number): ForecastPoint[] => {
        const today = new Date();
        const planned = datePlannedPhases(plannedPhases, range.end, today);
        return weightPlanLine({
            weighIns, chartStart, today, phase, planned, days,
            phaseStart, phaseEnd: range.end, own: runningOwnPace(profile?.settings),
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
        planLine,
        plannedPhases,
        phaseSpans: phaseSpans({
            phase, start: phaseStart, end: range.end, today: new Date(), planned: datePlannedPhases(plannedPhases, range.end, new Date()),
        }),
        reload,
        setPhaseEnd,
        phaseGoal: runningPhaseGoal(profile?.settings),
        setPhaseGoal,
        goalBasis: {
            tdee: profileTdee(profile, weight, bodyFat, rhythm?.average), weight: startWeight,
            phasePercents: normalizeProfileSettings(profile?.settings).phasePercents, manualOffset: profile?.kcalAdjustment ?? 0,
        },
        setPlannedPhases: planned => {
            const { changes, dates } = changePlan(profile?.settings, planned, range, new Date());
            void storePhase(changes, dates);
        },
    };
};
