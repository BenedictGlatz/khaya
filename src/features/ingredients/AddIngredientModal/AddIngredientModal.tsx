import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient, IngredientInput } from '@core/storage/types';
import type { SugarFibreKey } from '@core/constants/sugarFibre';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import StoreSectionField from '@features/ingredients/StoreSectionField';
import MicronutrientFieldsCard from '@features/ingredients/MicronutrientFieldsCard';
import ScreenHeader from '@shared/ScreenHeader';
import BackButton from '@shared/BackButton';
import FormSection from '@shared/FormSection';
import PageSheet from '@shared/PageSheet';
import { useAutoSave } from '@shared/useAutoSave';
import AutoSaveNote from '@shared/AutoSaveNote';
import { EMPTY_INGREDIENT_FORM, pricePerKgText, toFormValues, typeNutrient, validateIngredientForm } from '../ingredientForm';
import type { IngredientFormValues, IngredientTextField } from '../ingredientForm';
import { styles } from './AddIngredientModal.styles';
import strings from './AddIngredientModal.i18n';
import { messageAlert } from '@core/utils/confirmAlert';

/** Props of {@link AddIngredientModal}. */
export interface AddIngredientModalProps {
    visible: boolean;
    onClose: () => void;
    /** Saves the ingredient: a new one on the button, after which the caller closes the modal, an edited one after each change. */
    onSave: (ingredient: IngredientInput) => unknown;
    /** The ingredient to edit; null to create a new one. */
    initialData: Ingredient | null;
    isEditing: boolean;
}

/**
 * Full-screen form that creates or edits an ingredient (#243), in cards: name, package,
 * stock and store section; nutrition per 100 g, sugar and fibre only if known (#567); vitamins and minerals, folded up (#528); price, with the derived price per kilo.
 * @param props - Component props, see {@link AddIngredientModalProps}
 * @returns The modal
 */
const AddIngredientModal = ({ visible, onClose, onSave, initialData, isEditing }: AddIngredientModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    // The macro fields name their macro in its colour, as everywhere else in the app.
    const macroLabel = { protein: { color: colors.proteinText }, carbs: { color: colors.carbsText }, fat: { color: colors.fatText } };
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
    const bind = (field: IngredientTextField) => ({
        value: form[field],
        onChangeText: (text: string) => setForm(previous => ({ ...previous, [field]: text })),
    });

    // The same for sugar and fibre: an empty field is unknown, and an estimate says so until the user types over it.
    const bindSugarFibre = (key: SugarFibreKey) => {
        const field = form.sugarFibre[key];
        const name = t(key === 'sugar' ? 'common:ofWhichSugar' : 'common:fibre');
        return {
            label: field?.origin === 'estimate' ? t('estimated', { name }) : name,
            value: field?.text ?? '',
            onChangeText: (text: string) => setForm(previous => ({ ...previous, sugarFibre: typeNutrient(previous.sugarFibre, key, text) })),
        };
    };

    const result = validateIngredientForm(form);
    useAutoSave(visible && initialData ? initialData.id : null, 'problem' in result ? null : result.ingredient, onSave);

    const handleCreate = (): void => {
        if ('problem' in result) {
            messageAlert(t('common:error'), t(result.problem), 'warning');
            return;
        }
        void onSave(result.ingredient);
        setForm(EMPTY_INGREDIENT_FORM);
    };

    return (
        <PageSheet visible={visible} onClose={onClose}>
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
                                keyboardType="decimal-pad"
                                suffix="g"
                                onCard
                                style={styles.halfField}
                                {...bind('gramsPerPackage')}
                            />
                            <InputField
                                label={t('currentStock')}
                                testID="ingredient-stock"
                                placeholder="0"
                                keyboardType="decimal-pad"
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
                                keyboardType="decimal-pad"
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
                                keyboardType="decimal-pad"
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
                                keyboardType="decimal-pad"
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
                                keyboardType="decimal-pad"
                                suffix="g"
                                onCard
                                style={styles.halfField}
                                {...bind('fatPer100g')}
                            />
                        </View>
                        <View style={[styles.row, styles.levelRow]}>
                            <InputField
                                testID="ingredient-sugar"
                                placeholder={t('common:unknown')}
                                keyboardType="decimal-pad"
                                suffix="g"
                                onCard
                                style={styles.halfField}
                                {...bindSugarFibre('sugar')}
                            />
                            <InputField
                                testID="ingredient-fibre"
                                placeholder={t('common:unknown')}
                                keyboardType="decimal-pad"
                                suffix="g"
                                onCard
                                style={styles.halfField}
                                {...bindSugarFibre('fibre')}
                            />
                        </View>
                    </FormSection>

                    <MicronutrientFieldsCard
                        // Another ingredient starts folded up again.
                        key={initialData?.id ?? 'new'}
                        fields={form.micronutrients}
                        onChange={micronutrients => setForm(previous => ({ ...previous, micronutrients }))}
                    />

                    <FormSection title={t('pricing')}>
                        <InputField
                            label={t('pricePerPackage')}
                            testID="ingredient-price"
                            placeholder="6.99"
                            keyboardType="decimal-pad"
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
                    {isEditing
                        ? <AutoSaveNote problem={'problem' in result ? t(result.problem) : null} />
                        : <Button title={t('addIngredient')} onPress={handleCreate} testID="ingredient-save" />}
                </View>
            </View>
        </PageSheet>
    );
};

export default AddIngredientModal;
