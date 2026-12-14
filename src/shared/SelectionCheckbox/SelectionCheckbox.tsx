import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { MinusIcon } from '@shared/icons';

/** Props of {@link SelectionCheckbox}. */
export interface SelectionCheckboxProps {
    /** Whether the item next to the box is chosen. */
    checked: boolean;
    /** Handle for tests. */
    testID?: string;
}

const BOX_SIZE = 22;
const MINUS_SIZE = 16;
const MINUS_STROKE = 3;

/**
 * The round-cornered box left of a list item while several items are being
 * chosen: empty when the item is not chosen, filled with a minus when it is,
 * since chosen items are about to be removed. Tapping is up to the list row.
 * @param props - Component props, see {@link SelectionCheckboxProps}
 * @returns The box
 */
const SelectionCheckbox = ({ checked, testID }: SelectionCheckboxProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <View
            testID={testID}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            style={[
                styles.box,
                checked
                    ? { backgroundColor: colors.error, borderColor: colors.error }
                    : { borderColor: colors.textSecondary },
            ]}
        >
            {checked ? <MinusIcon color={colors.onPrimary} size={MINUS_SIZE} strokeWidth={MINUS_STROKE} /> : null}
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
