import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import type { PyramidColors } from '@theme/pyramidColors';
import { FONT_FAMILY } from '@theme/typography';
import { tipPath } from './cone';
import type { Cone } from './cone';
import { CONE_TOP, LAYER_GAP, TIP_HEIGHT } from './pyramidLayout';
import { WORD_SIZE, Word } from './PyramidWords';
import { useSvgId } from './useSvgId';

// The glow: three rings around the tip, from the outside in, and the stars beside it, from its middle.
const GLOW_Y = CONE_TOP + 48;
const GLOW_RADII = [96, 71, 48] as const;
const STARS = [[-150, 8, 1.3], [-118, 62, 1], [-166, 96, 1], [128, 26, 1], [158, 74, 1.4], [112, 92, 1]] as const;
const STAR_OPACITY = 0.55;
const SKY_HEIGHT = 200;
const BONUS_BASELINE = CONE_TOP + 49;
const SAUNA_BASELINE = CONE_TOP + 68;
// Without a figure above it the word stands in the middle.
const LONE_BASELINE = CONE_TOP + 58;

/** Props of {@link PyramidTip}. */
export interface PyramidTipProps {
    /** The width of the sheet. */
    width: number;
    cone: Cone;
    palette: PyramidColors;
    textColor: string;
    /** Whether there was a sauna: the tip is then of gold and glows. */
    isLit: boolean;
    /** +5, or what it could give; null for nothing to say. */
    bonus: string | null;
    name: string;
    /** What a screen reader says. */
    label: string;
}

/**
 * The tip of the points pyramid: the bonus, which glows when it was earned.
 * @param props - Component props, see {@link PyramidTipProps}
 * @returns The tip, with the sky around it
 */
const PyramidTip = ({ width, cone, palette, textColor, isLit, bonus, name, label }: PyramidTipProps): ReactElement => {
    const { id, url } = useSvgId('tip');
    const { centre } = cone;
    const left = centre - width / 2;
    const above = GLOW_RADII[0] - GLOW_Y;
    const color = isLit ? palette.onEarth : textColor;
    const [goldTop, goldBottom] = palette.gold;
    return (
        <View style={styles.tip} accessible role="img" accessibilityLabel={label} testID="pyramid-bonus">
            <View aria-hidden style={[styles.drawing, { top: -above }]}>
                <Svg width={width} height={SKY_HEIGHT + above} viewBox={`${left} ${-above} ${width} ${SKY_HEIGHT + above}`}>
                    {isLit ? GLOW_RADII.map((radius, index) => <Circle key={radius} cx={centre} cy={GLOW_Y} r={radius} fill={palette.glow} fillOpacity={palette.glowOpacity[index]} />) : null}
                    {palette.hasStars ? STARS.map(([x, y, radius]) => (
                        <Circle key={x} cx={centre + x * cone.scale} cy={GLOW_Y + y} r={radius} fill={palette.star} fillOpacity={STAR_OPACITY} />
                    )) : null}
                    <Defs>
                        <LinearGradient id={id('gold')} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={goldTop} />
                            <Stop offset="1" stopColor={goldBottom} />
                        </LinearGradient>
                    </Defs>
                    <Path d={tipPath(cone, CONE_TOP + TIP_HEIGHT)} fill={isLit ? url('gold') : palette.rest[0]} />
                    {bonus ? <Word x={centre} y={BONUS_BASELINE} size={isLit ? WORD_SIZE.bonus : WORD_SIZE.layer} font={FONT_FAMILY.display700} color={color}>{bonus}</Word> : null}
                    <Word x={centre} y={bonus ? SAUNA_BASELINE : LONE_BASELINE} size={WORD_SIZE.sauna} color={color}>{name}</Word>
                </Svg>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    tip: { height: CONE_TOP + TIP_HEIGHT + LAYER_GAP },
    drawing: { position: 'absolute', left: 0, pointerEvents: 'none' },
});

export default PyramidTip;
