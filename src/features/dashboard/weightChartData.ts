/**
 * The weight chart's data and drawing arithmetic, free of React and SVG:
 * which weigh-ins a view shows, the latest change, and the trend curve and
 * axis ticks for a given chart size.
 */
import type { ISODate, WeightHistory } from '@core/storage/types';
import { MONTH_KEYS, daysBetween, fromLocalISODate } from '@core/utils/dates';
import type { MonthKey } from '@core/utils/dates';
import { smoothWeights, trendCurve } from './weightTrend';
import type { TrendPoint } from './weightTrend';
import type { ForecastPoint } from '@core/calculations';

/** The chart shows the last month day by day, or the last year month by month. */
export type WeightView = 'month' | 'year';

/** The month view reaches back this many days. */
export const MONTH_VIEW_DAYS = 30;
/** The year view shows at most this many months. */
export const YEAR_VIEW_MONTHS = 12;

/** Room around the plot, in points: the weight labels sit on the right, the dates below. */
export const CHART_PADDING = { left: 10, right: 34, top: 14, bottom: 26 } as const;
// Space above and below the highest and lowest weight, in kg.
const WEIGHT_MARGIN_KG = 0.35;
// Grid steps tried in turn, in kg; the first that gives at most this many lines wins.
const GRID_STEPS_KG = [0.5, 1, 2, 5, 10] as const;
const MAX_GRID_LINES = 4;
// Up to this many weigh-ins each gets a date label; more get this many, spread out.
const MAX_LABELLED_POINTS = 6;
const SPREAD_LABELS = 5;
// With a forecast the weigh-ins share the width, so date labels closer than this are left out, in points.
const MIN_LABEL_DISTANCE = 42;

/** How far ahead each view shows the forecast at most, in days (#333). */
export const FORECAST_DAYS: Readonly<Record<WeightView, number>> = { month: 14, year: 365 };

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
    /** The trend curve. */
    linePath: string;
    /** The area under the curve, down to the bottom of the plot. */
    areaPath: string;
    /** Grid lines with their weight labels; `position` is the y coordinate. */
    yTicks: AxisTick[];
    /** Date labels; `position` is the x coordinate. */
    xTicks: AxisTick[];
    /** Where the curve ends: today's weigh-in, drawn as a ring. */
    end: { x: number; y: number };
    /** The y coordinate of the plot's bottom edge. */
    plotBottom: number;
    /** The dashed line from the curve's end into the future; empty without a forecast. */
    forecastPath: string;
    /** Where a phase ends on that line. */
    phaseEnds: { x: number; y: number }[];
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

// The weigh-ins with x in days from the first.
const toTrendPoints = (points: readonly ChartPoint[]): TrendPoint[] => {
    const firstDate = fromLocalISODate(points[0]?.date ?? '');
    return points.map(point => ({ x: daysBetween(firstDate, fromLocalISODate(point.date)), y: point.weight }));
};

/**
 * Where the trend curve ends: the day of the last weigh-in and the smoothed weight there.
 * @param points - The weigh-ins a view shows, oldest first
 * @returns The end, or null with fewer than two weigh-ins, which draw no curve
 */
