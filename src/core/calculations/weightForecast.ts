/**
 * Where the weight should be and is heading (#333, #398, ADR 0034, ADR 0037):
 * a line at the pace of the current phase, placed among the weigh-ins, which
 * goes on through the phases planned after it, each at its own pace.
 */
import { normalizeProfileSettings } from './calculations';
import type { GoalPhase } from './calculations';
import type { AverageDay } from './activityWeek';
import { profileTdee } from './dailyTargets';
import { kgPerWeekFor, normalizeSmartTracker, rateKgPerWeek } from './smartTracker';
import { paceOfGoal, phaseTargetCalories } from './ownGoal';
import type { OwnPace, PhaseGoal } from './ownGoal';
import { countRefeedDays } from './refeed';
import type { DatedPhase } from './plannedPhases';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { ISODate, UserProfile } from '@core/storage/types';

const DAYS_PER_WEEK = 7;
/** How far a phase without an end ahead of it is drawn: twelve weeks. */
export const OPEN_FORECAST_DAYS = 84;

/** A phase's pace at a body weight, in kg per week, with its own goal (#611) if it has one; null when it cannot be worked out. */
export type PaceOf = (phase: GoalPhase, weightKg: number, own?: OwnPace | null) => number | null;

/**
 * The pace to expect in each phase. With the smart target on it is the pace
 * set for the phase, but no faster down than eating the least kcal allows;
 * with it off, what the phase's calorie target is above or below the TDEE. A phase
 * with a goal of its own goes by that either way (ADR 0092).
 * @param profile - The stored profile, or null before setup
 * @param weight - Current body weight in kg, or null when unknown
 * @param bodyFat - The current body fat in %, or null when it is not known
 * @param average - The average day of a training rhythm (ADR 0060), or null for that of the week
 * @returns The pace of a phase at a body weight
 */
export const phasePaces = (profile: UserProfile | null, weight: number | null, bodyFat: number | null, average: AverageDay | null = null): PaceOf => {
    const settings = normalizeProfileSettings(profile?.settings);
    const tracker = normalizeSmartTracker(settings.smartTracker);
    const tdee = profileTdee(profile, weight, bodyFat, average);
    const kgPerWeekAt = (calories: number): number => kgPerWeekFor(calories - tdee);

    return (phase, weightKg, own = null) => {
        if (tracker.mode === 'off' || own) {
            if (tdee <= 0) return null;
            return kgPerWeekAt(phaseTargetCalories({ tdee, phase, phasePercents: settings.phasePercents, own, manualOffset: profile?.kcalAdjustment ?? 0 }));
        }
        const aimed = rateKgPerWeek(tracker.rates[phase], weightKg);
        const fastestLoss = tdee > 0 ? Math.min(0, kgPerWeekAt(MINIMUM_TARGET_CALORIES)) : -Infinity;
        return Math.max(aimed, fastestLoss);
    };
};

/** A day of the forecast. */
export interface ForecastPoint {
    date: ISODate;
    /** The weight to expect, in kg. */
    weight: number;
    /** Whether a phase ends on it. */
    phaseEnd: boolean;
}

/** What {@link forecastWeight} works from. */
export interface ForecastInput {
    /** Where the forecast starts. */
    from: { date: ISODate; weight: number };
    today: Date;
    phase: GoalPhase;
    /** The last day of the current phase. */
    phaseEnd: Date;
    /** What the current phase's own goal asks for (#611), if it has one. */
    own?: OwnPace | null;
    /** The phases after it, with their days. */
    planned: readonly DatedPhase[];
    paceOf: PaceOf;
    /** How many days from today it reaches at most. */
    days: number;
    /** The current phase's refeed days (#446), which change nothing. */
    refeedDays?: readonly ISODate[];
}

/**
 * The weight to expect, a point a week and one where each phase ends. It
 * reaches to the end of the last phase, or twelve weeks when the current one
 * is over and nothing is planned.
 * @param input - The start, the phases and their pace
 * @returns The points, starting with the start itself; empty when there is nothing to forecast
 */
