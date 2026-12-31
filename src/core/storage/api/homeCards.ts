import { EXTRA_GLASSES_PER_STRENUOUS_HOUR } from '@core/constants';
import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { ensureDbInitialized } from './ensureDb';
import { createLogger } from '@core/logger';
import { normalizeCaffeineSettings } from '@core/calculations/caffeine';
import type { CaffeineSettings } from '@core/calculations/caffeine';
import { normalizeHomeCards } from '@core/utils/homeCards';
import { normalizeUsualSauna } from '@core/utils/sauna';
import type { SaunaSession } from '@core/utils/sauna';
import { normalizeStepsGoal } from '@core/utils/steps';
import { clampGlassesPerHour, clampWaterGoal } from '@core/utils/water';
import { readSunscreenMonths } from '@core/utils/tickCards';
import { readWeekdays } from '@core/utils/weekdays';
import type { HomeCards } from '@core/utils/homeCards';

const logger = createLogger('Storage:homeCards');

// All synced as '@fit_fuel_setting_…' on the web, so every device shows the same Start.
const HOME_CARDS_SETTING_KEY = 'home_cards';
// Only read: whether the water card only showed how much to drink (#527), before cards were active or passive (#565).
const WATER_MODE_SETTING_KEY = 'water_card_mode';
const WATER_MODE_ONLY_SHOWN = 'show';
const WATER_GOAL_SETTING_KEY = 'water_goal_glasses';
const WATER_ACTIVITY_SETTING_KEY = 'water_activity';
const WATER_PER_HOUR_SETTING_KEY = 'water_per_strenuous_hour';
// Only read: whether the water card offered sauna days before they got a card of their own (#433).
const SAUNA_DAYS_SETTING_KEY = 'sauna_days';
const SAUNA_WEEKDAYS_SETTING_KEY = 'sauna_weekdays';
const USUAL_SAUNA_SETTING_KEY = 'sauna_usual';
const CAFFEINE_SETTING_KEY = 'caffeine';
const STEPS_GOAL_SETTING_KEY = 'steps_goal';
const SUNSCREEN_MONTHS_SETTING_KEY = 'sunscreen_months';

/**
 * Load which cards Start shows, and in which order.
 * @returns The card setting, the default when none is stored
 */
export const loadHomeCards = async (): Promise<HomeCards> => {
    try {
        await ensureDbInitialized();
        const [stored, saunaDays, saunaWeekdays, waterMode] = await Promise.all([
            loadAppSettingFromDB<unknown>(HOME_CARDS_SETTING_KEY), loadAppSettingFromDB<unknown>(SAUNA_DAYS_SETTING_KEY),
            loadAppSettingFromDB<unknown>(SAUNA_WEEKDAYS_SETTING_KEY), loadAppSettingFromDB<unknown>(WATER_MODE_SETTING_KEY),
        ]);
        return normalizeHomeCards(stored, {
            hadSaunaDays: saunaDays === true,
            hasSaunaWeekdays: readWeekdays(saunaWeekdays).length > 0,
            waterOnlyShown: waterMode === WATER_MODE_ONLY_SHOWN,
        });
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
 * Load the daily water goal the user set.
 * @returns The goal in glasses, or null while it follows the recommendation (#368)
 */
export const loadWaterGoal = async (): Promise<number | null> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<unknown>(WATER_GOAL_SETTING_KEY);
        return typeof stored === 'number' && Number.isFinite(stored) ? clampWaterGoal(stored) : null;
    } catch (error) {
        logger.error('Error loading the water goal:', error);
        return null;
    }
};

/**
 * Save the daily water goal.
 * @param glasses - The goal in glasses, or null to follow the recommendation again
 * @returns Success status
 */
export const saveWaterGoal = async (glasses: number | null): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(WATER_GOAL_SETTING_KEY, glasses === null ? null : clampWaterGoal(glasses));
    } catch (error) {
        logger.error('Error saving the water goal:', error);
        return false;
    }
};

/**
 * Load whether the day's strenuous hours raise the water goal (#421).
 * @returns True until switched off
 */
export const loadWaterActivityOn = async (): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await loadAppSettingFromDB<unknown>(WATER_ACTIVITY_SETTING_KEY) !== false;
    } catch (error) {
        logger.error('Error loading whether activity raises the water goal:', error);
        return true;
    }
};

/**
 * Save whether the day's strenuous hours raise the water goal.
 * @param isOn - Whether they do
 * @returns Success status
 */
export const saveWaterActivityOn = async (isOn: boolean): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(WATER_ACTIVITY_SETTING_KEY, isOn);
    } catch (error) {
        logger.error('Error saving whether activity raises the water goal:', error);
        return false;
    }
};

/**
 * Load how much a strenuous hour adds to the water goal (#438).
 * @returns The glasses, the rule of thumb until set
 */
