/**
 * Database Seeding Script
 * Run this to populate the database with sample ingredients and dishes
 */

import { saveIngredient, saveDish } from '@core/storage';
import { createLogger } from '@core/logger';

const logger = createLogger('Seed');

// Sample ingredients with realistic nutritional data
const sampleIngredients = [
    // Proteins
    { name: 'Chicken Breast', gramsPerPackage: 500, gramsInStock: 1000, caloriesPer100g: 165, proteinPer100g: 31, carbsPer100g: 0, fatPer100g: 3.6, pricePerPackage: 6.99 },
    { name: 'Ground Beef (Lean)', gramsPerPackage: 500, gramsInStock: 500, caloriesPer100g: 250, proteinPer100g: 26, carbsPer100g: 0, fatPer100g: 15, pricePerPackage: 5.49 },
    { name: 'Salmon Fillet', gramsPerPackage: 400, gramsInStock: 400, caloriesPer100g: 208, proteinPer100g: 20, carbsPer100g: 0, fatPer100g: 13, pricePerPackage: 9.99 },
    { name: 'Eggs (Large)', gramsPerPackage: 600, gramsInStock: 600, caloriesPer100g: 155, proteinPer100g: 13, carbsPer100g: 1.1, fatPer100g: 11, pricePerPackage: 2.99 },
    { name: 'Greek Yogurt', gramsPerPackage: 500, gramsInStock: 1000, caloriesPer100g: 59, proteinPer100g: 10, carbsPer100g: 3.6, fatPer100g: 0.4, pricePerPackage: 2.49 },
    { name: 'Tofu', gramsPerPackage: 400, gramsInStock: 400, caloriesPer100g: 76, proteinPer100g: 8, carbsPer100g: 1.9, fatPer100g: 4.8, pricePerPackage: 1.99 },

    // Carbs
    { name: 'Basmati Rice', gramsPerPackage: 1000, gramsInStock: 2000, caloriesPer100g: 130, proteinPer100g: 2.7, carbsPer100g: 28, fatPer100g: 0.3, pricePerPackage: 3.99 },
    { name: 'Spaghetti', gramsPerPackage: 500, gramsInStock: 1000, caloriesPer100g: 131, proteinPer100g: 5, carbsPer100g: 25, fatPer100g: 0.5, pricePerPackage: 1.49 },
    { name: 'Sweet Potatoes', gramsPerPackage: 1000, gramsInStock: 1500, caloriesPer100g: 86, proteinPer100g: 1.6, carbsPer100g: 20, fatPer100g: 0.1, pricePerPackage: 2.99 },
    { name: 'Oats', gramsPerPackage: 500, gramsInStock: 1000, caloriesPer100g: 389, proteinPer100g: 17, carbsPer100g: 66, fatPer100g: 7, pricePerPackage: 2.49 },
    { name: 'Whole Wheat Bread', gramsPerPackage: 500, gramsInStock: 500, caloriesPer100g: 247, proteinPer100g: 13, carbsPer100g: 41, fatPer100g: 3.4, pricePerPackage: 2.19 },
    { name: 'Quinoa', gramsPerPackage: 500, gramsInStock: 500, caloriesPer100g: 120, proteinPer100g: 4.4, carbsPer100g: 21, fatPer100g: 1.9, pricePerPackage: 4.99 },

    // Vegetables
    { name: 'Broccoli', gramsPerPackage: 500, gramsInStock: 1000, caloriesPer100g: 34, proteinPer100g: 2.8, carbsPer100g: 7, fatPer100g: 0.4, pricePerPackage: 1.99 },
    { name: 'Spinach', gramsPerPackage: 300, gramsInStock: 600, caloriesPer100g: 23, proteinPer100g: 2.9, carbsPer100g: 3.6, fatPer100g: 0.4, pricePerPackage: 1.79 },
    { name: 'Tomatoes', gramsPerPackage: 500, gramsInStock: 500, caloriesPer100g: 18, proteinPer100g: 0.9, carbsPer100g: 3.9, fatPer100g: 0.2, pricePerPackage: 2.49 },
    { name: 'Bell Peppers', gramsPerPackage: 400, gramsInStock: 800, caloriesPer100g: 31, proteinPer100g: 1, carbsPer100g: 6, fatPer100g: 0.3, pricePerPackage: 2.99 },
    { name: 'Onions', gramsPerPackage: 1000, gramsInStock: 1000, caloriesPer100g: 40, proteinPer100g: 1.1, carbsPer100g: 9, fatPer100g: 0.1, pricePerPackage: 1.49 },

    // Fats and Others
    { name: 'Olive Oil', gramsPerPackage: 500, gramsInStock: 500, caloriesPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100, pricePerPackage: 6.99 },
    { name: 'Cheddar Cheese', gramsPerPackage: 200, gramsInStock: 400, caloriesPer100g: 403, proteinPer100g: 25, carbsPer100g: 1.3, fatPer100g: 33, pricePerPackage: 3.49 },
    { name: 'Almonds', gramsPerPackage: 200, gramsInStock: 400, caloriesPer100g: 579, proteinPer100g: 21, carbsPer100g: 22, fatPer100g: 50, pricePerPackage: 4.99 },
];

