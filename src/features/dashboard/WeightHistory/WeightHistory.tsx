/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import WeightChart from '@features/dashboard/WeightChart';
import WeightInputModal from '@features/dashboard/WeightInputModal';
import type { WeightView } from '@features/dashboard/weightChartData';
import { useWeightHistory } from './useWeightHistory';
import strings from './WeightHistory.i18n';

// The chart spans the screen minus the screen's and the card's side padding.
const CHART_HORIZONTAL_INSET = 48;
const VIEWS: WeightView[] = ['month', 'year'];

/** Props of {@link WeightHistory}. */
export interface WeightHistoryProps {
    /** Shown as the current weight until the first weigh-in, in kg. */
    initialWeight?: number;
}

/**
 * The current weight with its latest change, a month/year toggle and the
 * weight chart. Tapping the weight opens the dialog to log a new one.
 * @param props - Component props, see {@link WeightHistoryProps}
 * @returns The rendered weight section
 */
const WeightHistory = ({ initialWeight = 0 }: WeightHistoryProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const { width: screenWidth } = useWindowDimensions();
    const [isLogging, setIsLogging] = useState(false);
    const { view, setView, points, currentWeight, change, todayWeight, saveEntry } = useWeightHistory(initialWeight);

    // Losing weight shows green, gaining red.
    const trendColor = change < 0 ? colors.success : colors.error;

    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.weightCard} onPress={() => setIsLogging(true)} activeOpacity={0.7} accessibilityRole="button" testID="weight-card">
                <View>
                    <Text style={styles.weightLabel}>{t('currentWeight')}</Text>
                    <View style={styles.weightRow}>
                        <Text style={styles.weightValue}>
                            {currentWeight > 0 ? t('weightKg', { weight: currentWeight }) : t('noWeight')}
                        </Text>
                        {change !== 0 ? (
                            <View style={styles.trend}>
                                <Text style={[styles.trendIcon, { color: trendColor }]}>{change < 0 ? '↘' : '↗'}</Text>
                                <Text style={[styles.trendValue, { color: trendColor }]}>{change > 0 ? '+' : ''}{change}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>
                <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            <View style={styles.toggleRow}>
                <View style={styles.toggle}>
                    <View style={[styles.toggleIndicator, view === 'year' ? styles.toggleIndicatorRight : null]} />
                    {VIEWS.map(option => {
                        const isSelected = view === option;
                        return (
                            <TouchableOpacity
                                key={option}
                                style={styles.toggleButton}
                                onPress={() => setView(option)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                            >
                                <Text style={[styles.toggleText, isSelected ? styles.toggleTextSelected : null]}>{t(option)}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            <View style={styles.chartCard}>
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

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        marginTop: 16,
    },
    weightCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        backgroundColor: colors.surface,
    },
    weightLabel: {
        fontSize: 13,
        marginBottom: 4,
        color: colors.textSecondary,
    },
    weightRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    weightValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.text,
    },
    trend: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 12,
    },
    trendIcon: {
        fontSize: 16,
    },
    trendValue: {
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 2,
    },
    chevron: {
        fontSize: 28,
        color: colors.textSecondary,
    },
    toggleRow: {
        alignItems: 'center',
        marginBottom: 16,
    },
    toggle: {
        flexDirection: 'row',
        borderRadius: 20,
        padding: 4,
        position: 'relative',
        backgroundColor: colors.surface,
    },
    toggleIndicator: {
        position: 'absolute',
        top: 4,
        bottom: 4,
        left: 4,
        right: '50%',
        borderRadius: 16,
        backgroundColor: colors.surfaceLight,
    },
    toggleIndicatorRight: {
        left: '50%',
        right: 4,
    },
    toggleButton: {
        flex: 1,
        alignItems: 'center',
        zIndex: 1,
    },
    toggleText: {
        paddingVertical: 10,
        paddingHorizontal: 28,
        fontSize: 14,
        color: colors.textSecondary,
    },
    toggleTextSelected: {
        color: colors.text,
        fontWeight: '600',
    },
    chartCard: {
        borderRadius: 16,
        padding: 12,
        paddingTop: 16,
        backgroundColor: colors.surface,
    },
});

export default WeightHistory;
