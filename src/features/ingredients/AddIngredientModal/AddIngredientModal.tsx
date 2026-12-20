import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, View, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient, IngredientInput } from '@core/storage/types';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import StoreSectionField from '@features/ingredients/StoreSectionField';
import ScreenHeader from '@shared/ScreenHeader';
import BackButton from '@shared/BackButton';
import FormSection from '@shared/FormSection';
import useSheetInsets from '@shared/useSheetInsets';
import { EMPTY_INGREDIENT_FORM, pricePerKgText, toFormValues, validateIngredientForm } from '../ingredientForm';
import type { IngredientFormValues } from '../ingredientForm';
import { styles } from './AddIngredientModal.styles';
import strings from './AddIngredientModal.i18n';
import { messageAlert } from '@core/utils/confirmAlert';

/** Props of {@link AddIngredientModal}. */
export interface AddIngredientModalProps {
    visible: boolean;
    onClose: () => void;
    /** Called with the finished ingredient; the caller saves it and closes the modal. */
    onSave: (ingredient: IngredientInput) => void;
    /** The ingredient to edit; null to create a new one. */
    initialData: Ingredient | null;
    isEditing: boolean;
}

/**
 * Full-screen form that creates or edits an ingredient (#243), in three cards: name, package,
 * stock and store section; nutrition per 100 g; price, with the derived price per kilo.
 * @param props - Component props, see {@link AddIngredientModalProps}
 * @returns The modal
 */
const AddIngredientModal = ({ visible, onClose, onSave, initialData, isEditing }: AddIngredientModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    // The macro fields name their macro in its colour, as everywhere else in the app.
    const macroLabel = { protein: { color: colors.protein }, carbs: { color: colors.carbs }, fat: { color: colors.fat } };
    const initialForm = (): IngredientFormValues => (initialData ? toFormValues(initialData) : EMPTY_INGREDIENT_FORM);
    const [form, setForm] = useState<IngredientFormValues>(initialForm);

    // Each time the modal opens or switches to another ingredient, fill the form
    // from it, or empty it. Done while rendering, as React recommends for state
    // that follows props, rather than in an effect that would render twice.
    const [filledFor, setFilledFor] = useState({ initialData, visible });
    if (filledFor.initialData !== initialData || filledFor.visible !== visible) {
        setFilledFor({ initialData, visible });
        setForm(initialForm());
    }

    // value and onChangeText for one field of the form.
    const bind = (field: keyof IngredientFormValues) => ({
        value: form[field],
        onChangeText: (text: string) => setForm(previous => ({ ...previous, [field]: text })),
    });

    const handleSave = (): void => {
        const result = validateIngredientForm(form);
        if ('problem' in result) {
            messageAlert(t('common:error'), t(result.problem), 'warning');
            return;
        }
        onSave(result.ingredient);
        if (!isEditing) {
            setForm(EMPTY_INGREDIENT_FORM);
        }
    };

    // Keeps the header (and its close button) out from under the status bar.
    const sheetInsets = useSheetInsets();

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={[styles.keyboardAvoider, sheetInsets, { backgroundColor: colors.background }]}
            >
                <View testID="ingredient-sheet" style={[styles.container, { backgroundColor: colors.background }]}>
                    <View style={styles.header}>
                        <ScreenHeader
                            title={isEditing ? t('editIngredient') : t('addIngredient')}
                            leading={<BackButton onPress={onClose} testID="ingredient-sheet-close" />}
                        />
                    </View>

                    <ScrollView
                        style={styles.content}
                        contentContainerStyle={styles.contentInner}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        <FormSection title={t('basicInformation')}>
                            <InputField
                                label={t('ingredientName')}
                                testID="ingredient-name"
                                placeholder={t('ingredientNamePlaceholder')}
                                onCard
                                style={styles.field}
                                {...bind('name')}
                            />
                            <View style={styles.row}>
                                <InputField
                                    label={t('gramsPerPackage')}
                                    testID="ingredient-package-grams"
                                    placeholder="500"
                                    keyboardType="numeric"
                                    suffix="g"
                                    onCard
                                    style={styles.halfField}
                                    {...bind('gramsPerPackage')}
                                />
                                <InputField
                                    label={t('currentStock')}
                                    testID="ingredient-stock"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    onCard
                                    style={styles.halfField}
                                    {...bind('gramsInStock')}
                                />
                            </View>
                            <StoreSectionField
                                selected={form.storeSection}
                                onSelect={storeSection => setForm(previous => ({ ...previous, storeSection }))}
                            />
                        </FormSection>

                        <FormSection title={t('nutritionalValues')}>
                            <View style={styles.row}>
                                <InputField
                                    label={t('common:calories')}
                                    testID="ingredient-calories"
                                    placeholder="165"
                                    keyboardType="numeric"
                                    suffix={t('common:kcal')}
                                    onCard
                                    style={styles.halfField}
                                    {...bind('caloriesPer100g')}
                                />
                                <InputField
                                    label={t('common:protein')}
                                    labelStyle={macroLabel.protein}
                                    testID="ingredient-protein"
                                    placeholder="31"
                                    keyboardType="numeric"
                                    suffix="g"
                                    onCard
                                    style={styles.halfField}
                                    {...bind('proteinPer100g')}
                                />
                            </View>
                            <View style={styles.row}>
                                <InputField
                                    label={t('common:carbs')}
                                    labelStyle={macroLabel.carbs}
                                    testID="ingredient-carbs"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    onCard
                                    style={styles.halfField}
                                    {...bind('carbsPer100g')}
                                />
                                <InputField
                                    label={t('common:fat')}
                                    labelStyle={macroLabel.fat}
                                    testID="ingredient-fat"
                                    placeholder="3.6"
                                    keyboardType="numeric"
                                    suffix="g"
                                    onCard
                                    style={styles.halfField}
                                    {...bind('fatPer100g')}
                                />
                            </View>
                        </FormSection>

                        <FormSection title={t('pricing')}>
                            <InputField
                                label={t('pricePerPackage')}
                                testID="ingredient-price"
                                placeholder="6.99"
                                keyboardType="numeric"
                                suffix="€"
                                onCard
                                style={styles.field}
                                {...bind('pricePerPackage')}
                            />
                            <Text style={[styles.pricePerKg, { color: colors.textSecondary }]} testID="ingredient-price-per-kg">
                                {t('pricePerKg')} €{pricePerKgText(form.gramsPerPackage, form.pricePerPackage)}
                            </Text>
                        </FormSection>
                    </ScrollView>

                    <View style={styles.footer}>
                        <Button title={isEditing ? t('updateIngredient') : t('addIngredient')} onPress={handleSave} testID="ingredient-save" />
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default AddIngredientModal;
