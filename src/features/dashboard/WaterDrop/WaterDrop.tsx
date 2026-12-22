import React from 'react';
import type { ReactElement } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Circle, Stop } from 'react-native-svg';
import { WHITE } from '@shared/Chameleon';
import { mixColors } from '@theme/colorMix';

/** Props of {@link WaterDrop}. */
export interface WaterDropProps {
    /** How full the drop is, 0 to 1. */
    fill: number;
    /** The accent colour the water takes. */
    color: string;
    /** Width in points; the height follows the drawing. */
    width: number;
}

// The drawing's own box and the drop's outline, as in the design.
const VIEW_WIDTH = 100;
const VIEW_HEIGHT = 124;
const DROP = 'M50 8 C 50 8 93 48 93 79 C 93 103 74 120 50 120 C 26 120 7 103 7 79 C 7 48 50 8 50 8 Z';
// The water rises from the drop's bottom (y 120) to its tip (y 8).
const DROP_BOTTOM = 120;
const DROP_HEIGHT = 112;
// Fixed colours of the face, the outline and the sparkles: the drop is a character, like the chameleon.
const OUTLINE = '#3A2A24';
const FACE = '#2B1D1A';
const MOUTH = '#7A2E2E';
const CHEEK = '#FF8E9E';
const SPARKLE = '#FFD166';
// How far the water and the empty drop are mixed towards white or dark.
const WATER_TOP_SHARE = 0.18;
const WATER_BOTTOM_SHARE = 0.12;
const EMPTY_SHARE = 0.82;
const DEEP = '#1E1C18';
const CLIP_ID = 'water-drop-clip';
const WATER_ID = 'water-drop-water';

// A gentle wave across the water's surface at height y, wider than the drop.
const wavePath = (y: number): string => {
    let path = `M-40 ${y.toFixed(1)} q10 -3.5 20 0`;
    for (let wave = 1; wave < 9; wave++) path += ' t20 0';
    return `${path} V${VIEW_HEIGHT} H-40 Z`;
};

/**
 * The water card's drop (#257): a drop with a face that fills with water in the accent colour as
 * glasses are drunk, and smiles with sparkles once the goal is reached.
 * @param props - Component props, see {@link WaterDropProps}
 * @returns The drawing
 */
const WaterDrop = ({ fill, color, width }: WaterDropProps): ReactElement => {
    const level = Math.min(1, Math.max(0, fill));
    const reached = level >= 1;
    const surfaceY = DROP_BOTTOM - level * DROP_HEIGHT;

    return (
        <Svg width={width} height={(width * VIEW_HEIGHT) / VIEW_WIDTH} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}>
            <Defs>
                <ClipPath id={CLIP_ID}><Path d={DROP} /></ClipPath>
                <LinearGradient id={WATER_ID} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={mixColors(color, WHITE, WATER_TOP_SHARE)} />
                    <Stop offset="1" stopColor={mixColors(color, DEEP, WATER_BOTTOM_SHARE)} />
                </LinearGradient>
            </Defs>
            <Path d={DROP} fill={mixColors(color, WHITE, EMPTY_SHARE)} />
            {level > 0 ? (
                <G clipPath={`url(#${CLIP_ID})`}>
                    <Path d={wavePath(surfaceY)} fill={`url(#${WATER_ID})`} />
                </G>
            ) : null}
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
    );
};

export default WaterDrop;
