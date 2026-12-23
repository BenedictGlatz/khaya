/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';

const ICON_SIZE = 18;
// Wide enough for "-18", "100" or "8.5" without the buttons moving.
const VALUE_MIN_WIDTH = 56;

/** Props of {@link Stepper}. */
export interface StepperProps {
    /** The value as shown, already formatted, such as "+10" or "8". */
    value: string;
    /** A small unit after the value, such as "%", "h" or "kcal". */
    unit?: string;
    onDecrease: () => void;
    onIncrease: () => void;
    /** What each button does, for screen readers. */
    decreaseLabel: string;
    increaseLabel: string;
    /** False at the lower limit, which dims the minus button. */
    canDecrease?: boolean;
    /** False at the upper limit, which dims the plus button. */
    canIncrease?: boolean;
    /** testID of the value; the buttons get `-less` and `-more` after it. */
    testID?: string;
}

/**
 * A number to step (#243): a round minus button, the value with its small
 * unit, and a round plus button, as the design draws hours, percents and
 * calories that change a step at a time.
 * @param props - Component props, see {@link StepperProps}
 * @returns The stepper
 */
const Stepper = ({
    value, unit, onDecrease, onIncrease, decreaseLabel, increaseLabel, canDecrease = true, canIncrease = true, testID,
}: StepperProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    return (
        <View style={styles.row}>
            <IconButton haptic onPress={onDecrease} accessibilityLabel={decreaseLabel} disabled={!canDecrease} testID={testID ? `${testID}-less` : undefined}>
                <MinusIcon color={colors.text} size={ICON_SIZE} />
            </IconButton>
            <Text style={styles.value} testID={testID}>
                {value}
                {unit ? <Text style={styles.unit}> {unit}</Text> : null}
            </Text>
            <IconButton haptic onPress={onIncrease} accessibilityLabel={increaseLabel} disabled={!canIncrease} testID={testID ? `${testID}-more` : undefined}>
                <PlusIcon color={colors.text} size={ICON_SIZE} />
            </IconButton>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    value: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        minWidth: VALUE_MIN_WIDTH,
        textAlign: 'center',
        color: colors.text,
    },
    unit: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13,
        color: colors.textSecondary,
    },
});

export default Stepper;
