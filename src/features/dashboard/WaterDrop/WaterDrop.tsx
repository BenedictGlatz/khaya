import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { WHITE } from '@shared/Chameleon';
import DropWater from './DropWater';
import { DROP, VIEW_HEIGHT, VIEW_WIDTH } from './dropShape';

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

// Fixed colours of the face, the outline and the sparkles: the drop is a character, like the chameleon.
const OUTLINE = '#3A2A24';
const FACE = '#2B1D1A';
const MOUTH = '#7A2E2E';
const CHEEK = '#FF8E9E';
const SPARKLE = '#FFD166';

/**
 * The water card's drop (#257): a drop with a face that fills with water in the accent colour as
 * glasses are drunk, and smiles with sparkles once the goal is reached. The water moves in waves
 * (#368) unless less motion is asked for.
 * @param props - Component props, see {@link WaterDropProps}
 * @returns The drawing
 */
const WaterDrop = ({ fill, color, background, width }: WaterDropProps): ReactElement => {
    const reached = fill >= 1;
    const height = (VIEW_HEIGHT * width) / VIEW_WIDTH;

    return (
        <View style={{ width, height }}>
            <DropWater fill={fill} color={color} background={background} width={width} />
            <Svg width={width} height={height} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} style={styles.layer}>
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
    layer: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
});

export default WaterDrop;
