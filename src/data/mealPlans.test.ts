import {
    DAYS,
    SAMPLE_MEAL_PLANS,
    calculateDayTotals,
    calculateWeeklyAverage,
    createEmptyMealPlan,
} from './mealPlans';
import type { SampleMealPlan } from './mealPlans';
import { FOOD_DATABASE } from '@data/foodDatabase';

describe('calculateDayTotals', () => {
    it('sums totals for a day with all meals', () => {
        const dayMeals = { breakfast: 'muesli', lunch: 'salad', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'fruit' };
        const totals = calculateDayTotals(dayMeals);
        const expected = FOOD_DATABASE.muesli.calories + FOOD_DATABASE.salad.calories +
            FOOD_DATABASE.bolognese.calories + FOOD_DATABASE.proteinshake.calories + FOOD_DATABASE.fruit.calories;
        expect(totals.calories).toBe(expected);
    });

    it('handles null meal slots', () => {
        const dayMeals = { breakfast: 'oatmeal', lunch: null, dinner: 'salmon', snack1: null, snack2: null };
        const totals = calculateDayTotals(dayMeals);
        expect(totals.calories).toBe(FOOD_DATABASE.oatmeal.calories + FOOD_DATABASE.salmon.calories);
    });

    it('returns zeros for a day with all null meals', () => {
        const dayMeals = { breakfast: null, lunch: null, dinner: null, snack1: null, snack2: null };
        const totals = calculateDayTotals(dayMeals);
        expect(totals.calories).toBe(0);
    });
});

// The first sample plan; failing loudly here beats a confusing failure later.
const firstSamplePlan = (): SampleMealPlan => {
    const plan = SAMPLE_MEAL_PLANS[0];
    if (!plan) {
        throw new Error('SAMPLE_MEAL_PLANS is empty');
    }
    return plan;
};

describe('calculateWeeklyAverage', () => {
    it('returns averaged macros for a sample plan', () => {
        const plan = firstSamplePlan();
        const avg = calculateWeeklyAverage(plan);
        expect(avg.calories).toBeGreaterThan(0);
        expect(avg.protein).toBeGreaterThan(0);
        expect(avg.carbs).toBeGreaterThan(0);
        expect(avg.fat).toBeGreaterThan(0);
    });

    it('returns rounded integer values', () => {
        const plan = firstSamplePlan();
        const avg = calculateWeeklyAverage(plan);
        expect(avg.calories).toBe(Math.round(avg.calories));
        expect(avg.protein).toBe(Math.round(avg.protein));
    });
});

describe('createEmptyMealPlan', () => {
    it('creates a plan with the given name and target', () => {
        const plan = createEmptyMealPlan('Test Plan', 2000);
        expect(plan.name).toBe('Test Plan');
        expect(plan.targetCalories).toBe(2000);
        expect(plan.isCustom).toBe(true);
    });

    it('has all 7 days', () => {
        const plan = createEmptyMealPlan('Plan', 2000);
        DAYS.forEach(day => {
            expect(plan.meals[day]).toBeDefined();
        });
    });

    it('all meal slots are null in empty plan', () => {
        const plan = createEmptyMealPlan('Plan', 2000);
        DAYS.forEach(day => {
            Object.values(plan.meals[day]).forEach(meal => {
                expect(meal).toBeNull();
            });
        });
    });
});
