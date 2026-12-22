/**
 * The caffeine chart's drawing arithmetic, free of React and SVG (#391): the
 * curve of the last hours, its way down to the bedtime, and the axis labels.
 */
import { caffeineInBody, formatClockTime } from '@core/calculations';
import type { CaffeineIntake, CaffeineSettings } from '@core/calculations';

const MS_PER_HOUR = 60 * 60 * 1000;
/** The chart reaches back this many hours. */
export const CAFFEINE_HOURS_BACK = 8;
/** It reaches at least this many hours ahead, and further when bedtime is later. */
export const CAFFEINE_HOURS_AHEAD = 12;
// Room after the bedtime, so its ring does not sit on the edge.
const HOURS_AFTER_BEDTIME = 2;

/** Room around the plot, in points: the amounts sit on the right, the times below. */
export const CAFFEINE_CHART_PADDING = { left: 10, right: 46, top: 14, bottom: 26 } as const;

// The curve is drawn from this many short straight pieces, which look smooth at its size.
const CURVE_STEPS = 96;
// After an intake it bends much more: a piece every few minutes until the caffeine is absorbed.
const RISE_STEP_MS = 5 * 60 * 1000;
const RISE_STEPS = 18;
// Room above the highest amount, as a factor.
const HEADROOM = 1.1;
// Steps tried in turn; the first with few enough lines or labels wins.
const TIME_STEPS_HOURS = [4, 6, 12, 24] as const;
const MAX_TIME_LABELS = 6;
const AMOUNT_STEPS_MG = [50, 100, 200, 500, 1000, 5000] as const;
const MAX_AMOUNT_LINES = 3;
// A time label closer to the plot's edge would be cut off; an amount closer to the threshold's would cover it.
const TIME_LABEL_HALF_WIDTH = 16;
const MIN_AMOUNT_LABEL_DISTANCE = 14;

/** A place in the chart. */
export interface CurvePoint {
    x: number;
    y: number;
}

/** An axis label and where it sits. */
export interface CurveTick {
    label: string;
    position: number;
}

/** Everything needed to draw the chart. */
export interface CaffeineCurve {
    /** The curve up to now. */
    pastPath: string;
    /** The area under it. */
    pastAreaPath: string;
    /** The curve from now on, if nothing more is taken. */
    forecastPath: string;
    /** The amount in the body now. */
    now: CurvePoint;
    /** Where the caffeine is low enough for bed, or null when it is already. */
    bedtime: CurvePoint | null;
    /** The y coordinate of the amount that is low enough. */
    thresholdY: number;
    /** Grid lines in mg; `position` is the y coordinate. */
    amountTicks: CurveTick[];
    /** Clock times; `position` is the x coordinate. */
    timeTicks: CurveTick[];
    /** The y coordinate of the plot's bottom edge. */
    plotBottom: number;
}

/** What the curve is worked out from. */
export interface CaffeineCurveInput {
    intakes: readonly CaffeineIntake[];
    now: Date;
    bedtime: Date | null;
    settings: Readonly<CaffeineSettings>;
}

const toPath = (points: readonly CurvePoint[]): string =>
    points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');

// The full hours of the local clock that a step hits between two moments: 12:00, 16:00, 20:00, …
const clockTimes = (from: number, to: number, stepHours: number): Date[] => {
    const times: Date[] = [];
    const time = new Date(from);
    time.setHours(0, 0, 0, 0);
    while (time.getTime() <= to) {
        if (time.getTime() >= from) times.push(new Date(time));
        time.setHours(time.getHours() + stepHours);
    }
    return times;
};

/**
 * Works out the caffeine curve for a chart size.
 * @param input - The intakes, the moment, the bedtime and the settings
 * @param size - Width and height of the chart in points
 * @param size.width - Width in points
 * @param size.height - Height in points
 * @returns The paths, marks and labels to draw
 */
export const caffeineCurve = (
    { intakes, now, bedtime, settings }: CaffeineCurveInput,
    { width, height }: { width: number; height: number },
): CaffeineCurve => {
    const nowMs = now.getTime();
    const start = nowMs - CAFFEINE_HOURS_BACK * MS_PER_HOUR;
    const end = Math.max(nowMs + CAFFEINE_HOURS_AHEAD * MS_PER_HOUR, (bedtime?.getTime() ?? 0) + HOURS_AFTER_BEDTIME * MS_PER_HOUR);

    // Evenly spread moments, now itself, and closer ones while an intake is being absorbed.
    const moments = [nowMs];
    for (let step = 0; step <= CURVE_STEPS; step++) moments.push(start + ((end - start) * step) / CURVE_STEPS);
    for (const intake of intakes) {
        const at = Date.parse(intake.at);
        for (let step = 0; step <= RISE_STEPS; step++) {
            const moment = at + step * RISE_STEP_MS;
            if (moment > start && moment < end) moments.push(moment);
        }
    }
    moments.sort((a, b) => a - b);

    const amountAt = (moment: number): number => caffeineInBody(intakes, new Date(moment), settings.halfLifeHours);
    const highest = Math.max(settings.thresholdMg, ...moments.map(amountAt)) * HEADROOM;

    const plotRight = width - CAFFEINE_CHART_PADDING.right;
    const plotBottom = height - CAFFEINE_CHART_PADDING.bottom;
    const toX = (moment: number): number =>
        CAFFEINE_CHART_PADDING.left + ((moment - start) / (end - start)) * (plotRight - CAFFEINE_CHART_PADDING.left);
    const toY = (mg: number): number => plotBottom - (mg / highest) * (plotBottom - CAFFEINE_CHART_PADDING.top);
    const pointAt = (moment: number): CurvePoint => ({ x: toX(moment), y: toY(amountAt(moment)) });

    const pastPath = toPath(moments.filter(moment => moment <= nowMs).map(pointAt));
    const nowPoint = pointAt(nowMs);

    const timeStep = TIME_STEPS_HOURS.find(step => clockTimes(start, end, step).length <= MAX_TIME_LABELS) ?? 24;
    const amountStep = AMOUNT_STEPS_MG.find(step => highest / step <= MAX_AMOUNT_LINES + 1) ?? 5000;
    const thresholdY = toY(settings.thresholdMg);
    const amountTicks: CurveTick[] = [];
    for (let mg = amountStep; mg <= highest; mg += amountStep) {
        const position = toY(mg);
        if (Math.abs(position - thresholdY) >= MIN_AMOUNT_LABEL_DISTANCE) amountTicks.push({ label: String(mg), position });
    }

    return {
        pastPath,
        pastAreaPath: `${pastPath} L${nowPoint.x.toFixed(1)} ${plotBottom} L${CAFFEINE_CHART_PADDING.left} ${plotBottom} Z`,
        forecastPath: toPath(moments.filter(moment => moment >= nowMs).map(pointAt)),
        now: nowPoint,
        bedtime: bedtime ? pointAt(bedtime.getTime()) : null,
        thresholdY,
        amountTicks,
        timeTicks: clockTimes(start, end, timeStep)
            .map(time => ({ label: formatClockTime(time), position: toX(time.getTime()) }))
            .filter(tick => tick.position >= TIME_LABEL_HALF_WIDTH && tick.position <= plotRight),
        plotBottom,
    };
};
