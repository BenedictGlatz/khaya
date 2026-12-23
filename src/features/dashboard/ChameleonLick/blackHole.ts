// The very rare lick that ends in a black hole: its laser burns through the screen, the hole swallows
// the page and in the end the chameleon, falls together and explodes. Then everything is back, and a
// sooty chameleon drops onto its branch, coughs and shakes itself clean. Pure arithmetic.
import { mixColors } from '@theme/colorMix';
import { holeRadius, holeShapes } from './blackHoleArt';
import type { BitColors } from './blackHoleArt';
import { blastShapes } from './blast';
import { FACING, RESTING_POSE, figureShapes, mouthPlace } from './figure';
import type { FigureState } from './figure';
import { TEARS_SECONDS, laserShapes } from './laser';
import { lickFigure } from './lickMotion';
import type { LickColors } from './lickMotion';
import { CUT_SECONDS, SHOW } from './suction';
import { around, circlePath, clamp01, lerp, scatter, smooth } from './stage';
import type { LickStage, ScreenPoint, StageShape } from './stage';

const SOOT = '#655F57';
const SMOKE = '#A79F93';
const TURN_BACK_SECONDS = 0.4;

// Swallowed and thrown out again it is black all over, until it has shaken itself.
const sootAt = (time: number): number => (time < SHOW.explodes ? 0 : 1 - smooth(SHOW.shakes + 0.1, SHOW.isClean, time));

// Where it hangs in the end: to the upper right of the hole, seen from its middle, and not off the screen.
const PERCH_ANGLE = -0.72;
const PERCH_DISTANCE = 172;
const PERCH_MARGIN = 72;
const FLUNG_OUT = 34;
// Turned like this it looks at the viewer and to the left, where the hole is now.
const FACING_LEFT = 0.6;

// Up to the moment it is gone: it holds on to its branch by its beam, loses both, is flung over the hole
// to the other side, is caught there by its beam again, and is pulled in.
const figureBefore = (time: number, stage: LickStage, skin: string): FigureState => {
    const figure = lickFigure(time, null, skin);
    const fear = smooth(SHOW.opens, SHOW.isOpen + 0.3, time);
    const flung = smooth(SHOW.losesHold, SHOW.isFlung, time);
    const isLoose = flung > 0 ? 1 : 0;
    const gone = clamp01((time - SHOW.swallowsChameleon) / (SHOW.swallowed - SHOW.swallowsChameleon));
    const { feet, target } = stage;
    const from = { x: feet.x - target.x, y: feet.y - target.y };
    // Always over the top, the way the light turns, wherever it sat.
    const start = Math.atan2(from.y, from.x);
    const startAngle = start > PERCH_ANGLE ? start - 2 * Math.PI : start;
    const far = Math.min(PERCH_DISTANCE, (stage.width - PERCH_MARGIN - target.x) / Math.cos(PERCH_ANGLE));
    const angle = lerp(startAngle, PERCH_ANGLE, flung) + 0.05 * flung * Math.sin(time * 5) + 1.3 * gone ** 1.6;
    const distance = (lerp(Math.hypot(from.x, from.y), far, flung) + FLUNG_OUT * Math.sin(Math.PI * flung) + 4 * flung * Math.sin(time * 9)) * (1 - gone ** 1.8);
    const place = around(target, angle, distance);
    return {
        ...figure,
        press: figure.press - 0.1 * fear * (1 - gone) + 0.03 * fear * Math.sin(time * 38),
        pose: {
            ...figure.pose,
            turn: lerp(FACING, FACING_LEFT, smooth(0.3, 0.8, flung)) * (figure.pose.turn / FACING),
            stepPhase: time * 3.4, stepAmount: Math.max(0.35 * fear, isLoose),
            sway: figure.pose.sway + 16 * fear * Math.sin(time * 27),
            strain: 0.75 * fear * (1 - 0.6 * Math.sin(Math.PI * flung)),
            look: 0.55 + 0.45 * fear,
        },
        mouthOpen: figure.mouthOpen * (1 + 0.25 * fear + 0.35 * Math.sin(Math.PI * flung)),
        flight: {
            feet: place, size: Math.max(0, (1 + 0.3 * Math.sin(Math.PI * flung)) * (1 - gone ** 1.7)),
            // Head over heels once round while it flies.
            turn: (flung < 1 ? 360 * flung : 0) + 7 * flung * Math.sin(time * 7) - 200 * gone ** 1.6,
            stretch: 0.12 * flung * (1 - gone) + 1.3 * smooth(0, 0.6, gone),
            along: ((Math.atan2(target.y - place.y, target.x - place.x) * 180) / Math.PI + 360) % 360,
        },
    };
};

