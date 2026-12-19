/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { Dish, MealSlot, WeekPresetDays } from '@core/storage/types';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { SaveIcon } from '@features/diet/DietIcons';
import PresetPageHeader from '@features/diet/PresetPageHeader';
import DraftSlotSection from '@features/diet/DraftSlotSection';
import { createPresetStyles } from '@features/diet/presetStyles';
import type { PlannerDay } from '@features/diet/plannerWeek';
import { toPlannerSlot } from '@features/diet/mealSlots';
import { EMPTY_DRAFT, addDraftDish, addDraftSnack, draftSlots, removeDraftDish, removeDraftSnack } from '@features/diet/presetDraft';
import strings from './CreatePresetPage.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Alpha suffix for the dashed border of the add-snack button.
const ADD_SNACK_BORDER_ALPHA = '40';

/** Props of {@link CreatePresetPage}. */
export interface CreatePresetPageProps {
    /** The displayed week; a preset's day '0' is its first day, so the tabs are labelled after it. */
    week: PlannerDay[];
    dishes: Dish[];
    isBusy: boolean;
    onBack: () => void;
    /** Called with the trimmed name and the dishes chosen per day and slot. */
    onSave: (name: string, days: WeekPresetDays) => void;
}

/**
 * Builds a preset from scratch: a name, and dishes per day and slot.
 * @param props - Component props, see {@link CreatePresetPageProps}
 * @returns The rendered page
 */
const CreatePresetPage = ({ week, dishes, isBusy, onBack, onSave }: CreatePresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createPresetStyles(colors);
    const styles = createStyles(colors);

    const [name, setName] = useState('');
    const [draft, setDraft] = useState(EMPTY_DRAFT);
    const [dayIndex, setDayIndex] = useState(0);
    // The slot whose dish list is unfolded, if any.
    const [pickingSlot, setPickingSlot] = useState<MealSlot | null>(null);

    const dayKey = String(dayIndex);
    const daySlots = draft.days[dayKey] ?? {};
    const canSave = name.trim() !== '' && !isBusy;

    const slotLabel = (slot: MealSlot): string => {
        const { snackNumber } = toPlannerSlot(slot);
        if (snackNumber !== null) return t('snack', { num: snackNumber });
        if (slot === 'breakfast' || slot === 'lunch' || slot === 'dinner') return t(slot);
        return slot;
    };

    const selectDay = (index: number): void => {
        setDayIndex(index);
        setPickingSlot(null);
    };

    return (
        <View style={styles.page}>
            <PresetPageHeader title={t('title')} onBack={onBack} />
            <TextInput
                style={[shared.input, styles.nameInput]}
                value={name}
                onChangeText={setName}
                placeholder={t('presetName')}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('presetName')}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
                {week.map((day, index) => {
                    const isActive = index === dayIndex;
                    const hasDishes = draft.days[String(index)] !== undefined;
                    const weekdayKey = WEEKDAY_KEYS[day.weekday] ?? 'sun';
                    return (
                        <TouchableOpacity
                            key={day.date}
                            style={[styles.tab, isActive ? styles.tabActive : null]}
                            onPress={() => selectDay(index)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isActive }}
                        >
                            <Text style={[styles.tabText, isActive ? styles.tabTextActive : null]}>{t(`common:weekday_${weekdayKey}`)}</Text>
                            {hasDishes && <View style={styles.tabDot} />}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <ScrollView style={styles.slots} showsVerticalScrollIndicator={false}>
                {draftSlots(draft, dayKey).map(slot => (
                    <DraftSlotSection
                        key={slot}
                        label={slotLabel(slot)}
                        dishIds={daySlots[slot] ?? []}
                        dishes={dishes}
                        isSnack={toPlannerSlot(slot).snackNumber !== null}
                        isPicking={pickingSlot === slot}
                        onTogglePicker={() => setPickingSlot(pickingSlot === slot ? null : slot)}
                        onPickDish={dishId => {
                            setDraft(current => addDraftDish(current, dayKey, slot, dishId));
                            setPickingSlot(null);
                        }}
                        onRemoveDish={position => setDraft(current => removeDraftDish(current, dayKey, slot, position))}
                        onDeleteSnack={() => setDraft(current => removeDraftSnack(current, dayKey, slot))}
                    />
                ))}
                <TouchableOpacity
                    style={styles.addSnack}
                    onPress={() => setDraft(current => addDraftSnack(current, dayKey))}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                >
                    <Text style={styles.addSnackText}>{t('addSnack')}</Text>
                </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity
                style={[shared.primaryButton, styles.saveButton, canSave ? null : shared.primaryButtonDisabled]}
                onPress={() => onSave(name.trim(), draft.days)}
                disabled={!canSave}
                activeOpacity={0.8}
                accessibilityRole="button"
            >
                <SaveIcon color={colors.onPrimary} />
                <Text style={shared.primaryButtonText}>{isBusy ? t('saving') : t('savePreset')}</Text>
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: {
        maxHeight: 550,
    },
    nameInput: {
        marginBottom: 12,
    },
    tabs: {
        marginBottom: 12,
        flexGrow: 0,
    },
    tab: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1.5,
        marginRight: 6,
        alignItems: 'center',
        borderColor: 'transparent',
    },
    tabActive: {
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    tabText: {
        fontSize: 13,
        fontFamily: FONT_FAMILY.body700,
        color: colors.textSecondary,
    },
    tabTextActive: {
        color: colors.primaryText,
    },
    tabDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginTop: 3,
        backgroundColor: colors.primary,
    },
    slots: {
        maxHeight: 280,
    },
    addSnack: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 8,
        borderColor: colors.primary + ADD_SNACK_BORDER_ALPHA,
    },
    addSnackText: {
        fontSize: 13,
        fontFamily: FONT_FAMILY.body700,
        color: colors.primaryText,
    },
    saveButton: {
        marginTop: 12,
    },
});

export default CreatePresetPage;
