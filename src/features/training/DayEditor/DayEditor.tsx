/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MAX_REST_DAYS, countSets, moveItem, planExercise, suggestedRest } from '@core/training';
import type { Exercise, PlannedExercise, TrainingDay } from '@core/training';
import { toggleWeekday } from '@core/utils/weekdays';
import BackButton from '@shared/BackButton';
import AutoSaveNote from '@shared/AutoSaveNote';
import Button from '@shared/Button';
import Card from '@shared/Card';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import SettingHint from '@shared/SettingHint';
import Stepper from '@shared/Stepper';
import Tag from '@shared/Tag';
import { PlusIcon, TrashIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { useAutoSave } from '@shared/useAutoSave';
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
    /** The day to change, stored already, a new one without exercises. */
    day: TrainingDay;
    catalogue: readonly Exercise[];
    exerciseById: ReadonlyMap<string, Exercise>;
    /** Saves the day; called after each change. */
    onSave: (day: TrainingDay) => unknown;
    onDelete: () => void;
    /** Starts a workout of the day as it is in the form, or goes on with it. */
    onStart: (day: TrainingDay) => void;
    /** Logs the day as it is in the form as done today. */
    onLog: (day: TrainingDay) => void;
    /** The weekdays the plan's other days are trained on. */
    takenWeekdays: readonly number[];
    /** Its place in the plan's rhythm, from 1, and how to move it there; null for a plan by weekdays. */
    rhythm: { place: number; count: number; onMove: (by: number) => void } | null;
    /** Whether a workout of this day is under way. */
    underWay: boolean;
    onClose: () => void;
}

/**
 * The form of a training day: its name, its weekdays or place in the rhythm, and its exercises in order, with sets, reps and drop sets.
 * It saves itself. Shown in a `PageSheet`, which mounts it afresh each time it opens.
 * @param props - Component props, see {@link DayEditorProps}
 * @returns The form
 */
