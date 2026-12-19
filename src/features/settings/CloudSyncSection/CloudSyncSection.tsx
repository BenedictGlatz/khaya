/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { replaceDeviceDataWithAccount, syncNow } from '@core/sync';
import type { SyncSnapshot } from '@core/sync';
import { confirmAlert } from '@core/utils/confirmAlert';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './CloudSyncSection.i18n';

/**
 * Settings → Cloud & Apple Health → Cloud sync, in the web app: whether everything is saved in the
 * account, how many changes still wait (ADR 0013, point 6), a sign-in that ran
 * out, and a button to sync now.
 * @returns The section
 */
const CloudSyncSection = (): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors);
    const styles = createStyles(colors);
    const snapshot = useSyncSnapshot();
    const showPending = snapshot.pendingChanges > 0 && snapshot.status !== 'needs-decision';

    // The sentence for where the sync stands.
    const statusText = ({ status, lastSyncAt }: SyncSnapshot): string => {
        switch (status) {
            case 'idle':
            case 'syncing':
                return t('syncing');
            case 'synced':
                return lastSyncAt === null
                    ? t('syncedNever')
                    : t('synced', { time: new Date(lastSyncAt).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' }) });
            case 'offline':
                return t('offline');
            case 'signed-out':
                return t('signedOut');
            case 'not-configured':
                return t('notConfigured');
            case 'needs-decision':
                return t('needsDecision');
            case 'failed':
            case 'unsupported':
                return t('failed');
        }
    };

    const handleDecide = (): void => {
        confirmAlert(t('needsDecision'), t('decide'), () => { void replaceDeviceDataWithAccount(); }, t('decide'));
    };

    return (
        <View style={shared.section}>
            <Text style={shared.sectionTitle}>{t('title')}</Text>
            <Text style={[shared.settingDescription, styles.paragraph]}>{t('description')}</Text>

            <View style={styles.card}>
                <Text style={styles.status} testID="cloud-sync-status">{statusText(snapshot)}</Text>
                {showPending ? (
                    <Text style={styles.pending} testID="cloud-sync-pending">{t('pending', { count: snapshot.pendingChanges })}</Text>
                ) : null}
                {snapshot.user ? <Text style={shared.settingDescription}>{t('account', { user: snapshot.user })}</Text> : null}
            </View>

            {snapshot.status === 'needs-decision' ? (
                <TouchableOpacity testID="cloud-sync-decide" style={shared.settingButton} onPress={handleDecide}>
                    <Text style={shared.settingButtonText}>{t('decide')}</Text>
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    testID="cloud-sync-now"
                    style={shared.settingButton}
                    onPress={() => { void syncNow(); }}
                    disabled={snapshot.status === 'syncing'}
                >
                    <Text style={shared.settingButtonText}>{t('syncNow')}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    paragraph: {
        paddingHorizontal: 16,
        marginBottom: 12,
        lineHeight: 18,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
        gap: 6,
    },
    status: {
        fontSize: 15,
        color: colors.text,
    },
    pending: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primaryText,
    },
});

export default CloudSyncSection;
