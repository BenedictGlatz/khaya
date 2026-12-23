/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { TEXT } from '@theme/typography';

/** Props of {@link ConfirmModal}. */
export interface ConfirmModalProps {
    /** Whether the modal is visible. */
    visible: boolean;
    title: string;
    message: string;
    /** Called by the cancel button, a tap outside the dialog and the Android back button. */
    onCancel: () => void;
    onConfirm: () => void;
    /** Label of the confirm button; defaults to "Confirm". */
    confirmText?: string;
    /** Label of the cancel button; defaults to "Cancel". */
    cancelText?: string;
    /** An icon above the title. */
    icon?: ReactNode;
    /** Shown between the message and the buttons, as the calories before and after a phase switch. */
    children?: ReactNode;
    /** Something is lost for good: the icon's wash and the confirm button in the error colour. */
    danger?: boolean;
    /** Handle of the confirm button; defaults to `confirm-modal-confirm`. */
    confirmTestID?: string;
}

/**
 * A question to confirm, on the shared {@link Dialog}: title, message, and a
 * cancel and a confirm button. It has no texts of its own, only the shared
 * `common` words for its default labels.
 * @param props - Component props, see {@link ConfirmModalProps}
 * @returns Rendered confirm modal
 */
const ConfirmModal = ({
    visible,
    title,
    message,
    onCancel,
    onConfirm,
    confirmText,
    cancelText,
    icon,
    danger = false,
    confirmTestID = 'confirm-modal-confirm',
    children,
}: ConfirmModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);

    return (
        <Dialog visible={visible} onClose={onCancel} title={title} icon={icon} iconTone={danger ? 'danger' : 'accent'}>
            <Text style={styles.message}>{message}</Text>
            {children}
            <View style={styles.buttonsRow}>
                <Button variant="secondary" style={styles.button} title={cancelText || t('common:cancel')} onPress={onCancel} />
                <Button
                    variant={danger ? 'danger' : 'primary'}
                    style={styles.button}
                    title={confirmText || t('common:confirm')}
                    onPress={onConfirm}
                    haptic
                    testID={confirmTestID}
                />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    message: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        color: colors.textSecondary,
        marginBottom: 22,
    },
    buttonsRow: {
        flexDirection: 'row',
        gap: 10,
    },
    // The two answers share the width evenly.
    button: {
        flex: 1,
        paddingHorizontal: 12,
    },
});

export default ConfirmModal;
