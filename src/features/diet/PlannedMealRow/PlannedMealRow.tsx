/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { MealPlanEntry, MealSlot } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import CheckCircle from '@shared/CheckCircle';
import MealArt, { mealArtKindOf } from '@shared/MealArt';
import DishImage, { hasDishImage } from '@shared/DishImage';
import Tag from '@shared/Tag';
import i18n from '@i18n/i18n';
import { formatPortion } from '@features/diet/portionMath';
import strings from './PlannedMealRow.i18n';

// Sizes from the design: the round picture, the drawing in it, the portion chip.
const ART_CIRCLE = 48;
const ART_SIZE = 36;
const PORTION_CHIP_HEIGHT = 36;
const HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 };

/** Props of {@link PlannedMealRow}. */
export interface PlannedMealRowProps {
    meal: MealPlanEntry;
    /** The slot it is planned in, for its picture. */
    slot: MealSlot;
    /** The dish's own picture (#288), drawn instead of the slot's when there is one. */
    image?: string | null;
    onToggleEaten: () => void;
    /** Opens the meal's sheet: portions, its ingredients for this meal only, and removing it. */
    onEditServings: () => void;
}

/**
 * One planned meal (#243): its picture (a snack its first letter), its name,
 * calories and protein (marked when it is a one-off or tuned), a portion chip
 * and, on the right, the circle that ticks it off as eaten. Pressing the meal
 * or the chip opens its sheet.
 * @param props - Component props, see {@link PlannedMealRowProps}
 * @returns The rendered row
 */
const PlannedMealRow = ({ meal, slot, image = null, onToggleEaten, onEditServings }: PlannedMealRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const isEaten = meal.consumedAt !== null;
    const kind = meal.oneOff ? 'oneOff' : meal.tuning ? 'tuned' : null;
    const artKind = mealArtKindOf(slot);

    return (
        <View style={styles.row}>
            <TouchableOpacity style={styles.meal} onPress={onEditServings} accessibilityRole="button" accessibilityLabel={t('adjust')} testID="planned-meal-open">
                {hasDishImage(image) ? (
                    <View style={styles.artCircle}>
                        <DishImage image={image} size={ART_SIZE} fallback={null} testID="planned-meal-image" />
                    </View>
                ) : artKind === 'snack' ? (
                    // A snack is anything from a shake to a banana: its first letter says more than a picture.
                    <View style={[styles.artCircle, styles.letterCircle]}>
                        <Text style={styles.letter}>{meal.dishName.trim().charAt(0).toUpperCase()}</Text>
                    </View>
                ) : (
                    <View style={styles.artCircle}>
                        <MealArt kind={artKind} size={ART_SIZE} />
                    </View>
                )}
                <View style={styles.text}>
                    <Text style={[styles.name, isEaten ? styles.nameEaten : null]} numberOfLines={2}>{meal.dishName}</Text>
                    <Text style={styles.details}>{t('kcalProtein', { calories: Math.round(meal.calories), protein: Math.round(meal.protein) })}</Text>
                    {/* A meal without a dish, or a dish changed for this meal only (ADR 0019). */}
                    {kind ? <View style={styles.tag}><Tag label={t(kind)} testID={`meal-${kind}`} /></View> : null}
                </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.portionChip} onPress={onEditServings} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={t('portions')}>
                <Text style={styles.portionText} testID="portion-badge">{formatPortion(meal.servingsEaten, i18n.language)}×</Text>
            </TouchableOpacity>
            <CheckCircle checked={isEaten} onToggle={onToggleEaten} label={isEaten ? t('eaten') : t('notEaten')} quiet />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    meal: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    artCircle: {
        width: ART_CIRCLE,
        height: ART_CIRCLE,
        borderRadius: ART_CIRCLE / 2,
        backgroundColor: colors.surfaceLight,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        alignItems: 'center',
        justifyContent: 'center',
    },
    letterCircle: {
        backgroundColor: colors.primarySoft,
        borderColor: 'transparent',
    },
    letter: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        color: colors.primaryText,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    name: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 17,
        lineHeight: 21,
        color: colors.text,
    },
    nameEaten: {
        color: colors.textMuted,
    },
    details: {
        ...TEXT.secondary,
        fontFamily: FONT_FAMILY.body700,
        color: colors.textSecondary,
    },
    tag: {
        flexDirection: 'row',
        marginTop: 2,
    },
    portionChip: {
        height: PORTION_CHIP_HEIGHT,
        minWidth: 44,
        paddingHorizontal: 10,
        borderRadius: PORTION_CHIP_HEIGHT / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceLight,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
    },
    portionText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.text,
    },
});

export default PlannedMealRow;
