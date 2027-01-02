/**
 * Lays out the weight chart for a given size, free of React and SVG: the trend curve, the plan, the grid, and the lines
 * between two phases with the phases' names above and the dates below (#611).
 */
import type { ForecastPoint, GoalPhase, PhaseSpan } from '@core/calculations';
import type { ISODate } from '@core/storage/types';
import { daysBetween, fromLocalISODate } from '@core/utils/dates';
import type { ChartPoint } from './weightChartData';
import { smoothWeights, trendCurve } from './weightTrend';

/** Room around the plot, in points. The weights have a margin of their own on the right, which no line enters; the dates stand below, the phases' names above. */
export const CHART_PADDING = { left: 10, right: 42, top: 14, topWithNames: 30, bottom: 26 } as const;

// Space above and below the highest and lowest weight, in kg.
const WEIGHT_MARGIN_KG = 0.35;
// Grid steps tried in turn, in kg; the first that gives at most this many lines wins.
const GRID_STEPS_KG = [0.5, 1, 2, 5, 10, 20, 50] as const;
const MAX_GRID_LINES = 4;
// Up to this many weigh-ins each gets a date label; more get this many, spread out.
const MAX_LABELLED_POINTS = 6;
const SPREAD_LABELS = 5;
// How wide the texts are, measured roughly and a little too wide: SVG cannot tell before it draws.
const DATE_LETTER_WIDTH = 5.4;
const NAME_LETTER_WIDTH = 7;
// Free space around a weigh-in's date, between the dates of two phases, which may stand closer, and beside a phase's name.
const DATE_GAP = 12;
const PHASE_DATE_GAP = 4;
const NAME_GAP = 4;
// A line this close to the edge of the plot is left out: the edge itself says it.
const EDGE_DISTANCE = 3;

/** A date below the plot; `position` is the x coordinate of its middle. */
export interface DateTick {
    label: string;
    position: number;
}

/** Everything needed to draw the chart. */
export interface ChartGeometry {
    /** The trend curve; empty with fewer than two weigh-ins. */
    linePath: string;
    /** The area under the curve, down to the bottom of the plot. */
    areaPath: string;
    /** Grid lines with their weight; `position` is the y coordinate. */
    yTicks: { weight: number; position: number }[];
    xTicks: DateTick[];
    /** Where the curve ends, or the only weigh-in: drawn as a ring. Null without any. */
    end: { x: number; y: number } | null;
    /** The left and right, upper and lower edge of the plot. */
    plot: { left: number; right: number; top: number; bottom: number };
    /** The dashed line of the weight as planned, on into the future; empty without a plan. */
    planPath: string;
    /** The x coordinates of the lines between two phases. */
    phaseLines: number[];
    /** The phases' names with the middle of their part; one without room is left out. */
    phaseNames: { name: string; position: number; isCurrent: boolean }[];
}

/** What {@link chartGeometry} works from. */
export interface ChartInput {
    /** The weigh-ins, oldest first, on different days. */
    points: readonly ChartPoint[];
    size: { width: number; height: number };
    /** The label of a weigh-in's date; left out, only the plan and the phases have dates. */
    labelOf?: (date: ISODate) => string;
    /** The label of the day a phase ends or begins. */
    phaseLabelOf: (date: ISODate) => string;
    /** The weight as planned (#333, #398); left out for none. */
    plan?: readonly ForecastPoint[];
    /** The current phase and the planned ones. */
    spans?: readonly PhaseSpan[];
    /** A phase's name, from the longest spelling to the shortest. */
    namesOf?: (phase: GoalPhase) => readonly string[];
}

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

// The dates with room, given the most important first. One at an edge moves inwards, so it is not cut off.
const placeDates = (wanted: readonly (DateTick & { gap: number })[], width: number): DateTick[] => {
    const placed: (DateTick & { half: number })[] = [];
    for (const { label, position, gap } of wanted) {
        const half = (label.length * DATE_LETTER_WIDTH) / 2;
        const middle = Math.min(width - half, Math.max(half, position));
        const hasRoom = placed.every(other => Math.abs(other.position - middle) >= other.half + half + gap);
        if (hasRoom) placed.push({ label, position: middle, half });
    }
    return placed.map(({ label, position }) => ({ label, position })).sort((a, b) => a.position - b.position);
};

const pathThrough = (points: readonly { x: number; y: number }[]): string =>
    points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');

/**
 * Lays out the chart. Everything sits by its date, so a gap of three days is three times as wide as one of a day.
 * @param input - The weigh-ins, the plan, the phases and the size; at least one weigh-in or a plan
 * @returns The paths, the ticks and the lines between the phases
 */
