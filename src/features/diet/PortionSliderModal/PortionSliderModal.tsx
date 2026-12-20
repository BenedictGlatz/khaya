/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { PORTION_STEP } from '@core/constants';
import { isTuned, plannedMealNutrition } from '@core/calculations';
import type { MealTuning } from '@core/calculations';
import type { Dish, Ingredient, MealPlanEntry } from '@core/storage/types';
import { MinusIcon, PlusIcon, TrashIcon } from '@shared/icons';
import PortionSlider from '@features/diet/PortionSlider';
import MealTuningList from '@features/diet/MealTuningList';
import { formatPortion, sliderMaxFor, snapPortion } from '@features/diet/portionMath';
import { tuningRows, withRowGrams } from '@features/diet/mealTuning';
import strings from './PortionSliderModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import { FONT_FAMILY, TEXT } from '@theme/typography';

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
    /** Takes the meal out of the plan. */
    onRemove: () => void;
}

/**
 * A dialog to set a planned meal's portions in steps of 0.1: a slider to drag,
 * and a button either side for one step. Below, a planned dish's ingredients
 * per portion can be changed for this meal only (ADR 0019). The calories and
 * protein follow live; nothing is stored until Save. The meal can also be
 * taken out of the plan here, since its row has no button of its own for it.
 * @param props - Component props, see {@link PortionSliderModalProps}
 * @returns The dialog
 */
const PortionSliderModal = ({ meal, dish, ingredients, onClose, onSave, onRemove }: PortionSliderModalProps): ReactElement => {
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
        <Dialog visible={meal !== null} onClose={onClose}>
            <Text style={styles.title}>{t('title')}</Text>
            <Text style={styles.dishName} numberOfLines={2}>{meal?.dishName ?? ''}</Text>

            {/* The number between one-step buttons; the slider below gets the dialog's full width. */}
            <View style={styles.valueRow}>
                <IconButton onPress={() => step(-1)} accessibilityLabel={t('fewer')}>
                    <MinusIcon color={colors.text} size={18} />
                </IconButton>
                <Text style={styles.portions} testID="portion-value">{formatPortion(portions, i18n.language)}x</Text>
                <IconButton onPress={() => step(1)} accessibilityLabel={t('more')}>
                    <PlusIcon color={colors.text} size={18} />
                </IconButton>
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
                <Button compact variant="secondary" title={t('common:cancel')} onPress={onClose} style={styles.button} />
                <Button compact title={t('common:save')} onPress={() => onSave(portions, isTuned(tuning) ? tuning : null)} style={styles.button} />
            </View>
            <Button
                compact
                variant="ghost"
                title={t('remove')}
                icon={<TrashIcon color={colors.error} size={18} />}
                onPress={onRemove}
                style={styles.remove}
                textStyle={styles.removeText}
                testID="portion-remove"
            />
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    title: {
        ...TEXT.label,
        textAlign: 'center',
        color: colors.textSecondary,
    },
    dishName: {
        ...TEXT.cardTitle,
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
        fontFamily: FONT_FAMILY.display700,
        fontSize: 44,
        lineHeight: 50,
        minWidth: 110,
        textAlign: 'center',
        color: colors.primaryText,
    },
    nutrition: {
        ...TEXT.secondary,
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
    buttons: {
        flexDirection: 'row',
        gap: 10,
    },
    button: {
        flex: 1,
    },
    remove: {
        marginTop: 8,
    },
    removeText: {
        color: colors.error,
    },
});

export default PortionSliderModal;
