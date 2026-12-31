/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import ProgressBar from '@shared/ProgressBar';

// The limit stands here on the bar, so there is room beyond it and staying below it never looks unfinished.
const LIMIT_POSITION = 0.75;
const MARK_WIDTH = 2;
// How far the mark reaches above and below the bar.
const MARK_OVERHANG = 3;

/** Props of {@link LimitBar}. */
export interface LimitBarProps {
    amount: number;
    /** The most there should be, in the amount's unit. */
    limit: number;
    testID?: string;
}

/**
 * An amount against its upper limit (#567). Nothing here is to be filled up: the amount is a plain grey, the limit a mark
 * on the way, and only what goes beyond it takes the warning colour.
 * @param props - Component props, see {@link LimitBarProps}
 * @returns The bar
 */
const LimitBar = ({ amount, limit, testID }: LimitBarProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const share = limit > 0 ? amount / limit : 0;
    const beyond = Math.max(0, share - 1) * LIMIT_POSITION;
    return (
        <View testID={testID}>
            <ProgressBar
                progress={Math.min(1, share) * LIMIT_POSITION}
                over={Math.min(1 - LIMIT_POSITION, beyond)}
                color={colors.textMuted}
            />
            <View style={styles.mark} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    mark: {
        position: 'absolute',
        left: `${LIMIT_POSITION * 100}%`,
        top: -MARK_OVERHANG,
        bottom: -MARK_OVERHANG,
        width: MARK_WIDTH,
        borderRadius: MARK_WIDTH / 2,
        backgroundColor: colors.text,
    },
});

export default LimitBar;
