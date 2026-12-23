// The explosion after the black hole, as flat shapes in the app's own style. Pure arithmetic from the time.
import type { BitColors } from './blackHoleArt';
import { SHOW } from './suction';
import { around, circlePath, clamp01, linePath, roundPath, scatter, smooth } from './stage';
import type { LickStage, ScreenPoint, StageShape } from './stage';

const BLAST_COLORS = { smoke: '#5A4B73', outer: '#FF8552', middle: '#FFC24D', core: '#FFF3D6' } as const;
const BITS = 30;
const PUFFS = 11;

// A cloud of round bumps that grows, then opens up from its middle until nothing is left of it.
const cloud = (key: string, centre: ScreenPoint, radius: number, opened: number, bumps: number, turned: number, fill: string): StageShape | null => {
    if (radius < 1 || opened >= 1) return null;
    const step = (2 * Math.PI) / bumps;
    const bumpy = (size: number, height: number) => (angle: number): number => {
        const off = angle - turned - Math.round((angle - turned) / step) * step;
        return size * (1 + height * Math.sqrt(Math.max(0, 1 - (off / (step / 2)) ** 2)) - height / 2);
    };
    const outline = roundPath(centre, bumpy(radius, 0.13), 132);
    if (opened <= 0) return { key, d: outline, fill };
    // Drawn the other way round, the inner line cuts a hole into the cloud.
    const inner = Array.from({ length: 133 }, (_, index) => {
        const angle = (-2 * Math.PI * index) / 132;
        return around(centre, angle, bumpy(radius * opened * 0.97, 0.1)(angle));
    });
    return { key, d: outline + linePath(inner, true), fill };
};

/**
 * The explosion.
 * @param time - Seconds since the start of the show
 * @param stage - Where everything is
 * @param colors - The colours of the bits it throws out
 * @returns The shapes to paint over everything but the chameleon, none once it is over
 */
export const blastShapes = (time: number, stage: LickStage, colors: BitColors): StageShape[] => {
    const age = time - SHOW.explodes;
    if (age < 0 || age > 1.9) return [];
    const centre = stage.target;
    const reach = Math.hypot(stage.width, stage.height) * 0.62;
    const grown = (delay: number, seconds: number): number => 1 - (1 - clamp01((age - delay) / seconds)) ** 3;
    const shapes: (StageShape | null)[] = [];
    // Jagged rays behind it all, gone in a moment.
    if (age < 0.45) {
        const size = reach * 1.1 * grown(0, 0.3);
        const spikes = Array.from({ length: 36 }, (_, index) => around(centre, (Math.PI * index) / 18 + 0.1, size * (index % 2 ? 0.5 : 0.82 + 0.3 * scatter(index + 7))));
        shapes.push({ key: 'spikes', d: linePath(spikes, true), fill: BLAST_COLORS.core, opacity: 1 - smooth(0.2, 0.45, age) });
    }
    shapes.push(
        cloud('blast0', centre, reach * 0.98 * grown(0, 0.5), smooth(0.22, 0.78, age), 13, 0.2 + 0.3 * age, BLAST_COLORS.smoke),
        cloud('blast1', centre, reach * 0.82 * grown(0, 0.42), smooth(0.18, 0.68, age), 12, -0.3 * age, BLAST_COLORS.outer),
        cloud('blast2', centre, reach * 0.62 * grown(0, 0.36), smooth(0.14, 0.58, age), 11, 0.4 * age, BLAST_COLORS.middle),
        cloud('blast3', centre, reach * 0.42 * grown(0, 0.28), smooth(0.1, 0.46, age), 9, -0.4 * age, BLAST_COLORS.core),
    );
    // Little clouds left over, drifting up as they shrink.
    for (let index = 0; index < PUFFS; index++) {
        const way = clamp01((age - 0.28) / (0.7 + 0.5 * scatter(index)));
        if (way <= 0 || way >= 1) continue;
        const place = around(centre, (2 * Math.PI * (index + 0.6 * scatter(index + 20))) / PUFFS, reach * (0.34 + 0.4 * scatter(index + 30)) * (0.75 + 0.35 * way));
        const size = (16 + 24 * scatter(index + 60)) * (1 - way ** 1.6) * smooth(0, 0.12, way);
        shapes.push({ key: `puff${index}`, d: circlePath({ x: place.x, y: place.y - 40 * way }, size), fill: index % 3 === 0 ? BLAST_COLORS.outer : index % 3 === 1 ? BLAST_COLORS.middle : BLAST_COLORS.smoke });
    }
    // Bits of all colours, thrown out and falling.
    for (let index = 0; index < BITS; index++) {
        const angle = 2 * Math.PI * scatter(index + 200);
        const speed = 260 + 620 * scatter(index + 240);
        const slowed = (1 - Math.exp(-2.4 * age)) / 2.4;
        const place = { x: centre.x + Math.cos(angle) * speed * slowed * 1.5, y: centre.y + Math.sin(angle) * speed * slowed * 1.5 + 420 * age * age };
        const size = (3 + 5 * scatter(index + 280)) * (1 - smooth(1.2, 1.9, age));
        const spin = age * 8 * (index % 2 ? 1 : -1) + index;
        const corners = index % 3 === 0 ? null : [0, 1.1, Math.PI, Math.PI + 1.1].map((corner) => around(place, corner + spin, size));
        shapes.push({ key: `bit${index}`, d: corners ? linePath(corners, true) : circlePath(place, size * 0.7), fill: colors[index % colors.length] ?? BLAST_COLORS.core });
    }
    // One bright moment, and only one.
    if (age < 0.3) shapes.push({ key: 'flash', d: `M0 0H${stage.width}V${stage.height}H0Z`, fill: BLAST_COLORS.core, opacity: 0.85 * (1 - smooth(0, 0.3, age)) });
    return shapes.filter((shape): shape is StageShape => shape !== null);
};
