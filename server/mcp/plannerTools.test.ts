/**
 * @jest-environment node
 */
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { applyPreset, listPresets, savePreset } from './presetTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { getPlannerWeeks, plannerWeekStart, weekStartInstructions } from './weekTools';
import { addIngredient } from './writeTools';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;

const porridge = { id: 10, name: 'Porridge', servings: 2, totalCalories: 1000, totalProtein: 40, totalCarbs: 140, totalFat: 30, ingredients: [] };
const salad = { id: 11, name: 'Salad', servings: 1, totalCalories: 300, totalProtein: 10, totalCarbs: 20, totalFat: 15, ingredients: [] };
const oats = { id: 1, name: 'Oats', caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 60, fatPer100g: 7 };

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

// A fresh database per test, holding what a device pushed: Saturday is the shopping day.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.profile, '', { name: 'Me', settings: { weekStartDay: 6 } }),
        stored(DATA_KEYS.ingredients, '1', oats),
        stored(DATA_KEYS.dishes, '10', porridge),
        stored(DATA_KEYS.dishes, '11', salad),
        // Saturday 2026-12-19 starts a week: breakfast, then dinner on Monday.
        stored(DATA_KEYS.mealPlans, '2026-12-19', { breakfast: [{ entryId: 'e1', dishId: 10, servingsEaten: 2, consumedAt: null }] }),
        stored(DATA_KEYS.mealPlans, '2026-12-21', { dinner: [{ entryId: 'e2', dishId: 11, servingsEaten: 1, consumedAt: '2026-12-21T19:00:00.000Z' }] }),
    ]);
});

describe('get_planner_weeks', () => {
    it('counts weeks from the shopping day', async () => {
        // Monday 2026-12-14: this week began on Saturday the 12th.
        expect(await getPlannerWeeks(context, { today: '2026-12-14' })).toEqual({
            weekStartsOn: 'Saturday',
            today: '2026-12-14',
            thisWeek: { start: '2026-12-12', end: '2026-12-18' },
            nextWeek: { start: '2026-12-19', end: '2026-12-25' },
        });
        // On the shopping day itself a new week begins.
        expect(plannerWeekStart('2026-12-19', 6)).toBe('2026-12-19');
        expect(plannerWeekStart('2026-12-18', 1)).toBe('2026-12-14');
    });

    it('starts weeks on Monday without the setting, and refuses a wrong date', async () => {
        await pushRecords(context.db, ME, [{ key: DATA_KEYS.profile, part: '', value: JSON.stringify({ name: 'Me' }), updatedAt: 2000 }]);
        expect(await getPlannerWeeks(context, { today: '2026-12-17' })).toMatchObject({
            weekStartsOn: 'Monday', thisWeek: { start: '2026-12-14', end: '2026-12-20' },
        });
        await expect(getPlannerWeeks(context, { today: '17.12.2026' })).rejects.toThrow(ToolInputError);
    });
});

describe('week start in the instructions', () => {
    it('names the user\'s first and last weekday, so "this week" is not taken as Monday to Sunday', () => {
        expect(weekStartInstructions(6)).toContain('weeks start on Saturday');
        expect(weekStartInstructions(6)).toContain('Saturday-to-Friday week');
        expect(weekStartInstructions(0)).toContain('Sunday-to-Saturday week');
        expect(weekStartInstructions(1)).toContain('Monday-to-Sunday week');
    });
});

