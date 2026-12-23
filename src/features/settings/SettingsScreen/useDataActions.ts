import { Platform } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { clearAllData, importAllData, loadUserProfile, resetData } from '@core/storage';
import type { DataReset } from '@core/storage/types';
import { exportBackup, parseBackupFile, pickBackupFile } from '@core/backup';
import type { BackupProblem } from '@core/backup';
import { createLogger } from '@core/logger';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { addExampleSplits } from '@core/utils/exampleSplits';
import { seedDatabase } from '@core/utils/seedDatabase';
import { getSyncSnapshot, syncNow } from '@core/sync';
import type { RootScreenProps } from '@navigation/types';
import strings from './SettingsScreen.i18n';

const logger = createLogger('useDataActions');

/** The settings screen's data buttons. Each one reports its own outcome. */
export interface DataActions {
    seedSampleData: () => Promise<void>;
    /** Adds the example training plans the user does not have yet. */
    addExamplePlans: () => Promise<void>;
    /** Saves everything to a backup file the user can keep. */
    exportData: () => Promise<void>;
    /** Replaces everything with a backup file's data, after a confirmation. */
    restoreData: () => Promise<void>;
    /** Deletes everything, after a confirmation. */
    clearData: () => void;
    /** Deletes one part of the data and what is built on it, after a confirmation. */
    resetPart: (part: DataReset) => void;
}

// The title and confirmation text of each reset.
const RESET_TEXTS = {
    planner: { title: 'resetPlanner', message: 'resetPlannerMessage' },
    dishes: { title: 'resetDishes', message: 'resetDishesMessage' },
    ingredients: { title: 'resetIngredients', message: 'resetIngredientsMessage' },
} as const satisfies Record<DataReset, { title: string; message: string }>;

// The message for each reason a picked file cannot be restored.
const PROBLEM_MESSAGES = {
    unreadable: 'restoreNotABackup',
    notABackup: 'restoreNotABackup',
    newerVersion: 'restoreNewerVersion',
    otherPlatform: 'restoreOtherPlatform',
} as const satisfies Record<BackupProblem, string>;

/**
 * Sample data, export, restore, the resets and clear for the settings screen.
 * Restore and clear end by starting the app over, so no screen shows data that
 * is gone; a reset leaves the profile, and the tab screens load afresh when shown.
 * @param navigation - The settings screen's navigation, to start over from
 * @returns The actions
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
        messageAlert(t('seedSampleData'), message, result.success ? 'check' : 'warning');
    };

    const addExamplePlans = async (): Promise<void> => {
        const added = await addExampleSplits();
        if (added === null) {
            messageAlert(t('plansTitle'), t('plansFailed'), 'warning');
            return;
        }
        messageAlert(t('plansTitle'), added > 0 ? t('plansAdded', { count: added }) : t('plansThere'), 'check');
    };

    const exportData = async (): Promise<void> => {
        try {
            await exportBackup(t('exportData'));
        } catch (error) {
            logger.error('Export failed:', error);
            messageAlert(t('exportData'), t('exportDataFailed'), 'warning');
        }
    };

    const restoreData = async (): Promise<void> => {
        let json: string | null;
        try {
            json = await pickBackupFile();
        } catch (error) {
            logger.error('Reading the backup file failed:', error);
            messageAlert(t('restoreData'), t('restoreNotABackup'), 'warning');
            return;
        }
        if (json === null) return;

        const parsed = parseBackupFile(json, Platform.OS === 'web' ? 'web' : 'native');
        if ('problem' in parsed) {
            messageAlert(t('restoreData'), t(PROBLEM_MESSAGES[parsed.problem]), 'warning');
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
                messageAlert(t('restoreData'), t('restoreFailed'), 'warning');
                return;
            }
            await startOver();
        }, t('restoreConfirm'), { icon: 'warning' });
    };

    const clearData = (): void => {
        // Once this device syncs with an account, the deletion reaches the account too.
        const synced = getSyncSnapshot().user !== null;
        confirmAlert(t('clearAllData'), synced ? t('clearAllDataMessageSynced') : t('clearAllDataMessage'), async () => {
            const cleared = await clearAllData();
            if (!cleared) {
                messageAlert(t('clearAllData'), t('clearAllDataFailed'), 'warning');
                return;
            }
            await startOver();
        }, undefined, { icon: 'trash' });
    };

    const resetPart = (part: DataReset): void => {
        const { title, message } = RESET_TEXTS[part];
        // Once this device syncs with an account, the deletion reaches the account too.
        const synced = getSyncSnapshot().user !== null;
        const fullMessage = synced ? `${t(message)} ${t('resetSyncedNote')}` : t(message);
        confirmAlert(t(title), fullMessage, async () => {
            const reset = await resetData(part);
            if (!reset) {
                messageAlert(t(title), t('resetFailed'), 'warning');
                return;
            }
            void syncNow();
            messageAlert(t(title), t('resetDone'), 'check');
        }, undefined, { icon: 'trash' });
    };

    return { seedSampleData, addExamplePlans, exportData, restoreData, clearData, resetPart };
};
