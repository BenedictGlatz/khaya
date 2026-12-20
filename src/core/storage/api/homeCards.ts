import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { ensureDbInitialized } from './ensureDb';
import { createLogger } from '@core/logger';
import { DEFAULT_WATER_GOAL_GLASSES } from '@core/constants';
import { clampWaterGoal, normalizeHomeCards } from '@core/utils/homeCards';
import type { HomeCards } from '@core/utils/homeCards';

const logger = createLogger('Storage:homeCards');

// Both synced as '@fit_fuel_setting_…' on the web, so every device shows the same Start.
const HOME_CARDS_SETTING_KEY = 'home_cards';
const WATER_GOAL_SETTING_KEY = 'water_goal_glasses';

/**
 * Load which cards Start shows, and in which order.
 * @returns The card setting, the default when none is stored
 */
export const loadHomeCards = async (): Promise<HomeCards> => {
    try {
        await ensureDbInitialized();
        return normalizeHomeCards(await loadAppSettingFromDB<unknown>(HOME_CARDS_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the cards of Start:', error);
        return normalizeHomeCards(null);
    }
};

/**
 * Save which cards Start shows, and in which order.
 * @param cards - The card setting
 * @returns Success status
 */
export const saveHomeCards = async (cards: HomeCards): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(HOME_CARDS_SETTING_KEY, cards);
    } catch (error) {
        logger.error('Error saving the cards of Start:', error);
        return false;
    }
};

/**
 * Load the daily water goal.
 * @returns The goal in glasses, the default when none is stored
 */
export const loadWaterGoal = async (): Promise<number> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<unknown>(WATER_GOAL_SETTING_KEY);
        return typeof stored === 'number' && Number.isFinite(stored) ? clampWaterGoal(stored) : DEFAULT_WATER_GOAL_GLASSES;
    } catch (error) {
        logger.error('Error loading the water goal:', error);
        return DEFAULT_WATER_GOAL_GLASSES;
    }
};

/**
 * Save the daily water goal.
 * @param glasses - The goal in glasses
 * @returns Success status
 */
export const saveWaterGoal = async (glasses: number): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(WATER_GOAL_SETTING_KEY, clampWaterGoal(glasses));
    } catch (error) {
        logger.error('Error saving the water goal:', error);
        return false;
    }
};
