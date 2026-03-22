import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/**
 * Themed button component with primary, secondary, and outline variants.
 * @param {object} props - Component props
 * @param {string} props.title - Button label text
 * @param {Function} props.onPress - Press handler callback
 * @param {string} [props.variant] - Visual variant ('primary', 'secondary', 'outline')
 * @param {boolean} [props.disabled] - Whether the button is disabled
 * @param {boolean} [props.loading] - Whether to show a loading spinner
 * @param {object} [props.style] - Additional button style overrides
 * @param {object} [props.textStyle] - Additional text style overrides
 * @returns {React.ReactElement} Rendered button
 */
const Button = ({
    title,
    onPress,
    variant = 'primary',
    disabled = false,
    loading = false,
    style,
    textStyle,
}) => {
    const { colors } = useTheme();

    const dynamicStyles = {
        primaryButton: { backgroundColor: colors.primary },
        secondaryButton: { backgroundColor: colors.surface, borderColor: colors.surfaceLight },
        outlineButton: { borderColor: colors.primary },
        disabledButton: { backgroundColor: colors.surfaceLight },
        primaryText: { color: colors.background },
        secondaryText: { color: colors.text },
        outlineText: { color: colors.primary },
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
