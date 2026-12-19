import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, Switch } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { createSettingsStyles } from '@features/settings/settingsStyles';

/** Props of {@link SettingToggleRow}. */
export interface SettingToggleRowProps {
    label: string;
    description: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    /** Handle on the switch for end-to-end tests. */
    testID?: string;
}

/**
 * A setting card with a label, a description and an on/off switch.
 * @param props - Component props, see {@link SettingToggleRowProps}
 * @returns The rendered row
 */
const SettingToggleRow = ({ label, description, value, onValueChange, testID }: SettingToggleRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createSettingsStyles(colors, isDarkMode);

    return (
        <View style={styles.settingItem}>
            <View style={styles.settingText}>
                <Text style={styles.settingLabel}>{label}</Text>
                <Text style={styles.settingDescription}>{description}</Text>
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: colors.surfaceLight, true: colors.primary }}
                thumbColor={colors.text}
                // Web only: the thumb of a switched-on switch, teal by default there.
                {...{ activeThumbColor: colors.text }}
                accessibilityLabel={label}
                testID={testID}
            />
        </View>
    );
};

export default SettingToggleRow;
