/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { replaceDeviceDataWithAccount, syncNow } from '@core/sync';
import type { SyncSnapshot } from '@core/sync';
import { confirmAlert } from '@core/utils/confirmAlert';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Button from '@shared/Button';
import { CloudIcon, OfflineIcon, SyncIcon, WarningIcon } from '@shared/icons';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './CloudSyncSection.i18n';
import SettingHint from '@shared/SettingHint';

// Diameter of the round status badge and the icon inside it, as in the design.
const BADGE_SIZE = 56;
const BADGE_ICON_SIZE = 26;

type StatusTone = 'good' | 'warning';

/** How the card shows one sync status: a headline, the sentence below it and the badge's look. */
interface StatusLook {
    headline: string;
    detail: string | null;
    tone: StatusTone;
    icon: 'cloud' | 'offline' | 'warning';
}

/**
 * Settings → Cloud & Apple Health → Cloud sync, in the web app: a card with where the sync stands
 * (everything saved, offline, a sign-in that ran out, …), how many changes still wait
 * (ADR 0013, point 6), the account, and a button to sync now.
 * @returns The section
 */
const CloudSyncSection = (): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const snapshot = useSyncSnapshot();
    const showPending = snapshot.pendingChanges > 0 && snapshot.status !== 'needs-decision';

    // The headline, the sentence below it and the badge for where the sync stands.
    const lookOf = ({ status, lastSyncAt }: SyncSnapshot): StatusLook => {
        switch (status) {
            case 'idle':
            case 'syncing':
                return { headline: t('syncing'), detail: null, tone: 'good', icon: 'cloud' };
            case 'synced':
                return {
                    headline: t('synced'),
                    detail: lastSyncAt === null
                        ? t('syncedNever')
                        : t('lastSynced', { time: new Date(lastSyncAt).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' }) }),
                    tone: 'good',
                    icon: 'cloud',
                };
            case 'offline':
                return { headline: t('offline'), detail: t('offlineDetail'), tone: 'warning', icon: 'offline' };
            case 'signed-out':
                return { headline: t('signedOut'), detail: t('signedOutDetail'), tone: 'warning', icon: 'warning' };
            case 'not-configured':
                return { headline: t('notConfigured'), detail: null, tone: 'warning', icon: 'warning' };
            case 'needs-decision':
                return { headline: t('needsDecision'), detail: t('needsDecisionDetail'), tone: 'warning', icon: 'cloud' };
            case 'failed':
            case 'unsupported':
                return { headline: t('failed'), detail: t('failedDetail'), tone: 'warning', icon: 'warning' };
        }
    };

    const look = lookOf(snapshot);
    const toneColor = look.tone === 'good' ? colors.primaryText : colors.warningText;
    const washColor = look.tone === 'good' ? colors.primarySoft : colors.warningSoft;
    const iconProps = { color: toneColor, size: BADGE_ICON_SIZE };

    const handleDecide = (): void => {
        confirmAlert(t('needsDecision'), t('needsDecisionDetail'), () => { void replaceDeviceDataWithAccount(); }, t('decide'), { danger: false, icon: 'cloud' });
    };

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <View style={styles.statusRow}>
                    <View style={[styles.badge, { backgroundColor: washColor }]}>
                        {look.icon === 'cloud' ? <CloudIcon {...iconProps} /> : null}
                        {look.icon === 'offline' ? <OfflineIcon {...iconProps} /> : null}
                        {look.icon === 'warning' ? <WarningIcon {...iconProps} /> : null}
                    </View>
                    <View style={styles.statusText}>
                        <Text style={styles.headline} testID="cloud-sync-status">{look.headline}</Text>
                        {look.detail ? <Text style={styles.detail}>{look.detail}</Text> : null}
                        {showPending ? (
                            <Text style={styles.pending} testID="cloud-sync-pending">{t('pending', { count: snapshot.pendingChanges })}</Text>
                        ) : null}
                    </View>
                </View>

                <SettingHint style={styles.description}>{t('description')}</SettingHint>
                {snapshot.user ? <Text style={styles.account}>{t('account', { user: snapshot.user })}</Text> : null}

                {snapshot.status === 'needs-decision' ? (
                    <Button title={t('decide')} onPress={handleDecide} icon={<CloudIcon color={colors.onPrimary} size={20} />} testID="cloud-sync-decide" />
                ) : (
                    <Button
                        title={t('syncNow')}
                        variant="secondary"
                        onPress={() => { void syncNow(); }}
                        disabled={snapshot.status === 'syncing'}
                        icon={<SyncIcon color={colors.text} size={20} />}
                        testID="cloud-sync-now"
                    />
                )}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    badge: {
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        borderRadius: BADGE_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusText: {
        flex: 1,
        gap: 2,
    },
    headline: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    detail: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    pending: {
        ...TEXT.label,
        color: colors.primaryText,
    },
    description: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    account: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default CloudSyncSection;
