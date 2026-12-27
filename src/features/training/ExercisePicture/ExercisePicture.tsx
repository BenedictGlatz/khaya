/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BodyPart, Muscle, SetsStatus, StretchArea } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { GloveIcon, ShoeIcon, StretchIcon } from '../TrainingIcons';
import MuscleThumb, { AREA_OF_STRETCH, MUSCLE_AREAS } from '../MuscleThumb';
import type { MuscleArea } from '../MuscleThumb';
import type { ExercisePlace } from '../ExerciseBrowser/exercisePlaces';
import { usePlaceName } from '../ExerciseBrowser/usePlaceName';

const SPORT_ICONS = { 'sport:cardio': ShoeIcon, 'sport:boxing': GloveIcon, 'sport:stretching': StretchIcon } as const;
const TILE_HEIGHT = 70;
const ROW_SIZE = 60;
const ICON_SIZE = { tile: undefined, row: 34, heading: 24, done: 26 } as const;
const DONE_SIZE = 44;
const HEADING_SIZE = 40;

const isArea = (place: ExercisePlace): place is MuscleArea => (MUSCLE_AREAS as readonly string[]).includes(place);

/** Props of {@link ExercisePicture}. */
export interface ExercisePictureProps {
    /** Where the exercise is found. */
    place: ExercisePlace;
    /** What a stretch stretches, which then is shown instead of the sport. */
    stretchArea?: StretchArea;
    /** Wide for a tile, in a square frame for an exercise in a list, a smaller one in a heading or search result, small and quiet for one that is done in a workout. */
    shape: 'tile' | 'row' | 'heading' | 'done';
    /** Colours the muscles by how well they are trained, and whether they are shown from behind; see `MuscleThumb`. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    isBack?: boolean;
    /** The muscle an exercise is for, shown close up in place of the whole area. */
    muscle?: Muscle;
}

/**
 * The picture of an exercise or a tile: the part of the body it is for, or the sign of its sport. A sport the user named, and
 * exercises without a muscle, have their first letter.
 * @param props - Component props, see {@link ExercisePictureProps}
 * @returns The picture, for the eye only
 */
const ExercisePicture = ({ place, stretchArea, shape, statusOf, isBack, muscle }: ExercisePictureProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const nameOf = usePlaceName();
    const area = isArea(place) ? place : stretchArea && AREA_OF_STRETCH[stretchArea];
    const Icon = place in SPORT_ICONS ? SPORT_ICONS[place as keyof typeof SPORT_ICONS] : null;
    const letter = nameOf(place).charAt(0).toUpperCase();
    const size = ICON_SIZE[shape];

    const picture = area
        ? <MuscleThumb area={area} shape={shape} isBack={isBack} {...(isArea(place) ? { statusOf, muscle } : {})} />
        : Icon ? <Icon color={colors.textSecondary} size={size} /> : <Text style={styles.letter}>{letter}</Text>;
    return <View style={shape === 'tile' ? [styles.tile, area ? null : styles.left] : [styles.row, shape === 'row' ? null : styles[shape]]} aria-hidden>{picture}</View>;
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tile: { height: TILE_HEIGHT, alignItems: 'center', justifyContent: 'center' },
    left: { alignItems: 'flex-start', paddingLeft: 2 },
    row: { width: ROW_SIZE, height: ROW_SIZE, borderRadius: 18, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    heading: { width: HEADING_SIZE, height: HEADING_SIZE, borderRadius: 13 },
    done: { width: DONE_SIZE, height: DONE_SIZE, borderRadius: 14, opacity: 0.6 },
    letter: { ...TEXT.cardNumber, color: colors.textSecondary },
});

export default ExercisePicture;
