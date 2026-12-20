/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { Dish, MealSlot, WeekPresetDays } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { BackIcon } from '@shared/icons';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import ScreenHeader from '@shared/ScreenHeader';
import type { MealArtKind } from '@shared/MealArt';
import DraftSlotSection from '@features/diet/DraftSlotSection';
import DishPickerModal from '@features/diet/DishPickerModal';
import PresetDayChips from '@features/diet/PresetDayChips';
import type { PlannerDay } from '@features/diet/plannerWeek';
import { toPlannerSlot } from '@features/diet/mealSlots';
import { EMPTY_DRAFT, addDraftDish, addDraftSnack, draftSlots, removeDraftDish, removeDraftSnack } from '@features/diet/presetDraft';
import strings from './CreatePresetPage.i18n';


/** Props of {@link CreatePresetPage}. */
export interface CreatePresetPageProps {
    /** False while a dialog shows over the page. */
    visible: boolean;
    /** The displayed week; a preset's day '0' is its first day, so the chips are labelled after it. */
    week: PlannerDay[];
    dishes: Dish[];
    /** Each dish's usual meal, so the picker lists a slot's usual dishes first. */
    usualMeals: ReadonlyMap<number, MealArtKind>;
    isBusy: boolean;
    /** Called with the trimmed name and the dishes chosen per day and slot. */
    onSave: (name: string, days: WeekPresetDays) => void;
    /** Leaves the page for the preset menu, dropping what was built. */
    onBack: () => void;
}

/**
 * Builds a preset from scratch, on a page of its own (#243): a name, a chip
 * per day of the week, and per slot its dishes, added from the dish picker.
 * The save button stays at the bottom. The page keeps what was built while
 * it is hidden behind a dialog; its owner mounts it afresh for each visit.
 * @param props - Component props, see {@link CreatePresetPageProps}
 * @returns The page
 */
const CreatePresetPage = ({ visible, week, dishes, usualMeals, isBusy, onSave, onBack }: CreatePresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const [name, setName] = useState('');
    const [draft, setDraft] = useState(EMPTY_DRAFT);
    const [dayIndex, setDayIndex] = useState(0);
    // The slot the dish picker is open for, if any.
    const [pickingSlot, setPickingSlot] = useState<MealSlot | null>(null);

    const dayKey = String(dayIndex);
    const daySlots = draft.days[dayKey] ?? {};
    const canSave = name.trim() !== '' && !isBusy;
    const daysWithDishes = new Set(Object.keys(draft.days).map(Number));

    const slotLabel = (slot: MealSlot): string => {
        const { snackNumber } = toPlannerSlot(slot);
        if (snackNumber !== null) return t('snack', { num: snackNumber });
        if (slot === 'breakfast' || slot === 'lunch' || slot === 'dinner') return t(slot);
        return slot;
    };

    const pickDish = (dish: Dish): void => {
        if (pickingSlot === null) return;
        const slot = pickingSlot;
        setDraft(current => addDraftDish(current, dayKey, slot, dish.id));
        setPickingSlot(null);
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onBack}>
            <SafeAreaView style={styles.page} testID="preset-create-page">
                <View style={styles.header}>
                    <ScreenHeader
                        title={t('title')}
                        leading={(
                            <IconButton onPress={onBack} accessibilityLabel={t('back')} testID="preset-create-back">
                                <BackIcon color={colors.text} />
                            </IconButton>
                        )}
                    />
                </View>

                <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    <InputField label={t('presetName')} value={name} onChangeText={setName} placeholder={t('namePlaceholder')} testID="preset-create-name" />
                    <PresetDayChips week={week} selected={dayIndex} daysWithDishes={daysWithDishes} onSelect={setDayIndex} />

                    {draftSlots(draft, dayKey).map(slot => (
                        <DraftSlotSection
                            key={slot}
                            label={slotLabel(slot)}
                            slot={slot}
                            dishIds={daySlots[slot] ?? []}
                            dishes={dishes}
                            isSnack={toPlannerSlot(slot).snackNumber !== null}
                            onAdd={() => setPickingSlot(slot)}
                            onRemoveDish={position => setDraft(current => removeDraftDish(current, dayKey, slot, position))}
                            onDeleteSnack={() => setDraft(current => removeDraftSnack(current, dayKey, slot))}
                        />
                    ))}
                    <TouchableOpacity
                        style={styles.addSnack}
                        onPress={() => setDraft(current => addDraftSnack(current, dayKey))}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        testID="preset-create-add-snack"
                    >
                        <Text style={styles.addSnackText}>{t('addSnack')}</Text>
                    </TouchableOpacity>
                </ScrollView>

                <View style={styles.saveBar}>
                    <Button
                        title={isBusy ? t('saving') : t('savePreset')}
                        onPress={() => onSave(name.trim(), draft.days)}
                        disabled={!canSave}
                        testID="preset-create-save"
                    />
                </View>

                <DishPickerModal
                    visible={pickingSlot !== null}
                    slot={pickingSlot}
                    slotLabel={pickingSlot ? slotLabel(pickingSlot) : ''}
                    dishes={dishes}
                    usualMeals={usualMeals}
                    onSelect={pickDish}
                    onClose={() => setPickingSlot(null)}
                />
            </SafeAreaView>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
        paddingBottom: 8,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 24,
        gap: 18,
    },
    // Dashed like an empty slot, since it makes a new one.
    addSnack: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderRadius: LIST_ITEM_RADIUS,
        borderColor: colors.edge,
        paddingVertical: 16,
        alignItems: 'center',
    },
    addSnackText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    // Below the list, so it stays in reach however long the day gets.
    saveBar: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 16,
    },
});

export default CreatePresetPage;
