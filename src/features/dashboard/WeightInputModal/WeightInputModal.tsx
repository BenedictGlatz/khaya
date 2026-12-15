/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, toLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { parseDisplayDate, parseWeight } from '@features/dashboard/weightEntry';
import strings from './WeightInputModal.i18n';

/** Whether the weigh-in is for today or a date the user types. */
type DateMode = 'today' | 'custom';

/** Props of {@link WeightInputModal}. */
export interface WeightInputModalProps {
    visible: boolean;
    /** The weight already saved for today; the field starts with it so it can be checked or corrected. */
    todayWeight?: number | null;
    onClose: () => void;
    /** Called with the date and the weight in kg once both are valid. */
    onSave: (date: ISODate, weight: number) => void;
}

/**
 * A dialog to log a weight, for today or another past date. When today already
 * has a weight, the field starts with it. An invalid weight or date is named
 * under the fields instead of being ignored.
 * @param props - Component props, see {@link WeightInputModalProps}
 * @returns The rendered dialog
 */
const WeightInputModal = ({ visible, todayWeight = null, onClose, onSave }: WeightInputModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [weightText, setWeightText] = useState('');
    const [dateMode, setDateMode] = useState<DateMode>('today');
    const [dateText, setDateText] = useState('');
    const [problem, setProblem] = useState<'invalidWeight' | 'invalidDate' | null>(null);

    // Each time the dialog opens, the field starts with today's saved weight, if there is one.
    // Adjusted while rendering rather than in an effect (see AddIngredientModal).
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible && todayWeight !== null) {
            setWeightText(String(todayWeight));
        }
    }

    const reset = (): void => {
        setWeightText('');
        setDateText('');
        setDateMode('today');
        setProblem(null);
    };

    const handleClose = (): void => {
        reset();
        onClose();
    };

    const handleSave = (): void => {
        const today = new Date();
        const weight = parseWeight(weightText);
        if (weight === null) {
            setProblem('invalidWeight');
            return;
        }
        const date = dateMode === 'today' ? toLocalISODate(today) : parseDisplayDate(dateText, today);
        if (date === null) {
            setProblem('invalidDate');
            return;
        }
        onSave(date, weight);
        handleClose();
    };

    const dateModes: { mode: DateMode; label: string }[] = [
        { mode: 'today', label: t('today', { date: formatDayMonthYear(new Date()) }) },
        { mode: 'custom', label: t('otherDate') },
    ];

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
            <TouchableWithoutFeedback onPress={handleClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.dialog}>
                            <Text style={styles.title}>{t('title')}</Text>

                            <Text style={styles.label}>{t('date')}</Text>
                            <View style={styles.row}>
                                {dateModes.map(({ mode, label }) => {
                                    const isSelected = dateMode === mode;
                                    return (
                                        <TouchableOpacity
                                            key={mode}
                                            style={[styles.dateButton, isSelected ? styles.dateButtonSelected : null]}
                                            onPress={() => setDateMode(mode)}
                                            accessibilityRole="button"
                                            accessibilityState={{ selected: isSelected }}
                                        >
                                            <Text style={[styles.dateButtonText, isSelected ? styles.dateButtonTextSelected : null]}>{label}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {dateMode === 'custom' ? (
                                <View style={styles.field}>
                                    <Text style={styles.label}>{t('dateFormat')}</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={dateText}
                                        onChangeText={setDateText}
                                        placeholder={formatDayMonthYear(new Date())}
                                        placeholderTextColor={colors.textSecondary}
                                        accessibilityLabel={t('dateFormat')}
                                    />
                                </View>
                            ) : null}

                            <View style={styles.field}>
                                <Text style={styles.label}>{t('weight')}</Text>
                                <TextInput
                                    style={styles.input}
                                    value={weightText}
                                    onChangeText={setWeightText}
                                    placeholder="75.0"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="decimal-pad"
                                    testID="weight-input"
                                    autoFocus
                                    accessibilityLabel={t('weight')}
                                />
                            </View>

                            {problem ? <Text style={styles.problem} accessibilityRole="alert">{t(problem)}</Text> : null}

                            <View style={[styles.row, styles.buttons]}>
                                <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={handleClose}>
                                    <Text style={styles.cancelText}>{t('common:cancel')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleSave} testID="weight-save">
                                    <Text style={styles.saveText}>{t('common:save')}</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: colors.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    dialog: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 24,
        backgroundColor: colors.surface,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 24,
        color: colors.text,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
        color: colors.textSecondary,
    },
    row: {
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
        backgroundColor: colors.surfaceLight,
    },
    dateButtonSelected: {
        backgroundColor: colors.primary,
    },
    dateButtonText: {
        fontSize: 13,
        fontWeight: '500',
        color: colors.textSecondary,
    },
    dateButtonTextSelected: {
        color: colors.onPrimary,
    },
    field: {
        marginBottom: 16,
    },
    input: {
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        borderWidth: 1,
        backgroundColor: colors.surfaceLight,
        borderColor: colors.surfaceLight,
        color: colors.text,
    },
    problem: {
        fontSize: 13,
        color: colors.error,
        marginBottom: 12,
    },
    buttons: {
        marginTop: 8,
        marginBottom: 0,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        borderWidth: 1,
        borderColor: colors.surfaceLight,
    },
    saveButton: {
        backgroundColor: colors.primary,
    },
    cancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    saveText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.onPrimary,
    },
});

export default WeightInputModal;