const DayEditor = ({ day, catalogue, exerciseById, onSave, onDelete, onStart, onLog, takenWeekdays, rhythm, underWay, onClose }: DayEditorProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const [name, setName] = useState(day.name);
    const [exercises, setExercises] = useState<PlannedExercise[]>(day.exercises);
    const [weekdays, setWeekdays] = useState<readonly number[]>(day.weekdays ?? []);
    const [restAfter, setRestAfter] = useState(day.restAfter);
    const [openId, setOpenId] = useState<string | null>(null);
    const [picking, setPicking] = useState(false);

    const hasName = name.trim() !== '';
    const edited: TrainingDay = { ...day, name: name.trim(), exercises, weekdays: weekdays.length > 0 ? [...weekdays] : undefined, restAfter };
    useAutoSave(day.id, hasName ? edited : null, onSave);

    const moveExercise = (from: number, to: number): void => setExercises(moveItem(exercises, from, to - from));
    const drag = useDragReorder(exercises.length, moveExercise);

    const add = (exercise: Exercise): void => setExercises([...exercises, planExercise(exercise.id, exercise.group !== 'other')]);

    // How often an exercise is in the day already, in the list to pick from.
    const pickedTag = (exercise: Exercise): ReactElement => {
        const times = exercises.filter(entry => entry.exerciseId === exercise.id).length;
        return times > 0 ? <Tag tone="accent" label={`${times} ×`} testID={`picked-${exercise.id}`} /> : <PlusIcon color={colors.textSecondary} size={18} />;
    };

    const renderWeekdays = (): ReactElement => (
        <View style={styles.section}>
            <SectionHeader title={t('weekdays')} />
            <DayChips
                role="checkbox"
                days={WEEKDAYS_FROM_MONDAY.map(({ value, key }) => ({
                    value, label: t(`common:weekday_${key}`), marked: takenWeekdays.includes(value) && !weekdays.includes(value), testID: `day-weekday-${key}`,
                }))}
                selected={weekdays}
                onSelect={weekday => setWeekdays(toggleWeekday(weekdays, weekday))}
            />
            <SettingHint style={styles.hint}>{takenWeekdays.length > 0 ? `${t('weekdaysHint')} ${t('takenHint')}` : t('weekdaysHint')}</SettingHint>
        </View>
    );
    const renderRhythm = ({ place, count, onMove }: NonNullable<DayEditorProps['rhythm']>): ReactElement => (
        <View style={styles.section}>
            <SectionHeader title={t('rhythm')} />
            <View style={styles.rhythmRow}>
                <Text style={styles.rhythmLabel}>{t('restAfter')}</Text>
                <Stepper
                    value={String(restAfter ?? 0)}
                    onDecrease={() => setRestAfter((restAfter ?? 0) - 1)}
                    onIncrease={() => setRestAfter((restAfter ?? 0) + 1)}
                    canDecrease={(restAfter ?? 0) > 0}
                    canIncrease={(restAfter ?? 0) < MAX_REST_DAYS}
                    decreaseLabel={t('lessRest')}
                    increaseLabel={t('moreRest')}
                    testID="day-rest-after"
                />
            </View>
            <View style={styles.rhythmRow}>
                <Text style={styles.rhythmLabel}>{t('place')}</Text>
                <Stepper
                    value={`${place} / ${count}`}
                    onDecrease={() => onMove(-1)}
                    onIncrease={() => onMove(1)}
                    canDecrease={place > 1}
                    canIncrease={place < count}
                    decreaseLabel={t('earlier')}
                    increaseLabel={t('later')}
                    testID="day-place"
                />
            </View>
        </View>
    );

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
                <ScreenHeader title={t('editDay')} leading={<BackButton onPress={onClose} testID="day-close" />} />
            </View>
            <ScrollView contentContainerStyle={styles.content} scrollEnabled={drag.draggedIndex === null} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <InputField label={t('name')} value={name} onChangeText={setName} style={styles.flatField} testID="day-name" />
                {rhythm ? renderRhythm(rhythm) : renderWeekdays()}
                <View style={styles.section}>
                    <SectionHeader title={t('exercises')} actionLabel={t('common:add')} onAction={() => setPicking(true)} actionTestID="day-add-exercise" />
                    {exercises.length === 0 ? <Text style={styles.empty}>{t('empty')}</Text> : (
                        <>
                            <Card style={styles.list}>
                                <View {...drag.panHandlers}>
                                    {exercises.map((entry, index) => (
                                        <PlannedExerciseRow
                                            key={entry.id}
                                            entry={entry}
                                            name={exerciseById.get(entry.exerciseId)?.name ?? t('unknown')}
                                            suggestedRest={suggestedRest(entry.exerciseId, exerciseById.get(entry.exerciseId)?.muscles ?? {})}
                                            open={openId === entry.id}
                                            onToggle={() => setOpenId(openId === entry.id ? null : entry.id)}
                                            onChange={changed => setExercises(exercises.map(other => (other.id === changed.id ? changed : other)))}
                                            index={index}
                                            drag={drag}
                                            // Its own fields close; another row's stay, or the held one would slip from under the finger.
                                            onPickUp={() => setOpenId(openId === entry.id ? null : openId)}
                                            onMove={by => moveExercise(index, index + by)}
                                            onRemove={() => setExercises(exercises.filter(other => other.id !== entry.id))}
                                        />
                                    ))}
                                </View>
                            </Card>
                            {exercises.length > 1 ? <SettingHint style={styles.hint}>{t('dragHint')}</SettingHint> : null}
                            <Text style={styles.total} testID="day-total">{words.sets(countSets(exercises))}</Text>
                        </>
                    )}
                </View>
            </ScrollView>
            <AutoSaveNote problem={hasName ? null : t('errorName')} />
            <View style={[styles.footer, styles.startRow]}>
                <IconButton onPress={onDelete} accessibilityLabel={t('common:delete')} testID="day-delete">
                    <TrashIcon color={colors.errorText} size={18} />
                </IconButton>
                {underWay ? null : (
                    <Button variant="secondary" title={t('log')} onPress={() => onLog(edited)} disabled={!hasName || exercises.length === 0} testID="day-log" />
                )}
                <Button
                    title={underWay ? t('continue') : t('start')}
                    onPress={() => onStart(edited)}
                    disabled={!hasName || exercises.length === 0}
                    style={styles.save}
                    testID="day-start"
                />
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
    hint: { ...TEXT.label, color: colors.textMuted },
    rhythmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    rhythmLabel: { ...TEXT.listItem, color: colors.text, flexShrink: 1 },
    list: { paddingVertical: 4 },
    total: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center' },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', paddingVertical: 24 },
    footer: { flexDirection: 'row', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 24 },
    startRow: { alignItems: 'center' },
    save: { flex: 1, justifyContent: 'center' },
});

export default DayEditor;
