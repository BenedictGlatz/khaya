/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { ACCENT_GRADIENT } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { chartGeometry, monthKeyOf } from '@features/dashboard/weightChartData';
import type { ChartPoint, WeightView } from '@features/dashboard/weightChartData';
import strings from './WeightChart.i18n';

/** Height of the chart in points. */
export const CHART_HEIGHT = 180;

const AXIS_FONT_SIZE = 11;
const AXIS_FONT_FAMILY = "-apple-system, 'Helvetica Neue', sans-serif";
// The y-axis title sits this far from the left edge, turned on its side.
const Y_TITLE_X = 8;
// Distances of the x-axis labels and title from the bottom edge.
const X_LABELS_FROM_BOTTOM = 20;
const X_TITLE_FROM_BOTTOM = 4;
// The tick labels sit this far left of the plot, and this far below their grid line's centre.
const Y_LABEL_GAP = 5;
const Y_LABEL_BASELINE_SHIFT = 4;

/** Props of {@link WeightChart}. */
export interface WeightChartProps {
    /** The weigh-ins to draw, oldest first. */
    points: ChartPoint[];
    view: WeightView;
    /** Width of the chart in points. */
    width: number;
}

/**
 * The weight line chart, with a hint while there is no data and a single big
 * number while there is just one weigh-in.
 * @param props - Component props, see {@link WeightChartProps}
 * @returns The rendered chart
 */
const WeightChart = ({ points, view, width }: WeightChartProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const firstPoint = points[0];
    if (!firstPoint) {
        return (
            <View style={styles.placeholder}>
                <Text style={styles.noData}>{t('noData')}</Text>
            </View>
        );
    }
    if (points.length === 1) {
        return (
            <View style={styles.placeholder}>
                <Text style={styles.singleWeight}>{t('weightKg', { weight: firstPoint.weight })}</Text>
                <Text style={styles.singleDate}>
                    {t('singleEntry', { date: formatDayMonthYear(fromLocalISODate(firstPoint.date)) })}
                </Text>
            </View>
        );
    }

    // Day number with a dot in the month view, the month's short name in the year view.
    const labelOf = (point: ChartPoint): string =>
        view === 'year' ? t(`common:month_${monthKeyOf(point.date)}`) : `${point.date.slice(8, 10)}.`;
    const { linePath, areaPath, yTicks, xTicks, padding } = chartGeometry(points, view, { width, height: CHART_HEIGHT }, labelOf);
    const plotMiddleY = (padding.top + CHART_HEIGHT - padding.bottom) / 2;
    const axisText = { fontSize: AXIS_FONT_SIZE, fill: colors.textSecondary, fontFamily: AXIS_FONT_FAMILY };

    return (
        <Svg width={width} height={CHART_HEIGHT}>
            <Defs>
                <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={ACCENT_GRADIENT.purple} stopOpacity="0.6" />
                    <Stop offset="0.5" stopColor={ACCENT_GRADIENT.blue} stopOpacity="0.3" />
                    <Stop offset="1" stopColor={ACCENT_GRADIENT.cyan} stopOpacity="0.1" />
                </LinearGradient>
            </Defs>

            {yTicks.map(tick => (
                <Line
                    key={`grid-${tick.label}`}
                    x1={padding.left}
                    y1={tick.position}
                    x2={width - padding.right}
                    y2={tick.position}
                    stroke={colors.surfaceLight}
                    strokeWidth="1"
                    strokeDasharray="4,4"
                />
            ))}

            <Path d={areaPath} fill="url(#areaGradient)" />
            <Path d={linePath} stroke={ACCENT_GRADIENT.purple} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />

            <SvgText
                {...axisText}
                x={Y_TITLE_X}
                y={plotMiddleY}
                textAnchor="middle"
                transform={`rotate(-90, ${Y_TITLE_X}, ${plotMiddleY})`}
            >
                {t('common:kg')}
            </SvgText>

            {yTicks.map(tick => (
                <SvgText
                    key={`y-${tick.label}`}
                    {...axisText}
                    x={padding.left - Y_LABEL_GAP}
                    y={tick.position + Y_LABEL_BASELINE_SHIFT}
                    textAnchor="end"
                >
                    {tick.label}
                </SvgText>
            ))}

            {xTicks.map(tick => (
                <SvgText key={`x-${tick.position}`} {...axisText} x={tick.position} y={CHART_HEIGHT - X_LABELS_FROM_BOTTOM} textAnchor="middle">
                    {tick.label}
                </SvgText>
            ))}

            <SvgText
                {...axisText}
                x={padding.left + (width - padding.left - padding.right) / 2}
                y={CHART_HEIGHT - X_TITLE_FROM_BOTTOM}
                textAnchor="middle"
            >
                {view === 'year' ? t('chartMonth') : t('chartDay')}
            </SvgText>
        </Svg>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    placeholder: {
        height: CHART_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    noData: {
        color: colors.textSecondary,
        textAlign: 'center',
    },
    singleWeight: {
        color: colors.text,
        fontSize: 24,
        fontWeight: 'bold',
    },
    singleDate: {
        color: colors.textSecondary,
        marginTop: 8,
    },
});

export default WeightChart;
