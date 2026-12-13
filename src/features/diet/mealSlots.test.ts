import { MEAL_SLOT_COLORS, SNACK_COLORS } from '@theme/colors';
import type { DayMealPlan, MealPlanEntry } from '@core/storage/types';
import { isSnackSlot, nextSnackKey, snackKeysForDay, snackNumber, sortSnackKeys, toPlannerSlot } from './mealSlots';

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

    it('shows two default snacks on a day with none', () => {
        expect(snackKeysForDay([], { lunch: [entry] })).toEqual(['snack1', 'snack2']);
    });
});
