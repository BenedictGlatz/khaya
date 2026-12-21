import { MEAL_SLOT_COLORS, SNACK_COLORS } from '@theme/colors';
import type { DayMealPlan, MealPlanEntry } from '@core/storage/types';
import { isSnackSlot, moveSlot, nextSnackKey, slotOrderForDay, snackKeysForDay, snackNumber, sortSnackKeys, toPlannerSlot } from './mealSlots';

const entry = { entryId: '1' } as MealPlanEntry;

describe('snack keys', () => {
    it('recognises snacks and reads their number', () => {
        expect(isSnackSlot('snack3')).toBe(true);
        expect(isSnackSlot('lunch')).toBe(false);
        expect(snackNumber('snack12')).toBe(12);
        expect(snackNumber('snack')).toBe(0);
    });

    it('sorts by number, not alphabetically, without duplicates', () => {
        expect(sortSnackKeys(['snack10', 'snack2', 'snack2', 'snack1'])).toEqual(['snack1', 'snack2', 'snack10']);
    });

    it('numbers the next snack one past the highest', () => {
        expect(nextSnackKey([])).toBe('snack1');
        expect(nextSnackKey(['snack1', 'snack4'])).toBe('snack5');
    });
});

describe('toPlannerSlot', () => {
    it('colors main meals and snacks', () => {
        expect(toPlannerSlot('lunch')).toEqual({ key: 'lunch', snackNumber: null, color: MEAL_SLOT_COLORS.lunch });
        expect(toPlannerSlot('snack2').color).toBe(SNACK_COLORS[1]);
        expect(toPlannerSlot(`snack${SNACK_COLORS.length + 1}`).color).toBe(SNACK_COLORS[0]);
    });
});

describe('snackKeysForDay', () => {
    it('merges stored snacks with snacks that hold meals', () => {
        const plan: DayMealPlan = { snack3: [entry], snack5: [], lunch: [entry] };
        expect(snackKeysForDay(['snack1'], plan)).toEqual(['snack1', 'snack3']);
    });

    it('shows no snacks on a day with none', () => {
        expect(snackKeysForDay([], { lunch: [entry] })).toEqual([]);
    });
});

// The day's order, with snacks moved between the main meals (#345).
describe('slot order', () => {
    it('reads an older list of only snacks as coming after dinner', () => {
        expect(slotOrderForDay(['snack2', 'snack1'], {})).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'snack2']);
        expect(slotOrderForDay([], {})).toEqual(['breakfast', 'lunch', 'dinner']);
    });

    it('keeps a stored order, and adds what it misses at the end', () => {
        expect(slotOrderForDay(['snack1', 'breakfast', 'lunch', 'snack2', 'dinner'], {}))
            .toEqual(['snack1', 'breakfast', 'lunch', 'snack2', 'dinner']);
        const plan: DayMealPlan = { snack3: [entry] };
        expect(slotOrderForDay(['breakfast', 'snack1', 'lunch'], plan)).toEqual(['breakfast', 'snack1', 'lunch', 'dinner', 'snack3']);
    });

    it('moves a slot to another place', () => {
        const order = ['breakfast', 'lunch', 'dinner', 'snack1'];
        expect(moveSlot(order, 3, 1)).toEqual(['breakfast', 'snack1', 'lunch', 'dinner']);
        expect(moveSlot(order, 3, 0)).toEqual(['snack1', 'breakfast', 'lunch', 'dinner']);
        expect(order).toEqual(['breakfast', 'lunch', 'dinner', 'snack1']);
    });
});
