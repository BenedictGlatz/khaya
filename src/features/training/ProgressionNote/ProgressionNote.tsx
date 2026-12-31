/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ComponentProps, ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STALLED_WORKOUTS, maxForAll, progressionOf, progressionQuestion, suggestedMax } from '@core/training';
import type { PercentProgression, PlannedExercise, RepsProgression, Workout } from '@core/training';
import type { ISODate } from '@core/storage/types';
import Button from '@shared/Button';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from '../progression.i18n';
import { useProgressionWords } from '../useProgressionWords';

/** Props of {@link ProgressionNote}. */
export interface ProgressionNoteProps {
    entry: PlannedExercise;
    /** The exercise's name. */
    name: string;
    /** Every workout, the oldest first. */
    workouts: readonly Workout[];
    today: ISODate;
    /** Applies a change to every planned exercise of the plan; it leaves alone those it is not about. */
    onChangeAll: (change: (entry: PlannedExercise) => PlannedExercise) => void;
    /** Leads to the field for another calculation max; left out where that is in sight. */
    onOther?: () => void;
}

/**
 * What the user is asked about an exercise's progression: a calculation max for the new cycle, or whether to take a lighter
 * week after some workouts without progress. Nothing changes until they choose.
 * @param props - Component props, see {@link ProgressionNoteProps}
 * @returns The note, or nothing when there is nothing to ask
 */
const ProgressionNote = ({ entry, name, workouts, today, onChangeAll, onOther }: ProgressionNoteProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { number } = useProgressionWords();
    const progression = progressionOf(entry);
    const testID = `progression-note-${entry.id}`;

    const button = (key: string, title: string, onPress: () => void, variant: ComponentProps<typeof Button>['variant'] = 'outline'): ReactElement =>
        <Button key={key} compact variant={variant} title={title} onPress={onPress} style={styles.button} testID={`${testID}-${key}`} />;
    const note = (text: string, buttons: ReactElement[], below?: ReactElement): ReactElement => (
        <View style={styles.note} testID={testID}>
            <View>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.text}>{text}</Text>
            </View>
            <View style={styles.buttons}>{buttons}</View>
            {below}
        </View>
    );

    const askForMax = (cycle: PercentProgression): ReactElement => {
        const suggested = suggestedMax(cycle, entry.exerciseId, workouts, today);
        const isHigher = suggested !== null && suggested > cycle.max;
        const isOther = suggested !== null && suggested !== cycle.max;
        const about = suggested === null ? t('noEstimate') : t(isOther ? 'newMax' : 'sameMax', { kg: number(suggested), old: number(cycle.max) });
        const choose = (max: number) => (): void => onChangeAll(maxForAll(entry, max, today));
        const take = isOther ? [button('take', t('take', { kg: number(suggested) }), choose(suggested), isHigher ? 'primary' : 'outline')] : [];
        const keep = button('keep', t(isOther ? 'stay' : 'keep', { kg: number(cycle.max) }), choose(cycle.max), isHigher ? 'outline' : 'primary');
        return note(about, [...take, keep], onOther && button('other', t('other'), onOther, 'ghost'));
    };
    const suggestLighter = (reps: RepsProgression): ReactElement => {
        const change = (to: Partial<RepsProgression>) => (): void =>
            onChangeAll(other => (other.id === entry.id ? { ...other, progression: { ...reps, ...to } } : other));
        return note(t('stalled', { count: STALLED_WORKOUTS }), [
            button('lighter', t('takeLighter'), change({ lighterFrom: today })),
            button('dismiss', t('dismiss'), change({ hintClosed: today }), 'secondary'),
        ]);
    };

    if (!progression || progressionQuestion(entry, workouts, today) === null) return null;
    return progression.kind === 'percent' ? askForMax(progression) : suggestLighter(progression);
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: { gap: 10, backgroundColor: colors.surfaceLight, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12 },
    name: { ...TEXT.button, color: colors.text },
    text: { ...TEXT.secondary, color: colors.textSecondary },
    buttons: { flexDirection: 'row', gap: 8 },
    button: { flexGrow: 1 },
});

export default ProgressionNote;
