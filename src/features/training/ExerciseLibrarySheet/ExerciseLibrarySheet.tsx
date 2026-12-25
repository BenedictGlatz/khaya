/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { DEFAULT_SPORT } from '@core/training';
import type { Exercise, StoredExercise, Workout } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import BackButton from '@shared/BackButton';
import IconButton from '@shared/IconButton';
import PageSheet from '@shared/PageSheet';
import ScreenHeader from '@shared/ScreenHeader';
import { ChevronRightIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import ExerciseForm from '../ExerciseForm';
import ExerciseList from '../ExerciseList';
import strings from './ExerciseLibrarySheet.i18n';

/** Props of {@link ExerciseLibrarySheet}. */
export interface ExerciseLibrarySheetProps {
    visible: boolean;
    catalogue: readonly Exercise[];
    /** Every workout, for how each exercise went. */
    workouts: readonly Workout[];
    /** Saves an exercise; answers whether that worked. */
    onSave: (exercise: StoredExercise) => Promise<boolean>;
    /** Deletes an own exercise, or puts a changed one of the library back. */
    onRemove: (exercise: Exercise) => Promise<boolean>;
    onClose: () => void;
}

/**
 * All exercises: a tap opens one to change its name or muscles, + adds an own one.
 * @param props - Component props, see {@link ExerciseLibrarySheetProps}
 * @returns The sheet
 */
const ExerciseLibrarySheet = ({ visible, catalogue, workouts, onSave, onRemove, onClose }: ExerciseLibrarySheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [sport, setSport] = useState<string>(DEFAULT_SPORT);
    // The exercise in the form, 'new' for an empty form, or null for the list.
    const [editing, setEditing] = useState<Exercise | 'new' | null>(null);
    // As it is stored now, since a change is saved while the form is open.
    const edited = editing === null || editing === 'new' ? null : catalogue.find(exercise => exercise.id === editing.id) ?? editing;

    const close = (): void => {
        setEditing(null);
        onClose();
    };
    const save = async (exercise: StoredExercise): Promise<void> => {
        const saved = await onSave(exercise);
        if (saved && editing === 'new') setEditing(null);
    };
    const remove = async (exercise: Exercise): Promise<void> => {
        if (await onRemove(exercise)) setEditing(null);
    };
    // Only an own exercise is lost for good; the library's can be changed again.
    const askToRemove = (exercise: Exercise): void => {
        if (exercise.origin === 'own') {
            confirmAlert(t('deleteTitle'), t('deleteMessage', { name: exercise.name }), () => { void remove(exercise); }, undefined, { icon: 'trash' });
        } else {
            void remove(exercise);
        }
    };

    return (
        <PageSheet visible={visible} onClose={close}>
            {/* The list stays underneath, so it keeps its place and search. */}
            <View style={styles.container} testID="exercise-library">
                <View style={styles.header}>
                    <ScreenHeader title={t('title')} leading={<BackButton onPress={close} testID="exercise-library-close" />}>
                        <IconButton accent onPress={() => setEditing('new')} accessibilityLabel={t('add')} testID="exercise-add">
                            <PlusIcon color={colors.onPrimary} size={24} strokeWidth={2.6} />
                        </IconButton>
                    </ScreenHeader>
                </View>
                <ExerciseList exercises={catalogue} sport={sport} onSport={setSport} onPick={setEditing} trailing={() => <ChevronRightIcon color={colors.textMuted} size={18} />} />
                {editing ? (
                    <View style={StyleSheet.absoluteFill}>
                        <ExerciseForm
                            exercise={edited}
                            catalogue={catalogue}
                            initialSport={sport}
                            workouts={workouts}
                            onSave={save}
                            onRemove={edited && edited.origin !== 'library' ? () => askToRemove(edited) : undefined}
                            onClose={() => setEditing(null)}
                        />
                    </View>
                ) : null}
            </View>
        </PageSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
});

export default ExerciseLibrarySheet;
