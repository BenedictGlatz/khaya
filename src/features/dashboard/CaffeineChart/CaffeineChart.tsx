import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { CAFFEINE_CHART_PADDING, caffeineCurve } from '@features/dashboard/caffeineCurve';
import type { CaffeineCurveInput } from '@features/dashboard/caffeineCurve';
import strings from './CaffeineChart.i18n';

const CHART_HEIGHT = 150;
// The same look as the weight curve: a thick line up to now, dashed from there.
const LINE_WIDTH = 4;
const AREA_OPACITY = 0.16;
const NOW_RING_RADIUS = 9;
const NOW_HOLE_RADIUS = 4.5;
const FORECAST_WIDTH = 3;
const FORECAST_DASH = '1 7';
const BEDTIME_RADIUS = 5;
const GRID_WIDTH = 1.5;
const GRID_DASH = '2 6';
const AXIS_FONT_SIZE = 11;
const LABEL_GAP = 6;
const LABEL_BASELINE_SHIFT = 4;
const TIME_LABEL_BELOW_PLOT = 18;

/** Props of {@link CaffeineChart}: what the curve is worked out from. */
export type CaffeineChartProps = CaffeineCurveInput;

/**
 * The caffeine in the body over the day (#391): the last hours as a line with a
 * ring for now, dashed from there on, down to a small ring at the bedtime,
 * where it meets the line of the amount that is low enough.
 * @param props - Component props, see {@link CaffeineChartProps}
 * @returns The chart, as wide as its container
 */
const CaffeineChart = (props: CaffeineChartProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [width, setWidth] = useState(0);
    const plotRight = width - CAFFEINE_CHART_PADDING.right;
    const axisText = { fontSize: AXIS_FONT_SIZE, fontFamily: FONT_FAMILY.body700 };

    const renderChart = (): ReactElement => {
        const curve = caffeineCurve(props, { width, height: CHART_HEIGHT });
        return (
            <Svg width={width} height={CHART_HEIGHT}>
                {curve.amountTicks.map(tick => (
                    <React.Fragment key={tick.label}>
                        <Line
                            x1={0} y1={tick.position} x2={plotRight} y2={tick.position}
                            stroke={colors.line} strokeWidth={GRID_WIDTH} strokeDasharray={GRID_DASH} strokeLinecap="round"
                        />
                        <SvgText {...axisText} fill={colors.textMuted} x={plotRight + LABEL_GAP} y={tick.position + LABEL_BASELINE_SHIFT}>
                            {tick.label}
                        </SvgText>
                    </React.Fragment>
                ))}
                {/* Low enough for bed: a solid line, so it stands out from the grid. */}
                <Line
                    x1={0} y1={curve.thresholdY} x2={plotRight} y2={curve.thresholdY}
                    stroke={colors.textMuted} strokeWidth={GRID_WIDTH}
                />
                <SvgText {...axisText} fill={colors.text} x={plotRight + LABEL_GAP} y={curve.thresholdY + LABEL_BASELINE_SHIFT}>
                    {t('mg', { mg: props.settings.thresholdMg })}
                </SvgText>

                <Path d={curve.pastAreaPath} fill={colors.primary} fillOpacity={AREA_OPACITY} />
                <Path d={curve.pastPath} stroke={colors.primary} strokeWidth={LINE_WIDTH} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <Path
                    d={curve.forecastPath}
                    stroke={colors.primaryText} strokeWidth={FORECAST_WIDTH} strokeDasharray={FORECAST_DASH} fill="none" strokeLinecap="round"
                />
                {curve.bedtime ? (
                    <Circle cx={curve.bedtime.x} cy={curve.bedtime.y} r={BEDTIME_RADIUS} fill={colors.surface} stroke={colors.primaryText} strokeWidth={2} />
                ) : null}
                <Circle cx={curve.now.x} cy={curve.now.y} r={NOW_RING_RADIUS} fill={colors.primary} />
                <Circle cx={curve.now.x} cy={curve.now.y} r={NOW_HOLE_RADIUS} fill={colors.surface} />

                {curve.timeTicks.map(tick => (
                    <SvgText
                        key={tick.position} {...axisText} fill={colors.textMuted}
                        x={tick.position} y={curve.plotBottom + TIME_LABEL_BELOW_PLOT} textAnchor="middle"
                    >
                        {tick.label}
                    </SvgText>
                ))}
            </Svg>
        );
    };

    return (
        <View
            style={{ height: CHART_HEIGHT }}
            onLayout={event => setWidth(event.nativeEvent.layout.width)}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('description')}
            testID="caffeine-chart"
        >
            {width > 0 ? renderChart() : null}
        </View>
    );
};

export default CaffeineChart;
