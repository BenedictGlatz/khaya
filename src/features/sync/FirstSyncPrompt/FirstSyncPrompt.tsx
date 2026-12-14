/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { exportBackup } from '@core/backup';
import { createLogger } from '@core/logger';
import { replaceDeviceDataWithAccount } from '@core/sync';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import strings from './FirstSyncPrompt.i18n';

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
        <Modal visible transparent animationType="fade" onRequestClose={() => setDismissed(true)}>
            <View style={styles.overlay}>
                <View style={styles.dialog} testID="first-sync-prompt">
                    <Text style={styles.title}>{t('title')}</Text>
                    <Text style={styles.message}>{t('message', { user: user ?? '' })}</Text>

                    <TouchableOpacity
                        testID="first-sync-backup"
                        style={[styles.button, styles.secondaryButton]}
                        onPress={() => { void handleBackup(); }}
                    >
                        <Text style={styles.secondaryText}>
                            {backup === 'saved' ? t('backupSaved') : backup === 'failed' ? t('backupFailed') : t('backup')}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        testID="first-sync-replace"
                        style={[styles.button, styles.primaryButton]}
                        onPress={() => { void handleReplace(); }}
                        disabled={busy}
                    >
                        <Text style={styles.primaryText}>{t('replace')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity testID="first-sync-later" style={styles.button} onPress={() => setDismissed(true)}>
                        <Text style={styles.laterText}>{t('later')}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    dialog: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 16,
        padding: 24,
        backgroundColor: colors.surface,
        gap: 10,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
    },
    message: {
        fontSize: 15,
        lineHeight: 22,
        color: colors.textSecondary,
        marginBottom: 8,
    },
    button: {
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
    },
    secondaryButton: {
        backgroundColor: colors.background,
    },
    primaryButton: {
        backgroundColor: colors.primary,
    },
    secondaryText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    primaryText: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.onPrimary,
    },
    laterText: {
        fontSize: 15,
        color: colors.textSecondary,
    },
});

export default FirstSyncPrompt;
