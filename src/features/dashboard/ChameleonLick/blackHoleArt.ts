// The black hole as flat shapes in the app's own style, and always in motion: light spirals in and is
// swallowed, bands of light race round it, and the space around it bends. Pure arithmetic from the time.
import { mixColors } from '@theme/colorMix';
import { SHOW } from './suction';
import { around, backOut, circlePath, clamp01, lerp, linePath, scatter, smooth } from './stage';
import type { LickStage, ScreenPoint, StageShape } from './stage';
import { bandPath } from './tongue';

/** The colours of the bits that fly about, from the user's theme. */
export type BitColors = readonly string[];

const HOLE_COLORS = { veil: '#140F22', grid: '#A98BF2', glow: '#FFB14E', edge: '#FFF3DC', core: '#0B0910' } as const;
// From the outside in, light gets hotter.
const HEAT = ['#2C2150', '#49358A', '#7450C4', '#C063C8', '#F58FB4', '#FFB777'] as const;
const HOLE_RADIUS = 50;
const DISC_TILT = -16;
const DISC_FLAT = 0.25;
const WAVES = 6;
const WAVE_POINTS = 108;
const STREAKS = 26;
const RACERS = 22;
const GRID_GAP = 46;
const GRID_STEP = 15;

/**
 * How big the hole is: it gulps with every piece it swallows, and in the end shrinks to a point.
 * @param time - Seconds since the start
 * @returns In points, 0 while there is none
 */
export const holeRadius = (time: number): number => {
    if (time < SHOW.opens || time >= SHOW.explodes) return 0;
    const opens = backOut((time - SHOW.opens) / (SHOW.isOpen - SHOW.opens));
    const eaten = smooth(SHOW.firstPiece, SHOW.swallowed, time);
    const gulps = 0.06 * Math.sin(time * 21) * smooth(SHOW.firstPiece + 0.4, SHOW.firstPiece + 0.8, time) * (1 - smooth(SHOW.swallowed, SHOW.collapses, time));
    const shuts = (time - SHOW.collapses) / (SHOW.isPoint - SHOW.collapses);
    // Before it falls together it swells once more.
    const collapse = shuts <= 0 ? 1 : Math.max(0, (1 + 0.9 * shuts) * (1 - shuts ** 3));
    return HOLE_RADIUS * opens * (1 + 0.55 * eaten + gulps) * collapse;
};

// The space itself, drawn as a net: near the hole it is pulled in and wound up, and ripples run
// through it towards the hole. In the end the hole pulls all of it in.
const netShape = (time: number, stage: LickStage): StageShape | null => {
    const shown = smooth(SHOW.opens, SHOW.isOpen + 0.5, time) * (1 - smooth(SHOW.isPoint - 0.12, SHOW.isPoint, time));
    if (shown === 0) return null;
    const hole = stage.target;
    const mass = smooth(SHOW.opens, SHOW.swallowed, time);
    const falls = smooth(SHOW.collapses, SHOW.isPoint, time);
    const reach = 105 + 95 * mass;
    const bent = (x: number, y: number): ScreenPoint => {
        const across = x - hole.x;
        const down = y - hole.y;
        const distance = Math.hypot(across, down) || 1;
        const near = Math.exp(-((distance / reach) ** 1.5));
        const ripple = 7 * mass * Math.sin(distance / 26 + time * 11) * Math.exp(-distance / 330);
        const pulled = Math.max(0, distance * (1 - 0.72 * near) + ripple) * (1 - falls ** 2);
        const wound = near * (0.7 + 1.1 * mass) + 2.6 * falls * Math.exp(-distance / 400);
        return around(hole, Math.atan2(down, across) + wound, pulled);
    };
    const lines: string[] = [];
    // The net hangs from the hole, so it lies the same way on every screen.
    for (let x = hole.x - GRID_GAP * Math.ceil(hole.x / GRID_GAP + 1) + GRID_GAP / 2; x < stage.width + GRID_GAP; x += GRID_GAP) {
        const line: ScreenPoint[] = [];
        for (let y = -GRID_GAP; y <= stage.height + GRID_GAP; y += GRID_STEP) line.push(bent(x, y));
        lines.push(linePath(line));
    }
    for (let y = hole.y - GRID_GAP * Math.ceil(hole.y / GRID_GAP + 1) + GRID_GAP / 2; y < stage.height + GRID_GAP; y += GRID_GAP) {
        const line: ScreenPoint[] = [];
        for (let x = -GRID_GAP; x <= stage.width + GRID_GAP; x += GRID_STEP) line.push(bent(x, y));
        lines.push(linePath(line));
    }
    return { key: 'net', d: lines.join(''), fill: 'none', stroke: HOLE_COLORS.grid, strokeWidth: 1.3 + 0.8 * falls, opacity: 0.48 * shown };
};

