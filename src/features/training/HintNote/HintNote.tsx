/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { BulbIcon } from '../TrainingIcons';

/** Props of {@link HintNote}. */
export interface HintNoteProps {
    children: ReactNode;
    testID?: string;
}

/**
 * An explanation beside a light bulb. Like `SettingHint` it is gone when the user switched the hints off.
 * @param props - Component props, see {@link HintNoteProps}
 * @returns The note, or nothing
 */
const HintNote = ({ children, testID }: HintNoteProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    if (!useSettingInfo().hints) return null;
    return (
        <View style={styles.note} testID={testID}>
            <BulbIcon color={colors.primaryText} />
            <Text style={styles.text}>{children}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: { flexDirection: 'row', gap: 10, backgroundColor: colors.surfaceLight, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12 },
    text: { ...TEXT.secondary, flex: 1, color: colors.textSecondary },
});

export default HintNote;
