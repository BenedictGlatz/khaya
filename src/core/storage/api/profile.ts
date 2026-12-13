import {
    loadUserProfileFromDB,
    saveUserProfileToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { UserProfile, UserProfileInput } from '../types';

// ==================== USER PROFILE ====================

/**
 * Save user profile data to the database.
 * @param profileData - User profile data to persist
 * @returns Save result
 */
export const saveUserProfile = async (profileData: UserProfileInput): Promise<boolean> => {
    await ensureDbInitialized();
    return saveUserProfileToDB(profileData);
};

/**
 * Load user profile data from the database.
 * @returns User profile data or null
 */
export const loadUserProfile = async (): Promise<UserProfile | null> => {
    await ensureDbInitialized();
    return loadUserProfileFromDB();
};
