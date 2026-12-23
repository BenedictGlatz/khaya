import React, { memo, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tapFeedback } from '@core/haptics';
import { createLogger } from '@core/logger';
import { playSound, stopSounds } from '@core/sound';
import HapticDrag from '@shared/HapticDrag';
import { useTheme } from '@theme/ThemeContext';
import { HIT_AT, PULL_OFF } from './lickMotion';
import type { LickInput, LickRelease } from './lickMotion';
import { soundsBetween } from './lickCues';
import { createLickScene } from './lickScene';
import { endLick, showPageFrame, useLick } from './lickStore';
import type { Lick } from './lickStore';
import { CUT_SECONDS } from './suction';
import { clamp01, smooth } from './stage';
import type { LickStage, StageShape } from './stage';

const logger = createLogger('LickHost');

// A frame that comes late counts as no longer than this, so nothing jumps after a hiccup.
const LONGEST_FRAME_MS = 50;
// The tongue hits this far below the mouth, but neither at the very top nor under the bottom bar.
const HIT_BELOW = 173;
const HIGHEST_HIT = 0.3;
const LOWEST_HIT = 0.68;
const HIT_ACROSS = 0.515;
// A finger that moved less than this only tapped.
const TAP_SLOP = 24;
const NO_DRAG = { x: 0, y: 0 };
// Without this the browser scrolls the page while the tongue is pulled.
const noBrowserGestures = Platform.OS === 'web' ? ({ touchAction: 'none' } as ViewStyle) : null;

const stageFor = (lick: Lick, origin: { x: number; y: number }, width: number, height: number): LickStage => {
    const feet = { x: lick.feet.x - origin.x, y: lick.feet.y - origin.y };
    return {
        width, height, feet, unit: lick.unit,
        target: { x: width * HIT_ACROSS, y: Math.min(height * LOWEST_HIT, Math.max(height * HIGHEST_HIT, feet.y + HIT_BELOW)) },
    };
};

// Painted again only when it changes: most pieces of the broken glass just lie there.
const Shape = memo(({ d, fill, stroke, strokeWidth, opacity, fillOpacity, strokeOpacity, transform }: Omit<StageShape, 'key'>): ReactElement => (
    <Path
        d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} fillOpacity={fillOpacity}
        strokeOpacity={strokeOpacity} transform={transform} strokeLinecap="round" strokeLinejoin="round"
    />
));
Shape.displayName = 'LickShape';

const LickLayer = ({ lick }: { lick: Lick }): ReactElement => {
    const { colors } = useTheme();
    const layer = useRef<View>(null);
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    const [shapes, setShapes] = useState<StageShape[]>([]);
    const input = useRef<LickInput>({ release: null, drag: NO_DRAG });
    const clock = useRef(0);
    const letsGoFrom = useRef(Infinity);
    const grip = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        let frame: number | null = null;
        let isGone = false;
        layer.current?.measureInWindow((x, y, width, height) => {
            if (isGone) return;
            const stage = stageFor(lick, { x, y }, width, height);
            const scene = createLickScene(lick.kind, stage, {
                skin: colors.primary, heart: colors.protein,
                bits: [colors.primary, colors.protein, colors.carbs, colors.fat, colors.text],
            });
            const hole = { x: stage.target.x + x, y: stage.target.y + y };
            letsGoFrom.current = scene.canLetGoFrom;
            setSize({ width, height });
            let lastTime: number | null = null;
            let soundsUntil = -1;
            const tick = (now: number): void => {
                clock.current += lastTime === null ? 0 : Math.min(now - lastTime, LONGEST_FRAME_MS) / 1000;
                lastTime = now;
                const time = clock.current;
                if (!input.current.release && time >= scene.letsGoAt) input.current = { release: { by: 'time', at: time, drag: NO_DRAG }, drag: NO_DRAG };
                try {
                    if (scene.isOverAt(time, input.current)) {
                        endLick();
                        return;
                    }
                    setShapes(scene.shapesAt(time, input.current));
                    soundsBetween(lick.kind, input.current.release, soundsUntil, time).forEach((sound) => {
                        // Cut short, the long track of the black hole ends here.
                        if (sound === 'back') stopSounds('chameleon');
                        playSound(sound);
                    });
                    soundsUntil = time;
                    if (scene.effect !== 'none') {
                        // Cut short, the black hole stands still and lets everything go back.
                        const cutAt = scene.effect === 'blackHole' ? input.current.release?.at : undefined;
                        const strength = cutAt === undefined ? 1 : 1 - smooth(0, 1, clamp01((time - cutAt) / CUT_SECONDS));
                        showPageFrame({ effect: scene.effect, time: cutAt ?? time, hole, strength });
                    }
                } catch (error) {
                    // It is only a joke: whatever goes wrong in it, the app goes on.
                    logger.error('The lick was ended early:', error);
                    endLick();
                    return;
                }
                frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        });
        return () => {
            isGone = true;
            if (frame !== null) cancelAnimationFrame(frame);
            stopSounds('chameleon');
        };
    // Colours that change in the middle of it are no reason to start again.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [lick]);

    const letGo = (by: LickRelease['by']): void => {
        if (input.current.release || clock.current < letsGoFrom.current) return;
        tapFeedback();
        const { drag } = input.current;
        input.current = { release: { by, at: clock.current, drag }, drag };
    };
    const onGrant = ({ nativeEvent }: GestureResponderEvent): void => {
        grip.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
    };
    const onMove = ({ nativeEvent }: GestureResponderEvent): void => {
        if (!grip.current || input.current.release || clock.current < Math.max(HIT_AT, letsGoFrom.current)) return;
        const drag = { x: nativeEvent.pageX - grip.current.x, y: nativeEvent.pageY - grip.current.y };
        input.current = { release: null, drag };
        if (Math.hypot(drag.x, drag.y) > PULL_OFF) letGo('swipe');
    };
    const onRelease = (): void => {
        const { drag } = input.current;
        letGo(Math.hypot(drag.x, drag.y) > TAP_SLOP ? 'swipe' : 'tap');
        grip.current = null;
    };

    return (
        // Catches every touch meanwhile, so nothing is pressed by accident. Pure decoration for a screen reader.
        <View
            ref={layer} style={[StyleSheet.absoluteFill, styles.layer, noBrowserGestures]} testID="lick-layer"
            accessible={false} aria-hidden importantForAccessibility="no-hide-descendants"
            onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
            onResponderGrant={onGrant} onResponderMove={onMove} onResponderRelease={onRelease}
        >
            {size ? (
                <Svg width={size.width} height={size.height} viewBox={`0 0 ${size.width} ${size.height}`} pointerEvents="none">
                    {shapes.map(({ key, ...shape }) => <Shape key={key} {...shape} />)}
                </Svg>
            ) : null}
            {/* Tapped or pulled, the tongue can be felt, on a muted iPhone too. */}
            <HapticDrag />
        </View>
    );
};

/**
 * The layer over the whole app on which the chameleon licks the screen. Everything happens on it; the
 * app underneath is only moved about for a moment, never changed. Empty while there is no lick.
 * @returns The layer, or nothing
 */
const LickHost = (): ReactElement | null => {
    const lick = useLick();
    return lick ? <LickLayer lick={lick} /> : null;
};

const styles = StyleSheet.create({
    layer: { overflow: 'hidden' },
});

export default LickHost;
