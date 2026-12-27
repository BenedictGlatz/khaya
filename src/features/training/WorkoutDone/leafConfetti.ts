// The leaves that burst out behind the chameleon and sail down. Where each flies is drawn by lot once, the same every time, so that the
// picture is always as balanced as in the design.
import { Easing } from 'react-native';
import { between, blend } from '../TrainingTree/treeMotion';

const BURST = Easing.bezier(0.1, 0.8, 0.3, 1);
// Out of the standstill at the top of its flight into an even fall.
const FALL = Easing.bezier(0.4, 0, 0.8, 0.8);

const COUNT = 34;
const SEED = 5;
const BURST_AT = 420;
const BURST_MS = 620;
// The leaves leave the picture one after the other, the last one just before the circle shrinks.
const FIRST_OUT = 2650;
const LAST_OUT = 3450;
// So far below the edge that nothing of the largest is left.
const BELOW_EDGE = 40;
// They swing to and fro on their way down.
const SWING_MS = 1500;

/** One leaf, or one of the dots between them. Places are in points from the middle of the burst. */
export interface ConfettiPiece {
    isDot: boolean;
    /** Which of the colours it has, counted on and on. */
    color: number;
    start: number;
    /** When it has sailed out of the picture. */
    end: number;
    /** Where the burst takes it, and how far to the side it drifts from there. */
    out: { x: number; y: number };
    drift: number;
    /** How far it swings, and where in its swing it begins, 0 to 1. */
    swing: number;
    swingFrom: number;
    /** In degrees, by the end of the burst. */
    turn: number;
    scale: number;
}

// A small generator of numbers from 0 to 1 that always gives the same row.
const lots = (seed: number): ((from: number, to: number) => number) => {
    let state = seed;
    return (from, to) => {
        state = (state * 16807) % 2147483647;
        return from + (to - from) * (state / 2147483647);
    };
};

const draw = (): ConfettiPiece[] => {
    const lot = lots(SEED * 7919);
    return Array.from({ length: COUNT }, (_, index) => {
        // Evenly all around, but not exactly.
        const angle = (2 * Math.PI * (index + lot(-0.3, 0.3))) / COUNT;
        const distance = lot(150, 330);
        const out = { x: Math.cos(angle) * distance * 0.62, y: Math.sin(angle) * distance - 110 };
        return {
            isDot: index % 4 === 0,
            color: index,
            start: BURST_AT + lot(0, 120),
            end: lot(FIRST_OUT, LAST_OUT),
            out,
            // They drift apart, and leave the words free.
            drift: out.x * 0.4 + lot(-24, 24),
            swing: lot(6, 16),
            swingFrom: lot(0, 1),
            turn: lot(-260, 260),
            scale: lot(0.75, 1.35),
        };
    });
};

/** All pieces, see {@link confettiFrame} for where they are. */
export const CONFETTI: readonly ConfettiPiece[] = draw();

/** A piece at a moment. */
export interface ConfettiFrame {
    x: number;
    y: number;
    turn: number;
    scale: number;
}

/**
 * Where a piece is.
 * @param piece - The piece
 * @param ms - Milliseconds since "Done!" began
 * @param bottom - The lower edge of the screen, from the middle of the burst
 * @returns See {@link ConfettiFrame}; null before it bursts out and after it is gone
 */
export const confettiFrame = (piece: ConfettiPiece, ms: number, bottom: number): ConfettiFrame | null => {
    const { start, end, out, drift, swing, swingFrom, turn, scale } = piece;
    if (ms <= start || ms >= end) return null;
    const flown = between(ms, start, start + BURST_MS, BURST);
    const fallen = between(ms, start + BURST_MS, end, FALL);
    const swung = Math.sin(2 * Math.PI * (ms / SWING_MS + swingFrom)) * swing * Math.min(1, fallen * 5);
    return {
        x: out.x * flown + drift * fallen + swung,
        y: blend(out.y * flown, bottom + BELOW_EDGE, fallen),
        turn: turn * (flown + 1.3 * fallen),
        scale: scale * flown,
    };
};
