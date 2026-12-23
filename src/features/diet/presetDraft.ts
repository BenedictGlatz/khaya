/**
 * Week presets without React: what a saved preset holds, and the preset being
 * built from scratch — dishes per day and slot, and the snacks added per day.
 *
 * A preset's days are keyed by position in the planner week, '0' to '6'.
 * Loading a preset fills the displayed week in that order.
 */
import { MEAL_SLOT_ORDER, SUPPLEMENTS_SLOT } from '@core/constants';
import type { MealSlot, WeekPresetDays } from '@core/storage/types';
import { nextSnackKey, isSnackSlot, sortSnackKeys } from '@core/utils/mealSlotOrder';

/** A preset's dishes by day and slot, as one built from scratch holds them: plain dish ids. */
export type DraftDays = Record<string, Record<MealSlot, number[]>>;

/** A preset being built: its dishes, and the snack slots added to each day. */
export interface PresetDraft {
    days: DraftDays;
    snacks: Record<string, MealSlot[]>;
}

/** A draft with nothing in it yet. */
export const EMPTY_DRAFT: PresetDraft = Object.freeze({ days: {}, snacks: {} });

/**
 * How big a preset is.
 * @param days - The preset's meals by day and slot
 * @returns Days with at least one meal, and the number of meals in all
 */
export const presetSize = (days: WeekPresetDays): { days: number; dishes: number } => {
    let dishes = 0;
    for (const slots of Object.values(days)) {
        for (const dishIds of Object.values(slots)) {
            dishes += dishIds.length;
        }
    }
    return { days: Object.keys(days).length, dishes };
};

/**
 * The slots a draft day shows: the main meals, its snacks, then the supplements.
 * @param draft - The draft
 * @param dayKey - Position in the week, '0' to '6'
 * @returns Slot keys in display order
 */
export const draftSlots = (draft: PresetDraft, dayKey: string): MealSlot[] => {
    const snacksWithDishes = Object.keys(draft.days[dayKey] ?? {}).filter(isSnackSlot);
    return [...MEAL_SLOT_ORDER, ...sortSnackKeys([...(draft.snacks[dayKey] ?? []), ...snacksWithDishes]), SUPPLEMENTS_SLOT];
};

/**
 * Adds a dish to a slot of a draft day.
 * @param draft - The draft
 * @param dayKey - Position in the week
 * @param slot - Slot key
 * @param dishId - The dish
 * @returns A new draft
 */
export const addDraftDish = (draft: PresetDraft, dayKey: string, slot: MealSlot, dishId: number): PresetDraft => {
    const day = draft.days[dayKey] ?? {};
    return {
        ...draft,
        days: { ...draft.days, [dayKey]: { ...day, [slot]: [...(day[slot] ?? []), dishId] } },
    };
};

// A copy of the days with one slot replaced, dropping a slot or day left empty.
const withSlot = (days: DraftDays, dayKey: string, slot: MealSlot, dishIds: number[]): DraftDays => {
    const day = { ...(days[dayKey] ?? {}) };
    if (dishIds.length > 0) {
        day[slot] = dishIds;
    } else {
        delete day[slot];
    }
    const next = { ...days };
    if (Object.keys(day).length > 0) {
        next[dayKey] = day;
    } else {
        delete next[dayKey];
    }
    return next;
};

/**
 * Removes one dish from a slot of a draft day.
 * @param draft - The draft
 * @param dayKey - Position in the week
 * @param slot - Slot key
 * @param position - Index of the dish within the slot
 * @returns A new draft
 */
export const removeDraftDish = (draft: PresetDraft, dayKey: string, slot: MealSlot, position: number): PresetDraft => {
    const dishIds = [...(draft.days[dayKey]?.[slot] ?? [])];
    dishIds.splice(position, 1);
    return { ...draft, days: withSlot(draft.days, dayKey, slot, dishIds) };
};

/**
 * Adds a snack slot to a draft day.
 * @param draft - The draft
 * @param dayKey - Position in the week
 * @returns A new draft
 */
export const addDraftSnack = (draft: PresetDraft, dayKey: string): PresetDraft => {
    const inUse = draftSlots(draft, dayKey).filter(isSnackSlot);
    return { ...draft, snacks: { ...draft.snacks, [dayKey]: [...(draft.snacks[dayKey] ?? []), nextSnackKey(inUse)] } };
};

/**
 * Removes a snack slot, and its dishes, from a draft day.
 * @param draft - The draft
 * @param dayKey - Position in the week
 * @param slot - The snack's key
 * @returns A new draft
 */
export const removeDraftSnack = (draft: PresetDraft, dayKey: string, slot: MealSlot): PresetDraft => ({
    days: withSlot(draft.days, dayKey, slot, []),
    snacks: { ...draft.snacks, [dayKey]: (draft.snacks[dayKey] ?? []).filter(key => key !== slot) },
});
