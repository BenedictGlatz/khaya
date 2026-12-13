/**
 * The weight chart's data and drawing arithmetic, free of React and SVG:
 * which weigh-ins a view shows, the latest change, and the paths and axis
 * ticks for a given chart size.
 */
import type { ISODate, WeightHistory } from '@core/storage/types';
import { MONTH_KEYS, daysBetween, fromLocalISODate } from '@core/utils/dates';
import type { MonthKey } from '@core/utils/dates';

/** The chart shows the last month day by day, or the last year month by month. */
export type WeightView = 'month' | 'year';

/** The month view reaches back this many days. */
export const MONTH_VIEW_DAYS = 30;
/** The year view shows at most this many months. */
export const YEAR_VIEW_MONTHS = 12;

// Room the axes need around the plot, in points.
const PADDING = { left: 48, right: 10, top: 10, bottom: 38 } as const;
// Space above and below the highest and lowest weight, in kg.
const WEIGHT_MARGIN_KG = 1;
// Horizontal grid lines, counted as gaps between them.
const Y_TICK_INTERVALS = 5;
// The month view labels at most this many days.
const MAX_DAY_LABELS = 8;
// The year view labels every other month once more than this many are shown.
const MAX_MONTH_LABELS_UNTHINNED = 6;

/** One weigh-in as the chart draws it. */
export interface ChartPoint {
    date: ISODate;
    weight: number;
}

/** An axis label and where it sits. */
export interface AxisTick {
    label: string;
    position: number;
}

/** Everything needed to draw the chart. */
export interface ChartGeometry {
    linePath: string;
    areaPath: string;
    /** Grid lines with their weight labels; `position` is the y coordinate. */
    yTicks: AxisTick[];
    /** Date labels; `position` is the x coordinate. */
    xTicks: AxisTick[];
    padding: typeof PADDING;
}

// Every weigh-in, oldest first.
const sortedEntries = (history: WeightHistory): ChartPoint[] =>
    Object.entries(history)
        .map(([date, record]) => ({ date, weight: record.weight }))
        .sort((a, b) => a.date.localeCompare(b.date));

/**
 * The weigh-ins a view shows.
 * @param history - Every weigh-in, keyed by date
 * @param view - Month or year
 * @param today - The current date
 * @returns For the month view, each weigh-in of the last 30 days; for the
 *   year view, the last weigh-in of each of the last 12 months that have one.
 *   Oldest first.
 */
export const toChartPoints = (history: WeightHistory, view: WeightView, today: Date): ChartPoint[] => {
    const entries = sortedEntries(history);

    if (view === 'month') {
        return entries.filter(entry => daysBetween(fromLocalISODate(entry.date), today) <= MONTH_VIEW_DAYS);
    }

    // Entries are sorted, so a later one in the same month replaces an earlier one.
    const lastOfMonth = new Map<string, ChartPoint>();
    for (const entry of entries) {
        lastOfMonth.set(entry.date.slice(0, 7), entry);
    }
    return [...lastOfMonth.values()].slice(-YEAR_VIEW_MONTHS);
};

/**
 * How much the latest weigh-in differs from the one before.
 * @param history - Every weigh-in, keyed by date
 * @returns The change in kg, to one decimal; 0 with fewer than two weigh-ins
 */
export const latestChange = (history: WeightHistory): number => {
    const entries = sortedEntries(history);
    const latest = entries[entries.length - 1];
    const previous = entries[entries.length - 2];
    if (!latest || !previous) return 0;
    return Math.round((latest.weight - previous.weight) * 10) / 10;
};

/**
 * The most recent weigh-in.
 * @param history - Every weigh-in, keyed by date
 * @returns Its weight in kg, or null when there is none
 */
export const latestWeight = (history: WeightHistory): number | null => {
    const entries = sortedEntries(history);
    return entries[entries.length - 1]?.weight ?? null;
};

/**
 * The month of a date, as the `common:month_*` key names it.
 * @param date - A date as 'YYYY-MM-DD'
 * @returns Its month key
 */
export const monthKeyOf = (date: ISODate): MonthKey => MONTH_KEYS[fromLocalISODate(date).getMonth()] ?? 'jan';

// Which points get an x-axis label.
const labelledIndexes = (count: number, view: WeightView): number[] => {
    const indexes: number[] = [];
    if (view === 'year') {
        for (let index = 0; index < count; index += 1) {
            if (count <= MAX_MONTH_LABELS_UNTHINNED || index % 2 === 0) indexes.push(index);
        }
        return indexes;
    }
    const step = Math.ceil(count / MAX_DAY_LABELS);
    for (let index = 0; index < count; index += step) {
        indexes.push(index);
    }
    return indexes;
};

/**
 * Lays out the chart: the line, the filled area under it, and the axis ticks.
 * @param points - At least two points, oldest first
 * @param view - Month or year, which decides how the x axis is labelled
 * @param size - Chart width and height in points
 * @param size.width - Chart width
 * @param size.height - Chart height
 * @param labelOf - Turns a point into its x-axis label
 * @returns The paths and ticks
 */
export const chartGeometry = (
    points: ChartPoint[],
    view: WeightView,
    size: { width: number; height: number },
    labelOf: (point: ChartPoint) => string,
): ChartGeometry => {
    const weights = points.map(point => point.weight);
    const minWeight = Math.floor(Math.min(...weights) - WEIGHT_MARGIN_KG);
    const maxWeight = Math.ceil(Math.max(...weights) + WEIGHT_MARGIN_KG);
    const weightRange = maxWeight - minWeight || 1;

    const plotWidth = size.width - PADDING.left - PADDING.right;
    const plotHeight = size.height - PADDING.top - PADDING.bottom;
    const baseline = size.height - PADDING.bottom;
    const lastIndex = Math.max(points.length - 1, 1);

    const xOf = (index: number): number => PADDING.left + (index / lastIndex) * plotWidth;
    const yOf = (weight: number): number => PADDING.top + plotHeight - ((weight - minWeight) / weightRange) * plotHeight;

    // The line runs through every point; the area closes it down to the baseline.
    const segments = points.map((point, index) => `${xOf(index)} ${yOf(point.weight)}`);
    const linePath = `M ${segments.join(' L ')}`;
    const areaPath = `M ${xOf(0)} ${baseline} L ${segments.join(' L ')} L ${xOf(points.length - 1)} ${baseline} Z`;

    const yTicks: AxisTick[] = [];
    for (let step = 0; step <= Y_TICK_INTERVALS; step += 1) {
        const weight = minWeight + (weightRange / Y_TICK_INTERVALS) * step;
        yTicks.push({ label: weight.toFixed(1), position: yOf(weight) });
    }

    const xTicks: AxisTick[] = [];
    for (const index of labelledIndexes(points.length, view)) {
        const point = points[index];
        if (point) xTicks.push({ label: labelOf(point), position: xOf(index) });
    }

    return { linePath, areaPath, yTicks, xTicks, padding: PADDING };
};
