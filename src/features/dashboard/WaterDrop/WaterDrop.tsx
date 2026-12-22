import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Circle, Stop } from 'react-native-svg';
import { WHITE } from '@shared/Chameleon';
import { useReducedMotion } from '@shared/useReducedMotion';
import { mixColors } from '@theme/colorMix';
import { useWaveDrift } from './waveDrift';

/** Props of {@link WaterDrop}. */
export interface WaterDropProps {
    /** How full the drop is, 0 to 1. */
    fill: number;
    /** The accent colour the water takes. */
    color: string;
    /** The colour of the surface the drop lies on: it covers the water outside the drop. */
    background: string;
    /** Width in points; the height follows the drawing. */
    width: number;
}

// The drawing's own box and the drop's outline, as in the design.
const VIEW_WIDTH = 100;
const VIEW_HEIGHT = 124;
const DROP = 'M50 8 C 50 8 93 48 93 79 C 93 103 74 120 50 120 C 26 120 7 103 7 79 C 7 48 50 8 50 8 Z';
// Everything but the drop: painted in the background's colour over the water, it cuts the drop out.
const AROUND_DROP = `M-1 -1 H${VIEW_WIDTH + 1} V${VIEW_HEIGHT + 1} H-1 Z ${DROP}`;
// The water rises from the drop's bottom (y 120) to its tip (y 8). Empty and full it goes a little
// further, so no crest of a wave shows at the bottom and no trough at the tip.
const DROP_BOTTOM = 120;
const DROP_HEIGHT = 112;
const EMPTY_Y = 130;
const FULL_Y = -4;
// Fixed colours of the face, the outline and the sparkles: the drop is a character, like the chameleon.
const OUTLINE = '#3A2A24';
const FACE = '#2B1D1A';
const MOUTH = '#7A2E2E';
const CHEEK = '#FF8E9E';
const SPARKLE = '#FFD166';
// How far the water and the empty drop are mixed towards white or dark.
const WATER_TOP_SHARE = 0.18;
const WATER_BOTTOM_SHARE = 0.12;
const BACK_WAVE_SHARE = 0.45;
const EMPTY_SHARE = 0.82;
const DEEP = '#1E1C18';
const WATER_ID = 'water-drop-water';
// The waves: one crest and one trough every 50 units, a paler wave drifting against the front one.
const WAVE_LENGTH = 50;
const WAVE_BEND = 7;
const FRONT_WAVE_MS = 2600;
const BACK_WAVE_MS = 4100;
// How long the water takes to rise or sink to a new level.
const LEVEL_MS = 350;
// A strip one wavelength wider than the drop on each side, so it still covers it while drifting.
const STRIP_WIDTH = VIEW_WIDTH + 2 * WAVE_LENGTH;

// A strip of water with waves along its top, its resting level at y 0.
const wavePath = (): string => {
    const quarter = WAVE_LENGTH / 4;
    const half = WAVE_LENGTH / 2;
    let path = `M0 0 q${quarter} ${-WAVE_BEND} ${half} 0`;
    for (let x = half; x < STRIP_WIDTH; x += half) path += ` t${half} 0`;
    return `${path} V${VIEW_HEIGHT + WAVE_BEND} H0 Z`;
};
const WAVE = wavePath();

const levelY = (level: number): number => {
    if (level <= 0) return EMPTY_Y;
    return level >= 1 ? FULL_Y : DROP_BOTTOM - level * DROP_HEIGHT;
};

/**
 * The water card's drop (#257): a drop with a face that fills with water in the accent colour as
 * glasses are drunk, and smiles with sparkles once the goal is reached. The water moves in waves
 * (#368) unless less motion is asked for.
 * @param props - Component props, see {@link WaterDropProps}
 * @returns The drawing
 */
const WaterDrop = ({ fill, color, background, width }: WaterDropProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    const reached = fill >= 1;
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
        <View style={[styles.box, { width, height, backgroundColor: mixColors(color, WHITE, EMPTY_SHARE) }]}>
            <Animated.View style={[styles.layer, { transform: [{ translateY: level }] }]} testID="water-level">
                <Animated.View style={[styles.layer, strip, { left: -WAVE_LENGTH * unit }, backDrift]}>
                    <Svg width={strip.width} height={strip.height} viewBox={stripView}>
                        <Path d={WAVE} fill={mixColors(color, WHITE, BACK_WAVE_SHARE)} />
                    </Svg>
                </Animated.View>
                <Animated.View style={[styles.layer, strip, { left: 0 }, frontDrift]}>
                    <Svg width={strip.width} height={strip.height} viewBox={stripView}>
                        <Defs>
                            <LinearGradient id={WATER_ID} x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor={mixColors(color, WHITE, WATER_TOP_SHARE)} />
                                <Stop offset="1" stopColor={mixColors(color, DEEP, WATER_BOTTOM_SHARE)} />
                            </LinearGradient>
                        </Defs>
                        <Path d={WAVE} fill={`url(#${WATER_ID})`} />
                    </Svg>
                </Animated.View>
            </Animated.View>
            <Svg width={width} height={height} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} style={styles.layer}>
                <Path d={AROUND_DROP} fill={background} fillRule="evenodd" />
                <Path d={DROP} fill="none" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
                {/* The shine on the glass */}
                <Ellipse cx={28} cy={48} rx={4.2} ry={9} transform="rotate(28 28 48)" fill={WHITE} opacity={0.6} />
                <Circle cx={35} cy={36} r={2} fill={WHITE} opacity={0.6} />
                {reached ? (
                    <G>
                        <Path d="M24.5 81.5 Q 31 73 37.5 81.5 M62.5 81.5 Q 69 73 75.5 81.5" fill="none" stroke={FACE} strokeWidth={3.2} strokeLinecap="round" />
                        <Path d="M44 87.5 C 47 86.6 53 86.6 56 87.5 C 55 96.5 45 96.5 44 87.5 Z" fill={MOUTH} stroke={FACE} strokeWidth={2.2} strokeLinejoin="round" />
                        <Path d="M46.6 92.6 C 48.4 90.6 51.6 90.6 53.4 92.6 C 51.6 94.2 48.4 94.2 46.6 92.6 Z" fill={CHEEK} />
                        <G fill={SPARKLE} stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round">
                            <Path d="M92 12 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4 Z" />
                            <Path d="M8 28 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8 Z" />
                        </G>
                    </G>
                ) : (
                    <G>
                        <Circle cx={31} cy={80} r={6.5} fill={FACE} />
                        <Circle cx={69} cy={80} r={6.5} fill={FACE} />
                        <Circle cx={29} cy={77.6} r={2.4} fill={WHITE} />
                        <Circle cx={67} cy={77.6} r={2.4} fill={WHITE} />
                        <Path d="M44.5 89 Q 50 94 55.5 89" fill="none" stroke={FACE} strokeWidth={2.8} strokeLinecap="round" />
                    </G>
                )}
                <Ellipse cx={22.5} cy={90} rx={6} ry={3.6} fill={CHEEK} opacity={0.85} />
                <Ellipse cx={77.5} cy={90} rx={6} ry={3.6} fill={CHEEK} opacity={0.85} />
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

export default WaterDrop;
