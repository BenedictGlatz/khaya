import React from 'react';
import type { ReactElement } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import WeekStartPicker from '@features/settings/WeekStartPicker';
import LanguagePicker from '@features/settings/LanguagePicker';
import SettingToggleRow from '@features/settings/SettingToggleRow';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './GeneralSettings.i18n';

/** Props of {@link GeneralSettings}. */
export interface GeneralSettingsProps {
    /** The stored settings, for the week start and the notifications. */
    settings: SettingsState;
}

/**
 * The general settings page: dark mode, language, the planner's first day of
 * the week and what Start counts as eaten, and notifications.
 * @param props - Component props, see {@link GeneralSettingsProps}
 * @returns The rendered page
 */
const GeneralSettings = ({ settings }: GeneralSettingsProps): ReactElement => {
    const { colors, isDarkMode, setDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);

    return (
        <View>
            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('appearance')}</Text>
                <SettingToggleRow
                    label={t('darkMode')}
                    testID="settings-dark-mode"
                    description={t('darkModeDescription')}
                    value={isDarkMode}
                    onValueChange={setDarkMode}
                />
            </View>

            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('language')}</Text>
                <LanguagePicker />
            </View>

            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('planner')}</Text>
                <WeekStartPicker value={settings.weekStartDay} onChange={settings.setWeekStartDay} />
                <SettingToggleRow
                    label={t('startCountsPlanned')}
                    testID="settings-start-counts-planned"
                    description={t('startCountsPlannedDescription')}
                    value={settings.startCountsPlanned}
                    onValueChange={settings.setStartCountsPlanned}
                />
            </View>

            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('notifications')}</Text>
                <SettingToggleRow
                    label={t('pushNotifications')}
                    description={t('pushNotificationsDescription')}
                    value={settings.notifications}
                    onValueChange={settings.setNotifications}
                />
            </View>
        </View>
    );
};

export default GeneralSettings;
