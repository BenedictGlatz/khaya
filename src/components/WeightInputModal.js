import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    TouchableWithoutFeedback,
    Platform,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useTranslation } from 'react-i18next';

/**
 * Modal for entering a weight measurement with today or custom date selection.
 * @param {object} props - Component props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSave - Callback with date and weight when saved
 * @returns {React.ReactElement} Rendered weight input modal
 */
const WeightInputModal = ({ visible, onClose, onSave }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const [weight, setWeight] = useState('');
    const [dateMode, setDateMode] = useState('today'); // 'today' or 'custom'
    const [customDate, setCustomDate] = useState('');

    const handleSave = () => {
        const weightValue = parseFloat(weight);
        if (isNaN(weightValue) || weightValue <= 0) {
            return; // Invalid weight
        }

        let date;
        if (dateMode === 'today') {
            date = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
        } else {
            // Parse DD.MM.YYYY format
            const parts = customDate.split('.');
            if (parts.length === 3) {
                const [day, month, year] = parts;
                date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            } else {
                return; // Invalid date format
            }
        }

        onSave(date, weightValue);
        setWeight('');
        setCustomDate('');
        setDateMode('today');
        onClose();
    };

    const handleClose = () => {
        setWeight('');
        setCustomDate('');
        setDateMode('today');
        onClose();
    };

    const formatTodayDate = () => {
        const today = new Date();
        return today.toLocaleDateString('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
        >
            <TouchableWithoutFeedback onPress={handleClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={[styles.modal, { backgroundColor: colors.surface }]}>
                            <Text style={[styles.title, { color: colors.text }]}>
                                {t('components.weightInput.title')}
                            </Text>

                            {/* Date Selection */}
                            <Text style={[styles.label, { color: colors.textSecondary }]}>
                                {t('components.weightInput.date')}
                            </Text>
                            <View style={styles.dateButtons}>
                                <TouchableOpacity
                                    style={[
                                        styles.dateButton,
                                        { backgroundColor: colors.surfaceLight },
                                        dateMode === 'today' && { backgroundColor: colors.primary },
                                    ]}
                                    onPress={() => setDateMode('today')}
                                >
                                    <Text
                                        style={[
                                            styles.dateButtonText,
                                            { color: colors.textSecondary },
                                            dateMode === 'today' && { color: colors.background },
                                        ]}
                                    >
                                        {t('components.weightInput.today', { date: formatTodayDate() })}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.dateButton,
                                        { backgroundColor: colors.surfaceLight },
                                        dateMode === 'custom' && { backgroundColor: colors.primary },
                                    ]}
                                    onPress={() => setDateMode('custom')}
                                >
                                    <Text
                                        style={[
                                            styles.dateButtonText,
                                            { color: colors.textSecondary },
                                            dateMode === 'custom' && { color: colors.background },
                                        ]}
                                    >
                                        {t('components.weightInput.otherDate')}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Custom Date Input */}
                            {dateMode === 'custom' && (
                                <View style={styles.inputContainer}>
                                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                                        {t('components.weightInput.dateFormat')}
                                    </Text>
                                    <TextInput
                                        style={[
                                            styles.input,
                                            {
                                                backgroundColor: colors.surfaceLight,
                                                color: colors.text,
                                                borderColor: colors.surfaceLight,
                                            },
                                        ]}
                                        value={customDate}
                                        onChangeText={setCustomDate}
                                        placeholder="01.01.2024"
                                        placeholderTextColor={colors.textSecondary}
                                        keyboardType="default"
                                    />
                                </View>
                            )}

                            {/* Weight Input */}
                            <View style={styles.inputContainer}>
                                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                                    {t('components.weightInput.weight')}
                                </Text>
                                <TextInput
                                    style={[
                                        styles.input,
                                        {
                                            backgroundColor: colors.surfaceLight,
                                            color: colors.text,
                                            borderColor: colors.surfaceLight,
                                        },
                                    ]}
                                    value={weight}
                                    onChangeText={setWeight}
                                    placeholder="75.0"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="decimal-pad"
                                    autoFocus
                                />
                            </View>

                            {/* Buttons */}
                            <View style={styles.buttons}>
                                <TouchableOpacity
                                    style={[styles.button, styles.cancelButton, { borderColor: colors.surfaceLight }]}
                                    onPress={handleClose}
                                >
                                    <Text style={[styles.buttonText, { color: colors.textSecondary }]}>
                                        {t('components.weightInput.cancel')}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.button, styles.saveButton, { backgroundColor: colors.primary }]}
                                    onPress={handleSave}
                                >
                                    <Text style={[styles.buttonText, { color: colors.background }]}>
                                        {t('components.weightInput.save')}
                                    </Text>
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
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 24,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    dateButtons: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    dateButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    dateButtonText: {
        fontSize: 13,
        fontWeight: '500',
    },
    inputContainer: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    input: {
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        borderWidth: 1,
    },
    buttons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        borderWidth: 1,
    },
    saveButton: {},
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
});

export default WeightInputModal;
