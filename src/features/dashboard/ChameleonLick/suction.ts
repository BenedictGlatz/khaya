// How the pieces of the page (the greeting, each card, the bottom bar) fly into the black hole and
// come back out of the explosion. Only their place, size and turn change, never the pieces themselves.
import { glassJolt } from './glass';
import { around, backOut, clamp01, lerp, smooth } from './stage';
import type { ScreenPoint } from './stage';

/** What the lick does to the screen: only a shape on it, a broken pane, or a black hole. */
export type LickEffect = 'none' | 'glass' | 'blackHole';

/** When what happens in the black hole's show, in seconds since its start. */
export const SHOW = {
    opens: 1.75, isOpen: 2.25, firstPiece: 2.25, lastPiece: 3.5, pieceSeconds: 0.95,
    // The chameleon loses its beam, is flung round to the right, and is caught there by its beam again.
    losesHold: 3.6, isFlung: 4.5, isCaught: 4.72, swallowsChameleon: 5.1, swallowed: 5.65,
    collapses: 5.75, isPoint: 6.15, explodes: 6.4,
    piecesBack: 7.35, falls: 7.15, lands: 7.5, coughs: 7.95, shakes: 8.3, isClean: 8.9, turnsBack: 9.05, ends: 9.6,
} as const;

/** How long everything takes to jump back when the show is cut short, in seconds. */
export const CUT_SECONDS = 0.35;

/** Where one piece of the page is, relative to its own place. */
export interface PiecePose {
    x: number;
    y: number;
    /** In degrees. */
    turn: number;
    scale: number;
    /** How much longer it is drawn towards the hole (0 not at all), and in which direction, in degrees. */
    stretch: number;
    along: number;
}

const AT_HOME: PiecePose = { x: 0, y: 0, turn: 0, scale: 1, stretch: 0, along: 0 };
// On its way in, a piece goes round the hole this far (radians) and turns this far (degrees).
const SPIRAL = 2.1;
const SPIN = 150;
const LEANS_FROM = 0.45;
const BLAST_JOLT = 12;
// The side of a piece that is nearer to the hole is pulled harder, so it gets long and thin.
const LONGEST = 1.5;
// So small it cannot be seen, but still something the browser can scale back up.
const SMALLEST = 0.001;

/**
 * What stretching does to the two sides of something: what gets longer gets thinner.
 * @param stretch - How much longer it gets, 0 for not at all
 * @returns The scale along the pull and across it
 */
export const stretched = (stretch: number): { long: number; thin: number } => ({ long: 1 + stretch, thin: 1 / (1 + 0.75 * stretch) });

/**
 * Where a piece of the page is at a moment.
 * @param effect - What the lick does
 * @param time - Seconds since the start
 * @param middle - The middle of the piece when it is at home, on the screen
 * @param hole - Where the tongue hit the screen
 * @param order - Its place in the queue: 0 goes in first, 1 last
 * @returns How far it is from home
 */
export const piecePose = (effect: LickEffect, time: number, middle: ScreenPoint, hole: ScreenPoint, order: number): PiecePose => {
    if (effect === 'none') return AT_HOME;
    if (effect === 'glass') return { ...AT_HOME, ...glassJolt(time) };
    const starts = lerp(SHOW.firstPiece, SHOW.lastPiece, order);
    const away = { x: middle.x - hole.x, y: middle.y - hole.y };
    const distance = Math.hypot(away.x, away.y);
    const angle = Math.atan2(away.y, away.x);
    const side = away.x < 0 ? -1 : 1;
    if (time < SHOW.explodes) {
        // First it trembles and leans towards the hole, then it is torn off.
        const leans = smooth(SHOW.opens, starts, time);
        const way = clamp01((time - starts) / SHOW.pieceSeconds);
        const tremble = leans * (1 - way) * 1.6;
        const place = around(hole, angle + SPIRAL * way ** 1.6, distance * (1 - way ** 2.3) * (1 - 0.03 * leans));
        return {
            x: place.x - middle.x + tremble * Math.sin(time * 61 + order * 9),
            y: place.y - middle.y + tremble * Math.cos(time * 53 + order * 7),
            turn: side * LEANS_FROM * leans * Math.sin(time * 34 + order * 5) + SPIN * way ** 1.7,
            scale: Math.max(SMALLEST, (1 - way ** 1.5) * (1 - 0.02 * leans)),
            stretch: 0.04 * leans + LONGEST * smooth(0.05, 0.75, way),
            along: ((angle + SPIRAL * way ** 1.6) * 180) / Math.PI,
        };
    }
    // Out again: what went in last comes out first, shoots past its place and settles.
    const from = SHOW.explodes + 0.06 + 0.16 * (1 - order);
    const way = clamp01((time - from) / (SHOW.piecesBack - 0.2 - SHOW.explodes));
    const share = backOut(way);
    const jolt = BLAST_JOLT * Math.exp(-5 * (time - SHOW.explodes)) * (time < SHOW.piecesBack ? 1 : 0);
    return {
        x: -away.x * (1 - share) + jolt * Math.sin(time * 75),
        y: -away.y * (1 - share) + jolt * Math.cos(time * 63),
        turn: -side * 70 * (1 - way) ** 2 * Math.cos(way * 5),
        scale: Math.max(SMALLEST, lerp(0, 1, share)),
        // Flung out it is still long, and springs back into shape.
        stretch: 0.7 * (1 - way) ** 2 * Math.cos(way * 9),
        along: (angle * 180) / Math.PI,
    };
};
