/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BodyPart, Exercise, SetsStatus } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import ExercisePicture from '../ExercisePicture';
import PickButtons from './PickButtons';
import { muscleOf, placeOf } from './exercisePlaces';
import strings from './ExerciseBrowser.i18n';

/** Adds exercises to a training while they are looked through. */
export interface ExercisePicking {
    /** How often an exercise is in the training. */
    timesPlanned: (exercise: Exercise) => number;
    onAdd: (exercise: Exercise) => void;
    /** Takes it out once. */
    onRemove: (exercise: Exercise) => void;
}

/** Props of {@link ExerciseLine}. */
export interface ExerciseLineProps {
    exercise: Exercise;
    /** Where it is found, in a list of several places. */
    placeName?: string;
    /** How well the plan trains each part of the body: then its muscle is shown before the name, in that colour. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    isFirst: boolean;
    /** With a plus that adds it, or left out for a row that opens it. */
    picking?: ExercisePicking;
    onOpen?: (exercise: Exercise) => void;
}

/**
 * An exercise in the list: a tap on it or its plus adds it to the training, and the plus turns into − 1 × +; without a training a tap opens it.
 * @param props - Component props, see {@link ExerciseLineProps}
 * @returns The row
 */
const ExerciseLine = ({ exercise, placeName, statusOf, isFirst, picking, onOpen }: ExerciseLineProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { id, name } = exercise;
    const unit = t(exercise.measure === 'holds' ? 'time' : 'reps');
    const measured = exercise.sport === 'stretching' ? (exercise.eachSide ? t('eachSide', { unit }) : unit) : undefined;
    const detail = placeName ?? measured;

    const words = (
        <View style={styles.words}>
            <Text style={styles.name}>{name}</Text>
            {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>
    );

    if (!picking) {
        return (
            <Pressable style={[styles.row, isFirst ? null : styles.divider]} onPress={() => onOpen?.(exercise)} accessibilityRole="button" testID={`exercise-${id}`}>
                {words}
                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
            </Pressable>
        );
    }
    return (
        <View style={[styles.row, isFirst ? null : styles.divider]} testID={`exercise-${id}`}>
            {/* Out of the keyboard's and the screen reader's way, which have the plus. */}
            <Pressable style={styles.tap} onPress={withTapFeedback(() => picking.onAdd(exercise))} tabIndex={-1} accessible={false} testID={`exercise-${id}-tap`}>
                {statusOf ? <ExercisePicture place={placeOf(exercise)} stretchArea={exercise.area} shape="heading" statusOf={statusOf} muscle={muscleOf(exercise)} /> : null}
                {words}
                <HapticTap />
            </Pressable>
            <PickButtons exercise={exercise} times={picking.timesPlanned(exercise)} onAdd={() => picking.onAdd(exercise)} onRemove={() => picking.onRemove(exercise)} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58 },
    divider: { borderTopWidth: 1.5, borderTopColor: colors.line },
    tap: { flex: 1, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10 },
    words: { flex: 1, paddingVertical: 8 },
    name: { ...TEXT.button, fontFamily: FONT_FAMILY.body700, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textMuted },
});

export default ExerciseLine;
