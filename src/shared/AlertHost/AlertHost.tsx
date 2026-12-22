/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertIcon, AlertRequest } from '@core/utils/confirmAlert';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { CheckIcon, CloudIcon, OfflineIcon, SwitchIcon, TrashIcon, WarningIcon } from '@shared/icons';
import Button from '@shared/Button';
import ConfirmModal from '@shared/ConfirmModal';
import Dialog from '@shared/Dialog';
import type { DialogIconTone } from '@shared/Dialog/Dialog';

const ICON_SIZE = 24;

/** A request waiting in line, with a number that tells two equal ones apart. */
interface QueuedRequest {
    id: number;
    request: AlertRequest;
}

/**
 * Draws the icon a request names, in the colour of its tone.
 * @param icon - The icon's name
 * @param color - Its colour
 * @returns The icon
 */
const renderIcon = (icon: AlertIcon, color: string): ReactElement => {
    switch (icon) {
        case 'check': return <CheckIcon color={color} size={ICON_SIZE} strokeWidth={2.6} />;
        case 'trash': return <TrashIcon color={color} size={ICON_SIZE} />;
        case 'warning': return <WarningIcon color={color} size={ICON_SIZE} />;
        case 'offline': return <OfflineIcon color={color} size={ICON_SIZE} />;
        case 'cloud': return <CloudIcon color={color} size={ICON_SIZE} />;
        case 'phase': return <SwitchIcon color={color} size={ICON_SIZE} />;
    }
};

/**
 * Where `confirmAlert` and `messageAlert` show (#243): mounted once at the root,
 * it shows every question and message of the app in the app's own dialog, one
 * after another, instead of the browser's grey box or the system alert. A
 * question has Cancel and its confirm button; a message an OK button.
 * @returns The dialog of the first request waiting, or nothing
 */
const AlertHost = (): ReactElement | null => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);
    const [queue, setQueue] = useState<QueuedRequest[]>([]);

    // While mounted, the app's questions and messages come here.
    useEffect(() => {
        // iOS presents one modal at a time from the root, so a dialog asked for over
        // an open sheet would not show there; the native iOS app keeps the system alert.
        if (Platform.OS === 'ios') return undefined;
        let nextId = 0;
        setAlertPresenter(request => {
            nextId += 1;
            const queued = { id: nextId, request };
            setQueue(current => [...current, queued]);
        });
        return () => setAlertPresenter(null);
    }, []);

    const current = queue[0];
    if (!current) return null;
    const { request } = current;
    const dismiss = (): void => setQueue(waiting => waiting.slice(1));

    // Amber for a message that something went wrong, red for a loss, else the accent.
    let tone: DialogIconTone = 'accent';
    if (request.danger) tone = 'danger';
    else if (request.icon === 'warning' || request.icon === 'offline') tone = 'warning';
    let iconColor = colors.primaryText;
    if (tone === 'danger') iconColor = colors.errorText;
    if (tone === 'warning') iconColor = colors.warningText;
    const icon = request.icon ? renderIcon(request.icon, iconColor) : undefined;

    if (request.onConfirm) {
        const { onConfirm } = request;
        return (
            <ConfirmModal
                key={current.id}
                visible
                title={request.title}
                message={request.message}
                icon={icon}
                danger={request.danger}
                confirmText={request.confirmLabel}
                onCancel={dismiss}
                onConfirm={() => {
                    dismiss();
                    onConfirm();
                }}
                confirmTestID="alert-confirm"
            />
        );
    }

    return (
        <Dialog key={current.id} visible onClose={dismiss} title={request.title} icon={icon} iconTone={tone} testID="alert-dialog">
            <Text style={styles.message}>{request.message}</Text>
            <Button title={t('common:ok')} onPress={dismiss} testID="alert-ok" />
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    message: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 22,
        color: colors.textSecondary,
    },
});

export default AlertHost;
