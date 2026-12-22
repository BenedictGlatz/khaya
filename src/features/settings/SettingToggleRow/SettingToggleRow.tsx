import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, Switch } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import SettingHint from '@shared/SettingHint';

/** Props of {@link SettingToggleRow}. */
export interface SettingToggleRowProps {
    label: string;
    description: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    /** A line above the row, for every row after the first in a card. */
    divided?: boolean;
    /** Handle on the switch for end-to-end tests. */
    testID?: string;
}

/**
 * A setting in a card (#243): its name, a hint on what it does, and an on/off switch.
 * @param props - Component props, see {@link SettingToggleRowProps}
 * @returns The rendered row
 */
const SettingToggleRow = ({ label, description, value, onValueChange, divided = false, testID }: SettingToggleRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createSettingsStyles(colors, isDarkMode);

    return (
        <View style={[styles.cardRow, styles.cardRowInline, divided ? styles.cardRowDivider : null]}>
            <View style={styles.cardRowText}>
                <Text style={styles.cardRowTitle}>{label}</Text>
                <SettingHint style={styles.cardRowHint}>{description}</SettingHint>
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: colors.switchTrack, true: colors.primary }}
                thumbColor={colors.switchThumb}
                // Web only: the thumb of a switched-on switch, teal by default there.
                {...{ activeThumbColor: colors.switchThumb }}
                accessibilityLabel={label}
                testID={testID}
            />
        </View>
    );
};

export default SettingToggleRow;
