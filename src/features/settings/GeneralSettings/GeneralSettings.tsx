import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import WeekStartPicker from '@features/settings/WeekStartPicker';
import LanguagePicker from '@features/settings/LanguagePicker';
import SettingToggleRow from '@features/settings/SettingToggleRow';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './GeneralSettings.i18n';

/** Props of {@link GeneralSettings}. */
export interface GeneralSettingsProps {
    /** The stored settings, for the week start and the notifications. */
    settings: SettingsState;
}

/**
 * The general settings page (#243), in cards: the language, the planner's
 * shopping day and what Start counts as eaten, the dark mode, and notifications.
 * @param props - Component props, see {@link GeneralSettingsProps}
 * @returns The rendered page
 */
const GeneralSettings = ({ settings }: GeneralSettingsProps): ReactElement => {
    const { isDarkMode, setDarkMode } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <View>
            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('language')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <LanguagePicker />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('planner')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <WeekStartPicker value={settings.weekStartDay} onChange={settings.setWeekStartDay} />
                    <SettingToggleRow
                        label={t('startCountsPlanned')}
                        testID="settings-start-counts-planned"
                        description={t('startCountsPlannedDescription')}
                        value={settings.startCountsPlanned}
                        onValueChange={settings.setStartCountsPlanned}
                        divided
                    />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('appearance')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingToggleRow
                        label={t('darkMode')}
                        testID="settings-dark-mode"
                        description={t('darkModeDescription')}
                        value={isDarkMode}
                        onValueChange={setDarkMode}
                    />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('notifications')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingToggleRow
                        label={t('pushNotifications')}
                        description={t('pushNotificationsDescription')}
                        value={settings.notifications}
                        onValueChange={settings.setNotifications}
                    />
                </Card>
            </View>
        </View>
    );
};

export default GeneralSettings;
