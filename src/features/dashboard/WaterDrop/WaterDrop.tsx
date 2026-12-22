import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { chameleonTones } from '@shared/Chameleon';
import { useReducedMotion } from '@shared/useReducedMotion';
import DropWater from './DropWater';
import { EYES, EYE_RADIUS, LEVEL_MS, LID_WIDTH, PUPIL_OFFSET, PUPIL_RADIUS, RESTING_SPARKLES, SPARKLE, VIEW_HEIGHT, VIEW_WIDTH, blinkingEye, smilingEye } from './dropShape';
import {
    BLINK_MS, BODY_SWAY, FACE_PIVOT, FACE_TURN, FACE_X, FACE_Y, LIDS, PUPILS, ROCK_PIVOT,
    RUN_WATCH_EXTRA_MS, SPARKLES, SPARKLE_MS, SWAY_MS, WATCH, WATCH_MS, WOBBLE_MS, WOBBLE_PIVOT, WOBBLE_PRESS, WOBBLE_TILT, WOBBLE_WIDENS, gazeAt, glanceTracks,
} from './dropMotion';
import type { Track } from './dropMotion';
import { eyeWhite } from './waterColors';
import { useLoop } from './waveDrift';

/** Filling up or emptying in one go. */
export interface DropRun {
    /** How full the drop is at its end, 0 to 1. */
    fill: number;
    /** How long it takes, in ms. */
    durationMs: number;
}

/** Props of {@link WaterDrop}. */
export interface WaterDropProps {
    /** How full the drop is, 0 to 1. */
    fill: number;
    /** While `fill` counts towards a value further off: the water moves there in one go. */
    run?: DropRun | null;
    /** The accent colour the water takes. */
    color: string;
    /** The colour of the surface the drop lies on: it covers the water outside the drop. */
    background: string;
    /** Width in points; the height follows the drawing. */
    width: number;
}

const VIEW_BOX = `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`;
// A sparkle's own box reaches this far around its middle.
const SPARKLE_REACH = 10;

const follow = (way: Animated.Value, { times, values }: Track, change: (value: number) => number = (value) => value): Animated.AnimatedInterpolation<number> =>
    way.interpolate({ inputRange: times, outputRange: values.map(change) });
const turn = (way: Animated.Value, { times, values }: Track): Animated.AnimatedInterpolation<string> =>
    way.interpolate({ inputRange: times, outputRange: values.map((degrees) => `${degrees.toFixed(4)}deg`) });

const play = (way: Animated.Value, duration: number): void => {
    way.setValue(0);
    Animated.timing(way, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }).start();
};

/**
 * The water card's drop (#257), a relative of the chameleon: flat, with its eyes and a tip that leans
 * like its leaf (iOS, Android; the web draws its own in WaterDrop.web.tsx). It fills with water in the
 * accent colour as glasses are drunk, and wobbles with each while it watches the water rise. In
 * between it blinks and glances at the water. Once the goal is reached it lays its head from side to
 * side with its eyes happily closed, and sparkles rise beside it. With less motion asked for it
 * keeps still.
 * @param props - Component props, see {@link WaterDropProps}
 * @returns The drawing
 */
