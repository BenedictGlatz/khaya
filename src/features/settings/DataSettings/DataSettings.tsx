import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SettingsRow from '@features/settings/SettingsRow';
import { SproutIcon, UploadIcon } from '@features/settings/SettingsIcons';
import { CopyIcon, DownloadIcon } from '@shared/icons';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import type { DataActions } from '@features/settings/SettingsScreen/useDataActions';
import strings from './DataSettings.i18n';

const ICON_SIZE = 22;

/** Props of {@link DataSettings}. */
export interface DataSettingsProps {
    /** What the rows do. */
    actions: DataActions;
}

/**
 * The data and backup page (#243): export and restore a backup file, and the
 * sample data, each a row with its icon in a card.
 * @param props - Component props, see {@link DataSettingsProps}
 * @returns The rendered page
 */
const DataSettings = ({ actions }: DataSettingsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <View>
            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('backup')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingsRow
                        testID="settings-export-data"
                        icon={<DownloadIcon color={colors.primaryText} size={ICON_SIZE} />}
                        title={t('exportData')}
                        hint={t('exportDescription')}
                        onPress={() => { void actions.exportData(); }}
                    />
                    <SettingsRow
                        testID="settings-restore-data"
                        icon={<UploadIcon color={colors.primaryText} size={ICON_SIZE} />}
                        title={t('restoreData')}
                        hint={t('restoreDescription')}
                        hintWarns
                        onPress={() => { void actions.restoreData(); }}
                        divided
                    />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('sampleData')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingsRow
                        testID="settings-seed"
                        icon={<SproutIcon color={colors.primaryText} size={ICON_SIZE} />}
                        title={t('seedSampleData')}
                        hint={t('seedDescription')}
                        onPress={() => { void actions.seedSampleData(); }}
                    />
                    <SettingsRow
                        testID="settings-seed-plans"
                        icon={<CopyIcon color={colors.primaryText} size={ICON_SIZE} />}
                        title={t('seedPlans')}
                        hint={t('seedPlansDescription')}
                        onPress={() => { void actions.addExamplePlans(); }}
                        divided
                    />
                </Card>
            </View>
        </View>
    );
};

export default DataSettings;
