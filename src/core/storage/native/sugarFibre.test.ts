// Sugar and fibre on the native backend (#567, ADR 0079), against a real in-memory SQLite.
// web/sugarFibre.test.ts takes the same steps.
import type { IngredientInput } from '../types';
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Connection from './connection';
import type * as Dishes from './dishes';
import type * as Ingredients from './ingredients';
import type * as MealPlans from './mealPlans';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

// Loaded per test, after the database for it exists.
const load = () => ({
    connection: jest.requireActual<typeof Connection>('./connection'),
    dishes: jest.requireActual<typeof Dishes>('./dishes'),
    ingredients: jest.requireActual<typeof Ingredients>('./ingredients'),
    mealPlans: jest.requireActual<typeof MealPlans>('./mealPlans'),
});

const DATE = '2026-03-02';
const oats: IngredientInput = {
    name: 'Oats', gramsPerPackage: 500, caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 59, fatPer100g: 7, pricePerPackage: 1,
};
const sugarFibre = { sugar: { amount: 1, origin: 'typed' as const }, fibre: { amount: 10, origin: 'estimate' as const } };

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native sugar and fibre', () => {
    it('stores them, keeps them when an update leaves them out, and clears them with an empty set', async () => {
        const { ingredients } = load();
        const saved = await ingredients.saveIngredientToDB({ ...oats, sugarFibre });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const stored = async () => (await ingredients.getIngredientByIdFromDB(saved.id))?.sugarFibre;

        await ingredients.updateIngredientInDB(saved.id, { ...oats, name: 'Rolled oats' });
        expect(await stored()).toEqual(sugarFibre);
        await ingredients.updateIngredientInDB(saved.id, { ...oats, sugarFibre: {} });
        expect(await stored()).toEqual({});
        await ingredients.saveIngredientToDB(oats);
        expect((await ingredients.loadAllIngredientsFromDB()).find(entry => entry.name === 'Oats' && entry.id !== saved.id)?.sugarFibre).toBeUndefined();
    });

    it('keeps an eaten meal\'s as they were, and a one-off meal\'s own', async () => {
        const { dishes, ingredients, mealPlans } = load();
        const saved = await ingredients.saveIngredientToDB({ ...oats, sugarFibre });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const porridge = await dishes.saveDishToDB({ name: 'Porridge', servings: 1, ingredients: [{ ingredientId: saved.id, grams: 50 }] });
        if (!porridge.success) throw new Error('saving the dish failed');
        await mealPlans.saveMealPlanItemToDB(DATE, 'breakfast', porridge.id);
        const oneOff = { name: 'Bar', calories: 200, protein: 5, carbs: 30, fat: 5, sugarFibre: { sugar: { amount: 12, origin: 'typed' as const } } };
        await mealPlans.saveOneOffMealToDB(DATE, 'lunch', oneOff);

        const planned = (await mealPlans.getMealPlanForDateFromDB(DATE)).breakfast?.[0];
        expect(planned?.eaten).toBeUndefined();
        await mealPlans.setMealsConsumedInDB([planned?.entryId ?? ''], true);
        await ingredients.updateIngredientInDB(saved.id, { ...oats, sugarFibre: {} });

        const day = await mealPlans.getMealPlanForDateFromDB(DATE);
        expect(day.breakfast?.[0]?.eaten?.sugarFibre).toEqual({
            sugar: { amount: 0.5, hasEstimate: false, isComplete: true }, fibre: { amount: 5, hasEstimate: true, isComplete: true },
        });
        expect(day.lunch?.[0]?.oneOff).toEqual(oneOff);
    });

    it('adds the columns to a database from before and keeps its rows', async () => {
        await load().connection.getDatabase();
        mockDatabase.sqlite.exec(`
            ALTER TABLE ingredients DROP COLUMN sugar_fibre_json;
            ALTER TABLE meal_plans DROP COLUMN one_off_sugar_fibre_json;
            INSERT INTO ingredients (id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, grams_per_package,
                price_per_package, micronutrients_json, created_at, updated_at)
                VALUES (1, 'Old rice', 350, 7, 78, 1, 500, 1, '{"iron":{"amount":2,"origin":"typed"}}', '', '');
            INSERT INTO meal_plans (id, date, meal_slot, one_off_name, one_off_calories) VALUES (5, '${DATE}', 'lunch', 'Döner', 700);
        `);
        jest.resetModules();
        const { ingredients, mealPlans } = load();
        const rice = await ingredients.getIngredientByIdFromDB(1);
        expect(rice).toMatchObject({ name: 'Old rice', micronutrients: { iron: { amount: 2, origin: 'typed' } } });
        expect(rice?.sugarFibre).toBeUndefined();
        const doener = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0];
        expect(doener).toMatchObject({ entryId: '5', calories: 700 });
        expect(doener?.oneOff?.sugarFibre).toBeUndefined();
        await ingredients.updateIngredientInDB(1, { ...oats, sugarFibre });
        expect((await ingredients.getIngredientByIdFromDB(1))?.sugarFibre).toEqual(sugarFibre);
    });
});
