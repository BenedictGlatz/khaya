/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { OneOffMeal } from '@core/storage/types';
import InputField from '@shared/InputField';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { TEXT } from '@theme/typography';
import { EMPTY_ONE_OFF_FORM, oneOffFromForm } from './oneOffForm';
import type { OneOffForm } from './oneOffForm';
import strings from './OneOffMealModal.i18n';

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
        // Typed values would be lost by a stray tap beside it, so only the buttons close it.
        <Dialog visible={visible} onClose={onClose} title={t('title', { slot: slotLabel })} dismissOnBackdrop={false} avoidKeyboard style={styles.dialog}>
            <ScrollView keyboardShouldPersistTaps="handled">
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
                <Button compact variant="secondary" title={t('common:cancel')} onPress={onClose} style={styles.button} />
                <Button
                    compact
                    title={t('common:save')}
                    onPress={() => { if (meal) onSave(meal); }}
                    disabled={!meal}
                    testID="one-off-save"
                    style={styles.button}
                />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dialog: {
        maxHeight: '90%',
    },
    hint: {
        ...TEXT.label,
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
        gap: 10,
        marginTop: 8,
    },
    button: {
        flex: 1,
    },
});

export default OneOffMealModal;
