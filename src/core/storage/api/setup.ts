// What the setup of the cards asks for beside the cards themselves (#566).
import { createLogger } from '@core/logger';
import { parseSleepTime } from '@core/utils/sleep';
import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { ensureDbInitialized } from './ensureDb';

const logger = createLogger('Storage:setup');

// Synced as '@fit_fuel_setting_…' on the web.
const BEDTIME_SETTING_KEY = 'bedtime';
const CARD_SETUP_SEEN_SETTING_KEY = 'card_setup_seen';

const load = async (key: string): Promise<unknown> => {
    try {
        await ensureDbInitialized();
        return await loadAppSettingFromDB<unknown>(key);
    } catch (error) {
        logger.error(`Error loading the setting ${key}:`, error);
        return null;
    }
};

const save = async (key: string, value: unknown): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(key, value);
    } catch (error) {
        logger.error(`Error saving the setting ${key}:`, error);
        return false;
    }
};

/**
 * Load when the user usually goes to bed, one time for all days.
 * @returns The time as 'HH:MM', or null when none was entered
 */
export const loadBedtime = async (): Promise<string | null> => {
    const stored = await load(BEDTIME_SETTING_KEY);
    return typeof stored === 'string' ? parseSleepTime(stored) : null;
};

/**
 * Save when the user usually goes to bed.
 * @param time - The time as 'HH:MM', or null for none
 * @returns Success status
 */
export const saveBedtime = (time: string | null): Promise<boolean> => save(BEDTIME_SETTING_KEY, time);

/**
 * Load whether the user was asked which cards to show, so that they are asked only once.
 * @returns True once they were
 */
export const loadCardSetupSeen = async (): Promise<boolean> => (await load(CARD_SETUP_SEEN_SETTING_KEY)) === true;

/**
 * Save that the user was asked.
 * @returns Success status
 */
export const saveCardSetupSeen = (): Promise<boolean> => save(CARD_SETUP_SEEN_SETTING_KEY, true);
