import React, { createElement, useState } from 'react';
import type { ChangeEvent, MouseEvent, ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import type { TimeFieldProps } from './TimeField.types';

const HEIGHT = 50;

// A tap anywhere opens the picker, not only one on the browser's small clock. Safari on the iPhone does that by itself.
const openPicker = ({ currentTarget }: MouseEvent<HTMLInputElement>): void => {
    try {
        currentTarget.showPicker();
    } catch {
        // An older browser has no such call; the field can be typed into all the same.
    }
};

/**
 * Web: the browser's own time field, which on the iPhone opens the clock wheel every alarm is set with. It looks like the
 * app's other fields.
 * @param props - Component props, see `TimeFieldProps`
 * @returns The field
 */
const TimeField = ({ label, value, onChangeText, placeholder, error, style, testID }: TimeFieldProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const [isFocused, setIsFocused] = useState(false);
    const borderColor = error ? colors.errorText : isFocused ? colors.primary : colors.edge;
    const isEmpty = value === '';
    return (
        <View style={[styles.container, style]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
            <View style={[styles.field, { backgroundColor: colors.surface, borderColor }]}>
                {createElement('input' as string, {
                    type: 'time',
                    value,
                    onChange: ({ target }: ChangeEvent<HTMLInputElement>) => onChangeText(target.value),
                    onClick: openPicker,
                    onFocus: () => setIsFocused(true),
                    onBlur: () => setIsFocused(false),
                    'aria-label': label,
                    'data-testid': testID,
                    style: {
                        // Safari gives the field a look and a width of its own otherwise.
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        boxSizing: 'border-box',
                        width: '100%',
                        height: '100%',
                        margin: 0,
                        padding: '0 16px',
                        border: 0,
                        outline: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                        fontFamily: FONT_FAMILY.body700,
                        fontSize: 16,
                        // Empty, the browser writes dashes of its own; the text below stands in their place until it is touched.
                        color: isEmpty && !isFocused ? 'transparent' : colors.text,
                        colorScheme: isDarkMode ? 'dark' : 'light',
                        cursor: 'pointer',
                    },
                })}
                {isEmpty && !isFocused && placeholder
                    ? <Text style={[styles.placeholder, { color: colors.textMuted }]} pointerEvents="none">{placeholder}</Text> : null}
            </View>
            {error ? <Text style={[styles.error, { color: colors.errorText }]}>{error}</Text> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { marginBottom: 16 },
    label: { ...TEXT.label, marginBottom: 6, marginLeft: 4 },
    field: { height: HEIGHT, borderRadius: FIELD_RADIUS, borderWidth: SMALL_EDGE_WIDTH, justifyContent: 'center', overflow: 'hidden' },
    placeholder: { position: 'absolute', left: 16, fontFamily: FONT_FAMILY.body700, fontSize: 16 },
    error: { ...TEXT.axis, marginTop: 4, marginLeft: 4 },
});

export default TimeField;
