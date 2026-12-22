/**
 * Where the weight should be and is heading (#333, #398, ADR 0034, ADR 0037):
 * a line at the pace of the current phase, placed among the weigh-ins, which
 * goes on through the phases planned after it, each at its own pace.
 */
import { calculateTargetCalories, normalizeProfileSettings } from './calculations';
import type { GoalPhase } from './calculations';
import { profileTdee } from './dailyTargets';
import { KCAL_PER_KG, normalizeSmartTracker, rateKgPerWeek } from './smartTracker';
import type { DatedPhase } from './plannedPhases';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { ISODate, UserProfile } from '@core/storage/types';

const DAYS_PER_WEEK = 7;
/** How far a phase without an end ahead of it is drawn: twelve weeks. */
export const OPEN_FORECAST_DAYS = 84;

/** A phase's pace at a body weight, in kg per week; null when it cannot be worked out. */
export type PaceOf = (phase: GoalPhase, weightKg: number) => number | null;

/**
 * The pace to expect in each phase. With the smart target on it is the pace
 * set for the phase, but no faster down than eating the least kcal allows;
 * with it off, what the phase's calorie target is above or below the TDEE.
 * @param profile - The stored profile, or null before setup
 * @param weight - Current body weight in kg, or null when unknown
 * @param bodyFat - The current body fat in %, or null when it is not known
 * @returns The pace of a phase at a body weight
 */
