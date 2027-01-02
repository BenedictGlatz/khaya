/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import CheckCircle from '@shared/CheckCircle';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';

const CHIP_HEIGHT = 56;
const NAME_SIZE = 14;

/** Props of {@link PassiveChip}. */
export interface PassiveChipProps {
    name: string;
    /** Whether it counts for today. */
    isOn: boolean;
    /** What today differs by, such as the steps entered; left out while nothing is known but the tick. */
    value?: string;
    /** Whether the app says so, not the user: a paler tick. By itself that is so without a value. */
    isAssumed?: boolean;
    onPress: () => void;
    testID: string;
}

/**
 * One thing of the card that goes by itself (#612): a tick and its name, or what was entered instead. The whole chip is the button.
 * @param props - Component props, see {@link PassiveChipProps}
 * @returns The chip
 */
const PassiveChip = ({ name, isOn, value, isAssumed = value === undefined, onPress, testID }: PassiveChipProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <Pressable
            style={styles.chip}
            onPress={withTapFeedback(onPress)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isOn }}
            aria-checked={isOn}
            accessibilityLabel={value ? `${name}, ${value}` : name}
            testID={testID}
        >
            <CheckCircle checked={isOn} size="small" isAssumed={isAssumed} quiet />
            <View style={styles.texts}>
                <Text style={[styles.name, isOn ? null : styles.off]} numberOfLines={1}>{name}</Text>
                {value ? <Text style={styles.value} numberOfLines={1} testID={`${testID}-value`}>{value}</Text> : null}
            </View>
            <HapticTap />
        </Pressable>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    chip: {
        // Two side by side; an odd one at the end keeps its half.
        width: '48.5%',
        minHeight: CHIP_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 10,
        paddingRight: 4,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: colors.line,
        backgroundColor: colors.surfaceLight,
    },
    texts: {
        flex: 1,
    },
    name: {
        ...TEXT.link,
        // The longest name, Sonnencreme, fits on a screen of 375 points.
        fontSize: NAME_SIZE,
        color: colors.text,
    },
    off: {
        color: colors.textSecondary,
    },
    value: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default PassiveChip;
