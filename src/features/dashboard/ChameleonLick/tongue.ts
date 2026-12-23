// The tongue that comes out of the picture and sticks to the screen, as flat shapes. It is worked out
// in depth: the chameleon stands far behind the glass, the tip flies towards it, and everything is
// drawn as it looks from in front, so it grows the way things do that come at you. In the air the tip
// is a ball, on the glass one of the shapes of tongueTips.ts. No React.
import { circlePath, clamp01, lerp, linePath, smooth } from './stage';
import type { ScreenPoint, StageShape } from './stage';
import { TIP_DROPS, tipParts } from './tongueTips';
import type { TipPart, TongueTip } from './tongueTips';

/** The tongue at one moment. */
export interface TongueState {
    tipShape: TongueTip;
    /** Where it leaves the mouth. */
    mouth: ScreenPoint;
    /** Where on the glass the tip is, or is flying to. */
    tip: ScreenPoint;
    /** How far the tip is on its way to the glass (0 in the mouth, 1 at the glass). */
    reach: number;
    /** How far the tip is spread on the glass (0 a ball in the air, 1 flat on the glass). */
    spread: number;
    /** How far the tip is turned, in degrees. */
    tilt: number;
    /** How it still wobbles from the impact, as a share of its size; swings around 0. */
    wobble: number;
    /** How far it is pulled (0 to 1), and in which direction, in radians. */
    pull: number;
    pullAngle: number;
    /** How much of it has come off the glass already, from the top to the bottom (0 to 1). */
    peel: number;
    /** How far the thin part swings aside, in points. */
    swing: number;
}

/** The tongue's colours: the thin part, the tip, where it touches the glass, and the lines on it. */
export const TONGUE_COLORS = { band: '#F2738B', pad: '#FF8DA1', contact: '#FFB4C2', ink: '#E8607A', shadow: '#000000' } as const;

// How many times farther away than the glass the chameleon is.
const FAR = 11;
const BALL_RADIUS = 46;
const BAND_RADIUS = 8.5;
const THINNEST_RADIUS = 1.9;
const BAND_CURVE = 10;
const BAND_STEPS = 48;
const TIP_HALF_HEIGHT = 81;

interface Slice extends ScreenPoint {
    radius: number;
}

// The thin part from the mouth to the tip, seen from in front: near it is wide, far away narrow.
const slicesOf = ({ mouth, tip, reach, swing, pull }: TongueState): Slice[] => {
    // How far across the screen the tip seems to be: most of the way passes in the last moment.
    const seen = reach / lerp(FAR, 1, reach);
    return Array.from({ length: BAND_STEPS + 1 }, (_, index) => {
        const share = (index / BAND_STEPS) * seen;
        const depth = FAR / (1 + share * (FAR - 1));
        const curve = (BAND_CURVE * (1 - pull) * Math.sin(2 * Math.PI * share) + swing * Math.sin(Math.PI * share)) * Math.sqrt(share);
        return {
            x: lerp(mouth.x, tip.x, share) + curve,
            y: lerp(mouth.y, tip.y, share),
            radius: Math.max(THINNEST_RADIUS, (BAND_RADIUS * (1 - 0.4 * pull)) / depth),
        };
    });
};

/**
 * A band along places, as wide as each of them says.
 * @param line - The places with half the width there
 * @returns Its outline
 */
export const bandPath = (line: readonly Slice[]): string => {
    const edge = (side: 1 | -1): ScreenPoint[] => line.map((slice, index) => {
        const before = line[Math.max(0, index - 1)] ?? slice;
        const after = line[Math.min(line.length - 1, index + 1)] ?? slice;
        const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        return {
            x: slice.x - ((after.y - before.y) / length) * slice.radius * side,
            y: slice.y + ((after.x - before.x) / length) * slice.radius * side,
        };
    });
    return linePath([...edge(1), ...edge(-1).reverse()], true);
};

// A part of the tip where it lies now: wobbling, turned, and stretched by a pull. What touches the
// glass comes off from the top on, the middle first.
const placedPart = (part: TipPart, state: TongueState, centre: ScreenPoint, scale: number): string => {
    const { wobble, pull, pullAngle, peel } = state;
    const turn = (state.tilt * Math.PI) / 180;
    const peels = peel > 0 && (part.tone === 'contact' || part.tone === 'ink');
    // A line that is cut in the middle goes on as another one.
    const runs: ScreenPoint[][] = [[]];
    for (const point of part.points) {
        const x = point.x * (1 + wobble);
        let y = point.y * (1 - 0.7 * wobble);
        const edge = lerp(-1.25, 1, peel) * TIP_HALF_HEIGHT + 0.0028 * x * x;
        // A line just gets shorter, an area is cut off straight.
        if (peels && y < edge && part.lineWidth > 0) {
            runs.push([]);
            continue;
        }
        if (peels) y = Math.max(y, edge);
        const turnedX = x * Math.cos(turn) - y * Math.sin(turn);
        const turnedY = x * Math.sin(turn) + y * Math.cos(turn);
        // Pulled, it gets longer that way and slimmer across.
        const along = (turnedX * Math.cos(pullAngle) + turnedY * Math.sin(pullAngle)) * (1 + 0.32 * pull);
        const across = (turnedY * Math.cos(pullAngle) - turnedX * Math.sin(pullAngle)) * (1 - 0.16 * pull);
        runs[runs.length - 1]?.push({
            x: centre.x + (along * Math.cos(pullAngle) - across * Math.sin(pullAngle)) * scale,
            y: centre.y + (along * Math.sin(pullAngle) + across * Math.cos(pullAngle)) * scale,
        });
    }
    return runs.filter((run) => run.length > 1).map((run) => linePath(run, part.lineWidth === 0)).join('');
};

