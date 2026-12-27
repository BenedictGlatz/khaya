// The leaves that burst out behind the chameleon and sail down. Where each flies is drawn by lot once, the same every time, so that the
// picture is always as balanced as in the design.
import { Easing } from 'react-native';
import { between, blend } from '../TrainingTree/treeMotion';

const BURST = Easing.bezier(0.1, 0.8, 0.3, 1);
const FALL = Easing.bezier(0.45, 0.05, 0.7, 0.7);

const COUNT = 34;
const SEED = 5;
const BURST_AT = 420;
const BURST_MS = 620;
const FALLEN_AT = 2500;
const GONE_AT = 2750;

/** One leaf, or one of the dots between them. Places are in points from the middle of the burst. */
export interface ConfettiPiece {
    isDot: boolean;
    /** Which of the colours it has, counted on and on. */
    color: number;
    start: number;
    /** Where the burst takes it, and where it has fallen to. */
    out: { x: number; y: number };
    down: { x: number; y: number };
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
            out,
            // They drift apart, and leave the words free.
            down: { x: out.x * 1.4 + lot(-24, 24), y: out.y + lot(120, 240) },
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
    opacity: number;
}

/**
 * Where a piece is.
 * @param piece - The piece
 * @param ms - Milliseconds since "Done!" began
 * @returns See {@link ConfettiFrame}; null before it bursts out and after it is gone
 */
export const confettiFrame = (piece: ConfettiPiece, ms: number): ConfettiFrame | null => {
    const { start, out, down, turn, scale } = piece;
    if (ms <= start || ms >= GONE_AT) return null;
    const flown = between(ms, start, start + BURST_MS, BURST);
    const fallen = between(ms, start + BURST_MS, FALLEN_AT, FALL);
    return {
        x: blend(out.x * flown, down.x, fallen),
        y: blend(out.y * flown, down.y, fallen),
        turn: turn * (flown + 0.9 * fallen),
        scale: scale * flown,
        opacity: 1 - between(ms, FALLEN_AT, GONE_AT, Easing.linear),
    };
};
