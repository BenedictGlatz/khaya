/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { LoggedSet, SetChange } from '@core/training';
import { parseAmount } from '@core/utils/amounts';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { stepped } from './columns';
import type { SetColumn } from './columns';
import strings from './WorkoutExerciseCard.i18n';

const HEIGHT = 64;
// A longer number, such as "102,5", is set smaller to fit between − and +.
const LONG_FROM = 5;

/** Props of {@link SetField}. */
export interface SetFieldProps {
    column: SetColumn;
    set: LoggedSet;
    onChange: (change: SetChange) => void;
    testID: string;
}

/**
 * A value of the set to do now, on a tile of its own: a number to type, between − and + where it goes up in steps.
 * @param props - Component props, see {@link SetFieldProps}
 * @returns The tile
 */
const SetField = ({ column, set, onChange, testID }: SetFieldProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const input = useRef<TextInput>(null);
    const value = column.read(set);
    const label = t(column.key);
    const format = (amount: number | null): string => (amount === null ? '' : amount.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false }));
    const [text, setText] = useState(format(value));
    // The value changed elsewhere, by a step or with the next set; "62," while typing still means 62.
    if ((parseAmount(text) || null) !== (value || null)) setText(format(value));

    const type = (typedText: string): void => {
        const typed = typedText.replace(column.whole ? /\D/g : /[^\d.,]/g, '');
        const amount = parseAmount(typed);
        // Not a number, such as "6,2,": the field keeps what it had.
        if ((amount === null && typed !== '') || (amount !== null && amount > column.max)) return;
        setText(typed);
        onChange(column.write(amount));
    };
    const stepButton = (by: 1 | -1): ReactElement => {
        const next = stepped(column, value, by);
        const canStep = next !== value;
        const Icon = by > 0 ? PlusIcon : MinusIcon;
        // Not `disabled`: switched off under the finger, a browser would miss it lifting (see IconButton).
        return (
            <Pressable
                style={styles.step}
                onPress={canStep ? withTapFeedback(() => onChange(column.write(next))) : undefined}
                accessibilityRole="button"
                accessibilityLabel={t(by > 0 ? 'more' : 'less', { name: label })}
                aria-disabled={!canStep}
                testID={`${testID}-${by > 0 ? 'more' : 'less'}`}
            >
                <Icon color={canStep ? colors.text : colors.textMuted} size={21} strokeWidth={3} />
                {canStep ? <HapticTap /> : null}
            </Pressable>
        );
    };

    return (
        <View style={styles.tile}>
            {column.step ? stepButton(-1) : null}
            {/* The whole middle takes the finger, not only the number's line. */}
            <Pressable style={styles.middle} onPress={() => input.current?.focus()} accessible={false}>
                <TextInput
                    ref={input}
                    style={[styles.value, text.length >= LONG_FROM ? styles.long : null]}
                    value={text}
                    onChangeText={type}
                    placeholder="–"
                    placeholderTextColor={colors.textMuted}
                    keyboardType={column.whole ? 'number-pad' : 'decimal-pad'}
                    selectTextOnFocus
                    accessibilityLabel={label}
                    testID={testID}
                />
                <Text style={styles.label}>{label}</Text>
            </Pressable>
            {column.step ? stepButton(1) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tile: { flex: 1, flexDirection: 'row', alignItems: 'center', height: HEIGHT, borderRadius: 20, backgroundColor: colors.surfaceLight },
    step: { width: MIN_TOUCH_TARGET, height: HEIGHT, alignItems: 'center', justifyContent: 'center' },
    middle: { flex: 1, minWidth: 0, height: HEIGHT, alignItems: 'center', justifyContent: 'center' },
    // Web: a field is as wide as its usual text unless told otherwise, and has an outline of its own.
    value: {
        width: '100%', height: 30, padding: 0, textAlign: 'center', color: colors.text, outlineStyle: 'solid', outlineWidth: 0,
        fontFamily: FONT_FAMILY.display700, fontSize: 26, fontVariant: ['tabular-nums'],
    },
    long: { fontSize: 21 },
    label: { ...TEXT.label, fontSize: 14, color: colors.textSecondary },
});

export default SetField;
