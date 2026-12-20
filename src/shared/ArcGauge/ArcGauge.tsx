import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { arcPaths } from './arcPath';

// Sizes from the design: the arc's box, its circle and the stroke.
const GAUGE_WIDTH = 260;
const GAUGE_HEIGHT = 214;
const CIRCLE = { centerX: 130, centerY: 110, radius: 96 };
const STROKE_WIDTH = 20;
/** Where the figures inside the arc start, from its top. */
const CENTER_TOP = 62;

/** Props of {@link ArcGauge}. */
export interface ArcGaugeProps {
    /** How full the arc is, 0 to 1. */
    filled: number;
    /** How much of it is over the target, 0 to 1, drawn in the warning colour after a gap. */
    over?: number;
    /** What stands inside the arc: the figure and its words. */
    children?: ReactNode;
    /** Something at the arc's open bottom, such as a button. */
    footer?: ReactNode;
    testID?: string;
}

/**
 * A two-thirds circle that fills up towards a target (#243), as the planner's
 * calories: the accent for what meets it, the warning colour for what goes
 * over. Figures go inside, a button into the gap at the bottom.
 * @param props - Component props, see {@link ArcGaugeProps}
 * @returns The gauge
 */
const ArcGauge = ({ filled, over = 0, children, footer, testID }: ArcGaugeProps): ReactElement => {
    const { colors } = useTheme();
    const paths = arcPaths(CIRCLE, filled, over);
    const stroke = { fill: 'none', strokeWidth: STROKE_WIDTH, strokeLinecap: 'round' as const };

    return (
        <View style={styles.box} testID={testID}>
            <Svg width={GAUGE_WIDTH} height={GAUGE_HEIGHT} viewBox={`0 0 ${GAUGE_WIDTH} ${GAUGE_HEIGHT}`}>
                {paths.track ? <Path d={paths.track} stroke={colors.track} {...stroke} /> : null}
                {paths.filled ? <Path d={paths.filled} stroke={colors.primary} {...stroke} /> : null}
                {paths.over ? <Path d={paths.over} stroke={colors.warning} {...stroke} /> : null}
            </Svg>
            <View style={styles.center}>{children}</View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        width: GAUGE_WIDTH,
        height: GAUGE_HEIGHT,
        alignSelf: 'center',
    },
    center: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: CENTER_TOP,
        alignItems: 'center',
    },
    // The button sits in the arc's open bottom, its middle on the arc's ends.
    footer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 4,
        alignItems: 'center',
    },
});

export default ArcGauge;
