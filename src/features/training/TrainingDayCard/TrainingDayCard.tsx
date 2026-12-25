/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DEFAULT_SPORT, groupsOfDay } from '@core/training';
import type { Exercise, TrainingDay } from '@core/training';
import Card from '@shared/Card';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import trainingStrings from '../training.i18n';
import { useTrainingWords } from '../useTrainingWords';

const NUMBER_CIRCLE = 40;

/** Props of {@link TrainingDayCard}. */
export interface TrainingDayCardProps {
    day: TrainingDay;
    /** The day's place in the split, from 1. */
    number: number;
    /** Whether the plan is a rhythm: then the rest days after it count, not its weekdays. */
    inRhythm: boolean;
    exerciseById: ReadonlyMap<string, Exercise>;
    /** Opens the day. */
    onPress: () => void;
}

/**
 * One day of the split as a row: its number, name, sets, weekdays or rest days, and the muscle groups and other sports it trains.
 * @param props - Component props, see {@link TrainingDayCardProps}
 * @returns The card
 */
const TrainingDayCard = ({ day, number, inRhythm, exerciseById, onPress }: TrainingDayCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    const { t } = useTranslations(trainingStrings);
    const weekdays = WEEKDAYS_FROM_MONDAY.filter(({ value }) => day.weekdays?.includes(value)).map(({ key }) => t(`common:weekday_${key}`));
    const restAfter = day.restAfter ?? 0;
    const rest = restAfter > 0 ? t('restAfter', { count: restAfter }) : '';
    const details = [words.planned(day.exercises), inRhythm ? rest : weekdays.join(', ')].filter(Boolean);
    const groups = groupsOfDay(day.exercises, id => exerciseById.get(id)?.group ?? 'other');
    const sports = new Set(day.exercises.flatMap(entry => exerciseById.get(entry.exerciseId)?.sport ?? []).filter(sport => sport !== DEFAULT_SPORT));
    const trains = [...groups.map(words.group), ...[...sports].map(words.sport)];
    return (
        <Card compact onPress={onPress} accessibilityRole="button" style={styles.card} testID={`training-day-${number}`}>
            <View style={styles.number}><Text style={styles.numberText}>{number}</Text></View>
            <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>{day.name}</Text>
                <Text style={styles.detail}>{details.join(' · ')}</Text>
                {trains.length > 0 ? <Text style={styles.groups} numberOfLines={1}>{trains.join(' · ')}</Text> : null}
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