// After the explosion: it drops from above, lands hard, coughs, shakes itself and turns back.
const figureAfter = (time: number, stage: LickStage, skin: string): FigureState => {
    const fallen = clamp01((time - SHOW.falls) / (SHOW.lands - SHOW.falls));
    const landed = time - SHOW.lands;
    const cough = time - SHOW.coughs;
    const shake = smooth(SHOW.shakes, SHOW.shakes + 0.1, time) * (1 - smooth(SHOW.isClean - 0.15, SHOW.isClean, time));
    let press = landed > 0 ? 0.36 * Math.exp(-6 * landed) * Math.cos(landed * 19) : -0.14 * fallen;
    if (cough > -0.16 && cough < 0.35) press += cough < 0 ? 0.1 * smooth(-0.16, 0, cough) : 0.1 - 0.24 * smooth(0, 0.07, cough) + 0.14 * smooth(0.1, 0.35, cough);
    const turnedBack = smooth(SHOW.turnsBack, SHOW.turnsBack + TURN_BACK_SECONDS, time);
    const eyesShut = (landed > 0 && landed < 0.22) || (cough > -0.08 && cough < 0.24) || shake > 0.3 || (turnedBack > 0.15 && turnedBack < 0.7);
    const top = -40 * stage.unit;
    return {
        skin: mixColors(skin, SOOT, sootAt(time)),
        press,
        mouthOpen: cough > 0 ? smooth(0, 0.05, cough) * (1 - smooth(0.14, 0.24, cough)) : 0,
        pose: {
            ...RESTING_POSE,
            turn: FACING * (1 - turnedBack) + 0.05 * shake * Math.sin(time * 46),
            stepPhase: time * 3, stepAmount: landed < 0 ? 0.9 : 0.5 * smooth(0, 0.2, turnedBack) * (1 - smooth(0.8, 1, turnedBack)),
            sway: (landed > 0 ? 20 * Math.exp(-4 * landed) * Math.sin(landed * 24) : 24 * Math.sin(time * 20)) + 26 * shake * Math.sin(time * 46),
            eyesOpen: eyesShut ? 0 : 1,
        },
        flight: {
            feet: { x: stage.feet.x + 2.4 * shake * Math.sin(time * 46), y: lerp(top, stage.feet.y, fallen * fallen) },
            size: 1, turn: 8 * (1 - fallen) * Math.sin(time * 11) + 5 * shake * Math.sin(time * 46 + 1),
        },
    };
};

// A small cough, a last wisp of smoke, and the soot that flies off as it shakes itself.
const sootShapes = (time: number, stage: LickStage, mouth: ScreenPoint): StageShape[] => {
    const shapes: StageShape[] = [];
    const puff = (key: string, place: ScreenPoint, size: number, opacity: number, fill = SMOKE): void => {
        if (size > 0.2 && opacity > 0.01) shapes.push({ key, d: circlePath(place, size), fill, opacity });
    };
    const cough = time - SHOW.coughs;
    if (cough > 0 && cough < 0.9) {
        const way = 1 - (1 - cough / 0.9) ** 2;
        for (let index = 0; index < 4; index++) {
            puff(`cough${index}`, { x: mouth.x + (index - 1.5) * 11 * way + 5 * way, y: mouth.y + (10 - (index % 2) * 11) * way - 16 * way * way }, (4 + 3 * scatter(index)) * smooth(0, 0.2, way) * (1.5 - 0.5 * way), 0.75 * (1 - way ** 2));
        }
    }
    const smoking = time - SHOW.lands - 0.1;
    if (smoking > 0 && time < SHOW.shakes + 0.6) {
        for (let index = 0; index < 3; index++) {
            const way = (smoking * 0.9 + index / 3) % 1;
            if (smoking * 0.9 + index / 3 < 1 && index > 0 && way > smoking * 0.9 + 0.01) continue;
            puff(`wisp${index}`, { x: stage.feet.x + 6 * Math.sin(way * 6 + index * 2), y: stage.feet.y - 50 * stage.unit - 34 * way }, 2 + 4.5 * way, 0.6 * smooth(0, 0.2, way) * (1 - way) * (1 - smooth(SHOW.shakes, SHOW.shakes + 0.5, time)));
        }
    }
    const shaken = time - SHOW.shakes;
    if (shaken > 0.05 && shaken < 1.1) {
        for (let index = 0; index < 14; index++) {
            const age = shaken - 0.05 - 0.4 * scatter(index);
            if (age <= 0 || age > 0.55) continue;
            const angle = -Math.PI * (0.05 + 0.9 * scatter(index + 15));
            puff(`soot${index}`, { x: stage.feet.x + Math.cos(angle) * (14 + 95 * age), y: stage.feet.y - 26 * stage.unit + Math.sin(angle) * (14 + 60 * age) + 150 * age * age }, 1.4 + 2.2 * scatter(index + 33), 1 - (age / 0.55) ** 2, SOOT);
        }
    }
    return shapes;
};

