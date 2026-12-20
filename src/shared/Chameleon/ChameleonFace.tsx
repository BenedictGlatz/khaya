import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { BELLY_SHARE, BLUSH, INK, SHADE_SHARE, WHITE, mixColors } from './Chameleon';
import type { ChameleonPose } from './Chameleon';

/** Props of {@link ChameleonFace}. */
export interface ChameleonFaceProps {
    /** The skin colour, as #RRGGBB: the accent. */
    color: string;
    /** Happy closes the eyes to smiling arcs. */
    pose: ChameleonPose;
    /** Width and height in points. */
    size: number;
}

/**
 * The face's shapes as an SVG group in a 100 × 100 box, for a parent `<Svg>`:
 * the avatar below draws it alone, the chameleon seen from the front (#334)
 * on top of its body.
 * @param props - Component props, see {@link ChameleonFaceProps}; no size
 * @returns The group
 */
export const ChameleonFaceShapes = ({ color, pose }: Omit<ChameleonFaceProps, 'size'>): ReactElement => {
    const dark = mixColors(color, INK, SHADE_SHARE);
    const light = mixColors(color, WHITE, BELLY_SHARE);
    const happy = pose === 'happy';
    return (
        <G>
            <Path d="M28 40 C 30 18 46 8 50 8 C 54 8 70 18 72 40 Z" fill={dark} />
            <Path d="M33 38 C 36 22 46 14 50 14 C 54 14 64 22 67 38 Z" fill={color} />
            <Circle cx={44} cy={24} r={2.6} fill={dark} opacity={0.45} />
            <Circle cx={55} cy={20} r={2} fill={dark} opacity={0.45} />
            <Circle cx={58} cy={30} r={2.4} fill={dark} opacity={0.45} />
            <Ellipse cx={50} cy={60} rx={36} ry={31} fill={color} />
            <Circle cx={24} cy={50} r={16} fill={color} stroke={dark} strokeWidth={2} />
            <Circle cx={76} cy={50} r={16} fill={color} stroke={dark} strokeWidth={2} />
            <Circle cx={24} cy={50} r={11} fill={light} />
            <Circle cx={76} cy={50} r={11} fill={light} />
            {happy ? (
                <>
                    <Path d="M18 52 Q 24 45 30 52" fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
                    <Path d="M70 52 Q 76 45 82 52" fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
                </>
            ) : (
                <>
                    <Circle cx={27} cy={51} r={6} fill={INK} />
                    <Circle cx={73} cy={51} r={6} fill={INK} />
                    <Circle cx={29} cy={48.6} r={2} fill={WHITE} />
                    <Circle cx={75} cy={48.6} r={2} fill={WHITE} />
                </>
            )}
            <Ellipse cx={33} cy={68} rx={5} ry={3.2} fill={BLUSH} opacity={0.7} />
            <Ellipse cx={67} cy={68} rx={5} ry={3.2} fill={BLUSH} opacity={0.7} />
            <Path d="M41 66 Q 50 74 59 66" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        </G>
    );
};

/**
 * Only the chameleon's face, as an avatar (#243): its crest, the round eyes
 * on the sides, blushing cheeks and a smile, in a square of its own.
 * @param props - Component props, see {@link ChameleonFaceProps}
 * @returns The drawing
 */
const ChameleonFace = ({ color, pose, size }: ChameleonFaceProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 100 100">
        <ChameleonFaceShapes color={color} pose={pose} />
    </Svg>
);

export default ChameleonFace;