// The colour of the light at a place between the outside (0) and the hole (1).
const heatAt = (share: number): string => {
    const place = clamp01(share) * (HEAT.length - 1);
    const index = Math.min(HEAT.length - 2, Math.floor(place));
    return mixColors(HEAT[index] ?? HEAT[0], HEAT[index + 1] ?? HEAT[0], place - index);
};

// Waves of light that shrink into the hole one after the other, hooked like a paper windmill: each
// starts far out and dark and gets hotter, so the pull never stops.
const waveShapes = (time: number, hole: ScreenPoint, radius: number): StageShape[] => {
    const flow = 0.75 * (time - SHOW.opens) + 0.9 * smooth(SHOW.collapses - 0.3, SHOW.isPoint, time);
    return Array.from({ length: WAVES }, (_, index) => {
        const phase = flow + index / WAVES;
        const way = phase % 1;
        const seed = index + WAVES * Math.floor(phase);
        const arms = 5 + (seed % 3);
        const size = radius * lerp(2.5, 1.06, way ** 0.85);
        const depth = lerp(0.2, 0.05, way);
        const turned = 1.6 * time + seed * 1.3 + 2.4 * way ** 2;
        const points = Array.from({ length: WAVE_POINTS }, (__, step) => {
            const angle = (2 * Math.PI * step) / WAVE_POINTS;
            const wave = Math.cos(arms * angle);
            return around(hole, angle + turned - 0.55 * (wave + 1) / 2, size * (1 + depth * wave));
        });
        return { way, shape: { key: `wave${index}`, d: linePath(points, true), fill: heatAt(way), opacity: smooth(0, 0.16, way) } };
    }).sort((one, other) => one.way - other.way).map(({ shape }) => shape);
};

const onDisc = (hole: ScreenPoint): string => `translate(${hole.x.toFixed(1)} ${hole.y.toFixed(1)}) rotate(${DISC_TILT})`;

// One half of the flat disc of light round the hole: the far one goes behind it, the near one in front.
const discHalf = (key: string, hole: ScreenPoint, radius: number, isNear: boolean, inner: number, outer: number, color: string, time: number): StageShape => {
    const from = isNear ? 0 : Math.PI;
    const edge = (size: number, ripple: number): ScreenPoint[] => Array.from({ length: 49 }, (_, index) => {
        const angle = from + (Math.PI * index) / 48;
        const reach = radius * size * (1 + ripple * (Math.sin(angle * 5 - time * 13) + 0.6 * Math.sin(angle * 8 - time * 19)));
        return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * DISC_FLAT };
    });
    return { key, d: linePath([...edge(outer, 0.045), ...edge(inner, 0.02).reverse()], true), fill: color, stroke: color, strokeWidth: 0.8, transform: onDisc(hole) };
};

// Bands of light racing round on the disc, the inner ones faster, all of them slowly sinking in.
const racerShapes = (time: number, hole: ScreenPoint, radius: number, isNear: boolean): StageShape[] =>
    Array.from({ length: RACERS }, (_, index) => {
        const sinking = (time * (0.35 + 0.3 * scatter(index + 11)) + scatter(index)) % 1;
        const size = lerp(2.75, isNear ? 1.45 : 1.12, sinking);
        const head = 2 * Math.PI * scatter(index + 31) + time * (4.5 + 5.5 * sinking) * (1 + 0.15 * scatter(index + 51));
        const length = 0.5 + 0.7 * scatter(index + 71);
        const line = Array.from({ length: 15 }, (__, step) => {
            const angle = head - (length * step) / 14;
            const place = around({ x: 0, y: 0 }, angle, radius * size);
            return { x: place.x, y: place.y * DISC_FLAT, radius: radius * 0.045 * (1 - step / 15) * smooth(0, 0.15, sinking), isNear: Math.sin(angle) >= 0 };
        }).filter((point) => point.isNear === isNear);
        const color = [HOLE_COLORS.edge, '#FF7E5F', '#FFFFFF', '#F58FB4'][index % 4] ?? HOLE_COLORS.edge;
        return { key: `racer${isNear ? 'Near' : 'Far'}${index}`, d: line.length > 1 ? bandPath(line) : '', fill: color, transform: onDisc(hole) };
    }).filter(({ d }) => d !== '');

