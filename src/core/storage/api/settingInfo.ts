import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { ensureDbInitialized } from './ensureDb';
import { createLogger } from '@core/logger';

const logger = createLogger('Storage:settingInfo');

// Synced as '@fit_fuel_setting_setting_info' on the web.
const SETTING_INFO_KEY = 'setting_info';

/** What the settings explain beside the settings themselves (#400). */
export interface SettingInfo {
    /** What a setting does. */
    hints: boolean;
    /** What studies say about it, with their sources. */
    studies: boolean;
}

/** Until the user changes it: explanations, but no studies. */
export const DEFAULT_SETTING_INFO: Readonly<SettingInfo> = { hints: true, studies: false };

/**
 * Load whether the settings show hints and studies.
 * @returns The choice, the default for what is not stored
 */
export const loadSettingInfo = async (): Promise<SettingInfo> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<Partial<Record<keyof SettingInfo, unknown>>>(SETTING_INFO_KEY);
        return {
            hints: typeof stored?.hints === 'boolean' ? stored.hints : DEFAULT_SETTING_INFO.hints,
            studies: typeof stored?.studies === 'boolean' ? stored.studies : DEFAULT_SETTING_INFO.studies,
        };
    } catch (error) {
        logger.error('Error loading what the settings explain:', error);
        return DEFAULT_SETTING_INFO;
    }
};

/**
 * Save whether the settings show hints and studies.
 * @param info - The choice
 * @returns Success status
 */
export const saveSettingInfo = async (info: SettingInfo): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(SETTING_INFO_KEY, info);
    } catch (error) {
        logger.error('Error saving what the settings explain:', error);
        return false;
    }
};
