import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { chameleonTones } from '@shared/Chameleon';
import { useReducedMotion } from '@shared/useReducedMotion';
import DropWater from './DropWater.web';
import { EYES, EYE_RADIUS, LEVEL_MS, LID_WIDTH, PUPIL_OFFSET, PUPIL_RADIUS, RESTING_SPARKLES, SPARKLE, VIEW_HEIGHT, VIEW_WIDTH, blinkingEye, smilingEye } from './dropShape';
import {
    BLINK_MS, BODY_SWAY, FACE_PIVOT, FACE_TURN, FACE_X, FACE_Y, LIDS, PUPILS, ROCK_PIVOT,
    RUN_WATCH_EXTRA_MS, SPARKLES, SPARKLE_MS, SWAY_MS, WATCH, WATCH_MS, WOBBLE_MS, WOBBLE_PIVOT, WOBBLE_PRESS, WOBBLE_TILT, WOBBLE_WIDENS, gazeAt, glanceTracks,
} from './dropMotion';
import type { Track } from './dropMotion';
import type { WaterDropProps } from './WaterDrop';
import { eyeWhite } from './waterColors';

const list = (values: readonly (number | string)[]): string => values.map((value) => (typeof value === 'number' ? value.toFixed(4) : value)).join(';');

// Movements that belong to the goal wait for it ("indefinite") and are started together once it is reached.
const AT_GOAL = 'indefinite';

interface MoveProps {
    kind: 'rotate' | 'translate' | 'scale';
    times: readonly number[];
    values: readonly (number | string)[];
    periodMs: number;
    /** When it starts; left out it starts with the page. */
    begin?: string;
}

const Move = ({ kind, times, values, periodMs, begin }: MoveProps): ReactElement => (
    <animateTransform attributeName="transform" type={kind} keyTimes={list(times)} values={list(values)} dur={`${periodMs}ms`} begin={begin} repeatCount="indefinite" />
);

const Fade = ({ track, periodMs, begin }: { track: Track; periodMs: number; begin?: string }): ReactElement => (
    <animate attributeName="opacity" keyTimes={list(track.times)} values={list(track.values)} dur={`${periodMs}ms`} begin={begin} repeatCount="indefinite" />
);

const pairs = (x: Track, y: Track): string[] => x.values.map((value, index) => `${value.toFixed(2)} ${(y.values[index] ?? 0).toFixed(2)}`);
const turns = (track: Track, { x, y }: { x: number; y: number }): string[] => track.values.map((degrees) => `${degrees.toFixed(3)} ${x} ${y}`);

const WOBBLE: Keyframe[] = WOBBLE_PRESS.values.map((press, index) => ({
    transform: `rotate(${(WOBBLE_TILT.values[index] ?? 0).toFixed(3)}deg) scale(${(1 + WOBBLE_WIDENS * press).toFixed(4)}, ${(1 - press).toFixed(4)})`,
}));

// Its look at the rising water, as a movement of the pupils.
// The gaze goes from the level at the start to the one at the end.
const watchFrames = (fromFill: number, toFill: number): Keyframe[] => {
    const spots = [fromFill, fromFill, toFill, toFill, toFill].map((fill) => gazeAt(fill, 0));
    return WATCH.times.map((offset, index) => {
        const { x, y } = spots[index] ?? { x: 0, y: 0 };
        const share = WATCH.values[index] ?? 0;
        return { offset, transform: `translate(${(x * share).toFixed(2)}px, ${(y * share).toFixed(2)}px)` };
    });
};

/**
 * The water card's drop (web), see WaterDrop.tsx for what it does. It is one SVG, so that no part can
 * leave its place while it moves (#374), and the browser runs every movement itself: a resting Start
 * page runs no JavaScript for it.
 * @param props - Component props, see {@link WaterDropProps}
 * @returns The drawing
 */
