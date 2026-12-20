import React from 'react';
import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

// The chameleon of the design refresh (#243), the round-1 drawing from Claude
// Design, as a stand-in until the final mascot is drawn. Its body takes the
// accent colour; the shading and the belly are mixed from it.

/** The box the drawing is made in. */
export const CHAMELEON_VIEW = { width: 120, height: 112 } as const;

/**
 * The middle of what it covers in its box, tail stroke included (measured in a
 * browser): it sits low in the box, so a badge moves it up to look centred.
 */
export const CHAMELEON_CENTER = { x: 59.3, y: 70.8 } as const;

/** Where its feet are, as a share of the box from the top, and its middle from the left. */
export const CHAMELEON_FOOT = { x: 0.51, y: 0.86 } as const;

/** How it looks: watching (on the way) or delighted (the goal is reached). */
export type ChameleonPose = 'idle' | 'happy' | 'catch';

export const INK = '#1E1C18';
export const WHITE = '#FFFFFF';
export const BLUSH = '#FF8FA3';
/** The tongue, shot out when it catches something. */
export const TONGUE = '#E8607A';
/** The inside of the open mouth. */
export const MOUTH = '#5A2230';
/** Where the tongue leaves the open mouth, in the drawing's own box. */
export const CHAMELEON_MOUTH = { x: 101, y: 70 } as const;
export const SHADE_SHARE = 0.42;
export const BELLY_SHARE = 0.62;

/**
 * Mixes two colours, as the design does for the shading and the belly.
 * @param from - A colour as #RRGGBB
 * @param to - The colour to mix in, as #RRGGBB
 * @param share - How much of `to`, 0 to 1
 * @returns The mixed colour as #RRGGBB; `from` unchanged when it is not #RRGGBB
 */
export const mixColors = (from: string, to: string, share: number): string => {
    const channels = (hex: string): number[] => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
    if (!/^#[0-9a-fA-F]{6}$/.test(from) || !/^#[0-9a-fA-F]{6}$/.test(to)) return from;
    const start = channels(from);
    const end = channels(to);
    let mixed = '#';
    for (let index = 0; index < 3; index += 1) {
        const value = Math.round((start[index] ?? 0) + ((end[index] ?? 0) - (start[index] ?? 0)) * share);
        mixed += value.toString(16).padStart(2, '0');
    }
    return mixed;
};

/** Props of {@link Chameleon}. */
export interface ChameleonProps {
    /** The body colour, as #RRGGBB: the accent. */
    color: string;
    pose: ChameleonPose;
    /** Where the legs are in a step while walking, from -1 to 1; 0 or left out stands still. */
    step?: number;
}

// How far a foot moves forward or back in a step, and how high it lifts.
const FOOT_SWING = 3.5;
const FOOT_LIFT = 2.5;

/**
 * The chameleon as an SVG group in its own 120 × 112 box ({@link CHAMELEON_VIEW}),
 * to be placed inside a parent `<Svg>` with a transform.
 * @param props - Component props, see {@link ChameleonProps}
 * @returns The drawing
 */
const Chameleon = ({ color, pose, step = 0 }: ChameleonProps): ReactElement => {
    const main = color;
    const dark = mixColors(color, INK, SHADE_SHARE);
    const light = mixColors(color, WHITE, BELLY_SHARE);
    const happy = pose === 'happy';
    // Catching: the mouth open for the tongue, the eye on the target in front.
    const catching = pose === 'catch';
    // In a step the feet swing against each other, the one moving forward lifted.
    const backFootX = 46 + step * FOOT_SWING;
    const frontFootX = 76 - step * FOOT_SWING;
    const backFootLift = Math.max(0, step) * FOOT_LIFT;
    const frontFootLift = Math.max(0, -step) * FOOT_LIFT;

    return (
        <G>
            {/* Curled tail */}
            <Path d="M40 77 C 20 78 8 91 15 101 C 22 110 39 106 38 96 C 37 89 29 89 29 95" fill="none" stroke={main} strokeWidth={9} strokeLinecap="round" />
            <Path d="M40 77 C 20 78 8 91 15 101 C 22 110 39 106 38 96" fill="none" stroke={dark} strokeWidth={2} strokeLinecap="round" strokeDasharray="2 6" opacity={0.55} />
            {/* Back foot, body, belly stripe and spots */}
            <Ellipse cx={backFootX} cy={91 - backFootLift} rx={7} ry={4.5} fill={dark} />
            <Path d="M34 76 C 34 58 50 48 66 50 C 80 52 88 60 88 72 C 88 86 74 92 60 92 C 44 92 34 88 34 76 Z" fill={main} />
            <Path d="M42 84 C 52 91 72 91 84 84" fill="none" stroke={light} strokeWidth={5} strokeLinecap="round" />
            <Circle cx={52} cy={63} r={4} fill={dark} opacity={0.35} />
            <Circle cx={63} cy={58} r={3} fill={dark} opacity={0.35} />
            <Circle cx={46} cy={73} r={3} fill={dark} opacity={0.35} />
            {/* Front foot, crest and head */}
            <Ellipse cx={frontFootX} cy={92 - frontFootLift} rx={7} ry={4.5} fill={dark} />
            <Path d="M70 48 C 72 32 86 26 98 36 C 92 38 88 42 86 46 Z" fill={main} />
            <Circle cx={88} cy={58} r={22} fill={main} />
            <Path d="M74 43 C 78 36 86 33 93 36" fill="none" stroke={dark} strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
            <Circle cx={84} cy={69} r={3.6} fill={BLUSH} opacity={0.6} />
            {catching ? (
                <G>
                    <Path d="M95 67 L 110 64 Q 106 76 97 73 Z" fill={MOUTH} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
                    <Ellipse cx={101} cy={70} rx={5} ry={2.4} fill={TONGUE} />
                </G>
            ) : (
                <Path d="M96 70 Q 102 73 108 67" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
            )}
            {/* The big eye: open while on the way, a happy arc at the goal */}
            <Circle cx={93} cy={54} r={11} fill={light} stroke={dark} strokeWidth={2} />
            {happy ? (
                <Path d="M87.5 56 Q 93 48.5 98.5 56" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
            ) : (
                <G>
                    <Circle cx={catching ? 98 : 96} cy={catching ? 57.5 : 54} r={5} fill={INK} />
                    <Circle cx={catching ? 99.5 : 97.6} cy={catching ? 55.7 : 52.2} r={1.7} fill={WHITE} />
                </G>
            )}
            {/* Sparkles at the goal */}
            {happy ? (
                <G fill={main}>
                    <Path d="M18 30 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" />
                    <Path d="M108 14 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8 Z" />
                </G>
            ) : null}
        </G>
    );
};

export default Chameleon;
