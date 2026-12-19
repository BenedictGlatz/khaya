/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_EDGE_WIDTH, CARD_PADDING, PAGE_PADDING, cardSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import SectionHeader from '@shared/SectionHeader';
import WeightChart from '@features/dashboard/WeightChart';
import WeightInputModal from '@features/dashboard/WeightInputModal';
import type { WeightView } from '@features/dashboard/weightChartData';
import { useWeightHistory } from './useWeightHistory';
import strings from './WeightHistory.i18n';

// The chart spans the screen minus the page's padding and the card's padding and rim.
const CHART_HORIZONTAL_INSET = 2 * (PAGE_PADDING + CARD_PADDING + CARD_EDGE_WIDTH);
// The month/year switch, from the design.
const SWITCH_HEIGHT = 38;
const SWITCH_PADDING = 3;

const VIEWS: WeightView[] = ['month', 'year'];

/** Props of {@link WeightHistory}. */
export interface WeightHistoryProps {
    /** Shown as the current weight until the first weigh-in, in kg. */
    initialWeight?: number;
}

/**
 * The weight section on Start (#243): the current weight, a month/year switch
 * and the weight trend. The current weight and the section's link open the
 * dialog to log a new one.
 * @param props - Component props, see {@link WeightHistoryProps}
 * @returns The rendered weight section
 */
const WeightHistory = ({ initialWeight = 0 }: WeightHistoryProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);
    const { width: screenWidth } = useWindowDimensions();
    const [isLogging, setIsLogging] = useState(false);
    const { view, setView, points, currentWeight, todayWeight, saveEntry } = useWeightHistory(initialWeight);

    return (
        <View>
            <SectionHeader title={t('title')} actionLabel={t('log')} onAction={() => setIsLogging(true)} actionTestID="weight-log" />

            <View style={styles.card}>
                <View style={styles.topRow}>
                    <TouchableOpacity onPress={() => setIsLogging(true)} activeOpacity={0.7} accessibilityRole="button" testID="weight-card">
                        <Text style={styles.weightValue}>
                            {currentWeight > 0 ? String(currentWeight) : t('noWeight')}
                            <Text style={styles.weightUnit}> {t('common:kg')}</Text>
                        </Text>
                        <Text style={styles.weightLabel}>{t('currentWeight')}</Text>
                    </TouchableOpacity>

                    <View style={styles.switch}>
                        {VIEWS.map(option => {
                            const isSelected = view === option;
                            return (
                                <TouchableOpacity
                                    key={option}
                                    style={[styles.switchButton, isSelected ? styles.switchButtonSelected : null]}
                                    onPress={() => setView(option)}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: isSelected }}
                                >
                                    <Text style={[styles.switchText, isSelected ? styles.switchTextSelected : null]}>{t(option)}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                <WeightChart points={points} view={view} width={screenWidth - CHART_HORIZONTAL_INSET} />
            </View>

            <WeightInputModal
                visible={isLogging}
                todayWeight={todayWeight}
                onClose={() => setIsLogging(false)}
                onSave={saveEntry}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: {
        ...cardSurface(colors, isDarkMode),
        padding: CARD_PADDING,
        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    weightValue: {
        ...TEXT.cardNumber,
        color: colors.text,
    },
    weightUnit: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 18,
        color: colors.textSecondary,
    },
    weightLabel: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    // Month or year, on a raised strip; the chosen one filled with the accent.
    switch: {
        flexDirection: 'row',
        padding: SWITCH_PADDING,
        borderRadius: (SWITCH_HEIGHT + 2 * SWITCH_PADDING) / 2,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    switchButton: {
        height: SWITCH_HEIGHT,
        paddingHorizontal: 14,
        borderRadius: SWITCH_HEIGHT / 2,
        justifyContent: 'center',
    },
    switchButtonSelected: {
        backgroundColor: colors.primary,
    },
    switchText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        color: colors.textSecondary,
    },
    switchTextSelected: {
        color: colors.onPrimary,
    },
});

export default WeightHistory;
