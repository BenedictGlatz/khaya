// The six shapes the tip of the tongue can have on the glass, each about 150 points across with its
// middle at 0 0. The outer shape is the tip itself, the inner ones touch the glass. No React.
import type { ScreenPoint } from './stage';

/** What the tip looks like on the glass. */
export type TongueTip = 'heart' | 'splat' | 'flower' | 'paw' | 'snail' | 'face';

/** One part of the tip. */
export interface TipPart {
    points: readonly ScreenPoint[];
    /** The tip itself, darker below it, where it touches the glass, or a line drawn on it. */
    tone: 'pad' | 'under' | 'contact' | 'ink';
    /** Not 0 for a line of this width instead of an area. */
    lineWidth: number;
}

/** Every tip there is. */
export const TONGUE_TIPS: readonly TongueTip[] = ['heart', 'splat', 'flower', 'paw', 'snail', 'face'];

/** How far each is turned, in degrees: to the right, so it does not look stiff. */
export const TIP_TILT: Record<TongueTip, number> = { heart: 13, splat: 9, flower: 15, paw: 12, snail: 12, face: 11 };

const CENTRE: ScreenPoint = { x: 0, y: 0 };
const STEPS = 90;

const round = (distanceAt: (angle: number) => number, centre: ScreenPoint = CENTRE): ScreenPoint[] =>
    Array.from({ length: STEPS }, (_, index) => {
        const angle = (2 * Math.PI * index) / STEPS;
        return { x: centre.x + Math.cos(angle) * distanceAt(angle), y: centre.y + Math.sin(angle) * distanceAt(angle) };
    });
const area = (tone: TipPart['tone'], points: readonly ScreenPoint[]): TipPart => ({ tone, points, lineWidth: 0 });

// A slim heart: one side as two Bézier curves from its point up to the notch, the other mirrored.
const HEART_SIDE = [[0, 50], [-74, 4], [-66, -50], [-31, -50], [-11, -50], [0, -36], [0, -26]] as const;
const bezier = (from: number): ScreenPoint[] => Array.from({ length: 24 }, (_, index) => {
    const share = index / 24;
    const weights = [(1 - share) ** 3, 3 * share * (1 - share) ** 2, 3 * share * share * (1 - share), share ** 3];
    const sum = (axis: 0 | 1): number => weights.reduce((total, weight, corner) => total + weight * (HEART_SIDE[from + corner]?.[axis] ?? 0), 0);
    return { x: sum(0), y: sum(1) };
});
const HEART_LEFT = [...bezier(0), ...bezier(3)];
const HEART: ScreenPoint[] = [...HEART_LEFT, ...HEART_LEFT.map(({ x, y }) => ({ x: -x, y }))];
// A heart grown evenly on all sides, which rounds its point off.
const grown = (points: readonly ScreenPoint[], by: number): ScreenPoint[] => {
    const reach = (angle: number): number => Math.max(...points.map(({ x, y }) => {
        const along = x * Math.cos(angle) + y * Math.sin(angle);
        const across = Math.abs(y * Math.cos(angle) - x * Math.sin(angle));
        return across < by ? along + Math.sqrt(by * by - across * across) : -Infinity;
    }));
    return round(reach);
};

const splatEdge = (radius: number, depth: number) => (angle: number): number =>
    radius * (1 + depth * Math.cos(7 * angle + 0.4) + 0.02 * Math.cos(2 * angle + 1) + 0.02 * Math.sin(3 * angle));

// Five petals: seen from the middle, the far edge of the circle that lies in a direction.
const petalEdge = (petal: number, distance: number, least: number) => (angle: number): number => {
    const step = (2 * Math.PI) / 5;
    const from = angle + Math.PI / 2;
    const off = from - Math.round(from / step) * step;
    const across = distance * Math.sin(off);
    return Math.max(least, Math.abs(across) < petal ? distance * Math.cos(off) + Math.sqrt(petal * petal - across * across) : 0);
};

const TOES = [{ x: -52, y: -26, turn: -24 }, { x: -19, y: -52, turn: -7 }, { x: 19, y: -52, turn: 7 }, { x: 52, y: -26, turn: 24 }] as const;
const toe = (grow: number, { x, y, turn }: (typeof TOES)[number]): ScreenPoint[] => {
    const lean = (turn * Math.PI) / 180;
    return round(() => 1).map((point) => {
        const across = point.x * (18 + grow);
        const up = point.y * (22 + grow);
        return { x: x + across * Math.cos(lean) - up * Math.sin(lean), y: y + across * Math.sin(lean) + up * Math.cos(lean) };
    });
};
const pawPad = (grow: number): ScreenPoint[] =>
    round((angle) => (grow + 44) * (1 + 0.13 * Math.cos(2 * angle) + 0.07 * Math.cos(3 * (angle + Math.PI / 2))), { x: 0, y: 24 });

// Two and a third rounds from the middle outwards.
const SPIRAL: ScreenPoint[] = Array.from({ length: 121 }, (_, index) => {
    const share = index / 120;
    const angle = 2 * Math.PI * 2.35 * share + Math.PI / 2;
    return { x: Math.cos(angle) * (8 + 62 * share), y: Math.sin(angle) * (8 + 62 * share) };
});

const eye = (side: 1 | -1): ScreenPoint[] => Array.from({ length: 13 }, (_, index) => {
    const share = index / 12;
    return { x: side * 21 - 9 + 18 * share, y: -8 - 24 * share * (1 - share) };
});
const MOUTH: ScreenPoint[] = Array.from({ length: 13 }, (_, index) => {
    const share = index / 12;
    return { x: -13 + 26 * share, y: 13 + 28 * share * (1 - share) };
});

const TIPS: Record<TongueTip, readonly TipPart[]> = {
    heart: [area('pad', grown(HEART, 21)), area('contact', grown(HEART, 6))],
    splat: [area('pad', round(splatEdge(74, 0.09))), area('contact', round(splatEdge(54, 0.08)))],
    flower: [area('pad', round(petalEdge(36, 45, 0))), area('contact', round(petalEdge(24, 45, 30))), area('pad', round(() => 27))],
    paw: [
        area('pad', pawPad(14)), ...TOES.map((place) => area('pad', toe(12, place))),
        area('contact', pawPad(0)), ...TOES.map((place) => area('contact', toe(-1, place))),
    ],
    snail: [
        area('under', round(() => 66)),
        { tone: 'pad', points: SPIRAL, lineWidth: 23 },
        { tone: 'contact', points: SPIRAL, lineWidth: 9 },
    ],
    face: [
        area('pad', round((angle) => 72 * (1 + 0.03 * Math.cos(2 * angle)))),
        area('contact', round((angle) => 56 * (1 + 0.03 * Math.cos(2 * angle)))),
        { tone: 'ink', points: eye(-1), lineWidth: 5.5 }, { tone: 'ink', points: eye(1), lineWidth: 5.5 }, { tone: 'ink', points: MOUTH, lineWidth: 5.5 },
    ],
};

/**
 * The parts of a tip, back to front.
 * @param tip - Which one
 * @returns Its parts, the outer shape first
 */
export const tipParts = (tip: TongueTip): readonly TipPart[] => TIPS[tip];

/** Drops flung off by the hit, around the tip. */
export const TIP_DROPS = [{ x: 92, y: -34, radius: 7 }, { x: -90, y: 30, radius: 8 }, { x: 78, y: 62, radius: 5 }, { x: -70, y: -68, radius: 5 }] as const;
