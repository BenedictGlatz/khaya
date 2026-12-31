/**
 * @jest-environment node
 */
// Sugar and fibre over MCP (#567, ADR 0079): reading them, and setting them as estimates.
import type { SugarFibre } from '@core/calculations';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import { updateIngredient } from './editTools';
import { addOneOffMeal } from './mealTools';
import { setIngredientMicronutrients } from './micronutrientTools';
import { getWeekPlan, listDishes, listIngredients } from './readTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';
import { addIngredient } from './writeTools';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;
const DATE = '2027-01-15';

const oats = {
    id: 1, name: 'Oats', caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 59, fatPer100g: 7, gramsPerPackage: 500, pricePerPackage: 1,
    pricePerKg: 2, storeSection: null, sugarFibre: { sugar: { amount: 1, origin: 'typed' } },
};
const porridge = {
    id: 7, name: 'Porridge', servings: 1, totalCalories: 370, totalProtein: 13, totalCarbs: 59, totalFat: 7, totalPrice: 0.2,
    ingredients: [{ ingredientId: 1, grams: 100 }],
};

let context: ToolContext;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    const day = { breakfast: [{ entryId: 'e1', dishId: 7, servingsEaten: 2, consumedAt: null }] };
    await pushRecords(db, ME, [
        { key: DATA_KEYS.ingredients, part: '1', value: JSON.stringify(oats), updatedAt: 1000 },
        { key: DATA_KEYS.dishes, part: '7', value: JSON.stringify(porridge), updatedAt: 1000 },
        { key: DATA_KEYS.mealPlans, part: DATE, value: JSON.stringify(day), updatedAt: 1000 },
    ]);
});

const stored = async (id: number): Promise<SugarFibre | undefined> => {
    const { ingredients } = (await listIngredients(context)) as { ingredients: { id: number; sugarFibrePer100g: SugarFibre }[] };
    return ingredients.find(entry => entry.id === id)?.sugarFibrePer100g;
};

describe('sugar and fibre over MCP', () => {
    it('sets estimates beside vitamins, and keeps what the user typed', async () => {
        const result = await setIngredientMicronutrients(context, { ingredients: [{ id: 1, values: { sugar: 3, fibre: 10, iron: 4 } }] });
        expect(result).toEqual({ changed: 1, keptTyped: [{ id: 1, name: 'Oats', nutrients: ['sugar'] }] });
        expect(await stored(1)).toEqual({ sugar: { amount: 1, origin: 'typed' }, fibre: { amount: 10, origin: 'estimate' } });

        // A later estimate of a vitamin leaves them alone, and so does a correction of the macros.
        await setIngredientMicronutrients(context, { ingredients: [{ id: 1, values: { zinc: 3 } }] });
        await updateIngredient(context, { id: 1, carbs: 60 });
        expect(await stored(1)).toEqual({ sugar: { amount: 1, origin: 'typed' }, fibre: { amount: 10, origin: 'estimate' } });
        await expect(setIngredientMicronutrients(context, { ingredients: [{ id: 1, values: { fibre: 101 } }] })).rejects.toThrow(ToolInputError);
    });

    it('takes them with a new ingredient, and leaves unknown what is not given', async () => {
        const { id } = (await addIngredient(context, { name: 'Jam', calories: 250, protein: 0, carbs: 60, fat: 0, sugar: 58 })) as { id: number };
        expect(await stored(id)).toEqual({ sugar: { amount: 58, origin: 'estimate' } });
        await expect(addIngredient(context, { name: 'Salt', calories: 0, protein: 0, carbs: 0, fat: 0, sugar: -1 })).rejects.toThrow(ToolInputError);
    });

    it('shows them for a dish, a meal and the day, and says what is missing', async () => {
        const { dishes } = (await listDishes(context)) as { dishes: { perServing: object }[] };
        expect(dishes[0]?.perServing).toMatchObject({ sugar: { grams: 1 } });
        expect(dishes[0]?.perServing).not.toHaveProperty('fibre');

        await addOneOffMeal(context, { date: DATE, slot: 'lunch', name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30, fibre: 6 });
        const { days } = (await getWeekPlan(context, { start: DATE, days: 1 })) as {
            days: { meals: Record<string, object[]>; total: object }[];
        };
        expect(days[0]?.meals.breakfast?.[0]).toMatchObject({ sugar: { grams: 2 } });
        expect(days[0]?.meals.lunch?.[0]).toMatchObject({ fibre: { grams: 6, estimated: true } });
        expect(days[0]?.total).toMatchObject({
            sugar: { grams: 2, incomplete: true, mealsWithoutValue: 1 },
            fibre: { grams: 6, estimated: true, incomplete: true, mealsWithoutValue: 1 },
        });
    });
});