const paint = (key: string, part: TipPart, d: string, color: string, scale = 1): StageShape =>
    part.lineWidth > 0 ? { key, d, fill: 'none', stroke: color, strokeWidth: part.lineWidth * scale } : { key, d, fill: color };

/**
 * The tongue as it looks from in front.
 * @param state - The tongue at this moment
 * @returns The shapes to paint, back to front
 */
export const tongueShapes = (state: TongueState): StageShape[] => {
    const line = slicesOf(state);
    const end = line[line.length - 1] ?? state.mouth;
    const near = 1 / lerp(FAR, 1, state.reach);
    const band: StageShape = { key: 'band', d: bandPath(line), fill: TONGUE_COLORS.band };
    const shadowOpacity = 0.3 * smooth(0.55, 1, state.reach) * (0.5 + 0.5 * state.spread);
    const lift = (9 + 34 * (1 - state.spread)) * near;
    const under = { x: end.x + lift * 0.5, y: end.y + lift };
    if (state.spread < 0.12) {
        return [
            { key: 'shadow', d: circlePath(under, BALL_RADIUS * near), fill: TONGUE_COLORS.shadow, opacity: shadowOpacity },
            band,
            { key: 'ball', d: circlePath(end, BALL_RADIUS * near), fill: TONGUE_COLORS.pad },
        ];
    }
    // Hitting the glass, the ball bursts open into the shape.
    const size = near * lerp(0.62, 1, clamp01(state.spread));
    const colors = { pad: TONGUE_COLORS.pad, under: TONGUE_COLORS.band, contact: TONGUE_COLORS.contact, ink: TONGUE_COLORS.ink };
    const parts = tipParts(state.tipShape);
    const outer = parts.filter((part, index) => part.tone === 'under' || (part.tone === 'pad' && (index === 0 || parts[index - 1]?.tone !== 'contact')));
    return [
        ...outer.map((part, index) => ({ ...paint(`shadow${index}`, part, placedPart(part, state, under, size), TONGUE_COLORS.shadow, size), opacity: shadowOpacity })),
        band,
        ...parts.map((part, index) => paint(`tip${index}`, part, placedPart(part, state, end, size), colors[part.tone], size)),
    ];
};

const PRINT_COLOR = '#FFFFFF';
// Drops left on the glass, around the middle of the print.
const PRINT_DROPS = [[-62, -52, 5], [-70, 20, 3.5], [-34, 88, 6], [8, 104, 4], [52, 78, 7], [70, -10, 4], [40, -86, 4.5], [-12, -30, 8], [22, 34, 6]] as const;
/** How long the wet print stays on the glass, in seconds. */
export const PRINT_SECONDS = 1.9;

/**
 * The wet print the tip leaves on the glass. It is only a film, so it stays exactly where the tip came
 * off and dries; the drops in it run down.
 * @param state - The tongue at the moment it came off
 * @param age - Seconds since then
 * @returns The shapes to paint, none once it is dry
 */
export const printShapes = (state: TongueState, age: number): StageShape[] => {
    if (age <= 0 || age >= PRINT_SECONDS) return [];
    const flat: TongueState = { ...state, reach: 1, spread: 1, wobble: 0, pull: 0, peel: 0, swing: 0 };
    const film = tipParts(state.tipShape).filter((part) => part.tone === 'contact').map((part, index) => ({
        ...paint(`film${index}`, part, placedPart(part, flat, state.tip, 1), PRINT_COLOR, 2.4),
        opacity: 0.09 * (1 - smooth(0.3, 1.6, age)),
    }));
    const drops = PRINT_DROPS.map(([x, y, radius], index) => {
        const size = radius * smooth(0, 0.12, age) * (1 - smooth(0.7 + index * 0.09, 1.2 + index * 0.09, age));
        return { key: `drop${index}`, d: circlePath({ x: state.tip.x + x, y: state.tip.y + y + age * age * (index % 3) * 7 }, size), fill: PRINT_COLOR, opacity: 0.3 };
    });
    return [...film, ...drops];
};

/**
 * Drops that fly off the tip as it hits the glass.
 * @param tip - Where it hits
 * @param age - Seconds since then
 * @returns The shapes to paint, none after a moment
 */
export const splashShapes = (tip: ScreenPoint, age: number): StageShape[] => {
    if (age <= 0 || age > 0.5) return [];
    const way = 1 - (1 - age / 0.5) ** 2;
    return TIP_DROPS.map(({ x, y, radius }, index) => ({
        key: `splash${index}`, d: circlePath({ x: tip.x + x * lerp(0.6, 1.35, way), y: tip.y + y * lerp(0.6, 1.35, way) + 50 * age * age }, radius * (1 - way ** 3)), fill: TONGUE_COLORS.pad,
    }));
};
