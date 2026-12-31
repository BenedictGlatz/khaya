/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { PORTION_STEP } from '@core/constants';
import { isSameTuning, isTuned, plannedMealNutrition } from '@core/calculations';
import type { MealTuning } from '@core/calculations';
import type { Dish, Ingredient, MealPlanEntry } from '@core/storage/types';
import { CheckIcon, MinusIcon, PlusIcon, TrashIcon } from '@shared/icons';
import PortionSlider from '@features/diet/PortionSlider';
import MealTuningList from '@features/diet/MealTuningList';
import { formatPortion, sliderMaxFor, snapPortion } from '@features/diet/portionMath';
import { tuningRows, withRowGrams } from '@features/diet/mealTuning';
import strings from './PortionSliderModal.i18n';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import { FONT_FAMILY } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';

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
    /** Under the dish's name: the meal and the day. */
    subtitle?: string;
}

/**
 * A sheet to set a planned meal's portions in steps of 0.1 (#243): a slider to
 * drag, and a button either side for one step. Below, a planned dish's ingredients
 * per portion can be changed for this meal only (ADR 0019). The calories and
 * protein follow live; nothing is stored until Done. The meal can also be
 * taken out of the plan here, since its row has no button of its own for it.
 * @param props - Component props, see {@link PortionSliderModalProps}
 * @returns The dialog
 */
const PortionSliderModal = ({ meal, dish, ingredients, onClose, onSave, onRemove, subtitle }: PortionSliderModalProps): ReactElement => {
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

    // With changed amounts the dish is worked out afresh from its lines; anything else
    // scales the meal's own nutrition, which an eaten meal keeps when its recipe changes.
    const canTune = dish !== undefined && dish.ingredients.length > 0 && !meal?.oneOff;
    const share = meal && meal.servingsEaten > 0 ? portions / meal.servingsEaten : 1;
    const nutrition = canTune && !isSameTuning(tuning, meal?.tuning)
        ? plannedMealNutrition({ servingsEaten: portions, tuning }, dish, ingredients)
        : { calories: (meal?.calories ?? 0) * share, protein: (meal?.protein ?? 0) * share };
    const calories = Math.round(nutrition.calories);
    const protein = Math.round(nutrition.protein);

    return (
        <BottomSheet visible={meal !== null} onClose={onClose} avoidKeyboard testID="portion-sheet">
            <SheetHeader title={meal?.dishName ?? ''} subtitle={subtitle} onClose={onClose} closeTestID="portion-close" />

            <View style={styles.body}>
                {/* The portions, big, and what they bring. */}
                <View style={styles.valueRow}>
                    <Text style={styles.portions} testID="portion-value">{formatPortion(portions, i18n.language)}x</Text>
                    <Text style={styles.portionsUnit}>{t('title')}</Text>
                    <Text style={styles.nutrition} numberOfLines={1}>{t('kcalProtein', { calories, protein })}</Text>
                </View>

                {/* One step either side of the slider. */}
                <View style={styles.sliderRow}>
                    <IconButton onPress={() => step(-1)} accessibilityLabel={t('fewer')}>
                        <MinusIcon color={colors.text} size={18} />
                    </IconButton>
                    <View style={styles.slider}>
                        <PortionSlider value={portions} max={max} onChange={setPortions} label={t('slider')} />
                    </View>
                    <IconButton onPress={() => step(1)} accessibilityLabel={t('more')}>
                        <PlusIcon color={colors.text} size={18} />
                    </IconButton>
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

                <Button
                    title={t('done')}
                    icon={<CheckIcon color={colors.onPrimary} size={18} strokeWidth={2.6} />}
                    onPress={() => onSave(portions, isTuned(tuning) ? tuning : null)}
                    testID="portion-save"
                />
                <Button
                    compact
                    variant="ghost"
                    title={t('remove')}
                    icon={<TrashIcon color={colors.errorText} size={18} />}
                    onPress={onRemove}
                    textStyle={styles.removeText}
                    testID="portion-remove"
                />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    body: {
        // Above an open keyboard there is less room: the ingredients shrink and scroll, the buttons stay.
        flexShrink: 1,
        paddingHorizontal: PAGE_PADDING,
        gap: 14,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
    },
    portions: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 40,
        lineHeight: 46,
        color: colors.text,
    },
    portionsUnit: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 20,
        color: colors.textSecondary,
    },
    nutrition: {
        flex: 1,
        textAlign: 'right',
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.textSecondary,
    },
    sliderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    slider: {
        flex: 1,
    },
    tuning: {
        maxHeight: 360,
    },
    removeText: {
        color: colors.errorText,
    },
});

export default PortionSliderModal;
