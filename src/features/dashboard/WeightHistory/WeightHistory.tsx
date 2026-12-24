/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_EDGE_WIDTH, CARD_PADDING, PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import SectionHeader from '@shared/SectionHeader';
import Card from '@shared/Card';
import SegmentedControl from '@shared/SegmentedControl';
import WeightChart from '@features/dashboard/WeightChart';
import WeightInputModal from '@features/dashboard/WeightInputModal';
import { FORECAST_DAYS, MIN_CHART_POINTS } from '@features/dashboard/weightChartData';
import type { WeightView } from '@features/dashboard/weightChartData';
import type { ForecastPoint, WeighInPoint } from '@core/calculations';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import { useWeightHistory } from './useWeightHistory';
import strings from './WeightHistory.i18n';

// The chart spans the screen minus the page's padding and the card's padding and rim.
const CHART_HORIZONTAL_INSET = 2 * (PAGE_PADDING + CARD_PADDING + CARD_EDGE_WIDTH);
const VIEWS: WeightView[] = ['month', 'year'];

/** Props of {@link WeightHistory}. */
export interface WeightHistoryProps {
    /** Shown as the current weight until the first weigh-in, in kg. */
    initialWeight?: number;
    /** The weight as planned from the chart's first day to at most so many days ahead (#333, #398); left out, none is drawn. */
    planLine?: (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number) => ForecastPoint[];
}

/**
 * The weight section on Start (#243): the current weight, a month/year switch
 * and the weight trend, with the plan as a dashed line behind it that goes on into the future. The current weight opens the dialog to log a new one;
 * the section's link, Adjust, the page with every weigh-in (#259).
 * @param props - Component props, see {@link WeightHistoryProps}
 * @returns The rendered weight section
 */
const WeightHistory = ({ initialWeight = 0, planLine }: WeightHistoryProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const { width: screenWidth } = useWindowDimensions();
    const navigation = useNavigation();
    const [isLogging, setIsLogging] = useState(false);
    const { view, setView, points, weighIns, currentWeight, todayWeight, lastEntry, saveEntry, refresh } = useWeightHistory(initialWeight);
    const firstPoint = points[0];
    // A single weigh-in draws no chart, so no line either.
    const plan = firstPoint && points.length >= MIN_CHART_POINTS && planLine ? planLine(weighIns, firstPoint.date, FORECAST_DAYS[view]) : [];
    const expected = plan[plan.length - 1];
    // Loaded again on opening, so a weigh-in Apple Health just sent fills the field.
    const openLog = (): void => {
        setIsLogging(true);
        void refresh();
    };

    return (
        <View>
            <SectionHeader title={t('title')} actionLabel={t('adjust')} onAction={() => navigation.navigate('WeightLog')} actionTestID="weight-adjust" />

            <Card style={styles.card}>
                <View style={styles.topRow}>
                    <TouchableOpacity onPress={openLog} activeOpacity={0.7} accessibilityRole="button" testID="weight-card">
                        <Text style={styles.weightValue}>
                            {currentWeight > 0 ? String(currentWeight) : t('noWeight')}
                            <Text style={styles.weightUnit}> {t('common:kg')}</Text>
                        </Text>
                        <Text style={styles.weightLabel}>{t('currentWeight')}</Text>
                    </TouchableOpacity>

                    <SegmentedControl
                        options={VIEWS.map(option => ({ value: option, label: t(option) }))}
                        selected={view}
                        onSelect={setView}
                    />
                </View>

                <WeightChart points={points} plan={plan} view={view} width={screenWidth - CHART_HORIZONTAL_INSET} />
                {expected ? (
                    <Text style={styles.weightLabel} testID="weight-forecast">
                        {t('forecast', {
                            weight: expected.weight.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                            date: formatDayMonthYear(fromLocalISODate(expected.date)),
                        })}
                    </Text>
                ) : null}
            </Card>

            <WeightInputModal
                visible={isLogging}
                todayWeight={todayWeight}
                lastEntry={lastEntry}
                onClose={() => setIsLogging(false)}
                onSave={saveEntry}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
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
});

export default WeightHistory;
