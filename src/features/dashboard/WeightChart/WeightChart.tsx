/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Line, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { CHART_PADDING, chartGeometry, monthKeyOf } from '@features/dashboard/weightChartData';
import type { ForecastPoint } from '@core/calculations';
import type { ChartPoint, WeightView } from '@features/dashboard/weightChartData';
import strings from './WeightChart.i18n';

/** Height of the chart in points, the date labels included. */
export const CHART_HEIGHT = 150;

// Sizes from the design (#243): a thick, round trend line and a ring for today.
const LINE_WIDTH = 5.5;
const AREA_OPACITY = 0.16;
const END_RING_RADIUS = 9;
const END_HOLE_RADIUS = 4.5;
// The plan: thinner than the trend and dashed, with a small ring where a phase ends (#333, #398).
const PLAN_WIDTH = 2.5;
const PLAN_DASH = '5 7';
const PHASE_END_RADIUS = 4;
const GRID_WIDTH = 1.5;
const GRID_DASH = '2 6';
const AXIS_FONT_SIZE = 11;
// The weight labels start this far from the right edge; the date labels sit this far below the plot.
const Y_LABEL_FROM_RIGHT = 22;
const Y_LABEL_BASELINE_SHIFT = 4;
const X_LABEL_BELOW_PLOT = 18;
// Half a date label's width: one closer to the left edge than this would be cut off.
const HALF_X_LABEL = 17;

/** Props of {@link WeightChart}. */
export interface WeightChartProps {
    /** The weigh-ins to draw, oldest first. */
    points: ChartPoint[];
    /** The weight as planned, dashed behind the trend and on into the future; empty for none. */
    plan?: readonly ForecastPoint[];
    view: WeightView;
    /** Width of the chart in points. */
    width: number;
}

/**
 * The weight trend: a soft curve of where the weight is heading, not every
 * weigh-in, with a ring for the latest, and behind it a dashed line of the
 * weight as planned, which goes on with a dot where each phase ends. A hint while there is no data, and a
 * single big number while there is just one weigh-in.
 * @param props - Component props, see {@link WeightChartProps}
 * @returns The rendered chart
 */
const WeightChart = ({ points, plan = [], view, width }: WeightChartProps): ReactElement => {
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

    // Day and month in the month view, the month's short name in the year view.
    const labelOf = (point: ChartPoint): string =>
        view === 'year' ? t(`common:month_${monthKeyOf(point.date)}`) : `${point.date.slice(8, 10)}.${point.date.slice(5, 7)}.`;
    const { linePath, areaPath, yTicks, xTicks, end, plotBottom, planPath, phaseEnds } =
        chartGeometry(points, { width, height: CHART_HEIGHT }, labelOf, plan);
    const axisText = { fontSize: AXIS_FONT_SIZE, fill: colors.textMuted, fontFamily: FONT_FAMILY.body700 };
    const plotRight = width - CHART_PADDING.right;

    return (
        <Svg width={width} height={CHART_HEIGHT}>
            {yTicks.map(tick => (
                <Line
                    key={`grid-${tick.label}`}
                    x1={0}
                    y1={tick.position}
                    x2={plotRight}
                    y2={tick.position}
                    stroke={colors.line}
                    strokeWidth={GRID_WIDTH}
                    strokeDasharray={GRID_DASH}
                    strokeLinecap="round"
                />
            ))}
            {yTicks.map(tick => (
                <SvgText key={`y-${tick.label}`} {...axisText} x={width - Y_LABEL_FROM_RIGHT} y={tick.position + Y_LABEL_BASELINE_SHIFT}>
                    {tick.label}
                </SvgText>
            ))}

            <Path d={areaPath} fill={colors.primary} fillOpacity={AREA_OPACITY} />
            {/* The plan lies behind the curve, in a quiet colour of its own (#398). */}
            {planPath ? (
                <Path
                    d={planPath}
                    stroke={colors.textMuted}
                    strokeWidth={PLAN_WIDTH}
                    strokeDasharray={PLAN_DASH}
                    fill="none"
                    strokeLinecap="round"
                    testID="weight-plan"
                />
            ) : null}
            <Path d={linePath} stroke={colors.primary} strokeWidth={LINE_WIDTH} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {phaseEnds.map(phaseEnd => (
                <Circle
                    key={`phase-end-${phaseEnd.x}`}
                    cx={phaseEnd.x}
                    cy={phaseEnd.y}
                    r={PHASE_END_RADIUS}
                    fill={colors.surface}
                    stroke={colors.textMuted}
                    strokeWidth={2}
                />
            ))}
            <Circle cx={end.x} cy={end.y} r={END_RING_RADIUS} fill={colors.primary} />
            <Circle cx={end.x} cy={end.y} r={END_HOLE_RADIUS} fill={colors.surface} />

            {xTicks.map((tick, index) => {
                // The outer labels lean inwards, so they are not cut off at the edges.
                const anchor = tick.position < HALF_X_LABEL ? 'start' : index === xTicks.length - 1 ? 'end' : 'middle';
                return (
                    <SvgText key={`x-${tick.position}`} {...axisText} x={tick.position} y={plotBottom + X_LABEL_BELOW_PLOT} textAnchor={anchor}>
                        {tick.label}
                    </SvgText>
                );
            })}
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
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    singleWeight: {
        ...TEXT.cardNumber,
        color: colors.text,
    },
    singleDate: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        marginTop: 8,
    },
});

export default WeightChart;
