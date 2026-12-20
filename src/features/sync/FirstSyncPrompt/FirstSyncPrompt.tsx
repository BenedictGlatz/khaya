/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { exportBackup } from '@core/backup';
import { createLogger } from '@core/logger';
import { replaceDeviceDataWithAccount } from '@core/sync';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import strings from './FirstSyncPrompt.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { CloudIcon, DownloadIcon } from '@shared/icons';
import { TEXT } from '@theme/typography';

// The cloud on the dialog, and the arrow on the backup button.
const DIALOG_ICON_SIZE = 24;
const BUTTON_ICON_SIZE = 20;

const logger = createLogger('FirstSyncPrompt');

type BackupState = 'none' | 'saved' | 'failed';

/**
 * The question on the first sync of a device that has data of its own while
 * the account has data too (ADR 0013, point 7): the account's data replaces
 * the device's, after offering a backup. "Later" closes it; Settings → Cloud
 * sync asks again. Shows itself while the sync waits for this decision.
 * @returns The dialog, or nothing
 */
const FirstSyncPrompt = (): ReactElement | null => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const { status, user } = useSyncSnapshot();
    const [dismissed, setDismissed] = useState(false);
    const [backup, setBackup] = useState<BackupState>('none');
    const [busy, setBusy] = useState(false);

    if (status !== 'needs-decision' || dismissed) return null;

    const handleBackup = async (): Promise<void> => {
        try {
            await exportBackup(t('backup'));
            setBackup('saved');
        } catch (error) {
            logger.error('Backup before the first sync failed:', error);
            setBackup('failed');
        }
    };

    const handleReplace = async (): Promise<void> => {
        setBusy(true);
        await replaceDeviceDataWithAccount();
        setBusy(false);
    };

    return (
        // Answered with a button only: a tap beside it must not count as a decision.
        <Dialog
            visible
            onClose={() => setDismissed(true)}
            title={t('title')}
            dismissOnBackdrop={false}
            icon={<CloudIcon color={colors.primaryText} size={DIALOG_ICON_SIZE} />}
        >
            <View style={styles.content} testID="first-sync-prompt">
                <Text style={styles.message}>{t('message', { user: user ?? '' })}</Text>
                <Button
                    testID="first-sync-replace"
                    title={t('replace')}
                    onPress={() => { void handleReplace(); }}
                    disabled={busy}
                />
                <Button
                    variant="secondary"
                    testID="first-sync-backup"
                    icon={backup === 'none' ? <DownloadIcon color={colors.text} size={BUTTON_ICON_SIZE} /> : undefined}
                    title={backup === 'saved' ? t('backupSaved') : backup === 'failed' ? t('backupFailed') : t('backup')}
                    onPress={() => { void handleBackup(); }}
                />
                <Button variant="ghost" testID="first-sync-later" title={t('later')} textStyle={styles.later} onPress={() => setDismissed(true)} />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        gap: 10,
    },
    message: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        color: colors.textSecondary,
        marginBottom: 8,
    },
    // Putting off the decision is a link in the accent, as in the design.
    later: {
        color: colors.primaryText,
    },
});

export default FirstSyncPrompt;
