/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import strings from '@features/assistant/assistantWords.i18n';
import type { ToolLine } from '@features/assistant/toolText';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';

/** Props of {@link ToolLines}. */
export interface ToolLinesProps {
    lines: readonly ToolLine[];
    /** A rule parts them from what the chameleon says above them. */
    isParted?: boolean;
    /** They were taken back. */
    isUndone?: boolean;
    /** A tap on "and 12 more" shows all of them. */
    canUnfold?: boolean;
}

const SHOWN_LINES = 5;

/**
 * What the chameleon changed, one line each (#559).
 * @param props - Component props, see {@link ToolLinesProps}
 * @returns The lines, or nothing without any
 */
const ToolLines = ({ lines, isParted = false, isUndone = false, canUnfold = false }: ToolLinesProps): ReactElement | null => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [isUnfolded, setIsUnfolded] = useState(false);
    if (lines.length === 0) return null;
    const shown = isUnfolded ? lines : lines.slice(0, SHOWN_LINES);
    const hidden = lines.length - shown.length;
    const struck = isUndone ? styles.struck : null;
    return (
        <View style={[styles.lines, isParted ? styles.parted : null]}>
            {isUndone ? <Text style={styles.small}>{t('takenBack')}</Text> : null}
            {shown.map(({ label, value }, index) => (
                <View key={String(index)} style={styles.line}>
                    <Text style={[styles.label, struck]}>{label}</Text>
                    <Text style={[styles.value, struck]}>{value}</Text>
                </View>
            ))}
            {hidden > 0 && canUnfold ? (
                <TouchableOpacity style={styles.unfold} onPress={() => setIsUnfolded(true)} accessibilityRole="button" testID="tool-lines-more">
                    <Text style={styles.link}>{t('more', { count: hidden })}</Text>
                </TouchableOpacity>
            ) : hidden > 0 ? <Text style={styles.small}>{t('more', { count: hidden })}</Text> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    lines: {
        gap: 8,
    },
    parted: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
        paddingTop: 10,
    },
    line: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    label: {
        ...TEXT.button,
        color: colors.text,
    },
    value: {
        ...TEXT.button,
        fontFamily: FONT_FAMILY.body700,
        color: colors.textSecondary,
        flexShrink: 1,
        textAlign: 'right',
    },
    struck: {
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    small: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    unfold: {
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
        marginVertical: -8,
    },
    link: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default ToolLines;
