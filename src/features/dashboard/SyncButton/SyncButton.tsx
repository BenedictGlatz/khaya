/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { SYNC_SPIN_DURATION_MS } from '@core/constants';
import { getSyncSnapshot, syncNow } from '@core/sync';
import { messageAlert } from '@core/utils/confirmAlert';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import { SyncIcon } from '@features/dashboard/DashboardIcons';
import strings from './SyncButton.i18n';

/**
 * A button on Start that syncs with the account now, for when something changed
 * elsewhere (Claude, another device) and should show at once. Its arrows turn
 * while it syncs; if the sync cannot finish, a message says why. Absent in the
 * native app, which does not sync.
 * @returns The button, or nothing where there is no sync
 */
const SyncButton = (): ReactElement | null => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const { status } = useSyncSnapshot();
    const [busy, setBusy] = useState(false);

    // The arrows turn only for a tap: the sync's own runs every half minute would make them twitch.
    const turn = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (!busy) return undefined;
        turn.setValue(0);
        const spin = Animated.loop(Animated.timing(turn, {
            toValue: 1,
            duration: SYNC_SPIN_DURATION_MS,
            easing: Easing.linear,
            useNativeDriver: Platform.OS !== 'web',
        }));
        spin.start();
        return () => spin.stop();
    }, [busy, turn]);
    const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

    if (status === 'unsupported') return null;

    const handlePress = async (): Promise<void> => {
        if (busy) return;
        setBusy(true);
        // At least one full turn, so a quick sync still shows that the tap did something.
        const oneTurn = new Promise<void>(resolve => { setTimeout(resolve, SYNC_SPIN_DURATION_MS); });
        await Promise.all([syncNow(), oneTurn]);
        setBusy(false);

        // A sync that could not finish says why; a successful one shows itself in the data.
        const outcome = getSyncSnapshot().status;
        if (outcome === 'offline') messageAlert(t('offlineTitle'), t('offlineMessage'));
        if (outcome === 'signed-out') messageAlert(t('signedOutTitle'), t('signedOutMessage'));
        if (outcome === 'failed' || outcome === 'not-configured') messageAlert(t('failedTitle'), t('failedMessage'));
    };

    return (
        <TouchableOpacity
            style={styles.button}
            onPress={() => { void handlePress(); }}
            accessibilityRole="button"
            accessibilityLabel={t('syncNow')}
            accessibilityState={{ busy }}
            testID="dashboard-sync"
        >
            <Animated.View style={{ transform: [{ rotate }] }}>
                <SyncIcon color={colors.textSecondary} />
            </Animated.View>
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // The same round button as the settings gear next to it.
    button: {
        ...smallSurface(colors),
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default SyncButton;
