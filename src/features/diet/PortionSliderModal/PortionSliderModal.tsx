/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { PORTION_STEP } from '@core/constants';
import { isTuned, plannedMealNutrition } from '@core/calculations';
import type { MealTuning } from '@core/calculations';
import type { Dish, Ingredient, MealPlanEntry } from '@core/storage/types';
import { MinusIcon, PlusIcon } from '@shared/icons';
import PortionSlider from '@features/diet/PortionSlider';
import MealTuningList from '@features/diet/MealTuningList';
import { formatPortion, sliderMaxFor, snapPortion } from '@features/diet/portionMath';
import { tuningRows, withRowGrams } from '@features/diet/mealTuning';
import strings from './PortionSliderModal.i18n';

/** Props of {@link PortionSliderModal}. */
export interface PortionSliderModalProps {
    /** The planned meal whose portions are set, or null while the dialog is closed. */
    meal: MealPlanEntry | null;
    /** The meal's dish, to tune its ingredients; undefined for a one-off meal. */
    dish: Dish | undefined;
    /** All ingredients, for their names and values. */
    ingredients: Ingredient[];
    onClose: () => void;
    /** Called with the chosen portions and tuning (null: as in the dish) when saved. */
    onSave: (portions: number, tuning: MealTuning | null) => void;
}

/**
 * A dialog to set a planned meal's portions in steps of 0.1: a slider to drag,
 * and a button either side for one step. Below, a planned dish's ingredients
 * per portion can be changed for this meal only (ADR 0019). The calories and
 * protein follow live; nothing is stored until Save.
 * @param props - Component props, see {@link PortionSliderModalProps}
 * @returns The dialog
 */
const PortionSliderModal = ({ meal, dish, ingredients, onClose, onSave }: PortionSliderModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [portions, setPortions] = useState(1);
    const [tuning, setTuning] = useState<MealTuning>({});

    // Each time a meal is opened, the slider starts at its portions.
    // Adjusted while rendering rather than in an effect (see AddIngredientModal).
    const [openedFor, setOpenedFor] = useState<MealPlanEntry | null>(null);
    if (meal !== openedFor) {
        setOpenedFor(meal);
        if (meal) {
            setPortions(meal.servingsEaten);
            setTuning(meal.tuning ?? {});
        }
    }

    const max = sliderMaxFor(meal?.servingsEaten ?? 1);
    const step = (direction: 1 | -1): void => setPortions(current => snapPortion(current + direction * PORTION_STEP, max));

    // A dish is worked out afresh from its (tuned) lines; anything else scales
    // the stored nutrition, which is for the meal's current portions.
    const canTune = dish !== undefined && dish.ingredients.length > 0 && !meal?.oneOff;
    const share = meal && meal.servingsEaten > 0 ? portions / meal.servingsEaten : 1;
    const nutrition = canTune
        ? plannedMealNutrition({ servingsEaten: portions, tuning }, dish, ingredients)
        : { calories: (meal?.calories ?? 0) * share, protein: (meal?.protein ?? 0) * share };
    const calories = Math.round(nutrition.calories);
    const protein = Math.round(nutrition.protein);

    return (
        <Modal visible={meal !== null} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.dialog}>
                            <Text style={styles.title}>{t('title')}</Text>
                            <Text style={styles.dishName} numberOfLines={2}>{meal?.dishName ?? ''}</Text>

                            {/* The number between one-step buttons; the slider below gets the dialog's full width. */}
                            <View style={styles.valueRow}>
                                <TouchableOpacity style={styles.stepButton} onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel={t('fewer')}>
                                    <MinusIcon color={colors.text} size={18} />
                                </TouchableOpacity>
                                <Text style={styles.portions} testID="portion-value">{formatPortion(portions, i18n.language)}x</Text>
                                <TouchableOpacity style={styles.stepButton} onPress={() => step(1)} accessibilityRole="button" accessibilityLabel={t('more')}>
                                    <PlusIcon color={colors.text} size={18} />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.nutrition}>{t('kcalProtein', { calories, protein })}</Text>

                            <View style={styles.slider}>
                                <PortionSlider value={portions} max={max} onChange={setPortions} label={t('slider')} />
                            </View>

                            {canTune ? (
                                <ScrollView style={styles.tuning} keyboardShouldPersistTaps="handled">
                                    <MealTuningList
                                        rows={tuningRows(dish, tuning, ingredients)}
                                        onChangeGrams={(row, grams) => setTuning(current => withRowGrams(current, row, grams))}
                                        onReset={() => setTuning({})}
                                    />
                                </ScrollView>
                            ) : null}

                            <View style={styles.buttons}>
                                <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose} accessibilityRole="button">
                                    <Text style={styles.cancelText}>{t('common:cancel')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={() => onSave(portions, isTuned(tuning) ? tuning : null)} accessibilityRole="button">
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
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        color: colors.textSecondary,
    },
    dishName: {
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 4,
        color: colors.text,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        marginTop: 16,
    },
    portions: {
        minWidth: 110,
        fontSize: 44,
        fontWeight: 'bold',
        textAlign: 'center',
        color: colors.primaryText,
    },
    nutrition: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 16,
        color: colors.textSecondary,
    },
    slider: {
        marginBottom: 24,
    },
    tuning: {
        maxHeight: 260,
        marginBottom: 20,
    },
    stepButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceLight,
    },
    buttons: {
        flexDirection: 'row',
        gap: 12,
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

export default PortionSliderModal;
