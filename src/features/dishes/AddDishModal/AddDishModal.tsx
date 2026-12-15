import React, { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    Pressable,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllIngredients } from '@core/storage';
import type { Dish, DishInput, Ingredient } from '@core/storage/types';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import IngredientPicker from '@features/dishes/IngredientPicker';
import DishTotalsCard from '@features/dishes/DishTotalsCard';
import { CloseIcon, PlusIcon, TrashIcon } from '@shared/icons';
import useSheetInsets from '@shared/useSheetInsets';
import { draftTotals, lineNutrition, parseGrams, toDishInput, toDraftIngredient, toDraftIngredients } from '../dishDraft';
import type { DraftIngredient } from '../dishDraft';
import { styles } from './AddDishModal.styles';
import strings from './AddDishModal.i18n';
import { messageAlert } from '@core/utils/confirmAlert';

/** Props of {@link AddDishModal}. */
export interface AddDishModalProps {
    visible: boolean;
    onClose: () => void;
    /** Called with the finished dish; the caller saves it and closes the modal. */
    onSave: (dish: DishInput) => void;
    /** The dish to edit, with its ingredient lines; null to create a new one. */
    initialData: Dish | null;
    isEditing: boolean;
}

/**
 * Full-screen form that creates or edits a dish: name, servings, ingredient
 * lines with grams, and live totals of the whole recipe.
 * @param props - Component props, see {@link AddDishModalProps}
 * @returns The modal
 */
const AddDishModal = ({ visible, onClose, onSave, initialData, isEditing }: AddDishModalProps): ReactElement => {
    const { colors } = useTheme();
    // Keeps the header (and its close button) out from under the status bar.
    const sheetInsets = useSheetInsets();
    const { t } = useTranslations(strings);

    const [name, setName] = useState('');
    const [servings, setServings] = useState('1');
    const [lines, setLines] = useState<DraftIngredient[]>([]);
    const [availableIngredients, setAvailableIngredients] = useState<Ingredient[]>([]);
    const [pickerVisible, setPickerVisible] = useState(false);

    // Each time the modal opens: load the ingredients, then fill the form from
    // the dish being edited, or empty it for a new dish.
    useEffect(() => {
        if (!visible) {
            return;
        }
        const fillForm = async (): Promise<void> => {
            const ingredients = await loadAllIngredients();
            setAvailableIngredients(ingredients);
            setName(initialData?.name ?? '');
            setServings(initialData ? String(initialData.servings) : '1');
            setLines(initialData ? toDraftIngredients(initialData.ingredients, ingredients) : []);
        };
        fillForm();
    }, [initialData, visible]);

    const addIngredient = (ingredient: Ingredient): void => {
        if (lines.some(line => line.ingredientId === ingredient.id)) {
            messageAlert(t('alreadyAdded'), t('alreadyAddedMessage'));
            return;
        }
        setLines([...lines, toDraftIngredient(ingredient)]);
        setPickerVisible(false);
    };

    const removeLine = (index: number): void => {
        setLines(lines.filter((_, lineIndex) => lineIndex !== index));
    };

    const updateGrams = (index: number, text: string): void => {
        setLines(lines.map((line, lineIndex) => (lineIndex === index ? { ...line, grams: parseGrams(text) } : line)));
    };

    const handleSave = (): void => {
        const result = toDishInput(name, servings, lines);
        if ('problem' in result) {
            messageAlert(t('common:error'), t(result.problem === 'missingName' ? 'errorName' : 'errorIngredients'));
            return;
        }
        onSave(result.dish);
        if (!isEditing) {
            setName('');
            setServings('1');
            setLines([]);
        }
    };

    const renderLine = (line: DraftIngredient, index: number): ReactElement => {
        const nutrition = lineNutrition(line);
        return (
            <View key={line.ingredientId} style={[styles.ingredientRow, { backgroundColor: colors.surfaceLight }]}>
                <View style={styles.ingredientInfo}>
                    <Text style={[styles.ingredientName, { color: colors.text }]}>{line.ingredientName}</Text>
                    <Text style={[styles.ingredientMacros, { color: colors.textSecondary }]}>
                        {t('ingredientMacro', {
                            calories: Math.round(nutrition.calories),
                            protein: Math.round(nutrition.protein),
                            carbs: Math.round(nutrition.carbs),
                            fat: Math.round(nutrition.fat),
                        })}
                    </Text>
                </View>
                <View style={styles.gramsInputContainer}>
                    <View style={styles.gramsInput}>
                        <InputField
                            value={String(line.grams)}
                            onChangeText={text => updateGrams(index, text)}
                            keyboardType="numeric"
                            style={styles.gramsField}
                            testID={`dish-line-grams-${line.ingredientId}`}
                            // A tap selects the 100 g a new line starts with, so typing replaces it.
                            selectTextOnFocus
                        />
                    </View>
                    <Text style={[styles.gramLabel, { color: colors.textSecondary }]}>{t('gram')}</Text>
                </View>
                <Pressable style={styles.removeButton} onPress={() => removeLine(index)}>
                    <TrashIcon color={colors.error} size={18} />
                </Pressable>
            </View>
        );
    };

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={[styles.keyboardAvoider, sheetInsets, { backgroundColor: colors.background }]}
            >
                <View testID="dish-sheet" style={[styles.container, { backgroundColor: colors.background }]}>
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: colors.text }]}>
                            {isEditing ? t('editDish') : t('createDish')}
                        </Text>
                        <TouchableOpacity testID="dish-sheet-close" onPress={onClose} style={styles.closeButton}>
                            <CloseIcon color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <View style={styles.section}>
                            <InputField
                                label={t('dishName')}
                                testID="dish-name"
                                value={name}
                                onChangeText={setName}
                                placeholder={t('dishNamePlaceholder')}
                            />
                            <InputField
                                label={t('servings')}
                                testID="dish-servings"
                                value={servings}
                                onChangeText={setServings}
                                placeholder="1"
                                keyboardType="numeric"
                            />
                        </View>

                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('ingredients')}</Text>
                                <TouchableOpacity
                                    style={[styles.addButton, { backgroundColor: colors.primary }]}
                                    onPress={() => setPickerVisible(true)}
                                    testID="dish-add-ingredient"
                                >
                                    <PlusIcon color={colors.onPrimary} size={20} />
                                    <Text style={[styles.addButtonText, { color: colors.onPrimary }]}>{t('common:add')}</Text>
                                </TouchableOpacity>
                            </View>

                            {lines.length === 0 ? (
                                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noIngredients')}</Text>
                            ) : (
                                lines.map(renderLine)
                            )}
                        </View>

                        {lines.length > 0 ? <DishTotalsCard totals={draftTotals(lines)} /> : null}
                    </ScrollView>

                    <View style={styles.footer}>
                        <Button title={isEditing ? t('updateDish') : t('createDish')} onPress={handleSave} testID="dish-save" />
                    </View>

                    {pickerVisible ? (
                        <IngredientPicker
                            ingredients={availableIngredients}
                            onPick={addIngredient}
                            onClose={() => setPickerVisible(false)}
                        />
                    ) : null}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default AddDishModal;
