// The rare lick that breaks the screen: cracks shoot out from where the tongue hits, and when it lets
// go, the broken pane falls down and the app underneath is as good as new. Pure arithmetic. The pane is
// only painted over the app, so nothing under it is touched.
import { HIT_AT, releaseTimes } from './lickMotion';
import type { LickRelease } from './lickMotion';
import { around, clamp01, circlePath, linePath, scatter, smooth } from './stage';
import type { LickStage, ScreenPoint, StageShape } from './stage';

/** A piece of the broken pane. */
export interface Shard {
    points: ScreenPoint[];
    middle: ScreenPoint;
    /** Which ring around the hit it is in, 0 the innermost. */
    ring: number;
    fill: string;
    opacity: number;
}

const RAYS = 13;
// How far from the hit the rings of cracks are; the last one is off the screen.
const RINGS = [0, 46, 88, 126, 178, 256, 380, 580, 1000] as const;
const CRACK_SECONDS = 0.16;
const LIGHT = '#FFFFFF';
const DARK = '#0B0A09';
const CRACK = '#F2F6F7';
const FALL_SECONDS = 1.25;
const GRAVITY = 2600;
/** How far the whole screen jumps when it is hit, in points. */
const JOLT = 7;

/**
 * Breaks the pane where the tongue hits: always the same way for the same place.
 * @param stage - Where everything is
 * @returns The pieces that lie on the screen
 */
export const breakGlass = ({ target: hit, width, height }: LickStage): Shard[] => {
    const angles = Array.from({ length: RAYS }, (_, ray) => ((ray + 0.75 * scatter(ray)) / RAYS) * 2 * Math.PI);
    const knots = RINGS.map((distance, ring) => angles.map((angle, ray) => {
        const seed = ring * 31 + ray;
        return around(hit, angle + (scatter(seed) - 0.5) * 0.07 * Math.min(ring, 3), distance * (1 + 0.4 * (scatter(seed + 400) - 0.5)));
    }));
    const knot = (ring: number, ray: number): ScreenPoint => knots[ring]?.[ray % RAYS] ?? hit;
    const shards: Shard[] = [];
    for (let ring = 0; ring < RINGS.length - 1; ring++) {
        for (let ray = 0; ray < RAYS; ray++) {
            const [a, b, c, d] = [knot(ring, ray), knot(ring + 1, ray), knot(ring + 1, ray + 1), knot(ring, ray + 1)];
            const seed = ring * 53 + ray;
            // Some pieces are cracked once more across.
            const outlines = ring > 0 && scatter(seed + 900) < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, c, d]];
            outlines.forEach((points, part) => {
                const tone = scatter(seed * 3 + part + 70);
                // Close to the hit a few pieces are gone and it is dark behind them; the others lie at
                // slightly different angles, so some catch the light and some do not.
                const isHole = ring > 0 && ring < 4 && tone < (ring < 3 ? 0.34 : 0.16);
                const near = 1 - ring / RINGS.length;
                shards.push({
                    points, ring,
                    middle: { x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length },
                    fill: isHole || tone < 0.5 ? DARK : LIGHT,
                    opacity: isHole ? 0.94 : (tone < 0.5 ? 0.4 : 0.27) * near * Math.abs(tone - 0.5) * 2 + 0.02,
                });
            });
        }
    }
    const isOnScreen = ({ points }: Shard): boolean => points.some(({ x }) => x > 0) && points.some(({ x }) => x < width)
        && points.some(({ y }) => y > 0) && points.some(({ y }) => y < height);
    return shards.filter(isOnScreen);
};

/**
 * The broken pane at one moment.
 * @param shards - The pieces, from {@link breakGlass}
 * @param time - Seconds since the start
 * @param release - When the tongue let go, or null
 * @param stage - Where everything is
 * @returns The shapes to paint: under the tongue, over the app
 */
export const glassShapes = (shards: readonly Shard[], time: number, release: LickRelease | null, stage: LickStage): StageShape[] => {
    const age = time - HIT_AT;
    const falling = time - releaseTimes(release).off;
    if (age <= 0 || falling > FALL_SECONDS) return [];
    const shapes: StageShape[] = [];
    shards.forEach(({ points, middle, ring, fill, opacity }, index) => {
        const shown = smooth(0, 0.04, age - (CRACK_SECONDS * ring) / RINGS.length);
        if (shown === 0) return;
        const far = Math.hypot(middle.x - stage.target.x, middle.y - stage.target.y);
        // The pieces let go one after the other, from the hit outwards.
        const fallen = Math.max(0, falling - far / 2600 - 0.12 * scatter(index));
        const down = 0.5 * GRAVITY * fallen * fallen;
        if (middle.y + down > stage.height + 420) return;
        const turn = fallen * 190 * (scatter(index + 300) - 0.5);
        const aside = fallen * 110 * (scatter(index + 600) - 0.5);
        shapes.push({
            key: `shard${index}`, d: linePath(points, true), fill, fillOpacity: opacity, stroke: CRACK, strokeWidth: ring < 4 ? 1.6 : 1,
            strokeOpacity: Math.max(0.28, 0.9 - ring * 0.1), opacity: shown,
            transform: fallen > 0 ? `translate(${aside.toFixed(1)} ${down.toFixed(1)}) rotate(${turn.toFixed(1)} ${middle.x.toFixed(1)} ${middle.y.toFixed(1)})` : undefined,
        });
    });
    // Crumbs jump out of the hit.
    if (age < 0.8) {
        for (let index = 0; index < 16; index++) {
            const angle = 2 * Math.PI * scatter(index + 40);
            const place = around(stage.target, angle, 60 + 420 * age * (0.4 + scatter(index + 80)));
            const size = (2 + 5 * scatter(index + 120)) * (1 - clamp01(age / 0.8) ** 3);
            shapes.push({ key: `crumb${index}`, d: linePath([0, 1.9, 4].map((corner) => around({ x: place.x, y: place.y + 700 * age * age }, corner + 9 * age * (index % 2 ? 1 : -1), size)), true), fill: CRACK, opacity: 0.8 });
        }
        shapes.push({ key: 'thud', d: circlePath(stage.target, 40 + 460 * age), fill: 'none', stroke: LIGHT, strokeWidth: 10 * (1 - age / 0.8), opacity: 0.35 * (1 - age / 0.8) });
    }
    return shapes;
};

/**
 * How the app jumps when the glass is hit.
 * @param time - Seconds since the start
 * @returns How far it is off its place, in points; 0 0 after a moment
 */
export const glassJolt = (time: number): ScreenPoint => {
    const age = time - HIT_AT;
    if (age <= 0 || age > 0.5) return { x: 0, y: 0 };
    const strength = JOLT * Math.exp(-8 * age);
    return { x: strength * Math.sin(age * 70), y: strength * Math.cos(age * 58) };
};
