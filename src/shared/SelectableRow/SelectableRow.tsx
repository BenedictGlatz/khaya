/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, LIST_ITEM_PADDING, cardSurface, listItemSurface } from '@theme/surfaces';

// The inner room of a tile, and where its selection box sits.
const TILE_PADDING = 16;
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
    /** A tile of a grid instead of a row: the card surface, its content stacked, the box in the top corner. */
    tile?: boolean;
    /** A row inside a card: no surface of its own, the card draws it. */
    flat?: boolean;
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
    children, onPress, onLongPress, selecting, checked, label, testID, checkTestID, tile = false, flat = false,
}: SelectableRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    return (
        <TouchableOpacity
            testID={testID}
            style={[tile ? styles.tile : styles.row, flat ? styles.flat : null, tile && checked ? styles.tileChecked : null]}
            activeOpacity={0.8}
            // On the web the overlay below handles both and lets swipes through to the pager.
            onPress={pressBelowOverlay(onPress)}
            onLongPress={pressBelowOverlay(onLongPress)}
        >
            {selecting && !tile ? <SelectionCheckbox checked={checked} testID={checkTestID} /> : null}
            <View style={styles.content}>{children}</View>
            {selecting && tile ? (
                <View style={styles.tileCheck}><SelectionCheckbox checked={checked} testID={checkTestID} /></View>
            ) : null}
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
    flat: {
        backgroundColor: 'transparent',
        borderWidth: 0,
        borderRadius: 0,
        shadowOpacity: 0,
        elevation: 0,
        paddingHorizontal: 0,
        gap: 12,
    },
    tile: {
        ...cardSurface(colors, isDarkMode),
        padding: TILE_PADDING,
        // As tall as the tiles beside it in a grid row.
        flexGrow: 1,
        userSelect: 'none',
    },
    // Chosen: the tile's edge in the accent, as the box alone is small on a big tile.
    tileChecked: {
        borderWidth: CARD_EDGE_WIDTH,
        borderColor: colors.primary,
    },
    tileCheck: {
        position: 'absolute',
        top: TILE_PADDING,
        right: TILE_PADDING,
    },
});

export default SelectableRow;
