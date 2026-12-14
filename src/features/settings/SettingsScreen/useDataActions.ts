import { Platform } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { clearAllData, importAllData, loadUserProfile } from '@core/storage';
import { exportBackup, parseBackupFile, pickBackupFile } from '@core/backup';
import type { BackupProblem } from '@core/backup';
import { createLogger } from '@core/logger';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { seedDatabase } from '@core/utils/seedDatabase';
import { getSyncSnapshot, syncNow } from '@core/sync';
import type { RootScreenProps } from '@navigation/types';
import strings from './SettingsScreen.i18n';

const logger = createLogger('useDataActions');

/** The settings screen's data buttons. Each one reports its own outcome. */
export interface DataActions {
    seedSampleData: () => Promise<void>;
    /** Saves everything to a backup file the user can keep. */
    exportData: () => Promise<void>;
    /** Replaces everything with a backup file's data, after a confirmation. */
    restoreData: () => Promise<void>;
    /** Deletes everything, after a confirmation. */
    clearData: () => void;
}

// The message for each reason a picked file cannot be restored.
const PROBLEM_MESSAGES = {
    unreadable: 'restoreNotABackup',
    notABackup: 'restoreNotABackup',
    newerVersion: 'restoreNewerVersion',
    otherPlatform: 'restoreOtherPlatform',
} as const satisfies Record<BackupProblem, string>;

/**
 * Sample data, export, restore and clear for the settings screen. Restore and
 * clear end by starting the app over, so no screen shows data that is gone.
 * @param navigation - The settings screen's navigation, to start over from
 * @returns The four actions
 */
export const useDataActions = (navigation: RootScreenProps<'Settings'>['navigation']): DataActions => {
    const { t } = useTranslations(strings);

    // Start over where a fresh start would land: the dashboard with a profile, else the welcome screen.
    // The new state goes to the account right away instead of at the sync's next look.
    const startOver = async (): Promise<void> => {
        void syncNow();
        const profile = await loadUserProfile();
        navigation.reset({ index: 0, routes: [{ name: profile?.name ? 'Tabs' : 'Welcome' }] });
    };

    const seedSampleData = async (): Promise<void> => {
        const result = await seedDatabase();
        const message = result.success
            ? t('seedSuccess', { ingredientsAdded: result.ingredientsAdded, dishesAdded: result.dishesAdded })
            : t('seedError', { error: result.error });
        messageAlert(t('seedSampleData'), message);
    };

    const exportData = async (): Promise<void> => {
        try {
            await exportBackup(t('exportData'));
        } catch (error) {
            logger.error('Export failed:', error);
            messageAlert(t('exportData'), t('exportDataFailed'));
        }
    };

    const restoreData = async (): Promise<void> => {
        let json: string | null;
        try {
            json = await pickBackupFile();
        } catch (error) {
            logger.error('Reading the backup file failed:', error);
            messageAlert(t('restoreData'), t('restoreNotABackup'));
            return;
        }
        if (json === null) return;

        const parsed = parseBackupFile(json, Platform.OS === 'web' ? 'web' : 'native');
        if ('problem' in parsed) {
            messageAlert(t('restoreData'), t(PROBLEM_MESSAGES[parsed.problem]));
            return;
        }
        const { backup } = parsed;
        const madeOn = backup.createdAt ? new Date(backup.createdAt).toLocaleString() : '?';
        // Once this device syncs with an account, the change reaches the account too.
        const synced = getSyncSnapshot().user !== null;
        const message = synced ? t('restoreConfirmMessageSynced', { date: madeOn }) : t('restoreConfirmMessage', { date: madeOn });
        confirmAlert(t('restoreData'), message, async () => {
            const restored = await importAllData(backup.contents);
            if (!restored) {
                messageAlert(t('restoreData'), t('restoreFailed'));
                return;
            }
            await startOver();
        }, t('restoreConfirm'));
    };

    const clearData = (): void => {
        // Once this device syncs with an account, the deletion reaches the account too.
        const synced = getSyncSnapshot().user !== null;
        confirmAlert(t('clearAllData'), synced ? t('clearAllDataMessageSynced') : t('clearAllDataMessage'), async () => {
            const cleared = await clearAllData();
            if (!cleared) {
                messageAlert(t('clearAllData'), t('clearAllDataFailed'));
                return;
            }
            await startOver();
        });
    };

    return { seedSampleData, exportData, restoreData, clearData };
};
