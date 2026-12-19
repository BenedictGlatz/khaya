/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_PADDING, listItemSurface } from '@theme/surfaces';
import HapticPressOverlay, { pressBelowOverlay } from '@shared/HapticPressOverlay';
import SelectionCheckbox from '@shared/SelectionCheckbox';

/** Props of {@link SelectableRow}. */
export interface SelectableRowProps {
    /** What the row shows right of the selection box. */
    children: ReactNode;
    /** A tap: opens the item, or chooses it while choosing. */
    onPress: () => void;
    /** A long press: starts choosing with this item. */
    onLongPress: () => void;
    /** Whether several items are being chosen, which shows the box. */
    selecting: boolean;
    /** Whether this item is chosen. */
    checked: boolean;
    /** The item's name, for the screen reader and the web's haptic switch. */
    label: string;
    testID?: string;
    /** Handle of the selection box. */
    checkTestID?: string;
}

/**
 * A row of a list whose items can be opened and chosen several at once (#243),
 * as the dishes and ingredients: the list-row surface, a tap and a long press,
 * and the selection box while choosing. On the web a real switch lies over it,
 * for the iPhone's haptic tick, and lets sideways swipes through to the pager.
 * @param props - Component props, see {@link SelectableRowProps}
 * @returns The row
 */
const SelectableRow = ({
    children, onPress, onLongPress, selecting, checked, label, testID, checkTestID,
}: SelectableRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    return (
        <TouchableOpacity
            testID={testID}
            style={styles.row}
            activeOpacity={0.8}
            // On the web the overlay below handles both and lets swipes through to the pager.
            onPress={pressBelowOverlay(onPress)}
            onLongPress={pressBelowOverlay(onLongPress)}
        >
            {selecting ? <SelectionCheckbox checked={checked} testID={checkTestID} /> : null}
            <View style={styles.content}>{children}</View>
            <HapticPressOverlay
                checked={checked}
                tapTicks={selecting}
                onPress={onPress}
                onLongPress={onLongPress}
                label={label}
            />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    row: {
        ...listItemSurface(colors, isDarkMode),
        padding: LIST_ITEM_PADDING,
        // A long press chooses the item; in a browser it must not select the text as well.
        userSelect: 'none',
        flexDirection: 'row',
        alignItems: 'center',
    },
    content: {
        flex: 1,
    },
});

export default SelectableRow;
