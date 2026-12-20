import React from 'react';
import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { BELLY_SHARE, INK, SHADE_SHARE, WHITE, mixColors } from './Chameleon';
import { ChameleonFaceShapes } from './ChameleonFace';

/** Props of {@link ChameleonFront}. */
export interface ChameleonFrontProps {
    /** The body colour, as #RRGGBB: the accent. */
    color: string;
    /** Where the legs are in a step while walking, from -1 to 1; 0 or left out stands still. */
    step?: number;
}

// The front view's middle across, in the same 120 × 112 box as the side view, with its feet
// on the same ground, so the two can take each other's place mid-turn.
const MIDDLE_X = 60;
// The face's own 100 × 100 drawing, at half size, with its head's middle here.
const FACE_SCALE = 0.5;
const FACE_MIDDLE = { x: 50, y: 60 } as const;
const HEAD_MIDDLE_Y = 52;
const FOOT_LIFT = 2.5;

/**
 * The chameleon seen from the front (#334), as an SVG group in its 120 × 112
 * box: the middle frame when it turns round in the accent picker, between its
 * side views, instead of a side view squeezed flat. Its face, round body with
 * the belly, its feet and the tail curling out from behind.
 * @param props - Component props, see {@link ChameleonFrontProps}
 * @returns The drawing
 */
const ChameleonFront = ({ color, step = 0 }: ChameleonFrontProps): ReactElement => {
    const dark = mixColors(color, INK, SHADE_SHARE);
    const light = mixColors(color, WHITE, BELLY_SHARE);
    // In a step the feet lift in turn.
    const leftLift = Math.max(0, step) * FOOT_LIFT;
    const rightLift = Math.max(0, -step) * FOOT_LIFT;
    const faceX = MIDDLE_X - FACE_MIDDLE.x * FACE_SCALE;
    const faceY = HEAD_MIDDLE_Y - FACE_MIDDLE.y * FACE_SCALE;

    return (
        <G>
            {/* The tail curls out from behind the body */}
            <Path d="M70 86 C 86 84 96 90 94 99 C 92 106 82 105 83 98 C 84 93 90 94 89 98" fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" />
            <Path d="M70 86 C 86 84 96 90 94 99 C 92 106 82 105 83 98" fill="none" stroke={dark} strokeWidth={2} strokeLinecap="round" strokeDasharray="2 6" opacity={0.55} />
            {/* Feet, body, belly and spots */}
            <Ellipse cx={MIDDLE_X - 11} cy={92 - leftLift} rx={7} ry={4.5} fill={dark} />
            <Ellipse cx={MIDDLE_X + 11} cy={92 - rightLift} rx={7} ry={4.5} fill={dark} />
            <Ellipse cx={MIDDLE_X} cy={78} rx={20} ry={15} fill={color} />
            <Ellipse cx={MIDDLE_X} cy={83} rx={11} ry={8.5} fill={light} />
            <Circle cx={MIDDLE_X - 13} cy={72} r={2.6} fill={dark} opacity={0.35} />
            <Circle cx={MIDDLE_X + 14} cy={75} r={2.2} fill={dark} opacity={0.35} />
            {/* The head, as the face avatar draws it */}
            <G transform={`translate(${faceX} ${faceY}) scale(${FACE_SCALE})`}>
                <ChameleonFaceShapes color={color} pose="idle" />
            </G>
        </G>
    );
};

export default ChameleonFront;
