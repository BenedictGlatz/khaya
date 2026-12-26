import React, { useState } from 'react';
import type { ReactElement, Ref } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import type { KeyboardTypeOptions, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';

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
    /** Takes the focus when it appears, for the one field of a dialog. */
    autoFocus?: boolean;
    /** The text input itself, to give it the focus. */
    inputRef?: Ref<TextInput>;
    /** Called with the keyboard's return key. */
    onSubmit?: () => void;
    /** Sits on a card: the field takes the lighter surface, so it stands out from the card. */
    onCard?: boolean;
    /** Extra styles for the label, as the macro colours on the macro fields. */
    labelStyle?: StyleProp<TextStyle>;
    /** The field's name for a screen reader when it has no visible label. */
    accessibilityLabel?: string;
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
    autoFocus = false,
    inputRef,
    onSubmit,
    accessibilityLabel,
    labelStyle,
    onCard = false,
}: InputFieldProps): ReactElement => {
    const { colors } = useTheme();
    // The focused field shows it on its rounded rim, in place of the browser's square outline.
    const [focused, setFocused] = useState(false);

    const dynamicStyles = {
        label: { color: colors.textSecondary },
        inputContainer: { backgroundColor: onCard ? colors.surfaceLight : colors.surface, borderColor: colors.edge },
        input: { color: colors.text },
        inputFocused: { borderColor: colors.primary },
        inputError: { borderColor: colors.errorText },
        suffix: { color: colors.textSecondary },
        errorText: { color: colors.errorText },
    };

    return (
        <View style={[styles.container, style]}>
            {label ? <Text style={[styles.label, dynamicStyles.label, labelStyle]}>{label}</Text> : null}
            <View
                style={[
                    styles.inputContainer,
                    dynamicStyles.inputContainer,
                    focused ? dynamicStyles.inputFocused : null,
                    error ? dynamicStyles.inputError : null,
                ]}
            >
                <TextInput
                    ref={inputRef}
                    onSubmitEditing={onSubmit}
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
                    autoFocus={autoFocus}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    // The visible label names the field for screen readers too.
                    accessibilityLabel={accessibilityLabel ?? label}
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
        // Web: no square focus outline inside the rounded box (a solid one of width 0; the
        // browser's own style, auto, ignores the width); the rim shows the focus.
        outlineStyle: 'solid',
        outlineWidth: 0,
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
