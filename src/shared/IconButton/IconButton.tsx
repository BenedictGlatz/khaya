/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MIN_TOUCH_TARGET, smallSurface } from '@theme/surfaces';

/** Props of {@link IconButton}. */
export interface IconButtonProps {
    /** The icon, and anything laid over it such as a badge dot. */
    children: ReactNode;
    onPress: () => void;
    /** Holding the button does something more, which the hint tells a screen reader. */
    onLongPress?: () => void;
    /** What a screen reader says, since the button has no text. */
    accessibilityLabel: string;
    accessibilityHint?: string;
    testID?: string;
    disabled?: boolean;
    /** Something it started is still running, such as a sync. */
    busy?: boolean;
    /** Filled with the accent: the page's main action, such as adding. */
    accent?: boolean;
    /** Whether a press can be felt, for a small action repeated often, such as a glass of water. */
    haptic?: boolean;
}

/**
 * A round 44 pt button holding an icon, on the raised small surface with its
 * thin rim (#243): settings, sync, share, the calendar. Page headers line
 * them up on the right.
 * @param props - Component props, see {@link IconButtonProps}
 * @returns The button
 */
const IconButton = ({
    children, onPress, onLongPress, accessibilityLabel, accessibilityHint, testID, disabled = false, busy = false, accent = false, haptic = false,
}: IconButtonProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    // A button disabled under the finger never hears it lift in a browser, which then takes the next
    // press for part of this one (#388). So it is switched off only once it is let go.
    const [isHeld, setIsHeld] = useState(false);
    const isOff = disabled && !isHeld;
    return (
        <TouchableOpacity
            style={[styles.button, accent ? styles.accent : null, disabled ? styles.disabled : null]}
            onPress={haptic ? withTapFeedback(onPress) : onPress}
            onLongPress={haptic ? withTapFeedback(onLongPress) : onLongPress}
            onPressIn={() => setIsHeld(true)}
            onPressOut={() => setIsHeld(false)}
            disabled={isOff}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityState={{ disabled: isOff, busy }}
            testID={testID}
        >
            {children}
            {haptic && !isOff ? <HapticTap /> : null}
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    button: {
        ...smallSurface(colors),
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    accent: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    disabled: {
        opacity: 0.4,
    },
});

export default IconButton;
