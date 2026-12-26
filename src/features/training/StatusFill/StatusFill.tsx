import React, { useId } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DimensionValue } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';
import type { SetsStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import { figureColors } from '../WeeklySetsTile/figureColors';

// The stripes of "too little", as in the figure.
const STRIPE = { every: 9, width: 3.5 } as const;

/** Props of {@link StatusFill}. */
export interface StatusFillProps {
    /** How well the week's sets train the muscle. */
    status: SetsStatus;
    /** Its own width: all of its place, unless given. */
    width?: DimensionValue;
    height: number;
    testID?: string;
}

/**
 * A round-ended piece in the colour of how well a muscle is trained: the filling of a bar, or as wide as it is high a dot
 * for the legend. "Too little" is striped, so that it can be told without its colour.
 * @param props - Component props, see {@link StatusFillProps}
 * @returns The piece
 */
const StatusFill = ({ status, width = '100%', height, testID }: StatusFillProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    // Each has a pattern of its own: one of a page that is hidden meanwhile would not be drawn.
    const id = `stripes-${useId().replace(/\W/g, '')}`;
    const paint = figureColors(colors, isDarkMode);
    const shape = [styles.piece, { width, height, borderRadius: height / 2 }];
    if (status !== 'low') return <View style={[shape, { backgroundColor: paint.muscle[status] }]} testID={testID} />;
    return (
        <View style={[shape, { backgroundColor: paint.low.fill }]} testID={testID}>
            <Svg width="100%" height={height}>
                <Defs>
                    <Pattern id={id} width={STRIPE.every} height={STRIPE.every} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <Rect width={STRIPE.width} height={STRIPE.every} fill={paint.low.stripe} />
                    </Pattern>
                </Defs>
                <Rect width="100%" height={height} fill={`url(#${id})`} />
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    piece: { overflow: 'hidden' },
});

export default StatusFill;
