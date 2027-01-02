/**
 * Which weigh-ins the weight chart shows in each view, and what the card says about the plan, free of
 * React and SVG. `weightChartGeometry.ts` lays them out.
 */
import type { ISODate, WeightHistory } from '@core/storage/types';
import { MONTH_KEYS, daysBetween, fromLocalISODate } from '@core/utils/dates';
import type { MonthKey } from '@core/utils/dates';
import { OPEN_FORECAST_DAYS } from '@core/calculations';
import type { ForecastPoint, GoalPhase, PhaseSpan } from '@core/calculations';

/** The chart shows the last month day by day, the last year month by month, or the phases from a little before today to the last one's end. */
export type WeightView = 'month' | 'year' | 'phases';

/** The month view reaches back this many days. */
export const MONTH_VIEW_DAYS = 30;
/** A chart needs a line, and a line needs two points. */
export const MIN_CHART_POINTS = 2;
/** The year view shows at most this many months. */
export const YEAR_VIEW_MONTHS = 12;

/** How far ahead the month and the year show the plan at most, in days (#333). */
export const FORECAST_DAYS: Readonly<Record<Exclude<WeightView, 'phases'>, number>> = { month: 14, year: 365 };

/**
 * A day without its year, as the card and the chart name one.
 * @param date - A date as 'YYYY-MM-DD'
 * @returns For example '20.01.'
 */
export const shortDate = (date: ISODate): string => `${date.slice(8, 10)}.${date.slice(5, 7)}.`;

// How far back the phases reach: a small part of what lies ahead, so that the curve is seen but the plan has the room.
const PHASES_BACK_SHARE = 0.15;
const PHASES_BACK_DAYS = { min: 14, max: 60 } as const;

/** One weigh-in as the chart draws it. */
export interface ChartPoint {
    date: ISODate;
    weight: number;
}

/**
 * Every weigh-in, oldest first.
 * @param history - Every weigh-in, keyed by date
 * @returns The weigh-ins with their dates
 */
export const sortedEntries = (history: WeightHistory): ChartPoint[] =>
    Object.entries(history)
        .map(([date, record]) => ({ date, weight: record.weight }))
        .sort((a, b) => a.date.localeCompare(b.date));

/**
 * How far ahead the phases reach.
 * @param spans - The current phase and the planned ones
 * @param today - The current date
 * @returns The days from today to the last day of the last phase; twelve weeks for one that goes on openly
 */
export const phasesDaysAhead = (spans: readonly PhaseSpan[], today: Date): number => {
    const end = spans[spans.length - 1]?.end;
    return end ? Math.max(0, daysBetween(today, fromLocalISODate(end))) : OPEN_FORECAST_DAYS;
};

/**
 * The weigh-ins a view shows.
 * @param history - Every weigh-in, keyed by date
 * @param view - Month, year or phases
 * @param today - The current date
 * @param daysAhead - How far the phases reach, from {@link phasesDaysAhead}; only that view needs it
 * @returns For the month view, each weigh-in of the last 30 days; for the
 *   year view, the last weigh-in of each of the last 12 months that have one;
 *   for the phases, those of a little before today. Oldest first.
 */
export const toChartPoints = (history: WeightHistory, view: WeightView, today: Date, daysAhead = 0): ChartPoint[] => {
    const entries = sortedEntries(history);

    if (view !== 'year') {
        const phasesBack = Math.min(PHASES_BACK_DAYS.max, Math.max(PHASES_BACK_DAYS.min, Math.round(daysAhead * PHASES_BACK_SHARE)));
        const daysBack = view === 'month' ? MONTH_VIEW_DAYS : phasesBack;
        return entries.filter(entry => daysBetween(fromLocalISODate(entry.date), today) <= daysBack);
    }

    // Entries are sorted, so a later one in the same month replaces an earlier one.
    const lastOfMonth = new Map<string, ChartPoint>();
    for (const entry of entries) {
        lastOfMonth.set(entry.date.slice(0, 7), entry);
    }
    return [...lastOfMonth.values()].slice(-YEAR_VIEW_MONTHS);
};

/**
 * The most recent weigh-in with its day, for "Last 95.6 kg on 18.12." in the weight dialog.
 * @param history - Every weigh-in, keyed by date
 * @returns Its date and weight in kg, or null when there is none
 */
export const latestEntry = (history: WeightHistory): { date: ISODate; weight: number } | null => {
    const entries = sortedEntries(history);
    const latest = entries[entries.length - 1];
    return latest ? { date: latest.date, weight: latest.weight } : null;
};

/**
 * The most recent weigh-in.
 * @param history - Every weigh-in, keyed by date
 * @returns Its weight in kg, or null when there is none
 */
export const latestWeight = (history: WeightHistory): number | null => latestEntry(history)?.weight ?? null;

/**
 * The month of a date, as the `common:month_*` key names it.
 * @param date - A date as 'YYYY-MM-DD'
 * @returns Its month key
 */
export const monthKeyOf = (date: ISODate): MonthKey => MONTH_KEYS[fromLocalISODate(date).getMonth()] ?? 'jan';

/** What the card says about the plan: the weight after a phase that changes it, or on a day. */
export type PlanOutcome =
    | { kind: 'afterPhase'; phase: Exclude<GoalPhase, 'maintenance'>; weight: number }
    | { kind: 'onDay'; date: ISODate; weight: number };

/**
 * The one sentence about the plan. Looking at the phases, it is the weight after the next cut or bulk, the running one
 * included; otherwise, and without one, the weight at the end of the line.
 * @param plan - The weight as planned
 * @param spans - The phases to look at; none for the month and the year
 * @returns What to say, or null without a plan
 */
export const planOutcome = (plan: readonly ForecastPoint[], spans: readonly PhaseSpan[]): PlanOutcome | null => {
    for (const { phase, end } of spans) {
        const last = phase === 'maintenance' ? undefined : plan.find(point => point.phaseEnd && point.date === end);
        if (phase !== 'maintenance' && last) return { kind: 'afterPhase', phase, weight: last.weight };
    }
    const end = plan[plan.length - 1];
    return end ? { kind: 'onDay', date: end.date, weight: end.weight } : null;
};