export const forecastWeight = ({ from, today, phase, phaseEnd, own = null, planned, paceOf, days, refeedDays = [] }: ForecastInput): ForecastPoint[] => {
    const todayKey = toLocalISODate(today);
    // The phases as last days. An overrun phase gives way to the plan today, or goes on for a while.
    const phases: { phase: GoalPhase; end: ISODate; own?: OwnPace | null; goal?: PhaseGoal }[] =
        planned.map(entry => ({ phase: entry.phase, end: toLocalISODate(entry.end), goal: entry.goal }));
    const phaseIsOver = toLocalISODate(phaseEnd) < todayKey;
    if (!phaseIsOver) phases.unshift({ phase, end: toLocalISODate(phaseEnd), own });
    else if (phases.length === 0) phases.push({ phase, end: toLocalISODate(addDays(today, OPEN_FORECAST_DAYS)), own });

    const horizon = toLocalISODate(addDays(today, days));
    const points: ForecastPoint[] = [{ ...from, phaseEnd: false }];
    let { weight } = from;
    let index = 0;
    let previousDate = from.date;
    for (let day = 1; ; day += 1) {
        const date = toLocalISODate(addDays(fromLocalISODate(from.date), day));
        while (index < phases.length && date > (phases[index]?.end ?? '')) index += 1;
        const current = phases[index];
        if (!current || date > horizon) break;
        // A planned phase heads for its goal from the weight it begins at.
        if (current.own === undefined) {
            current.own = current.goal ? paceOfGoal(current.goal, weight, daysBetween(fromLocalISODate(previousDate), fromLocalISODate(current.end))) : null;
        }
        const pace = paceOf(current.phase, weight, current.own);
        if (pace === null) return [];
        // The scale shows in the morning what the day before did.
        if (!refeedDays.includes(previousDate)) weight += pace / DAYS_PER_WEEK;
        previousDate = date;
        const isPhaseEnd = date === current.end;
        if (isPhaseEnd || date === horizon || day % DAYS_PER_WEEK === 0) points.push({ date, weight, phaseEnd: isPhaseEnd });
    }
    return points.length > 1 ? points : [];
};

// The line's height comes from the weigh-ins of the last four weeks of the phase; a phase with fewer than
// three so far borrows the latest ones from before it, so a single odd weigh-in does not place it.
const ANCHOR_DAYS = 28;
const MIN_ANCHOR_WEIGH_INS = 3;
const BORROWED_WEIGH_INS = 5;
// How far back the line reaches in any case (#419); further back only as far as the phase. Carried back a
// year, the pace of a bulk would lie many kilos off.
const PLAN_LOOKBACK_DAYS = 31;

/** A weigh-in. */
export interface WeighInPoint {
    date: ISODate;
    /** In kg. */
    weight: number;
}

/** What {@link weightPlanLine} works from. */
export interface PlanLineInput extends Omit<ForecastInput, 'from'> {
    /** Every weigh-in, in any order. */
    weighIns: readonly WeighInPoint[];
    /** The first day of the current phase, or null when none is stored. */
    phaseStart: Date | null;
    /** The first day the chart shows, before which the line does not start. */
    chartStart: ISODate;
}

const median = (values: readonly number[]): number => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const upper = sorted[middle] ?? 0;
    return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
};

/**
 * The weight as planned (#398, #419): a straight line at the current phase's pace through the past
 * month, or the whole phase if that is longer, going on as the forecast. Half of the weigh-ins lie above it and half below (their median), so one
 * day two kilos off hardly moves it.
 * @param input - The weigh-ins, the phases and their pace
 * @returns The points, oldest first; empty without weigh-ins or a pace
 */
export const weightPlanLine = ({ weighIns, phaseStart, chartStart, ...ahead }: PlanLineInput): ForecastPoint[] => {
    const { today, phase, paceOf, own = null, refeedDays = [] } = ahead;
    const todayKey = toLocalISODate(today);
    const phaseStartKey = phaseStart ? toLocalISODate(phaseStart) : chartStart;
    const start = [phaseStartKey, todayKey].sort()[0] ?? todayKey;

    const latest = weighIns.filter(entry => entry.date <= todayKey).sort((a, b) => b.date.localeCompare(a.date));
    const oldestAnchor = toLocalISODate(addDays(today, -ANCHOR_DAYS));
    const ofPhase = latest.filter(entry => entry.date >= start && entry.date >= oldestAnchor);
    const anchors = ofPhase.length >= MIN_ANCHOR_WEIGH_INS ? ofPhase : latest.slice(0, BORROWED_WEIGH_INS);
    if (anchors.length === 0) return [];

    const pace = paceOf(phase, median(anchors.map(entry => entry.weight)), own);
    if (pace === null) return [];
    // What the plan has changed between a day and today; before the phase it changed nothing.
    const changeUntilToday = (date: ISODate): number => {
        const from = date < start ? start : date;
        const days = daysBetween(fromLocalISODate(from), today) - countRefeedDays(refeedDays, from, todayKey);
        return (pace / DAYS_PER_WEEK) * days;
    };
    const weightToday = median(anchors.map(entry => entry.weight + changeUntilToday(entry.date)));

    const forecast = forecastWeight({ ...ahead, from: { date: todayKey, weight: weightToday } });
    const todayPoint: ForecastPoint = { date: todayKey, weight: weightToday, phaseEnd: false };
    const line = forecast.length > 0 ? forecast : [todayPoint];
    // One straight line, also through the days before the phase: it shows what to gain or lose, not what was.
    const monthAgo = toLocalISODate(addDays(today, -PLAN_LOOKBACK_DAYS));
    const reach = start < monthAgo ? start : monthAgo;
    const lineStart = reach < chartStart ? chartStart : reach;
    if (lineStart >= todayKey) return line.length > 1 ? line : [];
    const daysToToday = daysBetween(fromLocalISODate(lineStart), today) - countRefeedDays(refeedDays, lineStart, todayKey);
    return [{ date: lineStart, weight: weightToday - (pace / DAYS_PER_WEEK) * daysToToday, phaseEnd: false }, ...line];
};
