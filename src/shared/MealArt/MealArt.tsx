import React, { useId } from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import type { MealSlot } from '@core/storage/types';

// The illustrations of the design refresh (#243), drawn in Claude Design in a
// soft style with gradients. The app does not know what a dish is (the user
// names their dishes freely), so the picture follows the meal of the day.
// Their colours are those of the food and the same in both themes.

/** Which picture a meal gets. */
export type MealArtKind = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'supplements';

/**
 * The picture for a meal slot: muesli in the morning, bread at lunch, noodles
 * in the evening, an apple for a snack, a capsule for supplements.
 * @param slot - The meal's slot: breakfast, lunch, dinner, a snack or the supplements
 * @returns Its picture
 */
export const mealArtKindOf = (slot: MealSlot): MealArtKind => {
    if (slot === 'breakfast' || slot === 'lunch' || slot === 'dinner' || slot === 'supplements') return slot;
    return 'snack';
};

/** Props of {@link MealArt}. */
export interface MealArtProps {
    kind: MealArtKind;
    /** Width and height in points. */
    size?: number;
}

/** A gradient's colours from top (or the light spot) to bottom. */
type Stops = readonly [string, string];

const GRADIENTS = {
    bowl: ['#FBF1DE', '#D9BE93'],
    cereal: ['#F3CB82', '#C98B44'],
    crust: ['#E3A35E', '#A5652C'],
    crumb: ['#FFEBC2', '#EEC88A'],
    red: ['#F58A78', '#C4473C'],
    noodle: ['#FADB86', '#E0A43E'],
    wood: ['#C89466', '#8E6140'],
    leaf: ['#A8DC78', '#5A9C43'],
} as const satisfies Record<string, Stops>;

const ROUND_GRADIENTS = {
    berry: ['#FF9A9A', '#D9414F'],
    blue: ['#9DB6F2', '#4E6CC4'],
    apple: ['#FF9A8A', '#D13A3F'],
} as const satisfies Record<string, Stops>;

// The rim of a bowl seen from slightly above, shared by the muesli and the noodles.
const BOWL = 'M6 25 Q 24 31 42 25 C 42 35 34 42 24 42 C 14 42 6 35 6 25 Z';
const BOWL_RIM = 'M6.3 25.2 Q 24 31.2 41.7 25.2';

/**
 * A meal's picture in the soft style of the redesign.
 * @param props - Component props, see {@link MealArtProps}
 * @returns The rendered picture
 */
