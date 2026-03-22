// Pre-made meal plans with different calorie targets
// Users can select from these or create their own

import { FOOD_DATABASE, calculateMealTotals } from './foodDatabase';

// Days of the week
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Meal types
export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2'];

export const MEAL_TYPE_LABELS = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack1: 'Snack 1',
    snack2: 'Snack 2',
};

// Sample meal plans with different calorie targets
export const SAMPLE_MEAL_PLANS = [
    {
        id: 'plan_2293',
        name: 'Balanced Plan',
        targetCalories: 2293,
        meals: {
            Monday: { breakfast: 'muesli', lunch: 'bread', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'fruit' },
            Tuesday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'curry', snack1: 'yogurt', snack2: 'nuts' },
            Wednesday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'steak', snack1: 'proteinshake', snack2: 'fruit' },
            Thursday: { breakfast: 'muesli', lunch: 'bread', dinner: 'salmon', snack1: 'yogurt', snack2: 'nuts' },
            Friday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'ramen', snack1: 'proteinshake', snack2: 'fruit' },
            Saturday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'bolognese', snack1: 'yogurt', snack2: 'nuts' },
            Sunday: { breakfast: 'muesli', lunch: 'bread', dinner: 'curry', snack1: 'proteinshake', snack2: 'fruit' },
        },
    },
    {
        id: 'plan_1328',
        name: 'Light Cut Plan',
        targetCalories: 1328,
        meals: {
            Monday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'salmon', snack1: 'yogurt', snack2: null },
            Tuesday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'fruit', snack2: null },
            Wednesday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'salmon', snack1: 'yogurt', snack2: null },
            Thursday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'fruit', snack2: null },
            Friday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'salmon', snack1: 'yogurt', snack2: null },
            Saturday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'fruit', snack2: null },
            Sunday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'salmon', snack1: 'yogurt', snack2: null },
        },
    },
    {
        id: 'plan_2341',
        name: 'Muscle Gain',
        targetCalories: 2341,
        meals: {
            Monday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'steak', snack1: 'proteinshake', snack2: 'nuts' },
            Tuesday: { breakfast: 'oatmeal', lunch: 'bread', dinner: 'salmon', snack1: 'proteinshake', snack2: 'yogurt' },
            Wednesday: { breakfast: 'eggs', lunch: 'salad', dinner: 'curry', snack1: 'proteinshake', snack2: 'nuts' },
            Thursday: { breakfast: 'muesli', lunch: 'sandwich', dinner: 'steak', snack1: 'proteinshake', snack2: 'fruit' },
            Friday: { breakfast: 'eggs', lunch: 'bread', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'nuts' },
            Saturday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'salmon', snack1: 'proteinshake', snack2: 'yogurt' },
            Sunday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'ramen', snack1: 'proteinshake', snack2: 'nuts' },
        },
    },
    {
        id: 'plan_2584',
        name: 'High Carb',
        targetCalories: 2584,
        meals: {
            Monday: { breakfast: 'muesli', lunch: 'bread', dinner: 'ramen', snack1: 'fruit', snack2: 'yogurt' },
            Tuesday: { breakfast: 'oatmeal', lunch: 'sandwich', dinner: 'bolognese', snack1: 'fruit', snack2: 'proteinshake' },
            Wednesday: { breakfast: 'muesli', lunch: 'bread', dinner: 'curry', snack1: 'fruit', snack2: 'yogurt' },
            Thursday: { breakfast: 'oatmeal', lunch: 'sandwich', dinner: 'ramen', snack1: 'fruit', snack2: 'proteinshake' },
            Friday: { breakfast: 'muesli', lunch: 'bread', dinner: 'bolognese', snack1: 'fruit', snack2: 'yogurt' },
            Saturday: { breakfast: 'oatmeal', lunch: 'sandwich', dinner: 'curry', snack1: 'fruit', snack2: 'proteinshake' },
            Sunday: { breakfast: 'muesli', lunch: 'bread', dinner: 'ramen', snack1: 'fruit', snack2: 'yogurt' },
        },
    },
    {
        id: 'plan_2474',
        name: 'High Protein',
        targetCalories: 2474,
        meals: {
            Monday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'proteinshake', snack2: 'nuts' },
            Tuesday: { breakfast: 'eggs', lunch: 'salad', dinner: 'salmon', snack1: 'proteinshake', snack2: 'yogurt' },
            Wednesday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'proteinshake', snack2: 'nuts' },
            Thursday: { breakfast: 'eggs', lunch: 'salad', dinner: 'salmon', snack1: 'proteinshake', snack2: 'yogurt' },
            Friday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'proteinshake', snack2: 'nuts' },
            Saturday: { breakfast: 'eggs', lunch: 'salad', dinner: 'salmon', snack1: 'proteinshake', snack2: 'yogurt' },
            Sunday: { breakfast: 'eggs', lunch: 'salad', dinner: 'steak', snack1: 'proteinshake', snack2: 'nuts' },
        },
    },
    {
        id: 'plan_2926',
        name: 'Bulk Plan',
        targetCalories: 2926,
        meals: {
            Monday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'nuts' },
            Tuesday: { breakfast: 'muesli', lunch: 'bread', dinner: 'curry', snack1: 'proteinshake', snack2: 'yogurt' },
            Wednesday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'ramen', snack1: 'proteinshake', snack2: 'nuts' },
            Thursday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'steak', snack1: 'proteinshake', snack2: 'fruit' },
            Friday: { breakfast: 'muesli', lunch: 'bread', dinner: 'salmon', snack1: 'proteinshake', snack2: 'nuts' },
            Saturday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'yogurt' },
            Sunday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'curry', snack1: 'proteinshake', snack2: 'nuts' },
        },
    },
    {
        id: 'plan_3176',
        name: 'Max Bulk',
        targetCalories: 3176,
        meals: {
            Monday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'ramen', snack1: 'proteinshake', snack2: 'nuts' },
            Tuesday: { breakfast: 'muesli', lunch: 'bread', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'yogurt' },
            Wednesday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'curry', snack1: 'proteinshake', snack2: 'nuts' },
            Thursday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'steak', snack1: 'proteinshake', snack2: 'fruit' },
            Friday: { breakfast: 'muesli', lunch: 'bread', dinner: 'ramen', snack1: 'proteinshake', snack2: 'nuts' },
            Saturday: { breakfast: 'oatmeal', lunch: 'salad', dinner: 'bolognese', snack1: 'proteinshake', snack2: 'yogurt' },
            Sunday: { breakfast: 'eggs', lunch: 'sandwich', dinner: 'curry', snack1: 'proteinshake', snack2: 'nuts' },
        },
    },
];

