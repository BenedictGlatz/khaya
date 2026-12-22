import { MEAL_SLOT_COLORS, SNACK_COLORS } from '@theme/colors';
import { toPlannerSlot } from './mealSlots';

describe('toPlannerSlot', () => {
    it('colors main meals and snacks', () => {
        expect(toPlannerSlot('lunch')).toEqual({ key: 'lunch', snackNumber: null, color: MEAL_SLOT_COLORS.lunch });
        expect(toPlannerSlot('snack2').color).toBe(SNACK_COLORS[1]);
        expect(toPlannerSlot(`snack${SNACK_COLORS.length + 1}`).color).toBe(SNACK_COLORS[0]);
    });
});
