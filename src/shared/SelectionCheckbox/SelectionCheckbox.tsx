import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import CheckCircle from '@shared/CheckCircle';

/** Props of {@link SelectionCheckbox}. */
export interface SelectionCheckboxProps {
    /** Whether the item next to the box is chosen. */
    checked: boolean;
    /** Part of a group is chosen: a ring with a minus, between the empty and the ticked one. */
    mixed?: boolean;
    /** Handle for tests. */
    testID?: string;
}

/**
 * The round box on a list item while several items are being chosen (#243):
 * a muted ring when the item is not chosen, the accent's tick when it is, as
 * the design's selection of dishes. Tapping is up to the list row.
 * @param props - Component props, see {@link SelectionCheckboxProps}
 * @returns The box
 */
const SelectionCheckbox = ({ checked, mixed = false, testID }: SelectionCheckboxProps): ReactElement => {
    const partly = mixed && !checked;
    return (
        <View
            testID={testID}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: partly ? 'mixed' : checked }}
            style={styles.box}
        >
            <CheckCircle checked={partly ? 'mixed' : checked} size="small" quiet />
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        marginRight: 12,
    },
});

export default SelectionCheckbox;