/**
 * The show at one moment.
 * @param time - Seconds since the start
 * @param stage - Where everything is
 * @param colors - The user's colours
 * @param bits - The colours of what flies about
 * @returns The shapes to paint, back to front
 */
export const blackHoleShapes = (time: number, stage: LickStage, colors: LickColors, bits: BitColors): StageShape[] => {
    if (time < SHOW.explodes) {
        const figure = figureBefore(time, stage, colors.skin);
        const mouth = mouthPlace(figure, stage);
        const isThere = time < SHOW.swallowed;
        const { around: space, hole, near } = holeShapes(time, stage, bits);
        const laser = isThere ? laserShapes(time, mouth, stage.target) : [];
        const chameleon = isThere ? figureShapes(figure, stage) : [];
        // The laser comes out of its mouth, so it is always in front of the chameleon. The hole lies over the
        // beam that tore it open; on the other side the beam comes from the front and falls right into the dark.
        if (time < SHOW.losesHold + TEARS_SECONDS) return [...space, ...chameleon, ...laser, ...hole, ...near];
        if (time < SHOW.isFlung) return [...space, ...hole, ...near, ...chameleon];
        return [...space, ...hole, ...chameleon, ...laser, ...near];
    }
    const figure = figureAfter(time, stage, colors.skin);
    return [
        ...(time > SHOW.falls ? figureShapes(figure, stage) : []),
        ...sootShapes(time, stage, mouthPlace(figure, stage)),
        ...blastShapes(time, stage, bits),
    ];
};

/**
 * The show cut short by a tap: everything stays as it was at that moment and shrinks away, while the
 * chameleon goes back to its branch.
 * @param cutAt - When it was cut, in seconds since the start
 * @param since - Seconds since the cut
 * @param stage - Where everything is
 * @param colors - The user's colours
 * @returns The shapes to paint, back to front
 */
export const cutShapes = (cutAt: number, since: number, stage: LickStage, colors: LickColors): StageShape[] => {
    const back = smooth(0, CUT_SECONDS, since);
    const isBefore = cutAt < SHOW.explodes;
    const figure = isBefore ? figureBefore(cutAt, stage, colors.skin) : figureAfter(cutAt, stage, colors.skin);
    const from = figure.flight ?? { feet: stage.feet, size: 1, turn: 0 };
    const shapes: StageShape[] = [];
    const radius = holeRadius(cutAt) * (1 - back);
    if (radius > 1) shapes.push({ key: 'edge', d: circlePath(stage.target, radius * 1.09), fill: '#FFF3DC' }, { key: 'core', d: circlePath(stage.target, radius), fill: '#0B0910' });
    // Back on the branch it blinks and turns round to where it looked before.
    const settled = since - CUT_SECONDS;
    const pose = settled < 0 ? { ...figure.pose, turn: lerp(figure.pose.turn, FACING, back) } : {
        ...RESTING_POSE, turn: FACING * (1 - smooth(0.35, 0.75, settled)), eyesOpen: settled < 0.15 ? 0 : 1, sway: 14 * Math.exp(-4 * settled) * Math.sin(settled * 22),
        stepAmount: 0.5 * smooth(0.35, 0.45, settled) * (1 - smooth(0.65, 0.78, settled)),
    };
    shapes.push(...figureShapes({
        skin: mixColors(colors.skin, SOOT, isBefore ? 0 : sootAt(cutAt) * (1 - back)), pose,
        mouthOpen: figure.mouthOpen * (1 - back),
        press: settled < 0 ? figure.press * (1 - back) : 0.2 * Math.exp(-6 * settled) * Math.cos(settled * 18),
        flight: { feet: { x: lerp(from.feet.x, stage.feet.x, back), y: lerp(from.feet.y, stage.feet.y, back) }, size: lerp(from.size, 1, back), turn: from.turn * (1 - back) },
    }, stage));
    return shapes;
};

/** Seconds after a cut until everything is as it was before. */
export const CUT_ENDS = CUT_SECONDS + 0.85;
