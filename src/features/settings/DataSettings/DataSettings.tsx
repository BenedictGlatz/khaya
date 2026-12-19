/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import type { DataActions } from '@features/settings/SettingsScreen/useDataActions';
import strings from './DataSettings.i18n';

/** Props of {@link DataSettings}. */
export interface DataSettingsProps {
    /** What the buttons do. */
    actions: DataActions;
}

/**
 * The data and backup page: export and restore a backup file, and the sample data.
 * @param props - Component props, see {@link DataSettingsProps}
 * @returns The rendered page
 */
const DataSettings = ({ actions }: DataSettingsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);

    return (
        <View>
            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('backup')}</Text>
                <TouchableOpacity testID="settings-export-data" style={shared.settingButton} onPress={() => { void actions.exportData(); }}>
                    <Text style={shared.settingButtonText}>{t('exportData')}</Text>
                </TouchableOpacity>
                <Text style={[shared.settingDescription, styles.description]}>{t('exportDescription')}</Text>

                <TouchableOpacity testID="settings-restore-data" style={shared.settingButton} onPress={() => { void actions.restoreData(); }}>
                    <Text style={shared.settingButtonText}>{t('restoreData')}</Text>
                </TouchableOpacity>
                <Text style={[shared.settingDescription, styles.description]}>{t('restoreDescription')}</Text>
            </View>

            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('sampleData')}</Text>
                <TouchableOpacity testID="settings-seed" style={shared.settingButton} onPress={() => { void actions.seedSampleData(); }}>
                    <Text style={shared.settingButtonText}>{t('seedSampleData')}</Text>
                </TouchableOpacity>
                <Text style={[shared.settingDescription, styles.description]}>{t('seedDescription')}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    description: {
        marginBottom: 16,
        paddingHorizontal: 16,
    },
});

export default DataSettings;
