/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { OneOffMeal } from '@core/storage/types';
import InputField from '@shared/InputField';
import { EMPTY_ONE_OFF_FORM, oneOffFromForm } from './oneOffForm';
import type { OneOffForm } from './oneOffForm';
import strings from './OneOffMealModal.i18n';

// Opacity of the save button while the form is not complete.
const DISABLED_OPACITY = 0.4;

/** Props of {@link OneOffMealModal}. */
export interface OneOffMealModalProps {
    visible: boolean;
    /** The slot's name, shown in the title. */
    slotLabel: string;
    onClose: () => void;
    onSave: (meal: OneOffMeal) => void;
}

/**
 * A dialog to plan a meal that is not a dish (ADR 0019): its name and the
 * nutrition of one portion, e.g. estimated from a photo of a meal out.
 * @param props - Component props, see {@link OneOffMealModalProps}
 * @returns The dialog
 */
const OneOffMealModal = ({ visible, slotLabel, onClose, onSave }: OneOffMealModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [form, setForm] = useState<OneOffForm>(EMPTY_ONE_OFF_FORM);

    // Each time the dialog opens, the form starts empty.
    // Adjusted while rendering rather than in an effect (see AddIngredientModal).
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setForm(EMPTY_ONE_OFF_FORM);
    }

    const meal = oneOffFromForm(form);
    const field = (key: keyof OneOffForm) => (text: string) => setForm(current => ({ ...current, [key]: text }));

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={styles.dialog}>
                    <ScrollView keyboardShouldPersistTaps="handled">
                        <Text style={styles.title}>{t('title', { slot: slotLabel })}</Text>
                        <Text style={styles.hint}>{t('hint')}</Text>

                        <InputField label={t('name')} value={form.name} onChangeText={field('name')} placeholder={t('namePlaceholder')} testID="one-off-name" />
                        <InputField label={t('calories')} value={form.calories} onChangeText={field('calories')} keyboardType="decimal-pad" suffix="kcal" testID="one-off-calories" />
                        <View style={styles.macroRow}>
                            <InputField label={t('protein')} value={form.protein} onChangeText={field('protein')} keyboardType="decimal-pad" suffix="g" style={styles.macro} />
                            <InputField label={t('carbs')} value={form.carbs} onChangeText={field('carbs')} keyboardType="decimal-pad" suffix="g" style={styles.macro} />
                            <InputField label={t('fat')} value={form.fat} onChangeText={field('fat')} keyboardType="decimal-pad" suffix="g" style={styles.macro} />
                        </View>
                    </ScrollView>

                    <View style={styles.buttons}>
                        <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose} accessibilityRole="button">
                            <Text style={styles.cancelText}>{t('common:cancel')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.button, styles.saveButton, meal ? null : styles.disabled]}
                            onPress={() => { if (meal) onSave(meal); }}
                            disabled={!meal}
                            accessibilityRole="button"
                            accessibilityState={{ disabled: !meal }}
                            testID="one-off-save"
                        >
                            <Text style={styles.saveText}>{t('common:save')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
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
        maxHeight: '90%',
        borderRadius: 20,
        padding: 24,
        backgroundColor: colors.surface,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 6,
        color: colors.text,
    },
    hint: {
        fontSize: 13,
        marginBottom: 16,
        color: colors.textSecondary,
    },
    macroRow: {
        flexDirection: 'row',
        gap: 8,
    },
    macro: {
        flex: 1,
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
        borderColor: colors.surfaceLight,
    },
    saveButton: {
        backgroundColor: colors.primary,
    },
    disabled: {
        opacity: DISABLED_OPACITY,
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

export default OneOffMealModal;
