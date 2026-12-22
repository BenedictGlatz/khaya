/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Dish, MealSlot } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { matchesSearch } from '@core/utils/search';
import { PlusIcon } from '@shared/icons';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import SearchField from '@shared/SearchField';
import { mealArtKindOf } from '@shared/MealArt';
import DishAvatar from '@shared/DishAvatar';
import type { MealArtKind } from '@shared/MealArt';
import { FONT_FAMILY } from '@theme/typography';
import { LIST_ITEM_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { mainMealOf } from '@shared/useUsualMeals';
import strings from './DishPickerModal.i18n';

// Size from the design: the round + button.
const ADD_BUTTON = 40;

/** Props of {@link DishPickerModal}. */
export interface DishPickerModalProps {
    visible: boolean;
    /** The slot the dish is for: its picture and its group of usual dishes. */
    slot: MealSlot | null;
    /** The slot's name, already translated. */
    slotLabel: string;
    dishes: Dish[];
    /** Each dish's usual meal, so the slot's usual dishes come first. */
    usualMeals: ReadonlyMap<number, MealArtKind>;
    onSelect: (dish: Dish) => void;
    /** Plans a meal without a dish instead: its values typed in by hand. Without it, the sheet offers none. */
    onOneOff?: () => void;
    onClose: () => void;
}

/**
 * The sheet that plans a dish into a slot (#243): a search, the dishes usually
 * planned for this meal first, then the others, each with its picture, its
 * calories and macros and a + to plan it; a meal without a dish at the bottom.
 * @param props - Component props, see {@link DishPickerModalProps}
 * @returns The sheet
 */
const DishPickerModal = ({ visible, slot, slotLabel, dishes, usualMeals, onSelect, onOneOff, onClose }: DishPickerModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [search, setSearch] = useState('');
    const meal = mealArtKindOf(slot ?? 'snack');

    // The search starts empty each time the sheet opens.
    // Adjusted while rendering rather than in an effect (see AddIngredientModal).
    const [openedFor, setOpenedFor] = useState<MealSlot | null>(null);
    if (visible && slot !== openedFor) {
        setOpenedFor(slot);
        setSearch('');
    }

    const matching = dishes.filter(dish => matchesSearch(dish.name, search));
    const usual = matching.filter(dish => mainMealOf(dish, usualMeals) === meal);
    const others = matching.filter(dish => mainMealOf(dish, usualMeals) !== meal);

    // One dish: its picture (a snack shows its first letter), name and values, and a +.
    const renderDish = (dish: Dish, index: number): ReactElement => {
        return (
            <TouchableOpacity
                key={dish.id}
                style={[styles.row, index > 0 ? styles.divided : null]}
                onPress={() => onSelect(dish)}
                accessibilityRole="button"
                accessibilityLabel={t('add', { name: dish.name })}
                testID={`picker-dish-${dish.id}`}
            >
                <DishAvatar name={dish.name} image={dish.image} kind={mainMealOf(dish, usualMeals) ?? meal} />
                <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={2}>{dish.name}</Text>
                    <Text style={styles.macros}>
                        {t('kcal', { calories: Math.round(dish.totalCalories) })}
                        {' • '}<Text style={{ color: colors.proteinText }}>{t('protein', { grams: Math.round(dish.totalProtein) })}</Text>
                        {' • '}<Text style={{ color: colors.carbsText }}>{t('carbs', { grams: Math.round(dish.totalCarbs) })}</Text>
                        {' • '}<Text style={{ color: colors.fatText }}>{t('fat', { grams: Math.round(dish.totalFat) })}</Text>
                    </Text>
                </View>
                <View style={styles.add}><PlusIcon color={colors.primaryText} size={20} strokeWidth={2.6} /></View>
            </TouchableOpacity>
        );
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="dish-picker">
            <SheetHeader title={t('title')} subtitle={t('forSlot', { slot: slotLabel })} onClose={onClose} />
            {dishes.length > 0 ? <SearchField value={search} onChangeText={setSearch} testID="picker-search" /> : null}

            <ScrollView style={styles.scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
                {dishes.length === 0 ? <Text style={styles.empty}>{t('noDishesAvailable')}</Text> : null}
                {dishes.length > 0 && matching.length === 0 ? <Text style={styles.empty}>{t('noMatches', { search })}</Text> : null}
                {usual.length > 0 ? (
                    <View>
                        <Text style={styles.groupTitle}>{t('usual', { slot: slotLabel })}</Text>
                        {usual.map(renderDish)}
                    </View>
                ) : null}
                {others.length > 0 ? (
                    <View>
                        {usual.length > 0 ? <Text style={styles.groupTitle}>{t('others')}</Text> : null}
                        {others.map(renderDish)}
                    </View>
                ) : null}
            </ScrollView>

            {onOneOff ? (
                <TouchableOpacity style={styles.oneOff} onPress={onOneOff} accessibilityRole="button" testID="picker-one-off">
                    <PlusIcon color={colors.text} size={18} />
                    <Text style={styles.oneOffText}>{t('oneOff')}</Text>
                </TouchableOpacity>
            ) : null}
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
        marginTop: 12,
    },
    list: {
        paddingHorizontal: PAGE_PADDING,
        gap: 16,
        paddingBottom: 8,
    },
    groupTitle: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 13,
        letterSpacing: 1,
        textTransform: 'uppercase',
        color: colors.textSecondary,
        marginBottom: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 12,
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    info: {
        flex: 1,
    },
    name: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 17,
        color: colors.text,
    },
    macros: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13.5,
        color: colors.textSecondary,
        marginTop: 2,
    },
    add: {
        width: ADD_BUTTON,
        height: ADD_BUTTON,
        borderRadius: ADD_BUTTON / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    empty: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 15,
        textAlign: 'center',
        color: colors.textSecondary,
        paddingVertical: 30,
    },
    oneOff: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginHorizontal: PAGE_PADDING,
        marginTop: 12,
        minHeight: 56,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderColor: colors.line,
    },
    oneOffText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.text,
    },
});

export default DishPickerModal;
