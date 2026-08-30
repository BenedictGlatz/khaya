import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeProfileSettings } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:profile');

// ==================== USER PROFILE ====================

/**
 * Saves or updates the user profile in AsyncStorage.
 * @param {object} profileData - The user profile data
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveUserProfileToDB = async (profileData) => {
    try {
        const normalizedProfile = {
            ...profileData,
            settings: normalizeProfileSettings(profileData?.settings),
        };
        await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(normalizedProfile));
        return true;
    } catch (error) {
        logger.error('Error saving profile:', error);
        return false;
    }
};

/**
 * Loads the user profile from AsyncStorage.
 * @returns {Promise<object|null>} The user profile object, or null if not found
 */
export const loadUserProfileFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
        if (!json) return null;
        const profile = JSON.parse(json);
        return {
            ...profile,
            settings: normalizeProfileSettings(profile?.settings),
        };
    } catch (error) {
        logger.error('Error loading profile:', error);
        return null;
    }
};
