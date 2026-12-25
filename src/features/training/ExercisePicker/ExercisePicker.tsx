/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { DEFAULT_SPORT, buildCatalogue } from '@core/training';
import type { Exercise, PlannedExercise, StoredExercise } from '@core/training';
import BackButton from '@shared/BackButton';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import ScreenHeader from '@shared/ScreenHeader';
import Tag from '@shared/Tag';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import ExerciseForm from '../ExerciseForm';
import ExerciseList from '../ExerciseList';
import strings from './ExercisePicker.i18n';

/** Props of {@link ExercisePicker}. */
export interface ExercisePickerProps {
    catalogue: readonly Exercise[];
    /** What is in the day already. */
    planned: readonly PlannedExercise[];
    /** Called for each exercise picked or made here. */
    onPick: (exercise: Exercise) => void;
    /** Takes an exercise out of the day again, once. */
    onRemove: (exercise: Exercise) => void;
    /** Saves a new exercise; answers whether that worked. */
    onSaveExercise: (exercise: StoredExercise) => Promise<boolean>;
    onClose: () => void;
}

/**
 * The page that adds exercises to a training day, one tap each, takes them out again, and makes a new one that is not there yet (#501).
 * It opens with the sport of the day's last exercise.
 * @param props - Component props, see {@link ExercisePickerProps}
 * @returns The page
 */
const ExercisePicker = ({ catalogue, planned, onPick, onRemove, onSaveExercise, onClose }: ExercisePickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const [isMaking, setIsMaking] = useState(false);
    const [sport, setSport] = useState(() => {
        const last = planned[planned.length - 1];
        return catalogue.find(exercise => exercise.id === last?.exerciseId)?.sport ?? DEFAULT_SPORT;
    });

    // How often an exercise is in the day already.
    const timesPlanned = (exercise: Exercise): number => planned.filter(entry => entry.exerciseId === exercise.id).length;
    const pickedTag = (exercise: Exercise): ReactElement => {
        const times = timesPlanned(exercise);
        return times > 0 ? <Tag tone="accent" label={`${times} ×`} testID={`picked-${exercise.id}`} /> : <PlusIcon color={colors.textSecondary} size={18} />;
    };
    const removeButton = (exercise: Exercise): ReactElement | null => (timesPlanned(exercise) === 0 ? null : (
        <IconButton onPress={() => onRemove(exercise)} accessibilityLabel={t('remove', { name: exercise.name })} haptic testID={`remove-${exercise.id}`}>
            <MinusIcon color={colors.text} size={18} />
        </IconButton>
    ));
    const saveNew = async (stored: StoredExercise): Promise<void> => {
        if (!(await onSaveExercise(stored))) return;
        const made = buildCatalogue([stored], id => id, language).find(exercise => exercise.id === stored.id);
        if (made) {
            onPick(made);
            setSport(made.sport);
        }
        setIsMaking(false);
    };

    return (
        <View style={styles.container} testID="exercise-picker">
            <View style={styles.header}>
                <ScreenHeader title={t('title')} leading={<BackButton onPress={onClose} testID="exercise-picker-back" />}>
                    <IconButton onPress={() => setIsMaking(true)} accessibilityLabel={t('add')} testID="exercise-picker-new">
                        <PlusIcon color={colors.textSecondary} size={20} />
                    </IconButton>
                </ScreenHeader>
            </View>
            <ExerciseList exercises={catalogue} sport={sport} onSport={setSport} onPick={onPick} trailing={pickedTag} action={removeButton} />
            <View style={styles.footer}>
                <Button title={t('done')} onPress={onClose} style={styles.done} testID="exercise-picker-done" />
            </View>
            {isMaking ? (
                <View style={StyleSheet.absoluteFill}>
                    <ExerciseForm exercise={null} catalogue={catalogue} initialSport={sport} workouts={[]} onSave={saveNew} onClose={() => setIsMaking(false)} />
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    footer: { flexDirection: 'row', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 24 },
    done: { flex: 1, justifyContent: 'center' },
});

export default ExercisePicker;
