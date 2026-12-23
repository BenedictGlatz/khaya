/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { countSets, groupsOfDay } from '@core/training';
import type { Exercise, TrainingDay } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';

const NUMBER_CIRCLE = 40;

/** Props of {@link TrainingDayCard}. */
export interface TrainingDayCardProps {
    day: TrainingDay;
    /** The day's place in the split, from 1. */
    number: number;
    exerciseById: ReadonlyMap<string, Exercise>;
    /** Opens the day. */
    onPress: () => void;
}

/**
 * One day of the split as a row: its number, name, sets, and the muscle groups it trains.
 * @param props - Component props, see {@link TrainingDayCardProps}
 * @returns The card
 */
const TrainingDayCard = ({ day, number, exerciseById, onPress }: TrainingDayCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    const groups = groupsOfDay(day.exercises, id => exerciseById.get(id)?.group ?? 'other');
    return (
        <Card compact onPress={onPress} accessibilityRole="button" style={styles.card} testID={`training-day-${number}`}>
            <View style={styles.number}><Text style={styles.numberText}>{number}</Text></View>
            <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>{day.name}</Text>
                <Text style={styles.detail}>{words.sets(countSets(day.exercises))}</Text>
                {groups.length > 0 ? <Text style={styles.groups} numberOfLines={1}>{groups.map(words.group).join(' · ')}</Text> : null}
            </View>
            <ChevronRightIcon color={colors.textSecondary} size={20} />
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    number: {
        width: NUMBER_CIRCLE,
        height: NUMBER_CIRCLE,
        borderRadius: NUMBER_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
    },
    numberText: { fontFamily: FONT_FAMILY.display700, fontSize: 18, color: colors.primaryText },
    text: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    groups: { ...TEXT.label, color: colors.textMuted },
});

export default TrainingDayCard;