describe('add_ingredient', () => {
    it('saves an ingredient as the app stores it', async () => {
        const result = await addIngredient(context, {
            name: ' Skyr ', calories: 63, protein: 11, carbs: 4, fat: 0.2, gramsPerPackage: 500, pricePerPackage: 1.49,
        });
        expect(result).toEqual({ id: NOW, name: 'Skyr', per100g: { calories: 63, protein: 11, carbs: 4, fat: 0.2 } });
        const ingredients = await readList(context, DATA_KEYS.ingredients);
        expect(ingredients[1]).toEqual({
            id: NOW, name: 'Skyr', caloriesPer100g: 63, proteinPer100g: 11, carbsPer100g: 4, fatPer100g: 0.2,
            gramsPerPackage: 500, pricePerPackage: 1.49, pricePerKg: 2.98, gramsInStock: 0, storeSection: null,
            createdAt: new Date(NOW).toISOString(), updatedAt: new Date(NOW).toISOString(),
        });
    });

    it('refuses a name already used, and values 100 g cannot hold', async () => {
        await expect(addIngredient(context, { name: 'oats', calories: 1, protein: 1, carbs: 1, fat: 1 }))
            .rejects.toThrow('already exists, with the id 1');
        await expect(addIngredient(context, { name: 'Lard', calories: 950, protein: 0, carbs: 0, fat: 100 }))
            .rejects.toThrow(ToolInputError);
        await expect(addIngredient(context, { name: 'Odd', calories: 100, protein: 120, carbs: 0, fat: 0 }))
            .rejects.toThrow(ToolInputError);
    });
});

describe('week presets', () => {
    it('saves a week by the day\'s place in it, with each meal\'s portions, and lists it with its kcal', async () => {
        const saved = await savePreset(context, { name: 'Cut week', start: '2026-12-19' }) as { id: string };
        expect(saved).toMatchObject({ name: 'Cut week', start: '2026-12-19', plannedDays: 2 });

        const presets = await readList(context, DATA_KEYS.weekPresets);
        expect(presets[0]).toMatchObject({ id: saved.id, name: 'Cut week', days: { 0: { breakfast: [{ dishId: 10, servingsEaten: 2 }] }, 2: { dinner: [11] } } });

        expect(await listPresets(context)).toEqual({
            presets: [{
                id: saved.id,
                name: 'Cut week',
                days: [
                    { dayOfWeek: 0, meals: { breakfast: [{ dishId: 10, dish: 'Porridge', servingsEaten: 2, calories: 1000 }] }, calories: 1000 },
                    { dayOfWeek: 2, meals: { dinner: [{ dishId: 11, dish: 'Salad', calories: 300 }] }, calories: 300 },
                ],
                averageCaloriesPerPlannedDay: 650,
            }],
        });
    });

    it('refuses to save an empty week', async () => {
        await expect(savePreset(context, { name: 'Nothing', start: '2027-01-02' })).rejects.toThrow('no planned meals');
    });

    it('replaces the preset\'s days of a week, keeps the others, and leaves out deleted dishes', async () => {
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.weekPresets, 'p1', { id: 'p1', name: 'Old', createdAt: '', days: { 0: { lunch: [11, 99] }, 1: { breakfast: 10 } } }),
            stored(DATA_KEYS.mealPlans, '2026-12-26', { dinner: [{ entryId: 'x', dishId: 10, servingsEaten: 1, consumedAt: null }] }),
            stored(DATA_KEYS.mealPlans, '2026-12-28', { dinner: [{ entryId: 'y', dishId: 11, servingsEaten: 1, consumedAt: null }] }),
        ]);

        const result = await applyPreset(context, { presetId: 'p1', start: '2026-12-26' });
        expect(result).toEqual({ preset: 'Old', filledDays: ['2026-12-26', '2026-12-27'], missingDishIds: [99] });

        const plans = await readParts(context, DATA_KEYS.mealPlans, { from: '2026-12-26', to: '2027-01-01' });
        // Saturday's dinner made way for the preset's lunch; Monday was not in the preset and stays.
        expect(plans.get('2026-12-26')).toEqual({ lunch: [{ entryId: expect.any(String), dishId: 11, servingsEaten: 1, consumedAt: null }] });
        expect(plans.get('2026-12-27')).toEqual({ breakfast: [expect.objectContaining({ dishId: 10, servingsEaten: 1 })] });
        expect(plans.get('2026-12-28')).toEqual({ dinner: [expect.objectContaining({ entryId: 'y' })] });

        await expect(applyPreset(context, { presetId: 'nope', start: '2026-12-26' })).rejects.toThrow('No preset has the id nope');
    });
});