export const phasePaces = (profile: UserProfile | null, weight: number | null, bodyFat: number | null): PaceOf => {
    const settings = normalizeProfileSettings(profile?.settings);
    const tracker = normalizeSmartTracker(settings.smartTracker);
    const tdee = profileTdee(profile, weight, bodyFat);
    const kgPerWeekAt = (calories: number): number => ((calories - tdee) * DAYS_PER_WEEK) / KCAL_PER_KG;

    return (phase, weightKg) => {
        if (tracker.mode === 'off') {
            if (tdee <= 0) return null;
            return kgPerWeekAt(calculateTargetCalories(tdee, phase, profile?.kcalAdjustment ?? 0, settings.phasePercents));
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
    /** The phases after it, with their days. */
    planned: readonly DatedPhase[];
    paceOf: PaceOf;
    /** How many days from today it reaches at most. */
    days: number;
}

/**
 * The weight to expect, a point a week and one where each phase ends. It
 * reaches to the end of the last phase, or twelve weeks when the current one
 * is over and nothing is planned.
 * @param input - The start, the phases and their pace
 * @returns The points, starting with the start itself; empty when there is nothing to forecast
 */
export const forecastWeight = ({ from, today, phase, phaseEnd, planned, paceOf, days }: ForecastInput): ForecastPoint[] => {
    const todayKey = toLocalISODate(today);
    // The phases as last days. An overrun phase gives way to the plan today, or goes on for a while.
    const phases = planned.map(entry => ({ phase: entry.phase, end: toLocalISODate(entry.end) }));
    const phaseIsOver = toLocalISODate(phaseEnd) < todayKey;
    if (!phaseIsOver) phases.unshift({ phase, end: toLocalISODate(phaseEnd) });
    else if (phases.length === 0) phases.push({ phase, end: toLocalISODate(addDays(today, OPEN_FORECAST_DAYS)) });

    const horizon = toLocalISODate(addDays(today, days));
    const points: ForecastPoint[] = [{ ...from, phaseEnd: false }];
    let { weight } = from;
    let index = 0;
    for (let day = 1; ; day += 1) {
        const date = toLocalISODate(addDays(fromLocalISODate(from.date), day));
        while (index < phases.length && date > (phases[index]?.end ?? '')) index += 1;
        const current = phases[index];
        if (!current || date > horizon) break;
        const pace = paceOf(current.phase, weight);
        if (pace === null) return [];
        weight += pace / DAYS_PER_WEEK;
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
// Before the phase the line follows the average weight: a point every four weeks, each from the weigh-ins
// up to two weeks around it (#417).
const AVERAGE_STEP_DAYS = 28;
const AVERAGE_REACH_DAYS = 14;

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
    /** The first day the chart shows, where the line starts. */
    chartStart: ISODate;
}

const median = (values: readonly number[]): number => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const upper = sorted[middle] ?? 0;
    return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
};

// The average weight from the chart's first day until the phase begins, where the plan takes over (#417).
const averageBefore = (weighIns: readonly WeighInPoint[], chartStart: ISODate, planStart: ForecastPoint): ForecastPoint[] => {
    const points: ForecastPoint[] = [];
    const start = fromLocalISODate(chartStart);
    const daysBefore = daysBetween(start, fromLocalISODate(planStart.date));
    for (let day = 0; day < daysBefore; day += AVERAGE_STEP_DAYS) {
        // A point close to the phase would only bend the line on its last days.
        if (day > 0 && daysBefore - day < AVERAGE_REACH_DAYS) break;
        const from = toLocalISODate(addDays(start, day - AVERAGE_REACH_DAYS));
        const to = toLocalISODate(addDays(start, day + AVERAGE_REACH_DAYS));
        const around = weighIns.filter(entry => entry.date >= from && entry.date <= to && entry.date < planStart.date);
        // Without a weigh-in nearby the line goes straight on; the first point it needs in any case.
        if (around.length === 0 && day > 0) continue;
        const weight = around.length > 0 ? median(around.map(entry => entry.weight)) : planStart.weight;
        points.push({ date: toLocalISODate(addDays(start, day)), weight, phaseEnd: false });
    }
    return points;
};

/**
 * The weight as planned (#398): a straight line at the current phase's pace from its start to today,
 * going on as the forecast. Before the phase it follows the average weight, so it runs through the
 * whole chart. Half of the weigh-ins lie above it and half below (their median), so one
 * day two kilos off hardly moves it.
 * @param input - The weigh-ins, the phases and their pace
 * @returns The points, oldest first; empty without weigh-ins or a pace
 */
export const weightPlanLine = ({ weighIns, phaseStart, chartStart, ...ahead }: PlanLineInput): ForecastPoint[] => {
    const { today, phase, paceOf } = ahead;
    const todayKey = toLocalISODate(today);
    const phaseStartKey = phaseStart ? toLocalISODate(phaseStart) : chartStart;
    const start = [phaseStartKey, todayKey].sort()[0] ?? todayKey;

    const latest = weighIns.filter(entry => entry.date <= todayKey).sort((a, b) => b.date.localeCompare(a.date));
    const oldestAnchor = toLocalISODate(addDays(today, -ANCHOR_DAYS));
    const ofPhase = latest.filter(entry => entry.date >= start && entry.date >= oldestAnchor);
    const anchors = ofPhase.length >= MIN_ANCHOR_WEIGH_INS ? ofPhase : latest.slice(0, BORROWED_WEIGH_INS);
    if (anchors.length === 0) return [];

    const pace = paceOf(phase, median(anchors.map(entry => entry.weight)));
    if (pace === null) return [];
    // What the plan has changed between a day and today; before the phase it changed nothing.
    const changeUntilToday = (date: ISODate): number => {
        const from = date < start ? start : date;
        return (pace / DAYS_PER_WEEK) * daysBetween(fromLocalISODate(from), today);
    };
    const weightToday = median(anchors.map(entry => entry.weight + changeUntilToday(entry.date)));

    const forecast = forecastWeight({ ...ahead, from: { date: todayKey, weight: weightToday } });
    const todayPoint: ForecastPoint = { date: todayKey, weight: weightToday, phaseEnd: false };
    const line = forecast.length > 0 ? forecast : [todayPoint];
    const lineStart = start < chartStart ? chartStart : start;
    if (lineStart < todayKey) line.unshift({ date: lineStart, weight: weightToday - changeUntilToday(lineStart), phaseEnd: false });
    const whole = [...averageBefore(latest, chartStart, line[0] ?? todayPoint), ...line];
    return whole.length > 1 ? whole : [];
};
