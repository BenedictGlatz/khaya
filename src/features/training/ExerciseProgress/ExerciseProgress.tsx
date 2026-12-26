/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { bestSetOf, mainMetric } from '@core/training';
import type { ProgressMetric, ProgressPoint } from '@core/training';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import SegmentedControl from '@shared/SegmentedControl';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { progressCurve } from '../progressChart';
import { useTrainingWords } from '../useTrainingWords';
import strings from './ExerciseProgress.i18n';

const HEIGHT = 150;
const LINE_WIDTH = 3;
const DOT_RADIUS = 4;
const LAST_RADIUS = 7;
const AXIS_FONT_SIZE = 11;
// With more workouts than this the dots would run into each other.
const MOST_DOTS = 20;
const LISTED = 8;

/** Props of {@link ExerciseProgress}. */
export interface ExerciseProgressProps {
    /** The exercise in each workout, the oldest first. */
    points: ProgressPoint[];
}

/**
 * How an exercise went over time, one by time in minutes or km: the heaviest weight of each workout as a curve, or the most reps, which is
 * all there is with bodyweight only; the best set, and the sets of the last workouts as a list.
 * @param props - Component props, see {@link ExerciseProgressProps}
 * @returns The chart and the list
 */
const ExerciseProgress = ({ points }: ExerciseProgressProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const [chosen, setChosen] = useState<ProgressMetric | null>(null);
    const [width, setWidth] = useState(0);
    const main = mainMetric(points);
    const metric = chosen ?? main;
    const best = bestSetOf(points);
    const isHeld = main === 'seconds';
    const isTimed = main === 'minutes' || isHeld;
    // What there is to choose from: with bodyweight only the reps, without a distance only the minutes.
    const metricsOf = (): ProgressMetric[] => {
        if (main === 'minutes') return points.some(point => point.km > 0) ? ['minutes', 'km'] : ['minutes'];
        return main === 'kg' ? ['kg', 'reps'] : [main];
    };
    const metrics = metricsOf();

    const dateOf = (point: ProgressPoint | undefined): string => (point ? formatDayMonthYear(fromLocalISODate(point.date)) : '');
    const axisText = { fontSize: AXIS_FONT_SIZE, fill: colors.textMuted, fontFamily: FONT_FAMILY.body700 };

    const renderChart = (): ReactElement => {
        const { dots, path, ticks } = progressCurve(points, metric, { width, height: HEIGHT });
        const last = dots[dots.length - 1];
        return (
            <Svg width={width} height={HEIGHT}>
                {ticks.map(tick => <Line key={tick.value} x1={0} x2={last?.x ?? 0} y1={tick.y} y2={tick.y} stroke={colors.line} strokeWidth={1} />)}
                {ticks.map(tick => (
                    <SvgText key={tick.value} {...axisText} x={width} y={tick.y + 4} textAnchor="end">
                        {tick.value.toLocaleString(language, { maximumFractionDigits: 2 })}
                    </SvgText>
                ))}
                <Path d={path} stroke={colors.primary} strokeWidth={LINE_WIDTH} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                {dots.length <= MOST_DOTS ? dots.map((dot, index) => (
                    <Circle key={points[index]?.workoutId} cx={dot.x} cy={dot.y} r={DOT_RADIUS} fill={colors.primary} stroke={colors.surface} strokeWidth={2} />
                )) : null}
                {last ? <Circle cx={last.x} cy={last.y} r={LAST_RADIUS} fill={colors.primary} stroke={colors.surface} strokeWidth={2} /> : null}
                <SvgText {...axisText} x={0} y={HEIGHT - 4}>{dateOf(points[0])}</SvgText>
                <SvgText {...axisText} x={width} y={HEIGHT - 4} textAnchor="end">{dateOf(points[points.length - 1])}</SvgText>
            </Svg>
        );
    };

    if (points.length === 0) return <Text style={styles.caption} testID="progress-empty">{t('empty')}</Text>;
    return (
        <View style={styles.container} onLayout={event => setWidth(event.nativeEvent.layout.width)} testID="exercise-progress">
            {points.length > 1 ? (
                <>
                    {metrics.length > 1 ? (
                        <SegmentedControl
                            stretch
                            options={metrics.map(value => ({ value, label: t(value), testID: `progress-${value}` }))}
                            selected={metric}
                            onSelect={setChosen}
                        />
                    ) : null}
                    <Text style={styles.caption} testID={`progress-caption-${metric}`}>{t(`caption_${metric}`)}</Text>
                    {width > 0 ? renderChart() : <View style={styles.placeholder} />}
                </>
            ) : <Text style={styles.caption}>{t('onlyOne')}</Text>}
            {best ? (
                <Text style={styles.best} testID="progress-best">
                    {t(isTimed ? 'longest' : 'best', { set: words.loggedSets([best.set], isHeld ? 'holds' : undefined), date: formatDayMonthYear(fromLocalISODate(best.date)) })}
                </Text>
            ) : null}
            {points.slice(-LISTED).reverse().map(point => (
                <View key={point.workoutId} style={styles.row}>
                    <Text style={styles.date}>{dateOf(point)}</Text>
                    <Text style={styles.sets}>{words.loggedSets(point.sets, point.seconds > 0 ? 'holds' : undefined)}</Text>
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 10 },
    placeholder: { height: HEIGHT },
    best: { ...TEXT.link, color: colors.primaryText },
    caption: { ...TEXT.label, color: colors.textMuted },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    date: { ...TEXT.secondary, color: colors.textSecondary },
    sets: { ...TEXT.secondary, color: colors.text, flexShrink: 1, textAlign: 'right' },
});

export default ExerciseProgress;
