/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EnduranceWeek } from '@core/training';
import StudyNote from '@shared/StudyNote';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { SMALL_EDGE_WIDTH, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { loadColors } from '../WeeklySetsTile/loadColors';
import { useTrainingWords } from '../useTrainingWords';
import strings from './EnduranceCard.i18n';

const BAR_HEIGHT = 10;

/** Props of {@link EnduranceCard}. */
export interface EnduranceCardProps {
    week: EnduranceWeek;
    /** On a page's colour instead of a sheet's: then it is a card like the others there. */
    isOnPage?: boolean;
}

/**
 * The endurance of a week beside the sets: its minutes, and how far they are to what the WHO recommends. For health the minutes count,
 * not the muscle, so it is one line and nothing on the figure (ADR 0073).
 * @param props - Component props, see {@link EnduranceCardProps}
 * @returns The card, below it what studies say when they are switched on
 */
const EnduranceCard = ({ week, isOnPage = false }: EnduranceCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const sports = week.sports.map(words.sport).join(', ');
    const goal = week.missing > 0 ? t('missing', { minutes: words.minutes(week.missing) }) : t('reached');
    return (
        <View style={styles.wrapper}>
            <View style={[styles.card, isOnPage ? styles.onPage : null]} accessible accessibilityLabel={`${t('title')}: ${sports}, ${words.minutes(week.minutes)}. ${goal}`} testID="endurance-week">
                <View style={styles.line}>
                    <Text style={styles.title}>{t('title')}</Text>
                    <Text style={styles.sports} numberOfLines={1}>{sports}</Text>
                    <Text style={styles.title} testID="endurance-minutes">{words.minutes(week.minutes)}</Text>
                </View>
                <View style={styles.track}><View style={[styles.filled, { width: `${week.share * 100}%`, backgroundColor: loadColors(isDarkMode).medium }]} /></View>
                <Text style={styles.goal} testID="endurance-goal">{goal}</Text>
            </View>
            <StudyNote topic="enduranceAndStrength" />
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    wrapper: { gap: 12 },
    card: { backgroundColor: colors.background, borderRadius: 22, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 14 },
    onPage: { ...listItemSurface(colors, isDarkMode), borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge },
    line: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
    title: { ...TEXT.section, fontSize: 19, lineHeight: 23, color: colors.text },
    sports: { ...TEXT.link, fontFamily: TEXT.label.fontFamily, flex: 1, textAlign: 'right', color: colors.textSecondary },
    track: { height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: colors.track, overflow: 'hidden', marginTop: 9, marginBottom: 8 },
    filled: { height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2 },
    goal: { ...TEXT.secondary, color: colors.textSecondary },
});

export default EnduranceCard;