export const trendEnd = (points: readonly ChartPoint[]): ChartPoint | null => {
    const last = points[points.length - 1];
    if (!last || points.length < 2) return null;
    return { date: last.date, weight: smoothWeights(toTrendPoints(points)).pop()?.y ?? last.weight };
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

// Which points get a date label: each of a few, otherwise five spread from the first to the last.
const labelledIndexes = (count: number): number[] => {
    if (count <= MAX_LABELLED_POINTS) return Array.from({ length: count }, (_, index) => index);
    const indexes = new Set<number>();
    for (let slot = 0; slot < SPREAD_LABELS; slot += 1) {
        indexes.add(Math.round((slot / (SPREAD_LABELS - 1)) * (count - 1)));
    }
    return [...indexes];
};

// The grid lines between two weights: whole steps of the first size that gives few enough lines.
const gridWeights = (from: number, to: number): number[] => {
    for (const step of GRID_STEPS_KG) {
        const weights: number[] = [];
        for (let weight = Math.ceil(from / step) * step; weight <= to; weight += step) {
            weights.push(Math.round(weight * 10) / 10);
        }
        if (weights.length <= MAX_GRID_LINES) return weights;
    }
    return [];
};

/**
 * Lays out the chart: the trend curve, the area under it, the grid and the
 * date labels. The weigh-ins sit by their dates, so a gap of three days is
 * three times as wide as one of a day.
 * @param points - At least two points on different days, oldest first
 * @param size - Chart width and height in points
 * @param size.width - Chart width
 * @param size.height - Chart height
 * @param labelOf - Turns a point into its date label
 * @param forecast - The weight to expect, starting where the curve ends (#333); left out for none
 * @returns The paths, ticks and the end of the curve
 */
export const chartGeometry = (
    points: ChartPoint[],
    size: { width: number; height: number },
    labelOf: (point: ChartPoint) => string,
    forecast: readonly ForecastPoint[] = [],
): ChartGeometry => {
    const firstDate = fromLocalISODate(points[0]?.date ?? '');
    const trendPoints = toTrendPoints(points);
    const forecastPoints = forecast.map(point => ({ x: daysBetween(firstDate, fromLocalISODate(point.date)), y: point.weight, phaseEnd: point.phaseEnd }));
    const weights = points.map(point => point.weight);
    const low = Math.min(...weights);
    const high = Math.max(...weights);
    const forecastWeights = forecastPoints.map(point => point.y);
    const minWeight = Math.min(low, ...forecastWeights) - WEIGHT_MARGIN_KG;
    const maxWeight = Math.max(high, ...forecastWeights) + WEIGHT_MARGIN_KG;
    const lastX = (forecastPoints[forecastPoints.length - 1] ?? trendPoints[trendPoints.length - 1])?.x || 1;

    const plotRight = size.width - CHART_PADDING.right;
    const plotBottom = size.height - CHART_PADDING.bottom;
    const xOf = (days: number): number => CHART_PADDING.left + (days / lastX) * (plotRight - CHART_PADDING.left);
    const yOf = (weight: number): number => CHART_PADDING.top + ((maxWeight - weight) / (maxWeight - minWeight)) * (plotBottom - CHART_PADDING.top);
    const round = (value: number): string => value.toFixed(1);

    const curve = trendCurve(smoothWeights(trendPoints), low, high);
    const linePath = curve.map((point, index) => `${index === 0 ? 'M' : 'L'} ${round(xOf(point.x))} ${round(yOf(point.y))}`).join(' ');
    const firstCurvePoint = curve[0];
    const lastCurvePoint = curve[curve.length - 1];
    const areaPath = firstCurvePoint && lastCurvePoint
        ? `${linePath} L ${round(xOf(lastCurvePoint.x))} ${plotBottom} L ${round(xOf(firstCurvePoint.x))} ${plotBottom} Z`
        : '';

    const yTicks = gridWeights(minWeight, maxWeight).map(weight => ({
        label: Number.isInteger(weight) ? String(weight) : weight.toFixed(1),
        position: yOf(weight),
    }));

    const xTicks: AxisTick[] = [];
    for (const index of labelledIndexes(points.length)) {
        const point = points[index];
        const trendPoint = trendPoints[index];
        if (point && trendPoint) xTicks.push({ label: labelOf(point), position: xOf(trendPoint.x) });
    }
    const forecastEnd = forecast[forecast.length - 1];
    if (forecastEnd) {
        // From the forecast's end backwards, only labels with room before the one kept last.
        const all = [...xTicks, { label: labelOf(forecastEnd), position: xOf(lastX) }];
        xTicks.length = 0;
        for (const tick of all.reverse()) {
            const next = xTicks[0];
            if (!next || next.position - tick.position >= MIN_LABEL_DISTANCE) xTicks.unshift(tick);
        }
    }

    const end = lastCurvePoint ? { x: xOf(lastCurvePoint.x), y: yOf(lastCurvePoint.y) } : { x: plotRight, y: plotBottom };
    const forecastPath = forecastPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${round(xOf(point.x))} ${round(yOf(point.y))}`).join(' ');
    const phaseEnds = forecastPoints.filter(point => point.phaseEnd).map(point => ({ x: xOf(point.x), y: yOf(point.y) }));
    return { linePath, areaPath, yTicks, xTicks, end, plotBottom, forecastPath, phaseEnds };
};
