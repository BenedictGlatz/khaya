/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LoggedExercise, LoggedSet } from '@core/training';
import Card from '@shared/Card';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { CheckIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import TimerButton from '../TimerButton';
import strings from './StretchCard.i18n';

const BUTTON_HEIGHT = 52;

/** Props of {@link StretchCard}. */
export interface StretchCardProps {
    exercise: LoggedExercise;
    /** The place of the workout's next open set when it is in this exercise, which gets a rim. */
    nextSet: number | null;
    onToggleSet: (index: number) => void;
    /** Starts the timer at the first set still open. */
    onStartTimer: () => void;
}

/**
 * A stretch of the workout under way: a row for each set with a button per side, or one for both, and for one that is held the
 * button that starts the timer.
 * @param props - Component props, see {@link StretchCardProps}
 * @returns The card
 */
const StretchCard = ({ exercise, nextSet, onToggleSet, onStartTimer }: StretchCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { exerciseId, name, sets, measure } = exercise;
    const isHeld = measure === 'holds';
    const [first] = sets;

    // Both sides of a set share a row.
    const rows: { set: LoggedSet; index: number }[][] = [];
    sets.forEach((set, index) => {
        if (set.side === 'right' && rows.length > 0) rows[rows.length - 1]?.push({ set, index });
        else rows.push([{ set, index }]);
    });

    return (
        <Card style={styles.card} testID={`workout-${exerciseId}`}>
            <View style={styles.row}>
                <View style={styles.titles}>
                    <Text style={styles.name}>{name}</Text>
                    {first ? <Text style={styles.detail}>{isHeld ? t('hold', { count: first.seconds ?? 0 }) : t('reps', { count: first.reps })}</Text> : null}
                </View>
                {isHeld && sets.some(set => set.at === null) ? <TimerButton label={t('timer', { name })} onPress={onStartTimer} testID={`workout-${exerciseId}-timer`} /> : null}
            </View>
            {rows.map((row, number) => (
                <View key={number} style={styles.row}>
                    <Text style={styles.number}>{number + 1}</Text>
                    {row.map(({ set, index }) => {
                        const isDone = set.at !== null;
                        const text = t(set.side ?? 'set');
                        return (
                            <Pressable
                                key={index}
                                style={[styles.side, index === nextSet ? styles.sideNext : null, isDone ? styles.sideDone : null]}
                                onPress={withTapFeedback(() => onToggleSet(index))}
                                accessibilityRole="checkbox"
                                aria-checked={isDone}
                                accessibilityLabel={t('setLabel', { name, set: number + 1, side: text })}
                                testID={`workout-${exerciseId}-${index + 1}-done`}
                            >
                                {isDone ? <CheckIcon color={colors.onPrimary} size={18} strokeWidth={3} /> : null}
                                <Text style={[styles.sideText, isDone ? styles.sideTextDone : null]}>{text}</Text>
                                <HapticTap />
                            </Pressable>
                        );
                    })}
                </View>
            ))}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 10, paddingHorizontal: 15, paddingTop: 14, paddingBottom: 16 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    titles: { flex: 1 },
    name: { ...TEXT.meal, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    number: { ...TEXT.button, width: 18, color: colors.textSecondary },
    side: { ...smallSurface(colors), flex: 1, height: BUTTON_HEIGHT, borderRadius: BUTTON_HEIGHT / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    sideNext: { borderWidth: 3, borderColor: colors.primaryText },
    sideDone: { borderWidth: 0, backgroundColor: colors.primary },
    sideText: { ...TEXT.button, color: colors.text },
    sideTextDone: { color: colors.onPrimary },
});

export default StretchCard;
