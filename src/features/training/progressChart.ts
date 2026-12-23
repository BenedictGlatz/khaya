import type { ProgressMetric, ProgressPoint } from '@core/training';
import { daysBetween, fromLocalISODate } from '@core/utils/dates';

/** Room around the plot: for the ring of the last workout, the values on the right, the dates below. */
export const PROGRESS_PADDING = { top: 14, right: 44, bottom: 26, left: 10 } as const;

/** An exercise's curve, ready to draw. */
export interface ProgressCurve {
    /** One dot for each workout, the oldest first. */
    dots: { x: number; y: number }[];
    /** The line through them, as an SVG path. */
    path: string;
    /** The lowest and the highest value, or the one there is. */
    ticks: { value: number; y: number }[];
}

/**
 * Lays an exercise's workouts out by their dates.
 * @param points - Two workouts or more, the oldest first
 * @param metric - What to draw
 * @param size - The chart's size in points
 * @param size.width - Its width
 * @param size.height - Its height
 * @returns The curve
 */
export const progressCurve = (points: readonly ProgressPoint[], metric: ProgressMetric, size: { width: number; height: number }): ProgressCurve => {
    const { top, right, bottom, left } = PROGRESS_PADDING;
    const plotWidth = size.width - left - right;
    const plotHeight = size.height - top - bottom;
    const values = points.map(point => point[metric]);
    const lowest = Math.min(...values);
    const highest = Math.max(...values);
    // A value that never changed runs through the middle.
    const yOf = (value: number): number =>
        top + plotHeight * (highest === lowest ? 0.5 : (highest - value) / (highest - lowest));

    const first = fromLocalISODate(points[0]?.date ?? '');
    const dayOf = (point: ProgressPoint): number => daysBetween(first, fromLocalISODate(point.date));
    const lastPoint = points[points.length - 1];
    const days = lastPoint ? dayOf(lastPoint) : 0;
    // Workouts of one single day stand side by side.
    const shareOf = (point: ProgressPoint, index: number): number => (days > 0 ? dayOf(point) / days : index / Math.max(1, points.length - 1));

    const dots = points.map((point, index) => ({ x: left + plotWidth * shareOf(point, index), y: yOf(point[metric]) }));
    return {
        dots,
        path: dots.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' '),
        ticks: [...new Set([highest, lowest])].map(value => ({ value, y: yOf(value) })),
    };
};
