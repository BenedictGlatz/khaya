/**
 * Storage keys and initialisation for the web implementation.
 *
 * expo-sqlite has no web build, so the web platform backs the same API with
 * AsyncStorage key-value blobs. There are no joins here: what native does in
 * one SQL statement, this does by loading a collection and filtering it.
 */
import { createLogger } from '@core/logger';

const logger = createLogger('DatabaseWeb');

export const STORAGE_KEYS = {
    USER_PROFILE: '@fit_fuel_user_profile',
    WEIGHT_HISTORY: '@fit_fuel_weight_history',
    DAILY_DATA: '@fit_fuel_daily_data',
    INGREDIENTS: '@fit_fuel_ingredients',
    DISHES: '@fit_fuel_dishes',
    MEAL_PLANS: '@fit_fuel_meal_plans',
    WEEK_PRESETS: '@fit_fuel_week_presets',
};

/**
 * Initializes the web database (no-op, uses AsyncStorage).
 * @returns {Promise<boolean>} Always true
 */
export const initDatabase = async () => {
    logger.info('Using AsyncStorage for web platform');
    return true;
};