export const loadWaterPerHour = async (): Promise<number> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<unknown>(WATER_PER_HOUR_SETTING_KEY);
        return typeof stored === 'number' && Number.isFinite(stored) ? clampGlassesPerHour(stored) : EXTRA_GLASSES_PER_STRENUOUS_HOUR;
    } catch (error) {
        logger.error('Error loading what a strenuous hour adds to the water goal:', error);
        return EXTRA_GLASSES_PER_STRENUOUS_HOUR;
    }
};

/**
 * Save how much a strenuous hour adds to the water goal.
 * @param glasses - The glasses
 * @returns Success status
 */
export const saveWaterPerHour = async (glasses: number): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(WATER_PER_HOUR_SETTING_KEY, clampGlassesPerHour(glasses));
    } catch (error) {
        logger.error('Error saving what a strenuous hour adds to the water goal:', error);
        return false;
    }
};

/**
 * Load the weekdays that are sauna days every week (#399).
 * @returns The weekdays as `Date.getDay()` numbers, none until set
 */
export const loadSaunaWeekdays = async (): Promise<number[]> => {
    try {
        await ensureDbInitialized();
        return readWeekdays(await loadAppSettingFromDB<unknown>(SAUNA_WEEKDAYS_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the weekly sauna days:', error);
        return [];
    }
};

/**
 * Save the weekdays that are sauna days every week.
 * @param weekdays - The weekdays as `Date.getDay()` numbers
 * @returns Success status
 */
export const saveSaunaWeekdays = async (weekdays: readonly number[]): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(SAUNA_WEEKDAYS_SETTING_KEY, readWeekdays(weekdays));
    } catch (error) {
        logger.error('Error saving the weekly sauna days:', error);
        return false;
    }
};

/**
 * Load the usual sauna session, which a sauna day has until it is changed (#433).
 * @returns The session, the default one until set
 */
export const loadUsualSauna = async (): Promise<SaunaSession> => {
    try {
        await ensureDbInitialized();
        return normalizeUsualSauna(await loadAppSettingFromDB<unknown>(USUAL_SAUNA_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the usual sauna session:', error);
        return normalizeUsualSauna(null);
    }
};

/**
 * Save the usual sauna session.
 * @param session - The session
 * @returns Success status
 */
export const saveUsualSauna = async (session: SaunaSession): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(USUAL_SAUNA_SETTING_KEY, normalizeUsualSauna(session));
    } catch (error) {
        logger.error('Error saving the usual sauna session:', error);
        return false;
    }
};

/**
 * Load the daily steps goal (#542).
 * @returns The goal, the default one until set
 */
export const loadStepsGoal = async (): Promise<number> => {
    try {
        await ensureDbInitialized();
        return normalizeStepsGoal(await loadAppSettingFromDB<unknown>(STEPS_GOAL_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the steps goal:', error);
        return normalizeStepsGoal(null);
    }
};

/**
 * Save the daily steps goal.
 * @param steps - The goal
 * @returns Success status
 */
export const saveStepsGoal = async (steps: number): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(STEPS_GOAL_SETTING_KEY, normalizeStepsGoal(steps));
    } catch (error) {
        logger.error('Error saving the steps goal:', error);
        return false;
    }
};

/**
 * Load the half-life and threshold the caffeine card works with (#332).
 * @returns The settings, the defaults when none are stored
 */
export const loadCaffeineSettings = async (): Promise<CaffeineSettings> => {
    try {
        await ensureDbInitialized();
        return normalizeCaffeineSettings(await loadAppSettingFromDB<unknown>(CAFFEINE_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the caffeine settings:', error);
        return normalizeCaffeineSettings(null);
    }
};

/**
 * Save the half-life and threshold the caffeine card works with.
 * @param settings - The settings
 * @returns Success status
 */
export const saveCaffeineSettings = async (settings: CaffeineSettings): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(CAFFEINE_SETTING_KEY, normalizeCaffeineSettings(settings));
    } catch (error) {
        logger.error('Error saving the caffeine settings:', error);
        return false;
    }
};

/**
 * Load the months in which the sunscreen card is on Start (#557).
 * @returns The months, 1 for January; the default ones until set
 */
export const loadSunscreenMonths = async (): Promise<number[]> => {
    try {
        await ensureDbInitialized();
        return readSunscreenMonths(await loadAppSettingFromDB<unknown>(SUNSCREEN_MONTHS_SETTING_KEY));
    } catch (error) {
        logger.error('Error loading the months of the sunscreen card:', error);
        return readSunscreenMonths(null);
    }
};

/**
 * Save the months in which the sunscreen card is on Start.
 * @param months - The months, 1 for January
 * @returns Success status
 */
export const saveSunscreenMonths = async (months: readonly number[]): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(SUNSCREEN_MONTHS_SETTING_KEY, readSunscreenMonths(months));
    } catch (error) {
        logger.error('Error saving the months of the sunscreen card:', error);
        return false;
    }
};
