// Dummy food database with nutritional values.
// Predates the ingredient and dish tables in storage and is imported by nothing
// but its own tests: kept as known dead code until it is removed deliberately.

import type { Nutrition } from '@core/calculations';

/** The meal a food belongs to. */
export type FoodCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** Calories and macros of a food or a meal; the static database has no prices. */
export type FoodNutrition = Omit<Nutrition, 'price'>;

/** One food with the nutrition of a single serving. */
export interface Food extends FoodNutrition {
    id: string;
    name: string;
    category: FoodCategory;
    /** Serving size in grams. */
    servingSize: number;
}

/** Static food database keyed by food ID. */
export const FOOD_DATABASE = {
    // Breakfast items
    muesli: {
        id: 'muesli',
        name: 'Müsli with Milk',
        category: 'breakfast',
        servingSize: 100, // grams
        calories: 380,
        protein: 12,
        carbs: 65,
        fat: 8,
    },
    oatmeal: {
        id: 'oatmeal',
        name: 'Oatmeal',
        category: 'breakfast',
        servingSize: 100,
        calories: 350,
        protein: 13,
        carbs: 60,
        fat: 7,
    },
    eggs: {
        id: 'eggs',
        name: 'Scrambled Eggs (3)',
        category: 'breakfast',
        servingSize: 150,
        calories: 280,
        protein: 21,
        carbs: 3,
        fat: 21,
    },

    // Lunch items
    bread: {
        id: 'bread',
        name: 'Bread with Cheese',
        category: 'lunch',
        servingSize: 150,
        calories: 420,
        protein: 18,
        carbs: 48,
        fat: 16,
    },
    salad: {
        id: 'salad',
        name: 'Chicken Salad',
        category: 'lunch',
        servingSize: 300,
        calories: 350,
        protein: 35,
        carbs: 12,
        fat: 18,
    },
    sandwich: {
        id: 'sandwich',
        name: 'Turkey Sandwich',
        category: 'lunch',
        servingSize: 200,
        calories: 380,
        protein: 28,
        carbs: 42,
        fat: 12,
    },

    // Dinner items
    bolognese: {
        id: 'bolognese',
        name: 'Spaghetti Bolognese',
        category: 'dinner',
        servingSize: 400,
        calories: 620,
        protein: 32,
        carbs: 72,
        fat: 22,
    },
    curry: {
        id: 'curry',
        name: 'Indian Curry with Rice',
        category: 'dinner',
        servingSize: 450,
        calories: 580,
        protein: 24,
        carbs: 68,
        fat: 24,
    },
    steak: {
        id: 'steak',
        name: 'Steak with Vegetables',
        category: 'dinner',
        servingSize: 350,
        calories: 520,
        protein: 45,
        carbs: 18,
        fat: 30,
    },
    salmon: {
        id: 'salmon',
        name: 'Grilled Salmon',
        category: 'dinner',
        servingSize: 300,
        calories: 480,
        protein: 42,
        carbs: 8,
        fat: 28,
    },
    ramen: {
        id: 'ramen',
        name: 'Ramen Bowl',
        category: 'dinner',
        servingSize: 500,
        calories: 650,
        protein: 28,
        carbs: 78,
        fat: 24,
    },

    // Snacks
    proteinshake: {
        id: 'proteinshake',
        name: 'Protein Shake',
        category: 'snack',
        servingSize: 300,
        calories: 220,
        protein: 30,
        carbs: 12,
        fat: 5,
    },
    fruit: {
        id: 'fruit',
        name: 'Mixed Fruits',
        category: 'snack',
        servingSize: 200,
        calories: 120,
        protein: 2,
        carbs: 28,
        fat: 1,
    },
    nuts: {
        id: 'nuts',
        name: 'Mixed Nuts',
        category: 'snack',
        servingSize: 50,
        calories: 290,
        protein: 8,
        carbs: 10,
        fat: 26,
    },
    yogurt: {
        id: 'yogurt',
        name: 'Greek Yogurt',
        category: 'snack',
        servingSize: 150,
        calories: 130,
        protein: 15,
        carbs: 8,
        fat: 4,
    },
} satisfies Record<string, Food>;

/** The ID of a food in the static database. */
export type FoodId = keyof typeof FOOD_DATABASE;

// The same table, looked up by an arbitrary string that may not be a known ID.
const FOODS_BY_ID: Partial<Record<string, Food>> = FOOD_DATABASE;

/**
 * Get all food items belonging to a specific category.
 * @param category - Food category (e.g. 'breakfast', 'lunch', 'dinner', 'snack')
 * @returns Filtered food items
 */
export const getFoodsByCategory = (category: string): Food[] => {
    return getAllFoods().filter(food => food.category === category);
};

/**
 * Get all food items from the database.
 * @returns All food items
 */
export const getAllFoods = (): Food[] => Object.values(FOOD_DATABASE);

/**
 * Calculate combined nutritional totals for a list of food IDs.
 * @param foodIds - Array of food database IDs; unknown IDs are skipped
 * @returns Combined totals
 */
export const calculateMealTotals = (foodIds: readonly string[]): FoodNutrition => {
    const totals: FoodNutrition = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    for (const foodId of foodIds) {
        const food = FOODS_BY_ID[foodId];
        if (food) {
            totals.calories += food.calories;
            totals.protein += food.protein;
            totals.carbs += food.carbs;
            totals.fat += food.fat;
        }
    }
    return totals;
};

export default FOOD_DATABASE;