const MealArt = ({ kind, size = 48 }: MealArtProps): ReactElement => {
    // Gradient ids must be unique on the page; React's ids contain colons, which some renderers reject.
    const prefix = `meal${useId().replace(/[^A-Za-z0-9]/g, '')}`;
    const url = (name: string): string => `url(#${prefix}${name})`;

    return (
        <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Defs>
                {Object.entries(GRADIENTS).map(([name, [top, bottom]]) => (
                    <LinearGradient key={name} id={`${prefix}${name}`} x1="0" y1="0" x2={name === 'crust' || name === 'wood' ? '1' : '0'} y2="1">
                        <Stop offset="0" stopColor={top} />
                        <Stop offset="1" stopColor={bottom} />
                    </LinearGradient>
                ))}
                {Object.entries(ROUND_GRADIENTS).map(([name, [light, dark]]) => (
                    <RadialGradient key={name} id={`${prefix}${name}`} cx="35%" cy="35%" r="65%">
                        <Stop offset="0" stopColor={light} />
                        <Stop offset="1" stopColor={dark} />
                    </RadialGradient>
                ))}
                <RadialGradient id={`${prefix}shine`} cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
            </Defs>

            {kind === 'breakfast' ? (
                <G>
                    <Ellipse cx="24" cy="25" rx="18" ry="4" fill="#E3C99C" />
                    <Path d="M7 29 C 8 17 15 14 19 16 C 22 11 29 11 32 15 C 36 13 41 17 41 29 Z" fill={url('cereal')} />
                    <G fill="#B9773A" opacity={0.7}>
                        <Circle cx="14" cy="21" r="1.5" /><Circle cx="21" cy="17.6" r="1.4" /><Circle cx="36" cy="21" r="1.3" /><Circle cx="17" cy="24" r="1.2" />
                    </G>
                    <Path d="M23 20 C 25 14 32 14 31 20 C 30 23.5 25.5 24.5 23 20 Z" fill={url('berry')} />
                    <Circle cx="27.6" cy="19" r="0.7" fill="#FFE7B0" /><Circle cx="25.4" cy="20.6" r="0.6" fill="#FFE7B0" />
                    <Circle cx="34" cy="17.6" r="3" fill={url('blue')} /><Circle cx="17" cy="16.8" r="2.6" fill={url('blue')} />
                    <Path d={BOWL} fill={url('bowl')} />
                    <Path d={BOWL_RIM} fill="none" stroke="#FFF8EC" strokeWidth={1.6} strokeLinecap="round" />
                    <Path d="M9.5 31 C 16 33 32 33 38.5 31" fill="none" stroke="#86AEDF" strokeWidth={2.6} strokeLinecap="round" />
                    <Ellipse cx="13" cy="33" rx="2.4" ry="4.5" fill={url('shine')} />
                </G>
            ) : null}

            {kind === 'lunch' ? (
                <G>
                    <Path d="M10 22 C 5 12 14 6 20 8.5 C 22 5.5 30 5.5 32 8.5 C 38 6 45 12 38 22 V39.5 C 38 41 37 42 35.5 42 H12.5 C 11 42 10 41 10 39.5 Z" fill={url('crust')} />
                    <Path d="M13.2 22 C 10 14.5 16 11 20.4 12.5 C 22.2 10.2 29.8 10.2 31.6 12.5 C 36 11 42 14.5 34.8 22 V38.8 H13.2 Z" fill={url('crumb')} />
                    <Path d="M14.5 21 C 18.5 17 29.5 17 33.5 21 C 32 26 16 26 14.5 21 Z" fill="#FFF6DF" />
                    <G fill="#6FAF55"><Circle cx="20" cy="20.8" r="1.2" /><Circle cx="25.5" cy="19.8" r="1.2" /><Circle cx="29.5" cy="21.8" r="1" /></G>
                    <G fill="#D9A86A" opacity={0.8}><Circle cx="18" cy="31" r="0.9" /><Circle cx="24" cy="34" r="0.9" /><Circle cx="30" cy="29.5" r="0.9" /></G>
                    <Ellipse cx="16" cy="14.5" rx="3.5" ry="2" transform="rotate(-25 16 14.5)" fill={url('shine')} />
                </G>
            ) : null}

            {kind === 'dinner' ? (
                <G>
                    <Path d="M17 13 c -2 -3 2 -4 0 -7 M24 13 c -2 -3 2 -4 0 -7" fill="none" stroke="#E9E3D6" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
                    <Path d="M30 23 L 44 9 M 33 24 L 46 12" fill="none" stroke={url('wood')} strokeWidth={2.4} strokeLinecap="round" />
                    <Ellipse cx="24" cy="25" rx="18" ry="4" fill="#A9392F" />
                    <Path d="M7 29 C 9 17.5 39 17.5 41 29 Z" fill={url('noodle')} />
                    <Path d="M11 23 q3 -3 6 0 t6 0 t6 0 t6 0" fill="none" stroke="#C98D2E" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
                    <Circle cx="18" cy="20.5" r="1.7" fill="#7FC05E" /><Circle cx="31" cy="21" r="1.6" fill="#7FC05E" /><Circle cx="25" cy="19.4" r="1.3" fill="#E8665A" />
                    <Path d={BOWL} fill={url('red')} />
                    <Path d={BOWL_RIM} fill="none" stroke="#F8A496" strokeWidth={1.6} strokeLinecap="round" />
                    <Ellipse cx="12.5" cy="32" rx="2.4" ry="4.5" fill={url('shine')} />
                </G>
            ) : null}

            {kind === 'snack' ? (
                <G>
                    <Path d="M24 15 C 24 11 25 8 27.5 5.5" fill="none" stroke="#8E6140" strokeWidth={2.4} strokeLinecap="round" />
                    <Path d="M24 14.5 C 30 10 41 13 41 25 C 41 36 33 43.5 28 42.5 C 26.5 42 21.5 42 20 42.5 C 15 43.5 7 36 7 25 C 7 13 18 10 24 14.5 Z" fill={url('apple')} />
                    <Path d="M25.5 9.5 C 29 4.5 35 4.5 38 7 C 35 11 29.5 12.5 25.5 9.5 Z" fill={url('leaf')} />
                    <Path d="M27 9 L 35 7" stroke="#4E8A3A" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
                    <Ellipse cx="15" cy="23" rx="2.8" ry="5.5" transform="rotate(12 15 23)" fill={url('shine')} />
                </G>
            ) : null}

            {kind === 'supplements' ? (
                <G>
                    <G transform="rotate(-45 22 25)">
                        <Path d="M22 15 H34 a10 10 0 0 1 0 20 H22 Z" fill={url('bowl')} />
                        <Path d="M22 15 H10 a10 10 0 0 0 0 20 H22 Z" fill={url('leaf')} />
                        <Path d="M22 15 V35" stroke="#4E8A3A" strokeWidth={1} opacity={0.5} />
                        <Ellipse cx="22" cy="19.5" rx="14" ry="2.4" fill={url('shine')} />
                    </G>
                    <Circle cx="37" cy="37" r="7" fill={url('cereal')} />
                    <Path d="M32.5 37 H41.5" stroke="#A5652C" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
                </G>
            ) : null}
        </Svg>
    );
};

export default MealArt;
