/**
 * The weight trend the chart on Start draws (#243): not a line through every
 * weigh-in, which zigzags with the daily ups and downs, but a soft curve of
 * where the weight is heading. Free of React and SVG.
 */

/** A point of the trend: x in days from the first weigh-in, y in kg. */
export interface TrendPoint {
    x: number;
    y: number;
}

// Up to this many weigh-ins are drawn as they are; more are smoothed first.
const MAX_POINTS_UNSMOOTHED = 5;
// Up to this many weigh-ins the smoothing reaches wider (a sixth of the range), beyond it narrower (a ninth).
const FEW_POINTS = 12;
const WIDE_SPAN_DIVISOR = 6;
const NARROW_SPAN_DIVISOR = 9;
// How far the curve may swing past the highest or lowest weigh-in, as a share of their range (at least half a kilo).
const OVERSHOOT_SHARE = 0.12;
const MIN_RANGE_KG = 0.5;
// Curve points drawn between two weigh-ins.
const STEPS_PER_SEGMENT = 16;

/**
 * Smooths many weigh-ins into a trend: each becomes the average of its
 * neighbours, the nearer ones weighing more (a Gaussian over the days). A few
 * weigh-ins are kept as they are.
 * @param points - Weigh-ins, oldest first, x in days
 * @returns The same days with the smoothed weights
 */
export const smoothWeights = (points: readonly TrendPoint[]): TrendPoint[] => {
    const first = points[0];
    const last = points[points.length - 1];
    if (!first || !last || points.length <= MAX_POINTS_UNSMOOTHED) return points.map(point => ({ ...point }));

    const divisor = points.length <= FEW_POINTS ? WIDE_SPAN_DIVISOR : NARROW_SPAN_DIVISOR;
    const bandwidth = Math.max(1, (last.x - first.x) / divisor);
    return points.map(point => {
        let weightedSum = 0;
        let totalWeight = 0;
        for (const other of points) {
            const distance = (other.x - point.x) / bandwidth;
            const weight = Math.exp(-0.5 * distance * distance);
            weightedSum += weight * other.y;
            totalWeight += weight;
        }
        return { x: point.x, y: weightedSum / totalWeight };
    });
};

/**
 * A curve through the points without corners: at each point it runs in the
 * direction from its left to its right neighbour, so it bends softly (a cubic
 * Hermite spline with Catmull-Rom tangents). Where it would swing above the
 * highest or below the lowest weigh-in it is eased back, so it never runs past
 * the data by more than a hair.
 * @param points - At least two points, oldest first, x strictly rising
 * @param low - The lowest weigh-in, in kg
 * @param high - The highest weigh-in, in kg
 * @returns The curve as many points, from the first to the last
 */
export const trendCurve = (points: readonly TrendPoint[], low: number, high: number): TrendPoint[] => {
    const count = points.length;
    const slopeBetween = (from: number, to: number): number => {
        const a = points[from];
        const b = points[to];
        return a && b && b.x !== a.x ? (b.y - a.y) / (b.x - a.x) : 0;
    };
    const tangents = points.map((_, index) => {
        if (index === 0) return slopeBetween(0, 1);
        if (index === count - 1) return slopeBetween(count - 2, count - 1);
        return slopeBetween(index - 1, index + 1);
    });

    const margin = OVERSHOOT_SHARE * Math.max(high - low, MIN_RANGE_KG);
    const ease = (y: number): number => {
        if (y > high) return high + margin * Math.tanh((y - high) / margin);
        if (y < low) return low - margin * Math.tanh((low - y) / margin);
        return y;
    };

    const curve: TrendPoint[] = [];
    for (let index = 0; index < count - 1; index += 1) {
        const start = points[index];
        const end = points[index + 1];
        const startTangent = tangents[index];
        const endTangent = tangents[index + 1];
        if (!start || !end || startTangent === undefined || endTangent === undefined) continue;
        const span = end.x - start.x;
        // The first segment starts at its first point; the others skip it, as the segment before ended there.
        for (let step = index === 0 ? 0 : 1; step <= STEPS_PER_SEGMENT; step += 1) {
            const s = step / STEPS_PER_SEGMENT;
            const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
            const h10 = s ** 3 - 2 * s ** 2 + s;
            const h01 = -2 * s ** 3 + 3 * s ** 2;
            const h11 = s ** 3 - s ** 2;
            const y = h00 * start.y + h10 * span * startTangent + h01 * end.y + h11 * span * endTangent;
            curve.push({ x: start.x + s * span, y: ease(y) });
        }
    }
    return curve;
};