// Light from all over the page, in its colours: it comes in faster and faster, is drawn out long, and
// gets white-hot before it is gone.
const streakShapes = (time: number, hole: ScreenPoint, radius: number, colors: BitColors): StageShape[] => {
    const strength = smooth(SHOW.opens + 0.05, SHOW.isOpen + 0.2, time) * (1 - smooth(SHOW.swallowed + 0.1, SHOW.collapses + 0.25, time));
    if (strength === 0) return [];
    return Array.from({ length: STREAKS }, (_, index) => {
        const way = (time * (0.7 + 0.5 * scatter(index)) + scatter(index + 50)) % 1;
        const start = 2 * Math.PI * scatter(index + 90);
        const far = 330 + 190 * scatter(index + 130);
        const thick = 1.6 + 2.4 * scatter(index + 170);
        const line = Array.from({ length: 16 }, (__, step) => {
            const share = clamp01(way - 0.011 * step * (0.6 + 1.6 * way));
            return { ...around(hole, start + 3.6 * share ** 2, lerp(far, radius * 0.95, share ** 1.9)), radius: thick * (1 - step / 16) * (1 - 0.35 * way) };
        });
        const color = colors[index % colors.length] ?? HOLE_COLORS.edge;
        return {
            key: `streak${index}`, d: bandPath(line), fill: /^#[0-9a-f]{6}$/i.test(color) ? mixColors(color, '#FFFFFF', 0.85 * smooth(0.45, 0.95, way)) : color,
            opacity: strength * smooth(0, 0.12, way),
        };
    });
};

/** The hole in its layers, back to front; the laser and the chameleon pass between them. */
export interface HoleLayers {
    /** The bent space, and the light on its way in. */
    around: StageShape[];
    /** The hole itself, with the light behind and around it. */
    hole: StageShape[];
    /** The near side of the disc, in front of the hole. */
    near: StageShape[];
}

/**
 * The hole before the explosion.
 * @param time - Seconds since the start
 * @param stage - Where everything is
 * @param colors - The colours of the light it draws in
 * @returns The shapes to paint over the page
 */
export const holeShapes = (time: number, stage: LickStage, colors: BitColors): HoleLayers => {
    if (time < SHOW.opens - 0.1 || time >= SHOW.explodes) return { around: [], hole: [], near: [] };
    const hole = stage.target;
    const radius = holeRadius(time);
    const net = netShape(time, stage);
    const shapes: StageShape[] = [
        { key: 'veil', d: `M0 0H${stage.width}V${stage.height}H0Z`, fill: HOLE_COLORS.veil, opacity: 0.5 * smooth(SHOW.opens, SHOW.isOpen + 0.4, time) },
        ...(net ? [net] : []),
    ];
    if (radius < 1) {
        // All that is left of it, and of the page: one point that trembles.
        const left = time > SHOW.isPoint ? 3.2 + 1.4 * Math.sin(time * 70) + 5 * smooth(SHOW.explodes - 0.08, SHOW.explodes, time) : 0;
        return { around: shapes, hole: left > 0 ? [{ key: 'point', d: circlePath(hole, left), fill: HOLE_COLORS.edge }] : [], near: [] };
    }
    const shimmer = 0.035 * Math.sin(time * 17) + 0.02 * Math.sin(time * 41);
    return {
        around: [...shapes, ...waveShapes(time, hole, radius), ...streakShapes(time, hole, radius, colors)],
        hole: [
            discHalf('discFar0', hole, radius, false, 1.05, 2.75, HOLE_COLORS.glow, time),
            discHalf('discFar1', hole, radius, false, 1.05, 2.05, HOLE_COLORS.edge, time + 0.4),
            ...racerShapes(time, hole, radius, false),
            // The light of the far side, bent over the top of the hole and round it.
            { key: 'bent', d: circlePath(around(hole, -Math.PI / 2 - 0.28, radius * 0.07), radius * (1.23 + shimmer)), fill: HOLE_COLORS.glow },
            { key: 'edge', d: circlePath(around(hole, -Math.PI / 2 - 0.28, radius * 0.03), radius * (1.12 + shimmer)), fill: HOLE_COLORS.edge },
            { key: 'core', d: circlePath(hole, radius), fill: HOLE_COLORS.core },
        ],
        near: [
            discHalf('discNear0', hole, radius, true, 1.4, 2.75, HOLE_COLORS.glow, time),
            discHalf('discNear1', hole, radius, true, 1.4, 2.05, HOLE_COLORS.edge, time + 0.4),
            ...racerShapes(time, hole, radius, true),
        ],
    };
};
