import {
    loadUserProfileFromDB,
    saveUserProfileToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== USER PROFILE ====================

/**
 * Save user profile data to the database.
 * @param {object} profileData - User profile data to persist
 * @returns {Promise<*>} Save result
 */
export const saveUserProfile = async (profileData) => {
    await ensureDbInitialized();
    return saveUserProfileToDB(profileData);
};

/**
 * Load user profile data from the database.
 * @returns {Promise<object|null>} User profile data or null
 */
export const loadUserProfile = async () => {
    await ensureDbInitialized();
    return loadUserProfileFromDB();
};
