import React from 'react';
import type { ReactElement } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

/** The look of a button: filled, on a surface, or outlined. */
export type ButtonVariant = 'primary' | 'secondary' | 'outline';

/** Props of {@link Button}. */
export interface ButtonProps {
    /** Label text, already translated. */
    title: string;
    onPress: () => void;
    /** Visual variant; defaults to `'primary'`. */
    variant?: ButtonVariant;
    disabled?: boolean;
    /** Shows a spinner instead of the title and ignores presses. */
    loading?: boolean;
    /** Extra styles for the button itself. */
    style?: StyleProp<ViewStyle>;
    /** Extra styles for the title. */
    textStyle?: StyleProp<TextStyle>;
    /** Handle for end-to-end tests, which must not depend on the translated title. */
    testID?: string;
}

/**
 * Themed button component with primary, secondary, and outline variants.
 * @param props - Component props, see {@link ButtonProps}
 * @returns Rendered button
 */
const Button = ({
    title,
    onPress,
    variant = 'primary',
    disabled = false,
    loading = false,
    style,
    textStyle,
    testID,
}: ButtonProps): ReactElement => {
    const { colors } = useTheme();

    const dynamicStyles = {
        primaryButton: { backgroundColor: colors.primary },
        secondaryButton: { backgroundColor: colors.surface, borderColor: colors.surfaceLight },
        outlineButton: { borderColor: colors.primary },
        disabledButton: { backgroundColor: colors.surfaceLight },
        primaryText: { color: colors.background },
        secondaryText: { color: colors.text },
        outlineText: { color: colors.primaryText },
        disabledText: { color: colors.textMuted },
    };
    const buttonStyles = [
        styles.button,
        variant === 'primary' && dynamicStyles.primaryButton,
        variant === 'secondary' && [styles.secondaryButton, dynamicStyles.secondaryButton],
        variant === 'outline' && [styles.outlineButton, dynamicStyles.outlineButton],
        disabled && dynamicStyles.disabledButton,
        style,
    ];

    const textStyles = [
        styles.text,
        variant === 'primary' && dynamicStyles.primaryText,
        variant === 'secondary' && dynamicStyles.secondaryText,
        variant === 'outline' && dynamicStyles.outlineText,
        disabled && dynamicStyles.disabledText,
        textStyle,
    ];

    return (
        <TouchableOpacity
            style={buttonStyles}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.8}
            testID={testID}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'primary' ? colors.background : colors.primary} />
            ) : (
                <Text style={textStyles}>{title}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 56,
    },
    secondaryButton: {
        borderWidth: 1,
    },
    outlineButton: {
        backgroundColor: 'transparent',
        borderWidth: 2,
    },
    text: {
        fontSize: 16,
        fontWeight: '600',
    },
});

export default Button;