const WaterDrop = ({ fill, run = null, color, background, width }: WaterDropProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    // Its joy waits until a run has arrived, and ends as soon as it is emptied.
    const isRunning = run !== null;
    const reached = fill >= 1 && !isRunning;
    const celebrates = reached && !reducedMotion;
    const tones = chameleonTones(color);
    const drawing = useRef<SVGSVGElement>(null);
    const pupils = useRef<SVGGElement>(null);
    const glance = glanceTracks(fill);

    // It wobbles when it gets fuller, not when it first appears or a glass is taken back; after a run
    // once, when it has arrived, not with every glass on the way (#388).
    const lastFill = useRef(fill);
    useEffect(() => {
        if (isRunning) return;
        const isFuller = fill > lastFill.current;
        lastFill.current = fill;
        if (!isFuller || reducedMotion) return;
        drawing.current?.animate?.(WOBBLE, { duration: WOBBLE_MS });
        // While this runs it takes the place of the glances, so that the two never add up.
        pupils.current?.animate?.(watchFrames(fill, fill), { duration: WATCH_MS });
    }, [fill, isRunning, reducedMotion]);

    // In one go up or down it watches all the way; where it starts from is where it is then.
    const runFill = run?.fill;
    const runMs = run?.durationMs;
    const shownFill = useRef(fill);
    useEffect(() => {
        if (runFill === undefined || runMs === undefined || reducedMotion) return;
        pupils.current?.animate?.(watchFrames(shownFill.current, runFill), { duration: runMs + RUN_WATCH_EXTRA_MS });
    }, [reducedMotion, runFill, runMs]);
    useEffect(() => { shownFill.current = fill; }, [fill]);

    // Swaying and sparkles start from their beginning at the goal, not somewhere in the middle.
    useEffect(() => {
        if (!celebrates) return;
        drawing.current?.querySelectorAll<SVGAnimationElement>(`[begin="${AT_GOAL}"]`).forEach((movement) => movement.beginElement());
    }, [celebrates]);

    const lids = (eyeLine: (x: number, y: number) => string): ReactElement[] => EYES.map(({ x, y }) => (
        <path key={x} d={eyeLine(x, y)} fill="none" stroke={tones.ink} strokeWidth={LID_WIDTH} strokeLinecap="round" />
    ));

    return (
        <svg
            ref={drawing}
            width={width}
            height={(VIEW_HEIGHT * width) / VIEW_WIDTH}
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            style={{ display: 'block', overflow: 'visible', transformOrigin: `${(100 * WOBBLE_PIVOT.x) / VIEW_WIDTH}% ${(100 * WOBBLE_PIVOT.y) / VIEW_HEIGHT}%` }}
            aria-hidden
        >
            <g>
                {celebrates ? <Move kind="rotate" times={BODY_SWAY.times} values={turns(BODY_SWAY, ROCK_PIVOT)} periodMs={SWAY_MS} begin={AT_GOAL} /> : null}
                <DropWater fill={run?.fill ?? fill} riseMs={Math.max(LEVEL_MS, run?.durationMs ?? 0)} color={color} background={background} />
                <g>
                    {celebrates ? <Move kind="translate" times={FACE_X.times} values={pairs(FACE_X, FACE_Y)} periodMs={SWAY_MS} begin={AT_GOAL} /> : null}
                    <g>
                        {celebrates ? <Move kind="rotate" times={FACE_TURN.times} values={turns(FACE_TURN, FACE_PIVOT)} periodMs={SWAY_MS} begin={AT_GOAL} /> : null}
                        {EYES.map(({ x, y }) => <circle key={x} cx={x} cy={y} r={EYE_RADIUS} fill={eyeWhite(color)} />)}
                        {reached ? <g data-testid="water-smile">{lids(smilingEye)}</g> : (
                            <>
                                <g ref={pupils}>
                                    {reducedMotion ? null : <Move kind="translate" times={glance.x.times} values={pairs(glance.x, glance.y)} periodMs={BLINK_MS} />}
                                    {reducedMotion ? null : <Fade track={PUPILS} periodMs={BLINK_MS} />}
                                    {EYES.map(({ x, y }) => <circle key={x} cx={x + PUPIL_OFFSET.x} cy={y + PUPIL_OFFSET.y} r={PUPIL_RADIUS} fill={tones.ink} />)}
                                </g>
                                <g opacity={0}>
                                    {reducedMotion ? null : <Fade track={LIDS} periodMs={BLINK_MS} />}
                                    {lids(blinkingEye)}
                                </g>
                            </>
                        )}
                    </g>
                </g>
            </g>
            {reached && reducedMotion ? RESTING_SPARKLES.map(({ x, y, size }) => (
                <path key={x} d={SPARKLE} transform={`translate(${x} ${y}) scale(${size})`} fill={tones.main} data-testid="water-sparkle" />
            )) : null}
            {celebrates ? SPARKLES.map((sparkle, index) => (
                <g key={index} opacity={0} data-testid="water-sparkle">
                    <Fade track={sparkle.opacity} periodMs={SPARKLE_MS} begin={AT_GOAL} />
                    <Move kind="translate" times={sparkle.x.times} values={pairs(sparkle.x, sparkle.y)} periodMs={SPARKLE_MS} begin={AT_GOAL} />
                    <path d={SPARKLE} fill={tones.main}>
                        <Move kind="scale" times={sparkle.scale.times} values={sparkle.scale.values} periodMs={SPARKLE_MS} begin={AT_GOAL} />
                    </path>
                </g>
            )) : null}
        </svg>
    );
};

export default WaterDrop;
