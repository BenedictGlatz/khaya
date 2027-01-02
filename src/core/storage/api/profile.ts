import {
    loadUserProfileFromDB,
    loadWeightHistoryFromDB,
    saveUserProfileToDB,
} from '../database';
import { hasDuePhase, profileOnDay } from '@core/calculations';
import { toLocalISODate } from '@core/utils/dates';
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
 * Load user profile data from the database, as it is today: a planned phase whose day has come has started (#637, ADR 0098). That is
 * stored with the next change of the profile, and until then worked out anew, the same each time.
 * @returns User profile data or null
 */
export const loadUserProfile = async (): Promise<UserProfile | null> => {
    await ensureDbInitialized();
    const profile = await loadUserProfileFromDB();
    const today = toLocalISODate(new Date());
    if (!profile || !hasDuePhase(profile.settings, today)) return profile;
    return profileOnDay(profile, today, await loadWeightHistoryFromDB());
};
