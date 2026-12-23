/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_SET_KG, PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { formatRest } from '@core/training';
import type { LoggedExercise, LoggedSet } from '@core/training';
import { parseAmount } from '@core/utils/amounts';
import Button from '@shared/Button';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import InputField from '@shared/InputField';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WorkoutExerciseCard.i18n';

const NUMBER_WIDTH = 38;
const CHECK_WIDTH = 44;

interface SetFieldsProps {
    set: LoggedSet;
    /** The set's name in the row and for screen readers. */
    label: string;
    onChange: (change: Partial<Pick<LoggedSet, 'kg' | 'reps'>>) => void;
    onToggle: () => void;
    testID: string;
}

// A set as a row: its number, weight, reps and tick.
const SetFields = ({ set, label, onChange, onToggle, testID }: SetFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const format = (kg: number | null): string => (kg === null ? '' : kg.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false }));
    const [kgText, setKgText] = useState(format(set.kg));
    // The weight changed elsewhere, taken over from an earlier set; "62," while typing still means 62.
    if (parseAmount(kgText) !== set.kg) setKgText(format(set.kg));

    const changeKg = (text: string): void => {
        const typed = text.replace(/[^\d.,]/g, '');
        const kg = parseAmount(typed);
        // Not a number, such as "6,2,": the field keeps what it had.
        if ((kg === null && typed !== '') || (kg !== null && kg > MAX_SET_KG)) return;
        setKgText(typed);
        onChange({ kg });
    };
    const changeReps = (text: string): void => onChange({ reps: Math.min(PLANNED_EXERCISE_LIMITS.reps, Number(text.replace(/\D/g, ''))) });

    return (
        <View style={styles.row}>
            <Text style={styles.number}>{label}</Text>
            <InputField
                onCard
                value={kgText}
                onChangeText={changeKg}
                placeholder="–"
                keyboardType="decimal-pad"
                selectTextOnFocus
                accessibilityLabel={`${label}, ${t('kg')}`}
                style={styles.field}
                inputStyle={styles.input}
                testID={`${testID}-kg`}
            />
            <InputField
                onCard
                value={set.reps > 0 ? String(set.reps) : ''}
                onChangeText={changeReps}
                placeholder="0"
                keyboardType="number-pad"
                selectTextOnFocus
                accessibilityLabel={`${label}, ${t('reps')}`}
                style={styles.field}
                inputStyle={styles.input}
                testID={`${testID}-reps`}
            />
            <View style={styles.check}>
                <CheckCircle quiet checked={set.at !== null} onToggle={onToggle} label={t('done', { set: label })} testID={`${testID}-done`} />
            </View>
        </View>
    );
};

/** Props of {@link WorkoutExerciseCard}. */
export interface WorkoutExerciseCardProps {
    exercise: LoggedExercise;
    /** The sets of the last time, empty when there was none. */
    lastSets: readonly LoggedSet[];
    onChangeSet: (index: number, change: Partial<Pick<LoggedSet, 'kg' | 'reps'>>) => void;
    onToggleSet: (index: number) => void;
    onAddSet: () => void;
    onRemoveSet: () => void;
    /** Opens how the exercise went so far. */
    onShowProgress: () => void;
}

/**
 * An exercise of the workout under way: its sets with weight and reps to fill in and tick off, and what was
 * done the last time. A tap on its name shows its progress.
 * @param props - Component props, see {@link WorkoutExerciseCardProps}
 * @returns The card
 */
const WorkoutExerciseCard = ({
    exercise, lastSets, onChangeSet, onToggleSet, onAddSet, onRemoveSet, onShowProgress,
}: WorkoutExerciseCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { exerciseId, sets } = exercise;

    return (
        <Card style={styles.card} testID={`workout-${exerciseId}`}>
            <Pressable style={styles.header} onPress={onShowProgress} accessibilityRole="button" accessibilityHint={t('showProgress')} testID={`workout-${exerciseId}-progress`}>
                <View style={styles.titles}>
                    <Text style={styles.name}>{exercise.name}</Text>
                    {lastSets.length > 0 ? <Text style={styles.detail} testID={`workout-${exerciseId}-last`}>{t('last', { sets: words.loggedSets(lastSets) })}</Text> : null}
                    {sets.length > 0 ? <Text style={styles.detail}>{t('rest', { time: formatRest(exercise.rest) })}</Text> : null}
                </View>
                <ChevronRightIcon color={colors.textMuted} size={18} />
            </Pressable>
            {sets.length > 0 ? (
                <View style={styles.row}>
                    <Text style={styles.number} />
                    <Text style={styles.column}>{t('kg')}</Text>
                    <Text style={styles.column}>{t('reps')}</Text>
                    <View style={styles.check} />
                </View>
            ) : null}
            {sets.map((set, index) => (
                <SetFields
                    // Sets have no id: they are only added and removed at the end.
                    key={index}
                    set={set}
                    label={set.drop ? t('drop') : String(index + 1)}
                    onChange={change => onChangeSet(index, change)}
                    onToggle={() => onToggleSet(index)}
                    testID={`workout-${exerciseId}-${index + 1}`}
                />
            ))}
            <View style={styles.actions}>
                <Button compact haptic variant="ghost" title={t('addSet')} onPress={onAddSet} testID={`workout-${exerciseId}-add`} />
                {sets.length > 0 ? <Button compact haptic variant="ghost" title={t('removeSet')} onPress={onRemoveSet} testID={`workout-${exerciseId}-remove`} /> : null}
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 8, paddingBottom: 8 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH_TARGET },
    titles: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.label, color: colors.textSecondary },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    number: { ...TEXT.link, color: colors.textSecondary, width: NUMBER_WIDTH },
    column: { ...TEXT.label, color: colors.textMuted, flex: 1, textAlign: 'center' },
    field: { flex: 1, marginBottom: 0 },
    input: { textAlign: 'center', paddingVertical: 9 },
    check: { width: CHECK_WIDTH, alignItems: 'flex-end' },
    actions: { flexDirection: 'row', justifyContent: 'space-between' },
});

export default WorkoutExerciseCard;
