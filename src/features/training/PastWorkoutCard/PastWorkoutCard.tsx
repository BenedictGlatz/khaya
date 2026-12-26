/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { doneAmounts, workoutMinutes } from '@core/training';
import type { Workout } from '@core/training';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import Button from '@shared/Button';
import Card from '@shared/Card';
import { ChevronRightIcon, TrashIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';
import strings from './PastWorkoutCard.i18n';

/** Props of {@link PastWorkoutCard}. */
export interface PastWorkoutCardProps {
    workout: Workout;
    /** Shows the sets of its exercises and, with `onDelete`, the button to delete it. */
    open?: boolean;
    onPress: () => void;
    onDelete?: () => void;
    testID: string;
}

/**
 * A workout that is over as a row: the day trained, when, its sets and how long it took; open also what was lifted.
 * @param props - Component props, see {@link PastWorkoutCardProps}
 * @returns The card
 */
const PastWorkoutCard = ({ workout, open = false, onPress, onDelete, testID }: PastWorkoutCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    // How long it took; at least as long as its exercises by time, which can also be ticked off all at once afterwards.
    const done = doneAmounts(workout);
    const minutes = Math.max(workoutMinutes(workout), done.minutes);
    const details = [
        formatDayMonthYear(fromLocalISODate(workout.date)),
        ...(done.sets > 0 || minutes === 0 ? [words.sets({ sets: done.sets, drops: 0 })] : []),
        ...(minutes > 0 ? [words.minutes(minutes)] : []),
    ];
    return (
        <Card compact onPress={onPress} accessibilityRole="button" style={styles.card} testID={testID}>
            <View style={styles.head}>
                <View style={styles.text}>
                    <Text style={styles.name} numberOfLines={1}>{workout.dayName}</Text>
                    <Text style={styles.detail}>{details.join(' · ')}</Text>
                </View>
                <View style={open ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textSecondary} size={20} /></View>
            </View>
            {open ? (
                <View style={styles.exercises} testID={`${testID}-sets`}>
                    {workout.exercises.map(exercise => (
                        <View key={exercise.id}>
                            <Text style={styles.exercise}>{exercise.name}</Text>
                            <Text style={styles.detail}>{words.loggedSets(exercise.sets.filter(set => set.at !== null), exercise.measure)}</Text>
                        </View>
                    ))}
                    {onDelete ? (
                        <Button compact variant="secondary" title={t('delete')} icon={<TrashIcon color={colors.errorText} size={18} />} onPress={onDelete} testID={`${testID}-delete`} />
                    ) : null}
                </View>
            ) : null}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 12 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    arrowOpen: { transform: [{ rotate: '90deg' }] },
    text: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    exercises: { gap: 10 },
    exercise: { ...TEXT.link, color: colors.text },
});

export default PastWorkoutCard;
