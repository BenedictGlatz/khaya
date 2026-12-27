/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { syncAttention } from '@core/sync';
import { SettingsIcon } from '@features/dashboard/DashboardIcons';
import IconButton from '@shared/IconButton';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import strings from './SettingsButton.i18n';

/** Props of {@link SettingsButton}. */
export interface SettingsButtonProps {
    onPress: () => void;
}

/**
 * The gear on Start. It has a dot only when the cloud sync needs attention (#154): red when only
 * the user can fix it, amber when changes wait because the last attempt failed.
 * @param props - Component props, see {@link SettingsButtonProps}
 * @returns The button
 */
const SettingsButton = ({ onPress }: SettingsButtonProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const attention = syncAttention(useSyncSnapshot());
    const label = { none: t('openSettings'), waiting: t('syncWaiting'), action: t('syncAction') }[attention];
    return (
        <IconButton onPress={onPress} accessibilityLabel={label} testID="dashboard-settings">
            <SettingsIcon color={colors.textSecondary} />
            {attention === 'none' ? null : (
                <View testID={`dashboard-sync-dot-${attention}`} style={[styles.dot, { backgroundColor: attention === 'action' ? colors.error : colors.warning }]} />
            )}
        </IconButton>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Top right on the button, ringed in its colour so it stands apart.
    dot: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 10,
        height: 10,
        borderRadius: 5,
        borderWidth: 2,
        borderColor: colors.surfaceLight,
    },
});

export default SettingsButton;
