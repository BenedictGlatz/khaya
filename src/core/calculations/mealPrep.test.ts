import { findMealPreps, mealPrepRoles } from './mealPrep';
import type { PrepDish, PrepMeal } from './mealPrep';

const RICE = 1;
const TOFU = 2;
const CHEESE = 3;

// Chili for 2: 200 g rice and 400 g tofu, so 100 g and 200 g a portion.
const chili: PrepDish = {
    id: 7, servings: 2, totalCalories: 1600, totalProtein: 90, totalCarbs: 150, totalFat: 50, totalPrice: 4,
    ingredients: [{ ingredientId: RICE, grams: 200 }, { ingredientId: TOFU, grams: 400 }],
};
const curry: PrepDish = { ...chili, id: 8 };

let nextId = 0;
const meal = (date: string, extra: Partial<PrepMeal> = {}): PrepMeal => ({
    date, slot: 'dinner', entryId: `e${++nextId}`, dishId: 7, servingsEaten: 1, ...extra,
});

describe('findMealPreps', () => {
    it('cooks the same dish in the same slot on following days once, on the first day', () => {
        const meals = [meal('2026-12-20'), meal('2026-12-19'), meal('2026-12-21', { servingsEaten: 1.5 })];
        const [prep, ...rest] = findMealPreps(meals, [chili]);
        expect(rest).toEqual([]);
        expect(prep).toMatchObject({
            dishId: 7, slot: 'dinner', cookDate: '2026-12-19', dates: ['2026-12-19', '2026-12-20', '2026-12-21'], portions: 3.5,
        });
        expect(prep?.lines).toEqual([{ ingredientId: RICE, grams: 350 }, { ingredientId: TOFU, grams: 700 }]);
    });

    it('leaves out a recipe of one portion, which is made fresh each time', () => {
        const muesli: PrepDish = { ...chili, servings: 1 };
        expect(findMealPreps([meal('2026-12-19'), meal('2026-12-20')], [muesli])).toEqual([]);
        const marked = meal('2026-12-20', { freshlyCooked: true });
        expect(mealPrepRoles([meal('2026-12-19'), marked], [muesli]).size).toBe(0);
    });

    it('crosses a month end', () => {
        expect(findMealPreps([meal('2026-12-31'), meal('2027-01-01')], [chili])[0]?.dates).toEqual(['2026-12-31', '2027-01-01']);
    });

    it('cooks each meal with its own tuning', () => {
        const tuned = meal('2026-12-20', { tuning: { [String(RICE)]: 50, [String(CHEESE)]: 30 } });
        expect(findMealPreps([meal('2026-12-19'), tuned], [chili])[0]?.lines).toEqual([
            { ingredientId: RICE, grams: 150 },
            { ingredientId: TOFU, grams: 400 },
            { ingredientId: CHEESE, grams: 30 },
        ]);
    });

    it('is no prep for a gap, another slot, another dish, a single day, a one-off or a deleted dish', () => {
        const meals = [
            meal('2026-12-19'), meal('2026-12-21'),
            meal('2026-12-19', { slot: 'lunch' }), meal('2026-12-20', { slot: 'lunch', dishId: 8 }),
            meal('2026-12-23'), meal('2026-12-23'),
            meal('2026-12-25', { dishId: null, oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } }),
            meal('2026-12-26', { dishId: null, oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } }),
            meal('2026-12-27', { dishId: 99 }), meal('2026-12-28', { dishId: 99 }),
        ];
        expect(findMealPreps(meals, [chili, curry])).toEqual([]);
    });

    it('starts a new cook at a meal cooked fresh', () => {
        const meals = [meal('2026-12-19'), meal('2026-12-20'), meal('2026-12-21', { freshlyCooked: true }), meal('2026-12-22')];
        expect(findMealPreps(meals, [chili]).map(prep => [prep.cookDate, prep.dates.length])).toEqual([
            ['2026-12-19', 2],
            ['2026-12-21', 2],
        ]);
    });
});

describe('mealPrepRoles', () => {
    it('marks the cooking day and the days eaten from it', () => {
        const saturday = meal('2026-12-19');
        const sunday = meal('2026-12-20');
        const roles = mealPrepRoles([saturday, sunday, meal('2026-12-24')], [chili]);
        expect(roles.get(saturday.entryId)?.kind).toBe('cook');
        expect(roles.get(sunday.entryId)?.kind).toBe('prepped');
        expect(roles.size).toBe(2);
    });

    it('marks a meal cooked fresh when the day before had the same dish, so it can be undone', () => {
        const saturday = meal('2026-12-19');
        const sunday = meal('2026-12-20', { freshlyCooked: true });
        const monday = meal('2026-12-21');
        const roles = mealPrepRoles([saturday, sunday], [chili]);
        expect(roles.get(sunday.entryId)).toEqual({ kind: 'fresh', previousDate: '2026-12-19' });
        expect(roles.has(saturday.entryId)).toBe(false);

        // Cooked fresh and the start of a prep of its own.
        expect(mealPrepRoles([saturday, sunday, monday], [chili]).get(sunday.entryId)).toMatchObject({ kind: 'cook', previousDate: '2026-12-19' });
    });

    it('ignores a fresh mark with nothing to take from', () => {
        expect(mealPrepRoles([meal('2026-12-19', { freshlyCooked: true })], [chili]).size).toBe(0);
    });
});
