// The laser the chameleon shoots instead of its tongue when it tears the black hole: it gathers light in
// its mouth, fires, burns a point into the screen until the space gives way, and then hangs on its own
// beam. Flat shapes, pure arithmetic from the time.
import { HIT_AT, LAUNCH_AT } from './lickMotion';
import { SHOW } from './suction';
import { around, backOut, circlePath, clamp01, lerp, linePath, scatter, smooth } from './stage';
import type { ScreenPoint, StageShape } from './stage';
import { bandPath } from './tongue';

const LASER_COLORS = { halo: '#FF4F8B', beam: '#FF7FAC', core: '#FFF4F8', spark: '#FFD36B' } as const;
// It starts to gather light at this second.
const GATHERS_AT = 0.5;
/** So long it takes the hole to swallow the beam once it has come off the mouth. */
export const TEARS_SECONDS = 0.24;
const SPARKS = 18;
const MOTES = 14;
const STEPS = 44;
// Half as wide at the mouth and at the glass, near the viewer.
const AT_MOUTH = 1.5;
const AT_GLASS = 5.4;

// Light drawn together in front of the open mouth, before the shot.
const gathering = (time: number, mouth: ScreenPoint): StageShape[] => {
    if (time < GATHERS_AT || time > LAUNCH_AT + 0.12) return [];
    const full = smooth(GATHERS_AT, LAUNCH_AT, time) * (1 - smooth(LAUNCH_AT, LAUNCH_AT + 0.12, time));
    const motes = Array.from({ length: MOTES }, (_, index) => {
        const way = (time * (1.7 + scatter(index + 5)) + scatter(index)) % 1;
        const angle = 2 * Math.PI * scatter(index + 20) + 1.5 * way;
        const far = lerp(58 + 30 * scatter(index + 40), 2, way ** 1.6);
        const line = Array.from({ length: 6 }, (__, step) => ({ ...around(mouth, angle - 0.03 * step, far + 2.4 * step * (0.5 + way)), radius: (1.7 - 0.25 * step) * full }));
        return { key: `mote${index}`, d: bandPath(line), fill: index % 3 === 0 ? LASER_COLORS.spark : LASER_COLORS.beam, opacity: smooth(0, 0.2, way) };
    });
    const trembles = 1 + 0.12 * Math.sin(time * 80);
    return [
        ...motes,
        { key: 'ball0', d: circlePath(mouth, 13 * full * trembles), fill: LASER_COLORS.halo, opacity: 0.4 },
        { key: 'ball1', d: circlePath(mouth, 8.5 * full * trembles), fill: LASER_COLORS.beam },
        { key: 'ball2', d: circlePath(mouth, 4.8 * full), fill: LASER_COLORS.core },
    ];
};

// The beam from the mouth to its end: straight at first; hanging in the hole it swings and winds up.
const beam = (time: number, mouth: ScreenPoint, end: ScreenPoint, isInHole: boolean, hasMouth = true): StageShape[] => {
    const slack = isInHole ? smooth(SHOW.opens, SHOW.isOpen, time) : 0;
    const flicker = 1 + 0.1 * Math.sin(time * 90) + 0.07 * Math.sin(time * 57);
    const grown = isInHole ? 1 : backOut(clamp01((time - LAUNCH_AT) / 0.14));
    const away = Math.hypot(end.x - mouth.x, end.y - mouth.y) || 1;
    const line = (width: number, wave: number) => Array.from({ length: STEPS + 1 }, (_, index) => {
        const share = index / STEPS;
        const swing = slack * Math.sin(Math.PI * share) * (9 * Math.sin(time * 5 + 3 * share) + 3 * Math.sin(time * 31 + 9 * share));
        // Beads of light run along it into the hole.
        const bead = Math.max(0, Math.sin(2 * Math.PI * (share * 3.2 - time * 4.5))) ** 6;
        const thin = isInHole ? 1 - 0.92 * smooth(0.8, 1, share) : 1;
        return {
            x: lerp(mouth.x, end.x, share) - ((end.y - mouth.y) / away) * swing,
            y: lerp(mouth.y, end.y, share) + ((end.x - mouth.x) / away) * swing,
            radius: Math.max(0.15, lerp(AT_MOUTH, AT_GLASS, share ** 1.2) * width * flicker * grown * thin * (1 + wave * bead)),
        };
    });
    return [
        { key: 'beam0', d: bandPath(line(2.3, 0.5)), fill: LASER_COLORS.halo, opacity: 0.32 },
        { key: 'beam1', d: bandPath(line(1.35, 0.6)), fill: LASER_COLORS.beam },
        { key: 'beam2', d: bandPath(line(0.6, 0.9)), fill: LASER_COLORS.core },
        ...(hasMouth ? [
            { key: 'ball1', d: circlePath(mouth, 4.6 * flicker), fill: LASER_COLORS.beam },
            { key: 'ball2', d: circlePath(mouth, 2.7 * flicker), fill: LASER_COLORS.core },
        ] : []),
    ];
};

