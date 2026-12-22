/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH, smallSurface } from '@theme/surfaces';

/** The look of a button: filled, on a surface, outlined, or only its text (a way out: Later). */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

// Height of a normal button; a compact one is the minimum touch target.
const BUTTON_HEIGHT = 54;

/** Props of {@link Button}. */
export interface ButtonProps {
    /** Label text, already translated. */
    title: string;
    onPress: () => void;
    /** Holding the button does something more, which the hint tells a screen reader. */
    onLongPress?: () => void;
    accessibilityHint?: string;
    /** Visual variant; defaults to `'primary'`. */
    variant?: ButtonVariant;
    disabled?: boolean;
    /** Shows a spinner instead of the title and ignores presses. */
    loading?: boolean;
    /** A smaller button, for a footer or next to other content. */
    compact?: boolean;
    /** Whether a press can be felt, for a small action repeated often, such as a glass of water. */
    haptic?: boolean;
    /** An icon before the title, drawn in the title's colour by the caller. */
    icon?: ReactNode;
    /** Extra styles for the button itself. */
    style?: StyleProp<ViewStyle>;
    /** Extra styles for the title. */
    textStyle?: StyleProp<TextStyle>;
    /** Handle for end-to-end tests, which must not depend on the translated title. */
    testID?: string;
}

/**
 * The button of the design refresh (#243): a round-cornered pill, filled with
 * the accent (primary), on a small surface (secondary) or outlined.
 * @param props - Component props, see {@link ButtonProps}
 * @returns Rendered button
 */
const Button = ({
    title,
    onPress,
    onLongPress,
    accessibilityHint,
    variant = 'primary',
    disabled = false,
    loading = false,
    compact = false,
    haptic = false,
    icon,
    style,
    textStyle,
    testID,
}: ButtonProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    const buttonStyles = [
        styles.button,
        compact ? styles.compact : null,
        variant === 'primary' ? styles.primaryButton : null,
        variant === 'secondary' ? styles.secondaryButton : null,
        variant === 'outline' ? styles.outlineButton : null,
        variant === 'ghost' ? styles.ghostButton : null,
        variant === 'danger' ? styles.dangerButton : null,
        disabled ? styles.disabledButton : null,
        style,
    ];

    const textStyles = [
        styles.text,
        variant === 'primary' ? styles.primaryText : null,
        variant === 'secondary' ? styles.secondaryText : null,
        variant === 'outline' ? styles.outlineText : null,
        variant === 'ghost' ? styles.ghostText : null,
        variant === 'danger' ? styles.dangerText : null,
        disabled ? styles.disabledText : null,
        textStyle,
    ];

    return (
        <TouchableOpacity
            style={buttonStyles}
            onPress={haptic ? withTapFeedback(onPress) : onPress}
            onLongPress={haptic ? withTapFeedback(onLongPress) : onLongPress}
            accessibilityHint={accessibilityHint}
            disabled={disabled || loading}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ disabled: disabled || loading, busy: loading }}
            testID={testID}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : colors.primaryText} />
            ) : (
                <View style={styles.content}>
                    {icon}
                    <Text style={textStyles}>{title}</Text>
                </View>
            )}
            {haptic && !disabled && !loading ? <HapticTap /> : null}
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    button: {
        minHeight: BUTTON_HEIGHT,
        paddingHorizontal: 28,
        borderRadius: BUTTON_HEIGHT / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    compact: {
        minHeight: MIN_TOUCH_TARGET,
        paddingHorizontal: 18,
        borderRadius: MIN_TOUCH_TARGET / 2,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    primaryButton: { backgroundColor: colors.primary },
    secondaryButton: { ...smallSurface(colors) },
    outlineButton: {
        backgroundColor: 'transparent',
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.primary,
    },
    ghostButton: { backgroundColor: 'transparent' },
    // Deleting: the error colour, its text in the page colour, which reads on it in both themes.
    dangerButton: { backgroundColor: colors.error },
    disabledButton: { backgroundColor: colors.surfaceLight, borderColor: colors.surfaceLight },
    text: { ...TEXT.button },
    primaryText: { color: colors.onPrimary },
    secondaryText: { color: colors.text },
    outlineText: { color: colors.primaryText },
    ghostText: { color: colors.textSecondary },
    dangerText: { color: colors.onError },
    disabledText: { color: colors.textMuted },
});

export default Button;
