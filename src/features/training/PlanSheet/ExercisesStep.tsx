import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { buildCatalogue, planExercise, withoutLastOf } from '@core/training';
import type { Exercise, PlannedExercise, StoredExercise } from '@core/training';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import ExerciseBrowser, { placeOf, sportOfPlace, usePlaceName } from '../ExerciseBrowser';
import type { ExercisePlace } from '../ExerciseBrowser';
import ExerciseForm from '../ExerciseForm';
import StepPage, { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

/** Props of {@link ExercisesStep}. */
export interface ExercisesStepProps {
    catalogue: readonly Exercise[];
    /** The exercises of the training, and changing them. */
    exercises: readonly PlannedExercise[];
    onChange: (exercises: PlannedExercise[]) => void;
    /** Saves a new exercise; answers whether that worked. */
    onSaveExercise: (exercise: StoredExercise) => Promise<boolean>;
    /** Back to the training. */
    onDone: () => void;
}

/**
 * The fourth step: adds exercises to the training, takes them out again, and makes new ones, which go into it at once.
 * @param props - Component props, see {@link ExercisesStepProps}
 * @returns The page
 */
const ExercisesStep = ({ catalogue, exercises, onChange, onSaveExercise, onDone }: ExercisesStepProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const nameOf = usePlaceName();
    const [place, setPlace] = useState<ExercisePlace | null>(null);
    // The sport a new exercise starts with, empty for one still to be named; null while none is made.
    const [newSport, setNewSport] = useState<string | null>(null);

    const add = (exercise: Exercise): void => onChange([...exercises, planExercise(exercise)]);
    const saveNew = async (stored: StoredExercise): Promise<void> => {
        if (!(await onSaveExercise(stored))) return;
        const made = buildCatalogue([stored], id => id, language).find(exercise => exercise.id === stored.id);
        if (made) {
            add(made);
            setPlace(placeOf(made));
        }
        setNewSport(null);
    };

    return (
        <>
            <StepPage
                // Another tile starts at its top.
                key={place ?? 'all'}
                title={place ? nameOf(place) : t('step_exercises')}
                onBack={() => (place ? setPlace(null) : onDone())}
                action={<IconButton onPress={() => setNewSport(sportOfPlace(place ?? 'other'))} accessibilityLabel={t('newExercise')} testID="exercise-new"><PlusIcon color={colors.text} size={20} strokeWidth={2.6} /></IconButton>}
                footer={<Button title={t('done', { count: exercises.length })} onPress={onDone} style={styles.done} testID="exercises-done" />}
                testID="plan-exercises"
            >
                <View style={styles.content}>
                    <ExerciseBrowser
                        catalogue={catalogue}
                        place={place}
                        onPlace={setPlace}
                        onNewSport={() => setNewSport('')}
                        picking={{
                            timesPlanned: exercise => exercises.filter(entry => entry.exerciseId === exercise.id).length,
                            onAdd: add,
                            onRemove: exercise => onChange(withoutLastOf(exercises, exercise.id)),
                        }}
                    />
                </View>
            </StepPage>
            {newSport === null ? null : (
                <View style={StyleSheet.absoluteFill}>
                    <ExerciseForm onSheet exercise={null} catalogue={catalogue} initialSport={newSport} workouts={[]} onSave={saveNew} onClose={() => setNewSport(null)} />
                </View>
            )}
        </>
    );
};

const styles = StyleSheet.create({
    content: { paddingHorizontal: STEP_PADDING, paddingTop: 8 },
    done: { flex: 1, minHeight: 52, borderRadius: 26 },
});

export default ExercisesStep;