const WaterDrop = ({ fill, run = null, color, background, width }: WaterDropProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    // Its joy waits until a run has arrived, and ends as soon as it is emptied.
    const isRunning = run !== null;
    const runMs = run?.durationMs;
    const reached = fill >= 1 && !isRunning;
    const unit = width / VIEW_WIDTH;
    const size = { width, height: VIEW_HEIGHT * unit };
    const tones = chameleonTones(color);
    const pivot = ({ x, y }: { x: number; y: number }) => ({ transformOrigin: [x * unit, y * unit, 0] });

    const sway = useLoop(SWAY_MS, reached && !reducedMotion);
    const rise = useLoop(SPARKLE_MS, reached && !reducedMotion);
    const blink = useLoop(BLINK_MS, !reached && !reducedMotion);

    // It wobbles when it gets fuller, not when it first appears or a glass is taken back; after a run
    // once, when it has arrived, not with every glass on the way (#388).
    const wobble = useRef(new Animated.Value(0)).current;
    const watch = useRef(new Animated.Value(0)).current;
    const lastFill = useRef(fill);
    useEffect(() => {
        if (isRunning) return;
        const isFuller = fill > lastFill.current;
        lastFill.current = fill;
        if (!isFuller || reducedMotion) return;
        play(wobble, WOBBLE_MS);
        play(watch, WATCH_MS);
    }, [fill, isRunning, reducedMotion, watch, wobble]);

    // In one go up or down it watches all the way.
    useEffect(() => {
        if (runMs !== undefined && !reducedMotion) play(watch, runMs + RUN_WATCH_EXTRA_MS);
    }, [reducedMotion, runMs, watch]);

    const wobbling = {
        ...pivot(WOBBLE_PIVOT),
        transform: [
            { rotate: turn(wobble, WOBBLE_TILT) },
            { scaleX: follow(wobble, WOBBLE_PRESS, (press) => 1 + WOBBLE_WIDENS * press) },
            { scaleY: follow(wobble, WOBBLE_PRESS, (press) => 1 - press) },
        ],
    };
    const rocking = { ...pivot(ROCK_PIVOT), transform: [{ rotate: turn(sway, BODY_SWAY) }] };
    const facing = {
        ...pivot(FACE_PIVOT),
        transform: [{ translateX: follow(sway, FACE_X, (x) => x * unit) }, { translateY: follow(sway, FACE_Y, (y) => y * unit) }, { rotate: turn(sway, FACE_TURN) }],
    };
    // Watching the water rise comes before the glances, so that the two never add up.
    const glance = glanceTracks(fill);
    const rising = gazeAt(fill, 0);
    const lookAway = (idle: Track, watched: number): Animated.AnimatedNode => Animated.add(
        Animated.multiply(follow(blink, idle, (value) => value * unit), follow(watch, WATCH, (share) => 1 - share)),
        follow(watch, WATCH, (share) => share * watched * unit),
    );
    const looking = { transform: [{ translateX: lookAway(glance.x, rising.x) }, { translateY: lookAway(glance.y, rising.y) }] };
    const lids = (eyeLine: (x: number, y: number) => string): ReactElement[] => EYES.map(({ x, y }) => (
        <Path key={x} d={eyeLine(x, y)} fill="none" stroke={tones.ink} strokeWidth={LID_WIDTH} strokeLinecap="round" />
    ));

    return (
        <View style={size}>
            <Animated.View style={[size, wobbling]}>
                <Animated.View style={[size, rocking]}>
                    <DropWater fill={run?.fill ?? fill} riseMs={Math.max(LEVEL_MS, run?.durationMs ?? 0)} color={color} background={background} width={width} />
                    <Animated.View style={[styles.layer, size, facing]}>
                        <Svg {...size} viewBox={VIEW_BOX} style={styles.layer}>
                            {EYES.map(({ x, y }) => <Circle key={x} cx={x} cy={y} r={EYE_RADIUS} fill={eyeWhite(color)} />)}
                            {reached ? <G testID="water-smile">{lids(smilingEye)}</G> : null}
                        </Svg>
                        {reached ? null : (
                            <>
                                <Animated.View style={[styles.layer, size, { opacity: follow(blink, PUPILS) }, looking]}>
                                    <Svg {...size} viewBox={VIEW_BOX}>
                                        {EYES.map(({ x, y }) => <Circle key={x} cx={x + PUPIL_OFFSET.x} cy={y + PUPIL_OFFSET.y} r={PUPIL_RADIUS} fill={tones.ink} />)}
                                    </Svg>
                                </Animated.View>
                                <Animated.View style={[styles.layer, size, { opacity: follow(blink, LIDS) }]}>
                                    <Svg {...size} viewBox={VIEW_BOX}>{lids(blinkingEye)}</Svg>
                                </Animated.View>
                            </>
                        )}
                    </Animated.View>
                </Animated.View>
            </Animated.View>
            {reached && reducedMotion ? (
                <Svg {...size} viewBox={VIEW_BOX} style={styles.layer}>
                    {RESTING_SPARKLES.map(({ x, y, size: scale }) => (
                        <Path key={x} d={SPARKLE} transform={`translate(${x} ${y}) scale(${scale})`} fill={tones.main} testID="water-sparkle" />
                    ))}
                </Svg>
            ) : null}
            {reached && !reducedMotion ? SPARKLES.map((sparkle, index) => (
                <Animated.View
                    key={index}
                    style={[styles.layer, {
                        opacity: follow(rise, sparkle.opacity),
                        transform: [
                            { translateX: follow(rise, sparkle.x, (x) => (x - SPARKLE_REACH) * unit) },
                            { translateY: follow(rise, sparkle.y, (y) => (y - SPARKLE_REACH) * unit) },
                            { scale: follow(rise, sparkle.scale) },
                        ],
                    }]}
                    testID="water-sparkle"
                >
                    <Svg
                        width={2 * SPARKLE_REACH * unit}
                        height={2 * SPARKLE_REACH * unit}
                        viewBox={`${-SPARKLE_REACH} ${-SPARKLE_REACH} ${2 * SPARKLE_REACH} ${2 * SPARKLE_REACH}`}
                    >
                        <Path d={SPARKLE} fill={tones.main} />
                    </Svg>
                </Animated.View>
            )) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    layer: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
});

export default WaterDrop;
