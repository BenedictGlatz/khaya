import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { MinusIcon } from '@shared/icons';
import HapticPressOverlay from '@shared/HapticPressOverlay';

/** Props of {@link SelectionCheckbox}. */
export interface SelectionCheckboxProps {
    /** Whether the item next to the box is chosen. */
    checked: boolean;
    /**
     * Part of a group is chosen (the "All" box while only some items are): an
     * outlined box with a minus, between the empty and the filled one.
     */
    mixed?: boolean;
    /**
     * Makes the box its own tap target, a little larger than the box, so only it
     * chooses the item and the rest of the list row is free for scrolling.
     */
    onPress?: () => void;
    /** What a screen reader announces for the tap target, already translated. */
    label?: string;
    /** Handle for tests; on the tap target when there is one. */
    testID?: string;
}

const BOX_SIZE = 22;
const MINUS_SIZE = 16;
const MINUS_STROKE = 3;
// Around the box: (44 - 22) / 2, rounded up, and the gap to the item's text.
const TARGET_PADDING = 12;

/**
 * The round-cornered box left of a list item while several items are being
 * chosen: empty when the item is not chosen, filled with a minus when it is,
 * since chosen items are about to be removed; outlined with a minus when only
 * part of a group is chosen. With `onPress` the box and a margin around it are
 * a tap target of their own (44 pt, the smallest Apple recommends), which ticks
 * like the meal checkboxes, also on the iPhone web app.
 * @param props - Component props, see {@link SelectionCheckboxProps}
 * @returns The box
 */
const SelectionCheckbox = ({ checked, mixed = false, onPress, label, testID }: SelectionCheckboxProps): ReactElement => {
    const { colors } = useTheme();
    const partly = mixed && !checked;
    let look: ViewStyle = { borderColor: colors.textSecondary };
    if (checked) look = { backgroundColor: colors.error, borderColor: colors.error };
    else if (partly) look = { borderColor: colors.error };
    const accessibilityState = { checked: partly ? 'mixed' as const : checked };

    const box = (
        <View
            testID={onPress ? undefined : testID}
            accessibilityRole={onPress ? undefined : 'checkbox'}
            accessibilityState={onPress ? undefined : accessibilityState}
            style={[styles.box, onPress ? styles.boxInTarget : styles.boxSpacing, look]}
        >
            {checked ? <MinusIcon color={colors.onPrimary} size={MINUS_SIZE} strokeWidth={MINUS_STROKE} /> : null}
            {partly ? <MinusIcon color={colors.error} size={MINUS_SIZE} strokeWidth={MINUS_STROKE} /> : null}
        </View>
    );
    if (!onPress) return box;

    return (
        <TouchableOpacity
            testID={testID}
            style={styles.target}
            onPress={onPress}
            accessibilityRole="checkbox"
            accessibilityState={accessibilityState}
            accessibilityLabel={label}
        >
            {box}
            {/* Web: a real switch under the finger, only over this target, so the iPhone ticks. */}
            <HapticPressOverlay checked={checked} tapTicks onPress={onPress} onLongPress={onPress} label={label ?? ''} />
        </TouchableOpacity>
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
    },
    // The gap to the item's text.
    boxSpacing: {
        marginRight: TARGET_PADDING,
    },
    boxInTarget: {
        marginRight: 0,
    },
    // The padding grows the target to 46 pt; the negative margin keeps the box where it was.
    target: {
        padding: TARGET_PADDING,
        marginVertical: -TARGET_PADDING,
        marginLeft: -TARGET_PADDING,
    },
});

export default SelectionCheckbox;
