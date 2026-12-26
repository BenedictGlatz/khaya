/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_SET_KG, PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { HOLD_LIMITS, TIME_LIMITS, formatRest, toMinutes, toSeconds } from '@core/training';
import type { LoggedExercise, LoggedSet, Measure, SetChange } from '@core/training';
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
import TimerButton from '../TimerButton';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WorkoutExerciseCard.i18n';

const NUMBER_WIDTH = 38;
const CHECK_WIDTH = 44;

/** A value of a set to fill in. */
interface Column {
    key: 'kg' | 'reps' | 'minutes' | 'seconds' | 'km' | 'bpm';
    /** What stands in the field; null leaves it empty. */
    read: (set: LoggedSet) => number | null;
    write: (value: number | null) => SetChange;
    max: number;
    whole?: boolean;
}

const COLUMNS: Record<Column['key'], Column> = {
    kg: { key: 'kg', read: set => set.kg, write: kg => ({ kg }), max: MAX_SET_KG },
    reps: { key: 'reps', read: set => set.reps || null, write: reps => ({ reps: reps ?? 0 }), max: PLANNED_EXERCISE_LIMITS.reps, whole: true },
    minutes: { key: 'minutes', read: set => (set.seconds ? toMinutes(set.seconds) : null), write: minutes => ({ seconds: toSeconds(minutes ?? 0) }), max: toMinutes(TIME_LIMITS.maxSeconds) },
    seconds: { key: 'seconds', read: set => set.seconds || null, write: seconds => ({ seconds: seconds ?? 0 }), max: HOLD_LIMITS.max, whole: true },
    km: { key: 'km', read: set => set.km ?? null, write: km => ({ km: km ?? undefined }), max: TIME_LIMITS.km },
    bpm: { key: 'bpm', read: set => set.bpm ?? null, write: bpm => ({ bpm: bpm ?? undefined }), max: TIME_LIMITS.bpm, whole: true },
};
const COLUMNS_OF: Record<Measure, readonly Column[]> = {
    sets: [COLUMNS.kg, COLUMNS.reps],
    minutes: [COLUMNS.minutes, COLUMNS.km, COLUMNS.bpm],
    rounds: [COLUMNS.minutes],
    holds: [COLUMNS.seconds],
};

interface AmountFieldProps {
    column: Column;
    set: LoggedSet;
    onChange: (change: SetChange) => void;
    label: string;
    testID: string;
}

// One value of a set.
const AmountField = ({ column, set, onChange, label, testID }: AmountFieldProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { language } = useTranslations(strings);
    const value = column.read(set);
    const format = (amount: number | null): string => (amount === null ? '' : amount.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false }));
    const [text, setText] = useState(format(value));
    // The value changed elsewhere, taken over from an earlier set; "62," while typing still means 62.
    if ((parseAmount(text) || null) !== (value || null)) setText(format(value));

    const change = (input: string): void => {
        const typed = input.replace(column.whole ? /\D/g : /[^\d.,]/g, '');
        const amount = parseAmount(typed);
        // Not a number, such as "6,2,": the field keeps what it had.
        if ((amount === null && typed !== '') || (amount !== null && amount > column.max)) return;
        setText(typed);
        onChange(column.write(amount));
    };
    return (
        <InputField
            onCard
            value={text}
            onChangeText={change}
            placeholder={column.key === 'reps' ? '0' : '–'}
            keyboardType={column.whole ? 'number-pad' : 'decimal-pad'}
            selectTextOnFocus
            accessibilityLabel={label}
            style={styles.field}
            inputStyle={styles.input}
            testID={testID}
        />
    );
};

interface SetFieldsProps {
    set: LoggedSet;
    columns: readonly Column[];
    /** The set's name in the row and for screen readers. */
    label: string;
    onChange: (change: SetChange) => void;
    onToggle: () => void;
    testID: string;
}

// A set as a row: its number, what was done in it, and its tick.
const SetFields = ({ set, columns, label, onChange, onToggle, testID }: SetFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <View style={styles.row}>
            <Text style={styles.number}>{label}</Text>
            {columns.map(column => (
                <AmountField key={column.key} column={column} set={set} onChange={onChange} label={`${label}, ${t(column.key)}`} testID={`${testID}-${column.key}`} />
            ))}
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
    onChangeSet: (index: number, change: SetChange) => void;
    onToggleSet: (index: number) => void;
    /** Starts the timer at the first set still open. */
    onStartTimer: () => void;
    /** Ticks all rounds off, or none. */
    onToggleAll: () => void;
    onAddSet: () => void;
    onRemoveSet: () => void;
    /** Opens how the exercise went so far. */
    onShowProgress: () => void;
}

