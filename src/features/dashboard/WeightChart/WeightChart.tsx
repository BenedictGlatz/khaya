/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import type { ForecastPoint, GoalPhase, PhaseSpan } from '@core/calculations';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { MIN_CHART_POINTS, monthKeyOf, shortDate } from '@features/dashboard/weightChartData';
import type { ChartPoint, WeightView } from '@features/dashboard/weightChartData';
import { chartGeometry } from '@features/dashboard/weightChartGeometry';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './WeightChart.i18n';

/** Height of the chart in points, the phases' names and the dates included. */
export const CHART_HEIGHT = 176;

// Sizes from the design (#243, #611): a thick, round trend line and a ring for the latest weigh-in.
const LINE_WIDTH = 5.5;
const AREA_OPACITY = 0.16;
const END_RING_RADIUS = 9;
const END_HOLE_RADIUS = 4.5;
// The plan: thinner than the trend and dashed.
const PLAN_WIDTH = 2.5;
const PLAN_DASH = '5 7';
const GRID_WIDTH = 1.5;
const GRID_DASH = '2 6';
// Between two phases, from beside their names down to the dates.
const PHASE_LINE_WIDTH = 2;
const PHASE_LINE_OPACITY = 0.6;
const PHASE_LINE_TOP = 4;
const PHASE_NAME_BASELINE = 14;
const PHASE_NAME_SIZE = 13;
const AXIS_FONT_SIZE = 11;
const Y_LABEL_BASELINE_SHIFT = 4;
const X_LABEL_BELOW_PLOT = 18;

/** Props of {@link WeightChart}. */
export interface WeightChartProps {
    /** The weigh-ins to draw, oldest first. */
    points: readonly ChartPoint[];
    /** The weight as planned, dashed behind the trend and on into the future; empty for none. */
    plan?: readonly ForecastPoint[];
    /** The current phase and the planned ones, for the lines between them. */
    spans?: readonly PhaseSpan[];
    view: WeightView;
    /** Width of the chart in points. */
    width: number;
}

/**
 * The weight trend: a soft curve of where the weight is heading, not every
 * weigh-in, with a ring for the latest, and behind it a dashed line of the
 * weight as planned. A vertical line stands where one phase ends and the next
 * begins, with their names above and the date below. With too few weigh-ins
 * it says how many are missing; looking at the phases, the plan alone is enough.
 * @param props - Component props, see {@link WeightChartProps}
 * @returns The rendered chart
 */
const WeightChart = ({ points, plan = [], spans = [], view, width }: WeightChartProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    const styles = createStyles(colors);

    const hasPlanToShow = view === 'phases' && plan.length > 0;
    if (points.length < MIN_CHART_POINTS && !hasPlanToShow) {
        const oneMore = view === 'year' ? t('oneMoreYear') : t('oneMoreMonth');
        const nothing = view === 'phases' ? t('noPlan') : t('noData');
        return (
            <View style={styles.placeholder}>
                <Text style={styles.noData}>{points.length === 0 ? nothing : oneMore}</Text>
            </View>
        );
    }

    // Day and month, in the year view the month's short name.
    const labelOf = (date: ISODate): string => (view === 'year' ? t(`common:month_${monthKeyOf(date)}`) : shortDate(date));
    const namesOf = (phase: GoalPhase): string[] => [tPhase(phase), tPhase(`${phase}Short`)];
    const { linePath, areaPath, yTicks, xTicks, end, plot, planPath, phaseLines, phaseNames: names } =
        chartGeometry({
            // Looking at the phases, only their dates stand below.
            points, size: { width, height: CHART_HEIGHT }, labelOf: view === 'phases' ? undefined : labelOf, phaseLabelOf: shortDate, plan, spans, namesOf,
        });
    const axisText = { fontSize: AXIS_FONT_SIZE, fill: colors.textMuted, fontFamily: FONT_FAMILY.body700 };
    const planEnd = plan[plan.length - 1];
    const spoken = planEnd ? t('chartWithPlan', { date: formatDayMonthYear(fromLocalISODate(planEnd.date)) }) : t('chart');

    return (
        <View accessible accessibilityRole="image" accessibilityLabel={spoken} testID="weight-chart">
            <Svg width={width} height={CHART_HEIGHT}>
                {yTicks.map(tick => (
                    <Line
                        key={`grid-${tick.weight}`}
                        x1={0}
                        y1={tick.position}
                        x2={plot.right}
                        y2={tick.position}
                        stroke={colors.line}
                        strokeWidth={GRID_WIDTH}
                        strokeDasharray={GRID_DASH}
                        strokeLinecap="round"
                    />
                ))}
                {yTicks.map(tick => (
                    <SvgText key={`y-${tick.weight}`} {...axisText} x={width} y={tick.position + Y_LABEL_BASELINE_SHIFT} textAnchor="end">
                        {tick.weight.toLocaleString(language)}
                    </SvgText>
                ))}
                {phaseLines.map(position => (
                    <Line
                        key={`phase-${position}`}
                        x1={position}
                        y1={PHASE_LINE_TOP}
                        x2={position}
                        y2={plot.bottom}
                        stroke={colors.textMuted}
                        strokeOpacity={PHASE_LINE_OPACITY}
                        strokeWidth={PHASE_LINE_WIDTH}
                        strokeLinecap="round"
                        testID="weight-phase-line"
                    />
                ))}
                {names.map(({ name, position, isCurrent }) => (
                    <SvgText
                        key={`name-${position}`}
                        x={position}
                        y={PHASE_NAME_BASELINE}
                        fontSize={PHASE_NAME_SIZE}
                        fontFamily={FONT_FAMILY.body800}
                        fill={isCurrent ? colors.text : colors.textSecondary}
                        textAnchor="middle"
                    >
                        {name}
                    </SvgText>
                ))}

                {areaPath ? <Path d={areaPath} fill={colors.primary} fillOpacity={AREA_OPACITY} /> : null}
                {/* The plan lies behind the curve, in a quiet colour of its own (#398). */}
                {planPath ? (
                    <Path
                        d={planPath}
                        stroke={colors.textSecondary}
                        strokeWidth={PLAN_WIDTH}
                        strokeDasharray={PLAN_DASH}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        testID="weight-plan"
                    />
                ) : null}
                {linePath ? <Path d={linePath} stroke={colors.primary} strokeWidth={LINE_WIDTH} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
                {end ? <Circle cx={end.x} cy={end.y} r={END_RING_RADIUS} fill={colors.primary} /> : null}
                {end ? <Circle cx={end.x} cy={end.y} r={END_HOLE_RADIUS} fill={colors.surface} /> : null}

                {xTicks.map(tick => (
                    <SvgText key={`x-${tick.position}`} {...axisText} x={tick.position} y={plot.bottom + X_LABEL_BELOW_PLOT} textAnchor="middle">
                        {tick.label}
                    </SvgText>
                ))}
            </Svg>
        </View>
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
});

export default WeightChart;
