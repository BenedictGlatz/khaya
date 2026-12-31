/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { OneOffMeal } from '@core/storage/types';
import InputField from '@shared/InputField';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import Button from '@shared/Button';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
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
        <BottomSheet visible={visible} onClose={onClose} dismissOnBackdrop={false} avoidKeyboard testID="one-off-sheet">
            <SheetHeader title={t('title')} subtitle={t('forSlot', { slot: slotLabel })} onClose={onClose} />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
                <Text style={styles.hint}>{t('hint')}</Text>

                <InputField label={t('name')} value={form.name} onChangeText={field('name')} placeholder={t('namePlaceholder')} testID="one-off-name" />
                {/* The values two by two, each with its unit. */}
                <View style={styles.pair}>
                    <InputField label={t('calories')} value={form.calories} onChangeText={field('calories')} keyboardType="decimal-pad" suffix="kcal" testID="one-off-calories" style={styles.half} />
                    <InputField label={t('protein')} value={form.protein} onChangeText={field('protein')} keyboardType="decimal-pad" suffix="g" style={styles.half} />
                </View>
                <View style={styles.pair}>
                    <InputField label={t('carbs')} value={form.carbs} onChangeText={field('carbs')} keyboardType="decimal-pad" suffix="g" style={styles.half} />
                    <InputField label={t('fat')} value={form.fat} onChangeText={field('fat')} keyboardType="decimal-pad" suffix="g" style={styles.half} />
                </View>
                <View style={styles.pair}>
                    <InputField label={t('common:ofWhichSugar')} value={form.sugar} onChangeText={field('sugar')} placeholder={t('common:unknown')} keyboardType="decimal-pad" suffix="g" testID="one-off-sugar" style={styles.half} />
                    <InputField label={t('common:fibre')} value={form.fibre} onChangeText={field('fibre')} placeholder={t('common:unknown')} keyboardType="decimal-pad" suffix="g" testID="one-off-fibre" style={styles.half} />
                </View>
            </ScrollView>

            <View style={styles.buttons}>
                <Button variant="secondary" title={t('common:cancel')} onPress={onClose} style={styles.button} />
                <Button
                    title={t('add')}
                    onPress={() => { if (meal) onSave(meal); }}
                    disabled={!meal}
                    testID="one-off-save"
                    style={styles.button}
                />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    body: {
        paddingHorizontal: PAGE_PADDING,
    },
    hint: {
        ...TEXT.label,
        marginBottom: 16,
        color: colors.textSecondary,
    },
    pair: {
        flexDirection: 'row',
        gap: 12,
    },
    half: {
        flex: 1,
    },
    buttons: {
        flexDirection: 'row',
        gap: 10,
        paddingHorizontal: PAGE_PADDING,
        marginTop: 8,
    },
    button: {
        flex: 1,
        paddingHorizontal: 12,
    },
});

export default OneOffMealModal;