/**
 * Calculate combined daily nutritional totals for one day's meals.
 * @param {object} dayMeals - Object mapping meal slots to food IDs
 * @returns {{calories: number, protein: number, carbs: number, fat: number}} Daily totals
 */
export const calculateDayTotals = (dayMeals) => {
    const foodIds = Object.values(dayMeals).filter(id => id !== null);
    return calculateMealTotals(foodIds);
};

/**
 * Calculate weekly average nutritional values for a meal plan.
 * @param {object} plan - Meal plan with meals keyed by day name
 * @returns {{calories: number, protein: number, carbs: number, fat: number}} Weekly averages
 */
export const calculateWeeklyAverage = (plan) => {
    const dailyTotals = DAYS.map(day => calculateDayTotals(plan.meals[day]));
    const totals = dailyTotals.reduce((acc, day) => ({
        calories: acc.calories + day.calories,
        protein: acc.protein + day.protein,
        carbs: acc.carbs + day.carbs,
        fat: acc.fat + day.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    return {
        calories: Math.round(totals.calories / 7),
        protein: Math.round(totals.protein / 7),
        carbs: Math.round(totals.carbs / 7),
        fat: Math.round(totals.fat / 7),
    };
};

/**
 * Create an empty meal plan template with null slots for all days.
 * @param {string} name - Name for the new meal plan
 * @param {number} targetCalories - Daily calorie target
 * @returns {object} Empty meal plan object
 */
export const createEmptyMealPlan = (name, targetCalories) => ({
    id: `plan_${Date.now()}`,
    name,
    targetCalories,
    isCustom: true,
    meals: DAYS.reduce((acc, day) => {
        acc[day] = { breakfast: null, lunch: null, dinner: null, snack1: null, snack2: null };
        return acc;
    }, {}),
});

export default SAMPLE_MEAL_PLANS;
