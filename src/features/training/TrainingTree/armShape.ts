// The arm that holds on to the trunk. It is drawn anew for every moment of its way out, always in its full width at
// each place and with a round hand of exactly the width there, so that nothing swells or jumps at the end.

interface ArmPoint {
    x: number;
    y: number;
    radius: number;
}

// From the shoulder behind the trunk's edge down and round to the hand; 0 0 is the edge at the height of its row.
const ARM: readonly ArmPoint[] = [
    { x: 9, y: 4, radius: 7.5 },
    { x: 6.5, y: 12.5, radius: 6.8 },
    { x: -1, y: 17.5, radius: 5.8 },
    { x: -6, y: 18.3, radius: 5.5 },
    { x: -9.5, y: 18, radius: 5.5 },
];
const STEPS = 12;
// On the first bit of its way only the hand shows, coming out of the head.
const HAND_ONLY = 0.16;
const HAND_FROM = { x: 4, y: -7 };
const LEAST_RADIUS = 0.01;

// A smooth line through the points (Catmull-Rom).
const smooth = (points: readonly ArmPoint[]): ArmPoint[] => {
    const at = (index: number): ArmPoint => points[Math.min(points.length - 1, Math.max(0, index))] ?? { x: 0, y: 0, radius: 0 };
    const line: ArmPoint[] = [];
    for (let index = 0; index < points.length - 1; index++) {
        const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
        const curve = (key: keyof ArmPoint, way: number): number => 0.5 * (
            2 * from[key] + (to[key] - before[key]) * way
            + (2 * before[key] - 5 * from[key] + 4 * to[key] - after[key]) * way ** 2
            + (3 * from[key] - before[key] - 3 * to[key] + after[key]) * way ** 3
        );
        for (let step = 0; step < STEPS; step++) line.push({ x: curve('x', step / STEPS), y: curve('y', step / STEPS), radius: curve('radius', step / STEPS) });
    }
    return [...line, at(points.length - 1)];
};

const LINE = smooth(ARM);
const distance = (one: ArmPoint, other: ArmPoint): number => Math.hypot(one.x - other.x, one.y - other.y);
const LENGTH = LINE.slice(1).reduce((sum, point, index) => sum + distance(point, LINE[index] ?? point), 0);

// The line up to a length, its last point exactly there.
const lineUpTo = (length: number): ArmPoint[] => {
    const points: ArmPoint[] = [];
    let left = length;
    for (const [index, point] of LINE.entries()) {
        const before = LINE[index - 1];
        if (!before) {
            points.push(point);
            continue;
        }
        const step = distance(before, point);
        if (step >= left) {
            const way = step === 0 ? 0 : left / step;
            points.push({ x: before.x + (point.x - before.x) * way, y: before.y + (point.y - before.y) * way, radius: before.radius + (point.radius - before.radius) * way });
            return points;
        }
        points.push(point);
        left -= step;
    }
    return points;
};

const spot = (x: number, y: number): string => `${x.toFixed(2)} ${y.toFixed(2)}`;
// Drawn the same way round as the outline, so that the two add up instead of cutting holes into each other.
const circle = ({ x, y, radius }: ArmPoint): string => {
    const size = radius.toFixed(2);
    return `M${spot(x - radius, y)}A${size} ${size} 0 1 0 ${spot(x + radius, y)}A${size} ${size} 0 1 0 ${spot(x - radius, y)}Z`;
};

/**
 * The outline of the arm on its way out.
 * @param reach - 0 hidden to 1 holding on
 * @returns An SVG path, empty while it is hidden; 0 0 is the edge of the trunk at the height of the row
 */
export const armPath = (reach: number): string => {
    if (reach <= 0) return '';
    const hand = lineUpTo(Math.max(0, (reach - HAND_ONLY) / (1 - HAND_ONLY)) * LENGTH);
    const tip = hand[hand.length - 1];
    if (!tip) return '';
    if (reach < HAND_ONLY) {
        const start = reach / HAND_ONLY;
        const out = start * (2 - start);
        return circle({ x: tip.x + HAND_FROM.x * (1 - out), y: tip.y + HAND_FROM.y * (1 - out), radius: LEAST_RADIUS + (tip.radius - LEAST_RADIUS) * out });
    }
    const left: string[] = [];
    const right: string[] = [];
    hand.forEach((point, index) => {
        const to = hand[index + 1] ?? point;
        const from = hand[index - 1] ?? point;
        const length = distance(from, to) || 1;
        // Square to the line, half the width to either side.
        const across = { x: (-(to.y - from.y) / length) * point.radius, y: ((to.x - from.x) / length) * point.radius };
        left.push(spot(point.x + across.x, point.y + across.y));
        right.unshift(spot(point.x - across.x, point.y - across.y));
    });
    const [shoulder] = LINE;
    return `${shoulder ? circle(shoulder) : ''}${circle(tip)}${hand.length > 1 ? `M${[...left, ...right].join('L')}Z` : ''}`;
};
