import React from 'react';
import type { ReactElement } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import type { BodyPart, MuscleGroup, StretchArea } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import { figureColors } from '../WeeklySetsTile/figureColors';
import { BACK_MUSCLES, BODY, FRONT_MUSCLES } from '../WeeklySetsTile/figureShapes';

/** The parts of the body the exercises are sorted into, in the order of their tiles. */
export const MUSCLE_AREAS = ['chest', 'back', 'shoulders', 'arms', 'legs', 'abs'] as const;

/** One of them. */
export type MuscleArea = typeof MUSCLE_AREAS[number];

/** The groups of an area: of the arms and the shoulders the exercises go by more than one. */
export const GROUPS_OF_AREA: Readonly<Record<MuscleArea, readonly MuscleGroup[]>> = {
    chest: ['chest'], back: ['back'], shoulders: ['shoulders'], arms: ['biceps', 'triceps', 'forearms'], legs: ['legs'], abs: ['abs'],
};

/** The picture for a stretch, by where it is listed. */
export const AREA_OF_STRETCH: Readonly<Record<StretchArea, MuscleArea>> = {
    hips: 'legs', legs: 'legs', back: 'back', chestShoulders: 'shoulders', arms: 'arms',
};

/** A part of the figure's drawing: x and y of its corner, width and height. */
type Crop = readonly [number, number, number, number];

// What is lit up in each picture, and which part of the body it shows: wide on a tile, square beside an exercise.
const PICTURES: Readonly<Record<MuscleArea, { lit: readonly BodyPart[]; tile: Crop; row: Crop; isBack?: true }>> = {
    chest: { lit: ['chest'], tile: [-50, 38, 100, 72], row: [-36, 38, 72, 72] },
    back: { lit: ['back'], tile: [-50, 40, 100, 72], row: [-36, 40, 72, 72], isBack: true },
    shoulders: { lit: ['shoulders'], tile: [-50, 34, 100, 72], row: [-46, 30, 92, 92] },
    arms: { lit: ['biceps', 'forearms'], tile: [-57, 54, 114, 82], row: [-57, 42, 114, 114] },
    legs: { lit: ['quads', 'otherLegs'], tile: [-40, 116, 80, 102], row: [-34, 118, 68, 86] },
    abs: { lit: ['abs'], tile: [-50, 62, 100, 72], row: [-36, 62, 72, 72] },
};

const HEIGHT = { tile: 70, row: 60, done: 44 } as const;

/** Props of {@link MuscleThumb}. */
export interface MuscleThumbProps {
    area: MuscleArea;
    /** Wide for a tile of the library, square for an exercise in a list, small and without colour for one that is done. */
    shape: 'tile' | 'row' | 'done';
}

/**
 * A part of the body with its muscles lit up. The name stands beside it, so it is only decoration for a screen reader.
 * @param props - Component props, see {@link MuscleThumbProps}
 * @returns The picture
 */
const MuscleThumb = ({ area, shape }: MuscleThumbProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const paint = figureColors(colors, isDarkMode);
    const picture = PICTURES[area];
    const [x, y, width, height] = picture[shape === 'tile' ? 'tile' : 'row'];
    return (
        <Svg width={(HEIGHT[shape] * width) / height} height={HEIGHT[shape]} viewBox={`${x} ${y} ${width} ${height}`} accessibilityElementsHidden importantForAccessibility="no">
            <G>
                <Path d={BODY} fill={paint.body} />
                {(picture.isBack ? BACK_MUSCLES : FRONT_MUSCLES).map(({ part, path }) => (
                    <Path key={part} d={path} fill={shape !== 'done' && picture.lit.includes(part) ? paint.muscle.best : paint.muscle.untrained} />
                ))}
            </G>
        </Svg>
    );
};

export default MuscleThumb;
