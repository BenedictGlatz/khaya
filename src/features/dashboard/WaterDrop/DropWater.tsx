import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useReducedMotion } from '@shared/useReducedMotion';
import { BACK_WAVE_MS, DROP, FRONT_WAVE_MS, LEVEL_MS, STRIP_WIDTH, VIEW_HEIGHT, VIEW_WIDTH, WAVE, WAVE_BEND, WAVE_LENGTH, levelY } from './dropShape';
import { useWaveDrift } from './waveDrift';
import { waterColors } from './waterColors';

/** Props of {@link DropWater}. */
export interface DropWaterProps {
    /** How full the drop is, 0 to 1. */
    fill: number;
    /** The accent colour the water takes. */
    color: string;
    /** The colour of the surface the drop lies on. */
    background: string;
    /** Width in points; the height follows the drawing. */
    width: number;
}

// Everything but the drop: painted in the background's colour over the water, it cuts the drop out.
const AROUND_DROP = `M-1 -1 H${VIEW_WIDTH + 1} V${VIEW_HEIGHT + 1} H-1 Z ${DROP}`;
const WATER_ID = 'water-drop-water';

/**
 * The inside of the drop with its water (iOS, Android): the waves are views the native side moves,
 * under a sheet in the background's colour with a hole in the drop's shape. The web draws its own
 * in DropWater.web.tsx.
 * @param props - Component props, see {@link DropWaterProps}
 * @returns The drop's inside
 */
const DropWater = ({ fill, color, background, width }: DropWaterProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    const shades = waterColors(color);
    const unit = width / VIEW_WIDTH;
    const height = VIEW_HEIGHT * unit;
    const surfaceY = levelY(fill) * unit;

    const level = useRef(new Animated.Value(surfaceY)).current;
    useEffect(() => {
        if (reducedMotion) {
            level.setValue(surfaceY);
            return undefined;
        }
        const rise = Animated.timing(level, { toValue: surfaceY, duration: LEVEL_MS, easing: Easing.out(Easing.quad), useNativeDriver: false });
        rise.start();
        return () => rise.stop();
    }, [level, surfaceY, reducedMotion]);

    const frontDrift = useWaveDrift(-WAVE_LENGTH * unit, FRONT_WAVE_MS, !reducedMotion);
    const backDrift = useWaveDrift(WAVE_LENGTH * unit, BACK_WAVE_MS, !reducedMotion);
    // The front wave drifts left and starts at the drop's edge; the back wave drifts right.
    const strip = { width: STRIP_WIDTH * unit, height: (VIEW_HEIGHT + 2 * WAVE_BEND) * unit, top: -WAVE_BEND * unit };
    const stripView = `0 ${-WAVE_BEND} ${STRIP_WIDTH} ${VIEW_HEIGHT + 2 * WAVE_BEND}`;

    return (
        <View style={[styles.box, { width, height, backgroundColor: shades.empty }]}>
            <Animated.View style={[styles.layer, { transform: [{ translateY: level }] }]} testID="water-level">
                <Animated.View style={[styles.layer, strip, { left: -WAVE_LENGTH * unit }, backDrift]}>
                    <Svg width={strip.width} height={strip.height} viewBox={stripView}>
                        <Path d={WAVE} fill={shades.back} />
                    </Svg>
                </Animated.View>
                <Animated.View style={[styles.layer, strip, { left: 0 }, frontDrift]}>
                    <Svg width={strip.width} height={strip.height} viewBox={stripView}>
                        <Defs>
                            <LinearGradient id={WATER_ID} x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor={shades.top} />
                                <Stop offset="1" stopColor={shades.bottom} />
                            </LinearGradient>
                        </Defs>
                        <Path d={WAVE} fill={`url(#${WATER_ID})`} />
                    </Svg>
                </Animated.View>
            </Animated.View>
            <Svg width={width} height={height} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} style={styles.layer}>
                <Path d={AROUND_DROP} fill={background} fillRule="evenodd" />
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        overflow: 'hidden',
    },
    layer: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
});

export default DropWater;
