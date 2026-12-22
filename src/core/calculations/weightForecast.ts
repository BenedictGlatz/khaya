/**
 * Where the weight is heading (#333, ADR 0034): from the trend's end through
 * the current phase and the phases planned after it, each at its own pace.
 */
import { calculateTargetCalories, normalizeProfileSettings } from './calculations';
import type { GoalPhase } from './calculations';
import { profileTdee } from './dailyTargets';
import { KCAL_PER_KG, normalizeSmartTracker, rateKgPerWeek } from './smartTracker';
import type { DatedPhase } from './plannedPhases';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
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
    /** Where the forecast starts: the end of the weight trend. */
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