// Sample dishes with ingredient combinations
const createSampleDishes = (ingredientIds) => {
    // Note: ingredientIds should be the actual IDs returned from saving ingredients
    return [
        {
            name: 'Grilled Chicken with Rice & Broccoli',
            servings: 2,
            ingredients: [
                { ingredientId: ingredientIds[0], grams: 300 }, // Chicken Breast
                { ingredientId: ingredientIds[6], grams: 150 }, // Rice
                { ingredientId: ingredientIds[12], grams: 200 }, // Broccoli
                { ingredientId: ingredientIds[17], grams: 10 },  // Olive Oil
            ],
        },
        {
            name: 'Spaghetti Bolognese',
            servings: 3,
            ingredients: [
                { ingredientId: ingredientIds[7], grams: 300 },  // Spaghetti
                { ingredientId: ingredientIds[1], grams: 400 },  // Ground Beef
                { ingredientId: ingredientIds[14], grams: 300 }, // Tomatoes
                { ingredientId: ingredientIds[16], grams: 100 }, // Onions
                { ingredientId: ingredientIds[17], grams: 15 },  // Olive Oil
            ],
        },
        {
            name: 'Salmon with Quinoa & Vegetables',
            servings: 2,
            ingredients: [
                { ingredientId: ingredientIds[2], grams: 300 },  // Salmon
                { ingredientId: ingredientIds[11], grams: 150 }, // Quinoa
                { ingredientId: ingredientIds[15], grams: 150 }, // Bell Peppers
                { ingredientId: ingredientIds[12], grams: 150 }, // Broccoli
                { ingredientId: ingredientIds[17], grams: 10 },  // Olive Oil
            ],
        },
        {
            name: 'Protein Breakfast Bowl',
            servings: 1,
            ingredients: [
                { ingredientId: ingredientIds[3], grams: 150 },  // Eggs
                { ingredientId: ingredientIds[10], grams: 100 }, // Bread
                { ingredientId: ingredientIds[14], grams: 50 },  // Tomatoes
                { ingredientId: ingredientIds[13], grams: 30 },  // Spinach
            ],
        },
        {
            name: 'Greek Yogurt Power Bowl',
            servings: 1,
            ingredients: [
                { ingredientId: ingredientIds[4], grams: 250 },  // Greek Yogurt
                { ingredientId: ingredientIds[9], grams: 50 },   // Oats
                { ingredientId: ingredientIds[19], grams: 30 },  // Almonds
            ],
        },
    ];
};

/**
 * Populate the database with sample ingredients and dishes.
 * @returns {Promise<{success: boolean, ingredientsAdded?: number, dishesAdded?: number, error?: string}>} Seeding result
 */
export const seedDatabase = async () => {
    logger.info('Starting database seeding...');

    try {
        // Save all ingredients
        logger.info('Adding 20 sample ingredients...');
        const ingredientIds = [];

        for (const ingredient of sampleIngredients) {
            const result = await saveIngredient(ingredient);
            if (result.success) {
                ingredientIds.push(result.id);
                logger.info('Added:', ingredient.name);
            } else {
                logger.error('Failed to add:', ingredient.name);
            }
        }

        logger.info(`Added ${ingredientIds.length} ingredients successfully!`);

        // Save all dishes
        logger.info('Creating 5 sample dishes...');
        const sampleDishes = createSampleDishes(ingredientIds);
        let dishCount = 0;

        for (const dish of sampleDishes) {
            const result = await saveDish(dish);
            if (result.success) {
                dishCount++;
                logger.info('Created:', dish.name);
            } else {
                logger.error('Failed to create:', dish.name);
            }
        }

        logger.info(`Created ${dishCount} dishes successfully!`);
        logger.info('Database seeding completed!');

        return {
            success: true,
            ingredientsAdded: ingredientIds.length,
            dishesAdded: dishCount,
        };
    } catch (error) {
        logger.error('Seeding failed:', error);
        return {
            success: false,
            error: error.message,
        };
    }
};
