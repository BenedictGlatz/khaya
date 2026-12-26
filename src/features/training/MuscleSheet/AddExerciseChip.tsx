/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { planExercise } from '@core/training';
import type { Exercise, PlannedExercise, TrainingDay } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import strings from './MuscleSheet.i18n';

const MENU_WIDTH = 250;
const HEIGHT = 46;

/** Props of {@link AddExerciseChip}. */
export interface AddExerciseChipProps {
    exercise: Exercise;
    /** The trainings it can be added to. */
    days: readonly TrainingDay[];
    onAdd: (dayId: string, planned: PlannedExercise) => void;
}

/**
 * An exercise to add to the plan. With several trainings a menu asks to which.
 * @param props - Component props, see {@link AddExerciseChipProps}
 * @returns The chip and its menu
 */
const AddExerciseChip = ({ exercise, days, onAdd }: AddExerciseChipProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { ref, anchor, open, close } = useMenuAnchor();
    const [only] = days;
    const isAsked = days.length > 1;
    const add = (dayId: string): void => onAdd(dayId, planExercise(exercise));
    const press = (): void => {
        if (isAsked) open();
        else if (only) add(only.id);
    };
    return (
        <>
            <Pressable
                ref={ref}
                style={styles.chip}
                // Opening the menu changes nothing yet, so only adding at once ticks.
                onPress={isAsked ? press : withTapFeedback(press)}
                accessibilityRole="button"
                accessibilityLabel={t('add', { name: exercise.name })}
                testID={`muscle-add-${exercise.id}`}
            >
                <PlusIcon color={colors.text} size={16} strokeWidth={2.6} />
                <Text style={styles.text}>{exercise.name}</Text>
                {isAsked ? null : <HapticTap />}
            </Pressable>
            <PopupMenu
                anchor={anchor}
                title={t('toTraining')}
                width={MENU_WIDTH}
                entries={days.map(day => ({
                    key: day.id,
                    label: day.name,
                    onPress: () => {
                        close();
                        add(day.id);
                    },
                    testID: `muscle-add-to-${day.id}`,
                }))}
                onClose={close}
                testID="muscle-add-menu"
            />
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    chip: { minHeight: HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: HEIGHT / 2, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, backgroundColor: colors.surfaceLight, paddingLeft: 14, paddingRight: 18 },
    text: { ...TEXT.link, color: colors.text },
});

export default AddExerciseChip;
