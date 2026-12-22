/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { ChevronRightIcon } from '@shared/icons';
import { useSettingInfo } from '@shared/useSettingInfo';

// The round wash behind the row's icon, and the row's least height.
const ICON_CIRCLE = 44;
const ROW_MIN_HEIGHT = 72;

/** Props of {@link SettingsRow}. */
export interface SettingsRowProps {
    /** The icon on the round wash, drawn in `colors.primaryText`, or `colors.errorText` for a danger row. */
    icon: ReactNode;
    title: string;
    /** A line under the title on what the row does. */
    hint?: string;
    /** The hint warns of something, so it stays while hints are switched off (#400); always so for a danger row. */
    hintWarns?: boolean;
    onPress: () => void;
    /** Deletes something: red wash and title, and no arrow. */
    danger?: boolean;
    /** Shown on the right instead of the arrow, such as the sync's state. */
    trailing?: ReactNode;
    /** A line above the row, for every row after the first in a card. */
    divided?: boolean;
    testID?: string;
    accessibilityHint?: string;
}

/**
 * One row of a settings card (#243): an icon on a soft round wash, a title, a
 * line on what it does, and an arrow (or what `trailing` shows). A danger row
 * is red and has no arrow, since it asks before it acts.
 * @param props - Component props, see {@link SettingsRowProps}
 * @returns The row
 */
const SettingsRow = ({ icon, title, hint, hintWarns = false, onPress, danger = false, trailing, divided = false, testID, accessibilityHint }: SettingsRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { hints } = useSettingInfo();
    const showsHint = hint !== undefined && (hints || hintWarns || danger);

    let right: ReactNode = <ChevronRightIcon color={colors.textSecondary} size={20} />;
    if (trailing !== undefined) right = trailing;
    else if (danger) right = null;

    return (
        <TouchableOpacity
            testID={testID}
            style={[styles.row, divided ? styles.divided : null]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={accessibilityHint ?? hint}
        >
            <View style={[styles.icon, danger ? styles.dangerIcon : null]}>{icon}</View>
            <View style={styles.text}>
                <Text style={[styles.title, danger ? styles.dangerTitle : null]}>{title}</Text>
                {showsHint ? <Text style={styles.hint}>{hint}</Text> : null}
            </View>
            {right}
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
        minHeight: ROW_MIN_HEIGHT,
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dangerIcon: {
        backgroundColor: colors.errorSoft,
    },
    text: {
        flex: 1,
    },
    title: {
        ...TEXT.cardTitle,
        fontSize: 19,
        lineHeight: 24,
        color: colors.text,
    },
    dangerTitle: {
        color: colors.errorText,
    },
    hint: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 14,
        color: colors.textSecondary,
    },
});

export default SettingsRow;
