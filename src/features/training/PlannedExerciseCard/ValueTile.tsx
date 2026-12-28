/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { parseAmount } from '@core/utils/amounts';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';

/** Props of {@link ValueTile}. */
export interface ValueTileProps {
    label: string;
    value: string;
    onLess: () => void;
    onMore: () => void;
    canLess: boolean;
    canMore: boolean;
    lessLabel: string;
    moreLabel: string;
    /** Lets the value be typed too, for one far from where − and + start; called with the number, 0 for an empty field. */
    onType?: (value: number) => void;
    /** Whether a typed value may have decimals. */
    isDecimal?: boolean;
    testID: string;
}

/**
 * A value of an exercise in a tile: its name above, and the value between a minus and a plus.
 * @param props - Component props, see {@link ValueTileProps}
 * @returns The tile
 */
const ValueTile = ({ label, value, onLess, onMore, canLess, canMore, lessLabel, moreLabel, onType, isDecimal = false, testID }: ValueTileProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    // "62," while typing still means 62; a value changed elsewhere replaces what was typed.
    const [text, setText] = useState(value);
    if ((parseAmount(text) ?? 0) !== (parseAmount(value) ?? 0)) setText(value);
    const type = (typed: string): void => {
        if (!isDecimal) return onType?.(Number(typed.replace(/\D/g, '')));
        const kept = typed.replace(/[^\d.,]/g, '');
        const amount = parseAmount(kept);
        if (amount === null && kept !== '') return;
        setText(kept);
        onType?.(amount ?? 0);
    };
    const button = (isMore: boolean, can: boolean, accessibilityLabel: string, onPress: () => void): ReactElement => {
        const Icon = isMore ? PlusIcon : MinusIcon;
        // Not `disabled`: switched off under the finger, a browser would miss it lifting (see IconButton).
        return (
            <Pressable style={styles.button} onPress={can ? withTapFeedback(onPress) : undefined} accessibilityRole="button" accessibilityLabel={accessibilityLabel} aria-disabled={!can} testID={`${testID}-${isMore ? 'more' : 'less'}`}>
                <Icon color={can ? colors.text : colors.textMuted} size={19} strokeWidth={2.8} />
                {can ? <HapticTap /> : null}
            </Pressable>
        );
    };
    return (
        <View style={styles.tile}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.row}>
                {button(false, canLess, lessLabel, onLess)}
                {onType ? (
                    <TextInput
                        style={[styles.value, styles.input]}
                        value={isDecimal ? text : value}
                        onChangeText={type}
                        keyboardType={isDecimal ? 'decimal-pad' : 'number-pad'}
                        placeholder="–"
                        placeholderTextColor={colors.textMuted}
                        selectTextOnFocus
                        accessibilityLabel={label}
                        testID={testID}
                    />
                ) : <Text style={styles.value} testID={testID}>{value}</Text>}
                {button(true, canMore, moreLabel, onMore)}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tile: { flex: 1, backgroundColor: colors.surfaceLight, borderRadius: 18, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 4 },
    label: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    button: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    value: { fontFamily: FONT_FAMILY.display700, fontSize: 21, color: colors.text, textAlign: 'center' },
    // Web: a field is as wide as its usual text unless told otherwise, and has an outline of its own.
    input: { flex: 1, minWidth: 0, height: MIN_TOUCH_TARGET, padding: 0, outlineStyle: 'solid', outlineWidth: 0 },
});

export default ValueTile;
