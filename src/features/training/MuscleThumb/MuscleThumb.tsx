import React, { useId } from 'react';
import type { ReactElement } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import type { BodyPart, MuscleGroup, SetsStatus, StretchArea } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import MuscleStripes from '../WeeklySetsTile/MuscleStripes';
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
interface Picture {
    lit: readonly BodyPart[];
    tile: Crop;
    row: Crop;
    isBack?: true;
}
const PICTURES: Readonly<Record<MuscleArea, Picture>> = {
    chest: { lit: ['chest'], tile: [-50, 38, 100, 72], row: [-36, 38, 72, 72] },
    back: { lit: ['back'], tile: [-50, 40, 100, 72], row: [-36, 40, 72, 72], isBack: true },
    shoulders: { lit: ['shoulders'], tile: [-50, 34, 100, 72], row: [-46, 30, 92, 92] },
    arms: { lit: ['biceps', 'forearms'], tile: [-57, 54, 114, 82], row: [-57, 42, 114, 114] },
    legs: { lit: ['quads', 'otherLegs'], tile: [-40, 116, 80, 102], row: [-34, 118, 68, 86] },
    abs: { lit: ['abs'], tile: [-50, 62, 100, 72], row: [-36, 62, 72, 72] },
};

// Arms and legs have muscles that are only seen from behind.
const FROM_BEHIND: Partial<Record<MuscleArea, Picture>> = {
    arms: { lit: ['triceps', 'forearms'], tile: [-57, 44, 114, 82], row: [-57, 36, 114, 114], isBack: true },
    legs: { lit: ['glutes', 'hamstrings', 'otherLegs'], tile: [-40, 104, 80, 102], row: [-34, 104, 68, 86], isBack: true },
};

/**
 * Whether the muscles behind are the ones to look at: one of them is first in a list, such as that of the parts with the most to do.
 * @param area - The part of the body
 * @param parts - Body parts, the most important first
 * @returns True when the first of them that is in the area can only be seen from behind
 */
export const isFromBehind = (area: MuscleArea, parts: readonly BodyPart[]): boolean => {
    const behind = FROM_BEHIND[area]?.lit ?? [];
    const first = parts.find(part => behind.includes(part) || PICTURES[area].lit.includes(part));
    return first !== undefined && behind.includes(first) && !PICTURES[area].lit.includes(first);
};

const HEIGHT = { tile: 70, row: 60, done: 44 } as const;

/** Props of {@link MuscleThumb}. */
export interface MuscleThumbProps {
    area: MuscleArea;
    /** Wide for a tile of the library, square for an exercise in a list, small and without colour for one that is done. */
    shape: 'tile' | 'row' | 'done';
    /** How well its parts are trained, to colour them by; without it all of them are lit up. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    /** From behind, where the area has something there. */
    isBack?: boolean;
}

/**
 * A part of the body with its muscles lit up. The name stands beside it, so it is only decoration for a screen reader.
 * @param props - Component props, see {@link MuscleThumbProps}
 * @returns The picture
 */
const MuscleThumb = ({ area, shape, statusOf, isBack = false }: MuscleThumbProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const paint = figureColors(colors, isDarkMode);
    const stripes = `stripes-${useId().replace(/\W/g, '')}`;
    const picture = (isBack ? FROM_BEHIND[area] : undefined) ?? PICTURES[area];
    const fillOf = (part: BodyPart): string => {
        if (shape === 'done' || !picture.lit.includes(part)) return paint.muscle.untrained;
        const status = statusOf ? statusOf.get(part) ?? 'untrained' : 'best';
        return status === 'low' ? `url(#${stripes})` : paint.muscle[status];
    };
    const [x, y, width, height] = picture[shape === 'tile' ? 'tile' : 'row'];
    return (
        <Svg width={(HEIGHT[shape] * width) / height} height={HEIGHT[shape]} viewBox={`${x} ${y} ${width} ${height}`} accessibilityElementsHidden importantForAccessibility="no">
            {statusOf ? <MuscleStripes id={stripes} paint={paint} /> : null}
            <G>
                <Path d={BODY} fill={paint.body} />
                {(picture.isBack ? BACK_MUSCLES : FRONT_MUSCLES).map(({ part, path }) => (
                    <Path key={part} d={path} fill={fillOf(part)} />
                ))}
            </G>
        </Svg>
    );
};

export default MuscleThumb;
