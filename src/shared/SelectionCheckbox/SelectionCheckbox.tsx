import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { MinusIcon } from '@shared/icons';

/** Props of {@link SelectionCheckbox}. */
export interface SelectionCheckboxProps {
    /** Whether the item next to the box is chosen. */
    checked: boolean;
    /**
     * Part of a group is chosen (the "All" box while only some items are): an
     * outlined box with a minus, between the empty and the filled one.
     */
    mixed?: boolean;
    /** Handle for tests. */
    testID?: string;
}

const BOX_SIZE = 22;
const MINUS_SIZE = 16;
const MINUS_STROKE = 3;

/**
 * The round-cornered box left of a list item while several items are being
 * chosen: empty when the item is not chosen, filled with a minus when it is,
 * since chosen items are about to be removed; outlined with a minus when only
 * part of a group is chosen. Tapping is up to the list row.
 * @param props - Component props, see {@link SelectionCheckboxProps}
 * @returns The box
 */
const SelectionCheckbox = ({ checked, mixed = false, testID }: SelectionCheckboxProps): ReactElement => {
    const { colors } = useTheme();
    const partly = mixed && !checked;
    let look: ViewStyle = { borderColor: colors.textSecondary };
    if (checked) look = { backgroundColor: colors.error, borderColor: colors.error };
    else if (partly) look = { borderColor: colors.error };
    return (
        <View
            testID={testID}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: partly ? 'mixed' : checked }}
            style={[styles.box, look]}
        >
            {checked ? <MinusIcon color={colors.onPrimary} size={MINUS_SIZE} strokeWidth={MINUS_STROKE} /> : null}
            {partly ? <MinusIcon color={colors.error} size={MINUS_SIZE} strokeWidth={MINUS_STROKE} /> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        width: BOX_SIZE,
        height: BOX_SIZE,
        borderRadius: 6,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
});

export default SelectionCheckbox;
