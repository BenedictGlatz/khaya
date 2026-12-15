import React from 'react';
import type { ReactElement } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';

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
}

/**
 * Themed confirmation modal with customizable title, message, and action buttons.
 * It has no texts of its own, only the shared `common` words for its default labels.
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
}: ConfirmModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onCancel}
        >
            <TouchableWithoutFeedback onPress={onCancel}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                        <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
                            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                            <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>

                            <View style={styles.buttonsRow}>
                                <TouchableOpacity
                                    style={[styles.button, { backgroundColor: colors.background }]}
                                    onPress={onCancel}
                                >
                                    <Text style={[styles.buttonText, { color: colors.text }]}>{cancelText || t('common:cancel')}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.button, { backgroundColor: colors.primary }]}
                                    onPress={onConfirm}
                                    testID="confirm-modal-confirm"
                                >
                                    <Text style={[styles.buttonText, styles.confirmButtonText]}>{confirmText || t('common:confirm')}</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 16,
        padding: 24,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 12,
    },
    message: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 24,
    },
    buttonsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
    },
    button: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        minWidth: 80,
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    confirmButtonText: {
        color: '#0F0F0F',
    },
});

export default ConfirmModal;
