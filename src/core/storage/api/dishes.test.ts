import type * as DishesApi from './dishes';
import { getDishByIdFromDB, updateDishInDB } from '../database';

jest.mock('../database', () => ({ getDishByIdFromDB: jest.fn(), updateDishInDB: jest.fn(() => Promise.resolve(true)) }));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

const { answerNewDishPicture } = jest.requireActual<typeof DishesApi>('./dishes');

const dish = {
    id: 3, name: 'Shake', servings: 1, ingredients: [], totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0,
    image: 'old', pendingImage: 'new', mealKind: null, createdAt: '', updatedAt: '',
};

describe('answerNewDishPicture', () => {
    beforeEach(() => jest.clearAllMocks());

    it('puts the new picture in place, or drops it and leaves the old one alone', async () => {
        jest.mocked(getDishByIdFromDB).mockResolvedValue(dish);
        expect(await answerNewDishPicture(3, true)).toBe(true);
        expect(updateDishInDB).toHaveBeenLastCalledWith(3, { name: 'Shake', servings: 1, ingredients: [], image: 'new', pendingImage: null });
        await answerNewDishPicture(3, false);
        expect(updateDishInDB).toHaveBeenLastCalledWith(3, { name: 'Shake', servings: 1, ingredients: [], pendingImage: null });
    });

    it('does nothing when no picture waits', async () => {
        jest.mocked(getDishByIdFromDB).mockResolvedValue({ ...dish, pendingImage: null });
        expect(await answerNewDishPicture(3, true)).toBe(false);
        expect(updateDishInDB).not.toHaveBeenCalled();
    });
});