/**
 * An exercise of the workout under way: its sets with weight and reps, or its rounds or session with the minutes, to
 * fill in and tick off, and what was done the last time. Rounds can be ticked off all at once; what goes by time has a timer. A tap on its name shows its progress.
 * @param props - Component props, see {@link WorkoutExerciseCardProps}
 * @returns The card
 */
const WorkoutExerciseCard = ({
    exercise, lastSets, onChangeSet, onToggleSet, onStartTimer, onToggleAll, onAddSet, onRemoveSet, onShowProgress,
}: WorkoutExerciseCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { exerciseId, sets, measure = 'sets' } = exercise;
    const columns = COLUMNS_OF[measure];
    // Both sides of a set are one, "1 L" and "1 R".
    const labelOf = (set: LoggedSet, index: number): string => {
        if (set.side) return `${Math.floor(index / 2) + 1} ${t(set.side)}`;
        return set.drop ? t('drop') : String(index + 1);
    };
    const canRemove = measure === 'sets' ? sets.length > 0 : sets.length > 1;

    return (
        <Card style={styles.card} testID={`workout-${exerciseId}`}>
            <View style={styles.row}>
                <Pressable style={styles.header} onPress={onShowProgress} accessibilityRole="button" accessibilityHint={t('showProgress')} testID={`workout-${exerciseId}-progress`}>
                    <View style={styles.titles}>
                        <Text style={styles.name}>{exercise.name}</Text>
                        {lastSets.length > 0 ? <Text style={styles.detail} testID={`workout-${exerciseId}-last`}>{t('last', { sets: words.loggedSets(lastSets, measure) })}</Text> : null}
                        {sets.length > 0 && exercise.rest > 0 ? <Text style={styles.detail}>{t('rest', { time: formatRest(exercise.rest) })}</Text> : null}
                    </View>
                    <ChevronRightIcon color={colors.textMuted} size={18} />
                </Pressable>
                {(measure === 'rounds' || measure === 'holds') && sets.some(set => set.at === null) ? (
                    <TimerButton label={t('timer', { name: exercise.name })} onPress={onStartTimer} testID={`workout-${exerciseId}-timer`} />
                ) : null}
                {measure === 'rounds' && sets.length > 1 ? (
                    <CheckCircle checked={sets.every(set => set.at !== null)} onToggle={onToggleAll} label={t('allRounds')} testID={`workout-${exerciseId}-all`} />
                ) : null}
            </View>
            {sets.length > 0 ? (
                <View style={styles.row}>
                    <Text style={styles.number} />
                    {columns.map(({ key }) => <Text key={key} style={styles.column}>{t(key)}</Text>)}
                    <View style={styles.check} />
                </View>
            ) : null}
            {sets.map((set, index) => (
                <SetFields
                    // Sets have no id: they are only added and removed at the end.
                    key={index}
                    set={set}
                    columns={columns}
                    label={labelOf(set, index)}
                    onChange={change => onChangeSet(index, change)}
                    onToggle={() => onToggleSet(index)}
                    testID={`workout-${exerciseId}-${index + 1}`}
                />
            ))}
            {measure === 'minutes' ? null : (
                <View style={styles.actions}>
                    <Button compact haptic variant="ghost" title={t(measure === 'rounds' ? 'addRound' : 'addSet')} onPress={onAddSet} testID={`workout-${exerciseId}-add`} />
                    {canRemove ? <Button compact haptic variant="ghost" title={t(measure === 'rounds' ? 'removeRound' : 'removeSet')} onPress={onRemoveSet} testID={`workout-${exerciseId}-remove`} /> : null}
                </View>
            )}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 8, paddingBottom: 8 },
    header: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH_TARGET },
    titles: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.label, color: colors.textSecondary },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    number: { ...TEXT.link, color: colors.textSecondary, width: NUMBER_WIDTH },
    column: { ...TEXT.label, color: colors.textMuted, flex: 1, textAlign: 'center' },
    field: { flex: 1, marginBottom: 0 },
    // Into the field's own padding, so that three digits fit where three fields share a row.
    input: { textAlign: 'center', paddingVertical: 9, marginHorizontal: -12 },
    check: { width: CHECK_WIDTH, alignItems: 'flex-end' },
    actions: { flexDirection: 'row', justifyContent: 'space-between' },
});

export default WorkoutExerciseCard;
