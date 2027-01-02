import React, { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllIngredients } from '@core/storage';
import type { Dish, DishInput, DishMealKind, Ingredient } from '@core/storage/types';
import { DISH_MEAL_KINDS } from '@core/utils/dishMealKind';
import FilterChips from '@shared/FilterChips';
import type { FilterChip } from '@shared/FilterChips';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import IngredientPicker from '@features/dishes/IngredientPicker';
import DishTotalsCard from '@features/dishes/DishTotalsCard';
import { TrashIcon } from '@shared/icons';
import ScreenHeader from '@shared/ScreenHeader';
import BackButton from '@shared/BackButton';
import Stepper from '@shared/Stepper';
import DishPictureField from '@features/dishes/DishPictureField';
import DrawPicture from '@features/dishes/DrawPicture';
import DishLineRow from '@features/dishes/DishLineRow';
import SectionHeader from '@shared/SectionHeader';
import Card from '@shared/Card';
import PageSheet from '@shared/PageSheet';
import { useAutoSave } from '@shared/useAutoSave';
import AutoSaveNote from '@shared/AutoSaveNote';
import type { MealArtKind } from '@shared/MealArt';
import { DISH_SERVINGS_LIMITS } from '@core/constants';
import { draftTotals, parseGrams, toDishInput, toDraftIngredient, toDraftIngredients } from '../dishDraft';
import type { DraftIngredient } from '../dishDraft';
import { styles } from './AddDishModal.styles';
import strings from './AddDishModal.i18n';
import { messageAlert } from '@core/utils/confirmAlert';

/** Props of {@link AddDishModal}. */
export interface AddDishModalProps {
    visible: boolean;
    onClose: () => void;
    /** Saves the dish: a new one on the button, after which the caller closes the modal, an edited one after each change. */
    onSave: (dish: DishInput) => unknown;
    /** The dish to edit, with its ingredient lines; null to create a new one. */
    initialData: Dish | null;
    isEditing: boolean;
    /** The meal the dish is usually eaten at, whose drawing it shows without a picture. */
    kind?: MealArtKind;
    /** Called from the delete button of a dish being edited; left out, there is none. */
    onDelete?: () => void;
}

/**
 * Full-screen form that creates or edits a dish (#243): its picture beside its name, the
 * servings to step, the nutrition of a serving, and the ingredient lines with their grams.
 * @param props - Component props, see {@link AddDishModalProps}
 * @returns The modal
 */
