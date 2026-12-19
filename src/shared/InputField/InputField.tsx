import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import type { KeyboardTypeOptions, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';

// Round corners of the box, between a list row's and a button's.
const FIELD_RADIUS = 18;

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
        inputContainer: { backgroundColor: colors.surface, borderColor: colors.edge },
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
        ...TEXT.label,
        marginBottom: 6,
        marginLeft: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        paddingHorizontal: 16,
    },
    input: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
        flex: 1,
        minWidth: 0,
        paddingVertical: 13,
    },
    multilineInput: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    suffix: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 15,
        marginLeft: 8,
        flexShrink: 0,
    },
    errorText: {
        ...TEXT.axis,
        marginTop: 4,
        marginLeft: 4,
    },
});

export default InputField;
