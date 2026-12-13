import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import type { ISODate } from '../types';

const logger = createLogger('WebDB:dynamicSlots');

// ==================== DYNAMIC SLOTS ====================

/**
 * Saves or replaces the dynamic meal slots configuration for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param slots - Array of dynamic slot definitions
 * @returns True if saved successfully, false on error
 */
export const saveDynamicSlotsToDB = async (date: ISODate, slots: string[]): Promise<boolean> => {
    try {
        const key = `@fit_fuel_dynamic_slots_${date}`;
        await AsyncStorage.setItem(key, JSON.stringify(slots));
        return true;
    } catch (error) {
        logger.error('Error saving dynamic slots:', error);
        return false;
    }
};

/**
 * Loads the dynamic meal slots configuration for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @returns Array of dynamic slot definitions, or empty array if none
 */
export const loadDynamicSlotsFromDB = async (date: ISODate): Promise<string[]> => {
    try {
        const key = `@fit_fuel_dynamic_slots_${date}`;
        const json = await AsyncStorage.getItem(key);
        return json ? (JSON.parse(json) as string[]) : [];
    } catch (error) {
        logger.error('Error loading dynamic slots:', error);
        return [];
    }
};
