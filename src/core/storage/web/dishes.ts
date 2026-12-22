import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, nextId } from './keys';
import type { Dish, DishIngredient, DishInput, Ingredient, SaveResult } from '../types';
import { storedDishImage } from '../storedDishImage';
import { readDishMealKind } from '@core/utils/dishMealKind';

const logger = createLogger('WebDB:dishes');

type DishTotals = Pick<Dish, 'totalCalories' | 'totalProtein' | 'totalCarbs' | 'totalFat' | 'totalPrice'>;

/**
 * Add up a recipe's nutrition and price from its ingredient lines.
 * Lines whose ingredient no longer exists are skipped.
 * @param items - Ingredient lines with grams
 * @param allIngredients - Every stored ingredient
 * @returns Totals for the whole recipe
 */
const computeDishTotals = (items: DishIngredient[], allIngredients: Ingredient[]): DishTotals => {
    const totals: DishTotals = { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0 };
    for (const item of items) {
        const ingredient = allIngredients.find(i => i.id === item.ingredientId);
        if (ingredient) {
            const multiplier = item.grams / 100;
            totals.totalCalories += ingredient.caloriesPer100g * multiplier;
            totals.totalProtein += ingredient.proteinPer100g * multiplier;
            totals.totalCarbs += ingredient.carbsPer100g * multiplier;
            totals.totalFat += ingredient.fatPer100g * multiplier;
            totals.totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
        }
    }
    return totals;
};

// Dishes stored before pictures or meal kinds existed have no `image` or `mealKind`; they read as having none.
const withImageField = (dish: Dish): Dish => ({ ...dish, image: dish.image ?? null, mealKind: readDishMealKind(dish.mealKind) });

// ==================== DISHES ====================

/**
 * Saves a new dish with its ingredients to AsyncStorage.
 * @param dish - Dish data including name, servings, and ingredients array
 * @returns Result with success flag and inserted ID
 */
export const saveDishToDB = async (dish: DishInput): Promise<SaveResult<number>> => {
    try {
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        const dishes: Dish[] = dishesJson ? JSON.parse(dishesJson) : [];

        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const allIngredients: Ingredient[] = ingredientsJson ? JSON.parse(ingredientsJson) : [];

        const { totalCalories, totalProtein, totalCarbs, totalFat, totalPrice } = computeDishTotals(dish.ingredients, allIngredients);

        const newDish: Dish = {
            id: nextId(dishes, Date.now()),
            name: dish.name,
            servings: dish.servings || 1,
            ingredients: dish.ingredients,
            totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
            image: storedDishImage(dish.image),
            pendingImage: storedDishImage(dish.pendingImage),
            mealKind: readDishMealKind(dish.mealKind),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        dishes.push(newDish);
        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(dishes));
        return { success: true, id: newDish.id };
    } catch (error) {
        logger.error('Error saving dish:', error);
        return { success: false, error };
    }
};

/**
 * Loads all dishes from AsyncStorage.
 * @returns Array of dish objects
 */
export const loadAllDishesFromDB = async (): Promise<Dish[]> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        return json ? (JSON.parse(json) as Dish[]).map(withImageField) : [];
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

/**
 * Retrieves a single dish by its ID.
 * @param id - The dish ID
 * @returns The dish object, or null if not found
 */
export const getDishByIdFromDB = async (id: number): Promise<Dish | null> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!json) return null;
        const dishes = JSON.parse(json) as Dish[];
        const found = dishes.find(d => d.id === id);
        return found ? withImageField(found) : null;
    } catch (error) {
        logger.error('Error getting dish:', error);
        return null;
    }
};

/**
 * Updates an existing dish and recalculates macro totals.
 * @param id - The dish ID to update
 * @param dish - Updated dish data including ingredients array
 * @returns True if updated successfully, false on error
 */
export const updateDishInDB = async (id: number, dish: DishInput): Promise<boolean> => {
    try {
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!dishesJson) return false;

        const dishes = JSON.parse(dishesJson) as Dish[];
        const index = dishes.findIndex(d => d.id === id);
        if (index === -1) return false;

        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const allIngredients: Ingredient[] = ingredientsJson ? JSON.parse(ingredientsJson) : [];

        const { totalCalories, totalProtein, totalCarbs, totalFat, totalPrice } = computeDishTotals(dish.ingredients, allIngredients);

        const stored = dishes[index] as Dish;
        dishes[index] = {
            ...stored,
            // Left out, the picture stays as it is; null removes it.
            image: dish.image === undefined ? (stored.image ?? null) : storedDishImage(dish.image),
            pendingImage: dish.pendingImage === undefined ? (stored.pendingImage ?? null) : storedDishImage(dish.pendingImage),
            // The same for the meal it is filed under (#341).
            mealKind: readDishMealKind(dish.mealKind === undefined ? stored.mealKind : dish.mealKind),
            name: dish.name,
            servings: dish.servings || 1,
            ingredients: dish.ingredients,
            totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
            updatedAt: new Date().toISOString(),
        };

        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(dishes));
        return true;
    } catch (error) {
        logger.error('Error updating dish:', error);
        return false;
    }
};

/**
 * Recalculates the stored totals of every dish that uses an ingredient, after that ingredient's
 * values changed. Without this a dish keeps the calories it had when it was last saved.
 * @param ingredientId - The ingredient whose values changed
 * @returns True if the affected dishes were updated (or none use it), false on error
 */
export const refreshDishTotalsForIngredientInDB = async (ingredientId: number): Promise<boolean> => {
    try {
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!dishesJson) return true;
        const dishes = JSON.parse(dishesJson) as Dish[];

        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const allIngredients: Ingredient[] = ingredientsJson ? JSON.parse(ingredientsJson) : [];

        let changedAny = false;
        const refreshed = dishes.map(dish => {
            const usesIngredient = dish.ingredients.some(line => line.ingredientId === ingredientId);
            if (!usesIngredient) return dish;
            changedAny = true;
            return {
                ...dish,
                ...computeDishTotals(dish.ingredients, allIngredients),
                updatedAt: new Date().toISOString(),
            };
        });

        // Writing only when something changed keeps the sync from seeing a change that is none.
        if (changedAny) {
            await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(refreshed));
        }
        return true;
    } catch (error) {
        logger.error('Error refreshing dish totals:', error);
        return false;
    }
};

/**
 * Deletes a dish from AsyncStorage by ID.
 * @param id - The dish ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteDishFromDB = async (id: number): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!json) return false;

        const dishes = JSON.parse(json) as Dish[];
        const filtered = dishes.filter(d => d.id !== id);

        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting dish:', error);
        return false;
    }
};
