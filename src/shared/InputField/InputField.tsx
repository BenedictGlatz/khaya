import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import type { KeyboardTypeOptions, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link InputField}. All texts arrive already translated. */
export interface InputFieldProps {
    /** Label shown above the input. */
    label?: string;
    value?: string;
    onChangeText?: (text: string) => void;
    placeholder?: string;
    keyboardType?: KeyboardTypeOptions;
    /** Hides the text, for passwords. */
    secureTextEntry?: boolean;
    multiline?: boolean;
    /** Visible lines when `multiline` is set. */
    numberOfLines?: number;
    /** Unit shown after the input, e.g. "kg". */
    suffix?: string;
    /** Extra styles for the outer container. */
    style?: StyleProp<ViewStyle>;
    /** Extra styles for the text input itself. */
    inputStyle?: StyleProp<TextStyle>;
    /** Error message; also turns the border red. */
    error?: string;
    /** Handle on the text input for end-to-end tests. */
    testID?: string;
    /** Selects the whole text when the field gets the focus, so typing replaces it. */
    selectTextOnFocus?: boolean;
}

/**
 * Themed text input field with label and optional unit suffix.
 * @param props - Component props, see {@link InputFieldProps}
 * @returns Rendered input field
 */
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
    testID,
    selectTextOnFocus = false,
}: InputFieldProps): ReactElement => {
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
            {label ? <Text style={[styles.label, dynamicStyles.label]}>{label}</Text> : null}
            <View style={[styles.inputContainer, dynamicStyles.inputContainer, error ? dynamicStyles.inputError : null]}>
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
                    testID={testID}
                    selectTextOnFocus={selectTextOnFocus}
                    // The visible label names the field for screen readers too.
                    accessibilityLabel={label}
                />
                {suffix ? <Text numberOfLines={1} style={[styles.suffix, dynamicStyles.suffix]}>{suffix}</Text> : null}
            </View>
            {error ? <Text style={[styles.errorText, dynamicStyles.errorText]}>{error}</Text> : null}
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