const AddDishModal = ({ visible, onClose, onSave, initialData, isEditing, kind = 'dinner', onDelete }: AddDishModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    const [name, setName] = useState('');
    const [servings, setServings] = useState(1);
    const [lines, setLines] = useState<DraftIngredient[]>([]);
    const [availableIngredients, setAvailableIngredients] = useState<Ingredient[]>([]);
    const [pickerVisible, setPickerVisible] = useState(false);
    // The picture Claude drew (#288); removing it here is saved with the dish.
    const [image, setImage] = useState<string | null>(null);
    // The meal the dish is filed under (#341); null leaves it to the meal it is usually planned for.
    const [mealKind, setMealKind] = useState<DishMealKind | null>(null);

    // The dish the form was last filled from; until it is the one being edited, nothing is saved.
    const [filledId, setFilledId] = useState<number | null>(null);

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
            setServings(initialData?.servings ?? 1);
            setLines(initialData ? toDraftIngredients(initialData.ingredients, ingredients) : []);
            setImage(initialData?.image ?? null);
            setMealKind(initialData?.mealKind ?? null);
            setFilledId(initialData?.id ?? null);
        };
        fillForm();
    }, [initialData, visible]);

    const addIngredient = (ingredient: Ingredient): void => {
        // The picker shows those the dish has as already added and does not offer them.
        if (lines.some(line => line.ingredientId === ingredient.id)) {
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

    // Automatic first, then the meals of the day.
    const categoryChips: FilterChip<DishMealKind | 'auto'>[] = [
        { key: 'auto', label: t('categoryAuto') },
        ...DISH_MEAL_KINDS.map(kind => ({ key: kind, label: t(kind) })),
    ];

    const result = toDishInput(name, String(servings), lines);
    const problem = 'problem' in result ? t(result.problem === 'missingName' ? 'errorName' : 'errorIngredients') : null;
    // Only a removed picture is sent: left out, the stored one stays, even one Claude drew meanwhile.
    const pictureRemoved = Boolean(initialData?.image) && image === null;
    const dish: DishInput | null = 'problem' in result ? null : { ...result.dish, mealKind, ...(pictureRemoved ? { image: null } : {}) };
    useAutoSave(visible && initialData && filledId === initialData.id ? initialData.id : null, dish, onSave);

    const handleCreate = (): void => {
        if (dish === null) {
            messageAlert(t('common:error'), problem ?? '', 'warning');
            return;
        }
        void onSave(dish);
        setName('');
        setServings(1);
        setLines([]);
        setMealKind(null);
    };

    return (
        <PageSheet visible={visible} onClose={onClose}>
            <View testID="dish-sheet" style={[styles.container, { backgroundColor: colors.background }]}>
                <View style={styles.header}>
                    <ScreenHeader
                        title={isEditing ? t('editDish') : t('createDish')}
                        leading={<BackButton onPress={onClose} testID="dish-sheet-close" />}
                    />
                </View>

                <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                    <View style={styles.nameRow}>
                        <DishPictureField image={image} name={name} kind={kind} onRemove={() => setImage(null)} />
                        <View style={styles.nameField}>
                            <InputField
                                label={t('dishName')}
                                testID="dish-name"
                                value={name}
                                onChangeText={setName}
                                placeholder={t('dishNamePlaceholder')}
                                style={styles.flatField}
                            />
                        </View>
                    </View>
                    <DrawPicture dishId={initialData?.id ?? null} hasPicture={image !== null} />

                    <View style={styles.servingsRow}>
                        <Text style={[styles.servingsLabel, { color: colors.textSecondary }]}>{t('servings')}</Text>
                        <Stepper
                            value={String(servings)}
                            onDecrease={() => setServings(Math.max(DISH_SERVINGS_LIMITS.min, servings - 1))}
                            onIncrease={() => setServings(Math.min(DISH_SERVINGS_LIMITS.max, servings + 1))}
                            canDecrease={servings > DISH_SERVINGS_LIMITS.min}
                            canIncrease={servings < DISH_SERVINGS_LIMITS.max}
                            decreaseLabel={t('fewerServings')}
                            increaseLabel={t('moreServings')}
                            testID="dish-servings"
                        />
                    </View>

                    <View style={styles.categorySection}>
                        <Text style={[styles.servingsLabel, { color: colors.textSecondary }]}>{t('category')}</Text>
                        <FilterChips
                            chips={categoryChips}
                            selected={mealKind ?? 'auto'}
                            onSelect={key => setMealKind(key === 'auto' ? null : key)}
                            testIDPrefix="dish-category"
                        />
                        <Text style={[styles.hint, { color: colors.textMuted }]}>{t('categoryHint')}</Text>
                    </View>

                    {lines.length > 0 ? <DishTotalsCard totals={draftTotals(lines)} servings={servings} /> : null}

                    <View style={styles.section}>
                        <SectionHeader
                            title={t('ingredients')}
                            actionLabel={t('addIngredient')}
                            onAction={() => setPickerVisible(true)}
                            actionTestID="dish-add-ingredient"
                        />
                        {lines.length === 0 ? (
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noIngredients')}</Text>
                        ) : (
                            <Card style={styles.linesCard}>
                                {lines.map((line, index) => (
                                    <DishLineRow
                                        key={line.ingredientId}
                                        line={line}
                                        divided={index > 0}
                                        onChangeGrams={text => updateGrams(index, text)}
                                        onRemove={() => removeLine(index)}
                                    />
                                ))}
                            </Card>
                        )}
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    {isEditing && onDelete ? (
                        <Button
                            variant="secondary"
                            title={t('common:delete')}
                            icon={<TrashIcon color={colors.errorText} size={18} />}
                            onPress={onDelete}
                            textStyle={{ color: colors.errorText }}
                            style={styles.deleteButton}
                            testID="dish-delete"
                        />
                    ) : null}
                    {isEditing
                        ? <View style={styles.saveNote}><AutoSaveNote problem={problem} /></View>
                        : <Button title={t('createDish')} onPress={handleCreate} style={styles.saveButton} testID="dish-save" />}
                </View>

                {pickerVisible ? (
                    <IngredientPicker
                        ingredients={availableIngredients}
                        addedIds={new Set(lines.map(line => line.ingredientId))}
                        onPick={addIngredient}
                        onClose={() => setPickerVisible(false)}
                    />
                ) : null}
            </View>
        </PageSheet>
    );
};

export default AddDishModal;
