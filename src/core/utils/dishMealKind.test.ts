import { readDishMealKind } from './dishMealKind';

describe('readDishMealKind', () => {
    it('reads a meal kind and nothing else', () => {
        expect(readDishMealKind('dinner')).toBe('dinner');
        expect(readDishMealKind(undefined)).toBeNull();
        expect(readDishMealKind('brunch')).toBeNull();
    });
});
