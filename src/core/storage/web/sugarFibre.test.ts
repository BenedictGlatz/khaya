// Sugar and fibre on the web backend (#567, ADR 0079): the same steps as native/sugarFibre.test.ts,
// so both backends behave alike.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IngredientInput } from '../types';
import { setMealsConsumedInDB } from './cart';
import { saveDishToDB } from './dishes';
import { loadAllIngredientsFromDB, saveIngredientToDB, updateIngredientInDB } from './ingredients';
import { getMealPlanForDateFromDB, saveMealPlanItemToDB, saveOneOffMealToDB } from './mealPlans';

const DATE = '2026-03-02';
const oats: IngredientInput = {
    name: 'Oats', gramsPerPackage: 500, caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 59, fatPer100g: 7, pricePerPackage: 1,
};
const sugarFibre = { sugar: { amount: 1, origin: 'typed' as const }, fibre: { amount: 10, origin: 'estimate' as const } };

beforeEach(() => AsyncStorage.clear());

describe('web sugar and fibre', () => {
    it('stores them, keeps them when an update leaves them out, and clears them with an empty set', async () => {
        const saved = await saveIngredientToDB({ ...oats, sugarFibre });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const stored = async () => (await loadAllIngredientsFromDB()).find(entry => entry.id === saved.id)?.sugarFibre;

        await updateIngredientInDB(saved.id, { ...oats, name: 'Rolled oats' });
        expect(await stored()).toEqual(sugarFibre);
        await updateIngredientInDB(saved.id, { ...oats, sugarFibre: {} });
        expect(await stored()).toEqual({});
        await saveIngredientToDB(oats);
        expect((await loadAllIngredientsFromDB()).find(entry => entry.id !== saved.id)?.sugarFibre).toBeUndefined();
    });

    it('keeps an eaten meal\'s as they were, and a one-off meal\'s own', async () => {
        const saved = await saveIngredientToDB({ ...oats, sugarFibre });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const porridge = await saveDishToDB({ name: 'Porridge', servings: 1, ingredients: [{ ingredientId: saved.id, grams: 50 }] });
        if (!porridge.success) throw new Error('saving the dish failed');
        await saveMealPlanItemToDB(DATE, 'breakfast', porridge.id);
        const oneOff = { name: 'Bar', calories: 200, protein: 5, carbs: 30, fat: 5, sugarFibre: { sugar: { amount: 12, origin: 'typed' as const } } };
        await saveOneOffMealToDB(DATE, 'lunch', oneOff);

        const planned = (await getMealPlanForDateFromDB(DATE)).breakfast?.[0];
        expect(planned?.eaten).toBeUndefined();
        await setMealsConsumedInDB([planned?.entryId ?? ''], true);
        await updateIngredientInDB(saved.id, { ...oats, sugarFibre: {} });

        const day = await getMealPlanForDateFromDB(DATE);
        expect(day.breakfast?.[0]?.eaten?.sugarFibre).toEqual({
            sugar: { amount: 0.5, hasEstimate: false, isComplete: true }, fibre: { amount: 5, hasEstimate: true, isComplete: true },
        });
        expect(day.lunch?.[0]?.oneOff).toEqual(oneOff);
    });
});
