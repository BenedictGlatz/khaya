import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useTranslation } from 'react-i18next';

/**
 * Themed confirmation modal with customizable title, message, and action buttons.
 * @param {object} props - Component props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {string} props.title - Dialog title
 * @param {string} props.message - Dialog message body
 * @param {Function} props.onCancel - Cancel button callback
 * @param {Function} props.onConfirm - Confirm button callback
 * @param {string} [props.confirmText] - Custom confirm button label
 * @param {string} [props.cancelText] - Custom cancel button label
 * @returns {React.ReactElement} Rendered confirm modal
 */
const ConfirmModal = ({ visible, title, message, onCancel, onConfirm, confirmText, cancelText }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();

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
                                    <Text style={[styles.buttonText, { color: colors.text }]}>{cancelText || t('common.cancel')}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.button, styles.confirmButton, { backgroundColor: colors.primary }]}
                                    onPress={onConfirm}
                                >
                                    <Text style={[styles.buttonText, styles.confirmButtonText]}>{confirmText || t('common.confirm')}</Text>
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
    confirmButton: {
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
