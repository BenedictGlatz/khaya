/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import HapticSwitch from '@shared/HapticSwitch';
import { CheckIcon, MinusIcon } from '@shared/icons';
import type { EatenState } from '@features/diet/plannerTotals';

/** Props of {@link EatenCheckbox}. */
export interface EatenCheckboxProps {
    /** How many of the meals it stands for are ticked off; 'empty' draws nothing. */
    state: EatenState;
    /** What a screen reader announces, already translated. */
    label: string;
    onToggle: () => void;
    /** Handle for tests. */
    testID?: string;
}

const HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };
const ICON_SIZE = 12;
const ICON_STROKE = 3;

/**
 * The check box that ticks off several meals at once (a day, a week; #245):
 * empty while none is eaten, a minus while some are, a tick when all are.
 * Looks like the check box of a single planned meal, in the primary colour.
 * @param props - Component props, see {@link EatenCheckboxProps}
 * @returns The box, or nothing when there are no meals
 */
const EatenCheckbox = ({ state, label, onToggle, testID }: EatenCheckboxProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    if (state === 'empty') return null;
    const isAll = state === 'all';

    return (
        <View>
            <TouchableOpacity
                onPress={onToggle}
                hitSlop={HIT_SLOP}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isAll ? true : state === 'some' ? 'mixed' : false }}
                accessibilityLabel={label}
                testID={testID}
            >
                <View style={[styles.box, isAll ? styles.filled : null]}>
                    {isAll ? <CheckIcon color={colors.onPrimary} size={ICON_SIZE} strokeWidth={ICON_STROKE} /> : null}
                    {state === 'some' ? <MinusIcon color={colors.primaryText} size={ICON_SIZE} strokeWidth={ICON_STROKE} /> : null}
                </View>
            </TouchableOpacity>
            {/* Web only: a real switch under the finger, for the iPhone's haptic tick */}
            <HapticSwitch checked={isAll} onToggle={onToggle} label={label} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    box: {
        width: 20,
        height: 20,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filled: {
        backgroundColor: colors.primary,
    },
});

export default EatenCheckbox;
