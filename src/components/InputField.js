import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
const InputField = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = 'default',
    secureTextEntry = false,
    multiline = false,
    numberOfLines = 1,
    suffix,
    style,
    inputStyle,
    error,
}) => {
    const { colors } = useTheme();

    const dynamicStyles = {
        label: { color: colors.textSecondary },
        inputContainer: { backgroundColor: colors.surface, borderColor: colors.surfaceLight },
        input: { color: colors.text },
        inputError: { borderColor: colors.error },
        suffix: { color: colors.textSecondary },
        errorText: { color: colors.error },
    };

    return (
        <View style={[styles.container, style]}>
            {label && <Text style={[styles.label, dynamicStyles.label]}>{label}</Text>}
            <View style={[styles.inputContainer, dynamicStyles.inputContainer, error && dynamicStyles.inputError]}>
                <TextInput
                    style={[styles.input, dynamicStyles.input, inputStyle, multiline && styles.multilineInput]}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={colors.textMuted}
                    keyboardType={keyboardType}
                    secureTextEntry={secureTextEntry}
                    multiline={multiline}
                    numberOfLines={numberOfLines}
                />
                {suffix && <Text numberOfLines={1} style={[styles.suffix, dynamicStyles.suffix]}>{suffix}</Text>}
            </View>
            {error && <Text style={[styles.errorText, dynamicStyles.errorText]}>{error}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 16,
    },
    input: {
        flex: 1,
        minWidth: 0,
        fontSize: 16,
        paddingVertical: 14,
    },
    multilineInput: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    inputError: {
        // Handled by dynamic styles
    },
    suffix: {
        fontSize: 16,
        marginLeft: 8,
        flexShrink: 0,
    },
    errorText: {
        fontSize: 12,
        marginTop: 4,
    },
});

export default InputField;
