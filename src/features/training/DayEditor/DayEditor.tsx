/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { countSets, moveItem, planExercise } from '@core/training';
import type { Exercise, PlannedExercise, TrainingDay } from '@core/training';
import { messageAlert } from '@core/utils/confirmAlert';
import BackButton from '@shared/BackButton';
import Button from '@shared/Button';
import Card from '@shared/Card';
import InputField from '@shared/InputField';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import Tag from '@shared/Tag';
import { PlusIcon, TrashIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import ExerciseList from '../ExerciseList';
import PlannedExerciseRow from '../PlannedExerciseRow';
import { useTrainingWords } from '../useTrainingWords';
import strings from './DayEditor.i18n';

/** Props of {@link DayEditor}. */
export interface DayEditorProps {
    /** The day to change; a new one has no exercises yet. */
    day: TrainingDay;
    isNew: boolean;
    catalogue: readonly Exercise[];
    exerciseById: ReadonlyMap<string, Exercise>;
    onSave: (day: TrainingDay) => void;
    onDelete: () => void;
    onClose: () => void;
}

/**
 * The form of a training day: its name and its exercises in order, with sets, reps and drop sets.
 * Shown in a `PageSheet`, which mounts it afresh each time it opens.
 * @param props - Component props, see {@link DayEditorProps}
 * @returns The form
 */
const DayEditor = ({ day, isNew, catalogue, exerciseById, onSave, onDelete, onClose }: DayEditorProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const [name, setName] = useState(day.name);
    const [exercises, setExercises] = useState<PlannedExercise[]>(day.exercises);
    const [openId, setOpenId] = useState<string | null>(null);
    const [picking, setPicking] = useState(false);

    const save = (): void => {
        if (name.trim() === '') {
            messageAlert(t('common:error'), t('errorName'), 'warning');
            return;
        }
        onSave({ ...day, name: name.trim(), exercises });
    };

    const add = (exercise: Exercise): void => setExercises([...exercises, planExercise(exercise.id, exercise.group !== 'other')]);

    // How often an exercise is in the day already, in the list to pick from.
    const pickedTag = (exercise: Exercise): ReactElement => {
        const times = exercises.filter(entry => entry.exerciseId === exercise.id).length;
        return times > 0 ? <Tag tone="accent" label={`${times} ×`} testID={`picked-${exercise.id}`} /> : <PlusIcon color={colors.textSecondary} size={18} />;
    };

    if (picking) {
        return (
            <View style={styles.container} testID="exercise-picker">
                <View style={styles.header}>
                    <ScreenHeader title={t('addExercises')} leading={<BackButton onPress={() => setPicking(false)} testID="exercise-picker-back" />} />
                </View>
                <ExerciseList exercises={catalogue} onPick={add} trailing={pickedTag} />
                <View style={styles.footer}>
                    <Button title={t('done')} onPress={() => setPicking(false)} style={styles.save} testID="exercise-picker-done" />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container} testID="day-editor">
            <View style={styles.header}>
                <ScreenHeader title={isNew ? t('newDay') : t('editDay')} leading={<BackButton onPress={onClose} testID="day-close" />} />
            </View>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <InputField label={t('name')} value={name} onChangeText={setName} style={styles.flatField} testID="day-name" />
                <View style={styles.section}>
                    <SectionHeader title={t('exercises')} actionLabel={t('common:add')} onAction={() => setPicking(true)} actionTestID="day-add-exercise" />
                    {exercises.length === 0 ? <Text style={styles.empty}>{t('empty')}</Text> : (
                        <>
                            <Card style={styles.list}>
                                {exercises.map((entry, index) => (
                                    <PlannedExerciseRow
                                        key={entry.id}
                                        entry={entry}
                                        name={exerciseById.get(entry.exerciseId)?.name ?? t('unknown')}
                                        open={openId === entry.id}
                                        onToggle={() => setOpenId(openId === entry.id ? null : entry.id)}
                                        onChange={changed => setExercises(exercises.map(other => (other.id === changed.id ? changed : other)))}
                                        onMoveUp={index > 0 ? () => setExercises(moveItem(exercises, index, -1)) : undefined}
                                        onMoveDown={index < exercises.length - 1 ? () => setExercises(moveItem(exercises, index, 1)) : undefined}
                                        onRemove={() => setExercises(exercises.filter(other => other.id !== entry.id))}
                                        divided={index > 0}
                                    />
                                ))}
                            </Card>
                            <Text style={styles.total} testID="day-total">{words.sets(countSets(exercises))}</Text>
                        </>
                    )}
                </View>
            </ScrollView>
            <View style={styles.footer}>
                {isNew ? null : (
                    <Button
                        variant="secondary"
                        title={t('common:delete')}
                        icon={<TrashIcon color={colors.errorText} size={18} />}
                        onPress={onDelete}
                        textStyle={{ color: colors.errorText }}
                        testID="day-delete"
                    />
                )}
                <Button title={t('common:save')} onPress={save} style={styles.save} testID="day-save" />
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24 },
    flatField: { marginBottom: 0 },
    section: { marginTop: SECTION_GAP, gap: 12 },
    list: { paddingVertical: 4 },
    total: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center' },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', paddingVertical: 24 },
    footer: { flexDirection: 'row', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 24 },
    save: { flex: 1 },
});

export default DayEditor;
