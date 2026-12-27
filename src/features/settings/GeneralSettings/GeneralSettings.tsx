import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { changeSettingInfo, useSettingInfo } from '@shared/useSettingInfo';
import WeekStartPicker from '@features/settings/WeekStartPicker';
import SettingToggleRow from '@features/settings/SettingToggleRow';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './GeneralSettings.i18n';

/** Props of {@link GeneralSettings}. */
export interface GeneralSettingsProps {
    /** The stored settings, for the week start, the rest and the notifications. */
    settings: SettingsState;
}

/**
 * The general settings page (#243), in cards: the planner's shopping day
 * and what Start counts as eaten, how a rest starts in a workout, notifications, the sounds, and
 * what the settings explain (#400). The language and the dark
 * mode are on the page Appearance.
 * @param props - Component props, see {@link GeneralSettingsProps}
 * @returns The rendered page
 */
const GeneralSettings = ({ settings }: GeneralSettingsProps): ReactElement => {
    const { t } = useTranslations(strings);
    const info = useSettingInfo();

    return (
        <View>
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
                <SectionHeader title={t('training')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingToggleRow
                        label={t('restStartsSmall')}
                        description={t('restStartsSmallDescription')}
                        value={settings.restStartsSmall}
                        onValueChange={settings.setRestStartsSmall}
                        testID="settings-rest-starts-small"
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

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('sounds')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingToggleRow
                        label={t('appSounds')}
                        description={t('appSoundsDescription')}
                        value={settings.appSounds}
                        onValueChange={settings.setAppSounds}
                        testID="settings-app-sounds"
                    />
                    <SettingToggleRow
                        divided
                        label={t('chameleonSounds')}
                        description={t('chameleonSoundsDescription')}
                        value={settings.chameleonSounds}
                        onValueChange={settings.setChameleonSounds}
                        testID="settings-chameleon-sounds"
                    />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('inSettings')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingToggleRow
                        label={t('hints')}
                        description={t('hintsDescription')}
                        value={info.hints}
                        onValueChange={hints => { void changeSettingInfo({ hints }); }}
                        testID="settings-hints"
                    />
                    <SettingToggleRow
                        label={t('studies')}
                        description={t('studiesDescription')}
                        value={info.studies}
                        onValueChange={studies => { void changeSettingInfo({ studies }); }}
                        testID="settings-studies"
                        divided
                    />
                </Card>
            </View>
        </View>
    );
};

export default GeneralSettings;
