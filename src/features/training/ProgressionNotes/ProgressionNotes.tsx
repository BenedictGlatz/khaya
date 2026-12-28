/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cycleWeekOf, progressionOf } from '@core/training';
import type { Exercise, PlannedExercise, TrainingDay, TrainingSplit, Workout } from '@core/training';
import type { ISODate } from '@core/storage/types';
import Tag from '@shared/Tag';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import ProgressionNote from '../ProgressionNote';
import strings from '../progression.i18n';

/** Props of {@link ProgressionNotes}. */
export interface ProgressionNotesProps {
    /** The plan in use. */
    split: TrainingSplit;
    exerciseById: ReadonlyMap<string, Exercise>;
    /** Every workout, the oldest first. */
    workouts: readonly Workout[];
    today: ISODate;
    /** Applies a change to every planned exercise of the plan. */
    onChangeAll: (change: (entry: PlannedExercise) => PlannedExercise) => void;
    onOpenDay: (day: TrainingDay) => void;
}

/**
 * What there is to know about the plan's progressions on the Training tab: a mark in a deload week, and what the user is asked.
 * @param props - Component props, see {@link ProgressionNotesProps}
 * @returns The mark and the notes; nothing most of the time
 */
const ProgressionNotes = ({ split, exerciseById, workouts, today, onChangeAll, onOpenDay }: ProgressionNotesProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    const deloads = new Set<string>();
    // An exercise planned twice with one calculation max is asked about once.
    const asked = new Set<string>();
    const notes: ReactElement[] = [];
    for (const day of split.days) {
        for (const entry of day.exercises) {
            const name = exerciseById.get(entry.exerciseId)?.name;
            const progression = progressionOf(entry);
            if (name === undefined || !progression) continue;
            if (progression.kind === 'percent') {
                if (progression.max > 0 && cycleWeekOf(progression, today).isDeload) deloads.add(name);
                const key = `${entry.exerciseId} ${progression.max}`;
                if (asked.has(key)) continue;
                asked.add(key);
            }
            notes.push(<ProgressionNote key={entry.id} entry={entry} name={name} workouts={workouts} today={today} onChangeAll={onChangeAll} onOther={() => onOpenDay(day)} />);
        }
    }

    return (
        <>
            {deloads.size > 0 ? (
                <View style={styles.deload}>
                    <Tag tone="accent" label={t('deloadWeek')} testID="training-deload" />
                    <Text style={styles.names} numberOfLines={2}>{[...deloads].join(', ')}</Text>
                </View>
            ) : null}
            {notes}
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    deload: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    names: { ...TEXT.secondary, flex: 1, color: colors.textSecondary },
});

export default ProgressionNotes;