// Where it burns into the screen: jagged light, sparks, and a ring for the moment it hits.
const burning = (time: number, spot: ScreenPoint): StageShape[] => {
    const age = time - HIT_AT;
    if (age <= 0) return [];
    const shapes: StageShape[] = [];
    const heat = smooth(0, SHOW.opens - HIT_AT, age);
    // The hole opens inside of it and takes it all in.
    const left = 1 - smooth(SHOW.opens - 0.04, SHOW.opens + 0.14, time);
    const jagged = (size: number, spikes: number, speed: number): string => linePath(Array.from({ length: spikes * 2 }, (_, index) => {
        // It flares up softly, without flickering.
        const flares = 0.95 + 0.25 * Math.sin(time * (8 + 9 * scatter(index)) + 6 * scatter(index + 17));
        return around(spot, (Math.PI * index) / spikes + time * speed, size * (index % 2 ? 0.45 : flares));
    }), true);
    if (left > 0) {
        const size = (24 + 36 * heat) * left;
        shapes.push(
            { key: 'burn0', d: jagged(size * 1.5, 11, 2), fill: LASER_COLORS.halo, opacity: 0.45 },
            { key: 'burn1', d: jagged(size, 9, -3), fill: LASER_COLORS.beam },
            { key: 'burn2', d: jagged(size * 0.7, 8, 4), fill: LASER_COLORS.spark },
            { key: 'burn3', d: circlePath(spot, size * 0.36), fill: LASER_COLORS.core },
        );
    }
    if (age < 0.4) shapes.push({ key: 'ring', d: circlePath(spot, 14 + 150 * (1 - (1 - age / 0.4) ** 2)), fill: 'none', stroke: LASER_COLORS.beam, strokeWidth: 9 * (1 - age / 0.4), opacity: 0.8 });
    // Sparks fly for as long as it burns; those still in the air are caught by the hole.
    for (let index = 0; index < SPARKS; index++) {
        const lives = 0.26 + 0.2 * scatter(index);
        const round = Math.floor((age + lives * scatter(index + 9)) / lives);
        const started = round * lives - lives * scatter(index + 9);
        const flown = (age - started) / lives;
        if (started < 0 || HIT_AT + started > SHOW.opens - 0.03) continue;
        const angle = 2 * Math.PI * scatter(index * 7 + round);
        const far = (46 + 120 * scatter(index + round * 3)) * (1 - (1 - flown) ** 2);
        const line = Array.from({ length: 5 }, (_, step) => ({ ...around(spot, angle, Math.max(4, far - 7 * step * (1 - flown) - 2 * step)), radius: (2.6 - 0.45 * step) * (1 - flown ** 2) }));
        shapes.push({ key: `spark${index}`, d: bandPath(line.map((point) => ({ ...point, y: point.y + 60 * flown * flown }))), fill: index % 2 ? LASER_COLORS.spark : LASER_COLORS.core });
    }
    return shapes;
};

/**
 * The laser at one moment.
 * @param time - Seconds since the start
 * @param mouth - Where the mouth is
 * @param target - Where it hits the screen, and later the middle of the hole
 * @returns The shapes to paint, back to front
 */
export const laserShapes = (time: number, mouth: ScreenPoint, target: ScreenPoint): StageShape[] => {
    if (time < LAUNCH_AT) return gathering(time, mouth);
    if (time >= SHOW.losesHold && time < SHOW.isFlung) {
        // It tears off the mouth, and what is left of it is swallowed.
        const gone = clamp01((time - SHOW.losesHold) / TEARS_SECONDS);
        return gone < 1 ? beam(time, { x: lerp(mouth.x, target.x, gone ** 1.4), y: lerp(mouth.y, target.y, gone ** 1.4) }, target, true, false) : [];
    }
    if (time >= SHOW.isFlung) {
        // The hole gets hold of the light in its mouth once more and draws it out.
        const caught = clamp01((time - SHOW.isFlung) / (SHOW.isCaught - SHOW.isFlung)) ** 1.7;
        return beam(time, mouth, { x: lerp(mouth.x, target.x, caught), y: lerp(mouth.y, target.y, caught) }, true);
    }
    const isInHole = time >= SHOW.opens;
    const way = clamp01((time - LAUNCH_AT) / (HIT_AT - LAUNCH_AT)) ** 1.5;
    // It drills: its end shivers until the space gives way.
    const shiver = isInHole ? 0 : 2.2 * smooth(HIT_AT, SHOW.opens, time);
    const end = { x: lerp(mouth.x, target.x, way) + shiver * Math.sin(time * 77), y: lerp(mouth.y, target.y, way) + shiver * Math.cos(time * 91) };
    return [...burning(time, target), ...beam(time, mouth, end, isInHole)];
};
