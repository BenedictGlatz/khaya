import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient, IngredientInput } from '@core/storage/types';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import StoreSectionPicker from '@features/ingredients/StoreSectionPicker';
import { CloseIcon } from '@shared/icons';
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
 * Full-screen form that creates or edits an ingredient: name and package,
 * nutrition per 100 g, price (with the derived price per kilo) and store section.
 * @param props - Component props, see {@link AddIngredientModalProps}
 * @returns The modal
 */
const AddIngredientModal = ({ visible, onClose, onSave, initialData, isEditing }: AddIngredientModalProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const initialForm = (): IngredientFormValues => (initialData ? toFormValues(initialData) : EMPTY_INGREDIENT_FORM);
    const [form, setForm] = useState<IngredientFormValues>(initialForm);
    // While a store section is dragged to another place, the form must not scroll under the finger.
    const [draggingSection, setDraggingSection] = useState(false);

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
            messageAlert(t('common:error'), t(result.problem));
            return;
        }
        onSave(result.ingredient);
        if (!isEditing) {
            setForm(EMPTY_INGREDIENT_FORM);
        }
    };

    // Keeps the header (and its close button) out from under the status bar.
    const sheetInsets = useSheetInsets();
    const headerBorder = isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={[styles.keyboardAvoider, sheetInsets, { backgroundColor: colors.background }]}
            >
                <View testID="ingredient-sheet" style={[styles.container, { backgroundColor: colors.background }]}>
                    <View style={[styles.header, { borderBottomColor: headerBorder }]}>
                        <Text style={[styles.title, { color: colors.text }]}>
                            {isEditing ? t('editIngredient') : t('addIngredient')}
                        </Text>
                        <TouchableOpacity testID="ingredient-sheet-close" onPress={onClose} style={styles.closeButton}>
                            <CloseIcon color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.content}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        scrollEnabled={!draggingSection}
                    >
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('basicInformation')}</Text>
                            <InputField
                                label={t('ingredientName')}
                                testID="ingredient-name"
                                placeholder={t('ingredientNamePlaceholder')}
                                {...bind('name')}
                            />
                            <View style={styles.row}>
                                <InputField
                                    label={t('gramsPerPackage')}
                                    testID="ingredient-package-grams"
                                    placeholder="500"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.halfInput}
                                    {...bind('gramsPerPackage')}
                                />
                                <InputField
                                    label={t('currentStock')}
                                    testID="ingredient-stock"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.halfInput}
                                    {...bind('gramsInStock')}
                                />
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('nutritionalValues')}</Text>
                            <InputField
                                label={t('common:calories')}
                                testID="ingredient-calories"
                                placeholder="165"
                                keyboardType="numeric"
                                suffix={t('common:kcal')}
                                {...bind('caloriesPer100g')}
                            />
                            <View style={styles.row}>
                                <InputField
                                    label={t('common:protein')}
                                    testID="ingredient-protein"
                                    placeholder="31"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                    {...bind('proteinPer100g')}
                                />
                                <InputField
                                    label={t('common:carbs')}
                                    testID="ingredient-carbs"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                    {...bind('carbsPer100g')}
                                />
                                <InputField
                                    label={t('common:fat')}
                                    testID="ingredient-fat"
                                    placeholder="3.6"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                    {...bind('fatPer100g')}
                                />
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('pricing')}</Text>
                            <InputField
                                label={t('pricePerPackage')}
                                testID="ingredient-price"
                                placeholder="6.99"
                                keyboardType="numeric"
                                suffix="€"
                                {...bind('pricePerPackage')}
                            />
                            <View style={[styles.calculatedPrice, { backgroundColor: colors.surface }]}>
                                <Text style={[styles.calculatedLabel, { color: colors.textSecondary }]}>{t('pricePerKg')}</Text>
                                <Text style={[styles.calculatedValue, { color: colors.primaryText }]}>
                                    €{pricePerKgText(form.gramsPerPackage, form.pricePerPackage)}
                                </Text>
                            </View>
                        </View>

                        <StoreSectionPicker
                            selected={form.storeSection}
                            onSelect={storeSection => setForm(previous => ({ ...previous, storeSection }))}
                            onDragChange={setDraggingSection}
                        />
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