export const chartGeometry = ({ points, size, labelOf, phaseLabelOf, plan = [], spans = [], namesOf }: ChartInput): ChartGeometry => {
    const firstKey = [points[0]?.date, plan[0]?.date].filter(date => date !== undefined).sort()[0] ?? '';
    const lastKey = [points[points.length - 1]?.date, plan[plan.length - 1]?.date].filter(date => date !== undefined).sort().reverse()[0] ?? '';
    const firstDate = fromLocalISODate(firstKey);
    const dayOf = (date: ISODate): number => daysBetween(firstDate, fromLocalISODate(date));
    const lastDay = dayOf(lastKey) || 1;

    const left = CHART_PADDING.left;
    const right = size.width - CHART_PADDING.right;
    const xOf = (day: number): number => left + (day / lastDay) * (right - left);

    // A line stands on the last day of a phase, where the plan bends; the current phase also has one where it began.
    const isInside = (x: number): boolean => x > left + EDGE_DISTANCE && x < right - EDGE_DISTANCE;
    const phaseDays = [spans[0]?.start, ...spans.map(span => span.end)].filter((date): date is ISODate => typeof date === 'string');
    const lines = phaseDays.map(date => ({ date, x: xOf(dayOf(date)) })).filter(line => isInside(line.x));

    const phaseNames: ChartGeometry['phaseNames'] = [];
    if (lines.length > 0 && namesOf) {
        spans.forEach((span, index) => {
            const startDate = index === 0 ? span.start : spans[index - 1]?.end;
            // A name at the left may use the room before the plot, too.
            const from = startDate ? Math.max(0, xOf(dayOf(startDate))) : 0;
            const to = span.end ? Math.min(right, xOf(dayOf(span.end))) : right;
            const name = namesOf(span.phase).find(spelling => spelling.length * NAME_LETTER_WIDTH + 2 * NAME_GAP <= to - from);
            if (name !== undefined) phaseNames.push({ name, position: (from + to) / 2, isCurrent: index === 0 });
        });
    }

    const top = lines.length > 0 ? CHART_PADDING.topWithNames : CHART_PADDING.top;
    const bottom = size.height - CHART_PADDING.bottom;
    const weights = points.map(point => point.weight);
    const allWeights = [...weights, ...plan.map(point => point.weight)];
    const minWeight = Math.min(...allWeights) - WEIGHT_MARGIN_KG;
    const maxWeight = Math.max(...allWeights) + WEIGHT_MARGIN_KG;
    const yOf = (weight: number): number => top + ((maxWeight - weight) / (maxWeight - minWeight)) * (bottom - top);

    const trendPoints = points.map(point => ({ x: dayOf(point.date), y: point.weight }));
    const curve = (trendPoints.length > 1 ? trendCurve(smoothWeights(trendPoints), Math.min(...weights), Math.max(...weights)) : trendPoints)
        .map(point => ({ x: xOf(point.x), y: yOf(point.y) }));
    const [curveStart, curveEnd] = [curve[0], curve[curve.length - 1]];
    const linePath = curve.length > 1 ? pathThrough(curve) : '';
    const areaPath = linePath && curveStart && curveEnd
        ? `${linePath} L ${curveEnd.x.toFixed(1)} ${bottom} L ${curveStart.x.toFixed(1)} ${bottom} Z`
        : '';

    // The ends of the phases count most, the next one first, then the end of the plan, where the current phase began, and the
    // weigh-ins from the latest back.
    const lineDate = (line: { date: ISODate; x: number }) => ({ label: phaseLabelOf(line.date), position: line.x, gap: PHASE_DATE_GAP });
    const isBeginning = (line: { date: ISODate }): boolean => line.date === spans[0]?.start;
    const wantedDates = lines.filter(line => !isBeginning(line)).map(lineDate);
    const planEnd = plan[plan.length - 1];
    if (planEnd) wantedDates.push({ label: planEnd.phaseEnd || !labelOf ? phaseLabelOf(planEnd.date) : labelOf(planEnd.date), position: xOf(dayOf(planEnd.date)), gap: PHASE_DATE_GAP });
    wantedDates.push(...lines.filter(isBeginning).map(lineDate));
    for (const index of labelOf ? labelledIndexes(points.length).reverse() : []) {
        const point = points[index];
        if (point && labelOf) wantedDates.push({ label: labelOf(point.date), position: xOf(dayOf(point.date)), gap: DATE_GAP });
    }

    return {
        linePath, areaPath, phaseNames,
        yTicks: gridWeights(minWeight, maxWeight).map(weight => ({ weight, position: yOf(weight) })),
        xTicks: placeDates(wantedDates, size.width),
        end: curveEnd ?? null,
        plot: { left, right, top, bottom },
        planPath: pathThrough(plan.map(point => ({ x: xOf(dayOf(point.date)), y: yOf(point.weight) }))),
        phaseLines: lines.map(line => line.x),
    };
};
