import { normalizeProfileSettings } from '@core/calculations';
import type { ActivityHours } from '@core/calculations';
import { getDatabase, parseSettingsJson } from './connection';
import { createLogger } from '@core/logger';
import type { UserProfile, UserProfileInput } from '../types';

const logger = createLogger('DB:profile');

/** A row of the `user_profile` table. */
interface UserProfileRow {
    id: number;
    name: string | null;
    birthday: string | null;
    gender: string | null;
    height: number | null;
    weight: number | null;
    kcal_adjustment: number | null;
    gym_cost: number | null;
    settings_json: string | null;
    created_at: string | null;
    updated_at: string | null;
}

/** A row of the `user_activities` table. */
interface UserActivitiesRow {
    id: number;
    user_id: number;
    sleep: number;
    sit_lie: number;
    sit: number;
    sit_walk: number;
    walk_stand: number;
    stressful: number;
}

// ==================== USER PROFILE ====================

/**
 * Saves or updates the user profile and activities in the database.
 * @param profileData - The user profile data including name, birthday, gender, height, weight, activities, and settings
 * @returns True if saved successfully, false on error
 */
export const saveUserProfileToDB = async (profileData: UserProfileInput): Promise<boolean> => {
    try {
        const database = await getDatabase();
        const existing = await database.getFirstAsync<UserProfileRow>('SELECT * FROM user_profile LIMIT 1');

        if (existing) {
            const existingActivities = await database.getFirstAsync<UserActivitiesRow>(
                'SELECT * FROM user_activities WHERE user_id = ?', [existing.id],
            );
            const mergedProfile = {
                name: profileData.name ?? existing.name,
                birthday: profileData.birthday ?? existing.birthday,
                gender: profileData.gender ?? existing.gender ?? 'M',
                height: profileData.height ?? existing.height,
                weight: profileData.weight ?? existing.weight,
                kcalAdjustment: profileData.kcalAdjustment ?? existing.kcal_adjustment ?? 0,
                gymCost: profileData.gymCost ?? existing.gym_cost ?? 0,
            };
            const mergedActivities: ActivityHours = {
                sleep: profileData.activities?.sleep ?? existingActivities?.sleep ?? 8,
                sitLie: profileData.activities?.sitLie ?? existingActivities?.sit_lie ?? 0,
                sit: profileData.activities?.sit ?? existingActivities?.sit ?? 9,
                sitWalk: profileData.activities?.sitWalk ?? existingActivities?.sit_walk ?? 3,
                walkStand: profileData.activities?.walkStand ?? existingActivities?.walk_stand ?? 2,
                stressful: profileData.activities?.stressful ?? existingActivities?.stressful ?? 2,
            };
            const existingSettings = parseSettingsJson(existing.settings_json);
            const settings = normalizeProfileSettings(profileData.settings ?? existingSettings);

            await database.runAsync(
                `UPDATE user_profile SET name = ?, birthday = ?, gender = ?, height = ?, weight = ?,
                    kcal_adjustment = ?, gym_cost = ?, settings_json = ?, updated_at = ? WHERE id = ?`,
                [mergedProfile.name, mergedProfile.birthday, mergedProfile.gender, mergedProfile.height,
                    mergedProfile.weight, mergedProfile.kcalAdjustment, mergedProfile.gymCost,
                    JSON.stringify(settings),
                    new Date().toISOString(), existing.id],
            );
            await database.runAsync(
                `UPDATE user_activities SET sleep = ?, sit_lie = ?, sit = ?, sit_walk = ?, walk_stand = ?, stressful = ? WHERE user_id = ?`,
                [mergedActivities.sleep, mergedActivities.sitLie,
                    mergedActivities.sit, mergedActivities.sitWalk,
                    mergedActivities.walkStand, mergedActivities.stressful, existing.id],
            );
        } else {
            const mergedProfile = {
                name: profileData.name ?? null,
                birthday: profileData.birthday ?? null,
                gender: profileData.gender ?? 'M',
                height: profileData.height ?? null,
                weight: profileData.weight ?? null,
                kcalAdjustment: profileData.kcalAdjustment ?? 0,
                gymCost: profileData.gymCost ?? 0,
            };
            const mergedActivities: ActivityHours = {
                sleep: profileData.activities?.sleep ?? 8,
                sitLie: profileData.activities?.sitLie ?? 0,
                sit: profileData.activities?.sit ?? 9,
                sitWalk: profileData.activities?.sitWalk ?? 3,
                walkStand: profileData.activities?.walkStand ?? 2,
                stressful: profileData.activities?.stressful ?? 2,
            };
            const settings = normalizeProfileSettings(profileData.settings);
            const result = await database.runAsync(
                `INSERT INTO user_profile (name, birthday, gender, height, weight, kcal_adjustment, gym_cost, settings_json, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [mergedProfile.name, mergedProfile.birthday, mergedProfile.gender, mergedProfile.height,
                    mergedProfile.weight, mergedProfile.kcalAdjustment, mergedProfile.gymCost,
                    JSON.stringify(settings),
                    profileData.createdAt || new Date().toISOString(), new Date().toISOString()],
            );
            await database.runAsync(
                `INSERT INTO user_activities (user_id, sleep, sit_lie, sit, sit_walk, walk_stand, stressful) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [result.lastInsertRowId, mergedActivities.sleep, mergedActivities.sitLie,
                    mergedActivities.sit, mergedActivities.sitWalk,
                    mergedActivities.walkStand, mergedActivities.stressful],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error saving profile:', error);
        return false;
    }
};

/**
 * Loads the user profile with activities and settings from the database.
 * @returns The user profile object, or null if not found
 */
export const loadUserProfileFromDB = async (): Promise<UserProfile | null> => {
    try {
        const database = await getDatabase();
        const profile = await database.getFirstAsync<UserProfileRow>('SELECT * FROM user_profile LIMIT 1');
        if (!profile) return null;

        const activities = await database.getFirstAsync<UserActivitiesRow>(
            'SELECT * FROM user_activities WHERE user_id = ?', [profile.id],
        );
        return {
            name: profile.name, birthday: profile.birthday, gender: profile.gender,
            height: profile.height, weight: profile.weight, kcalAdjustment: profile.kcal_adjustment,
            gymCost: profile.gym_cost, createdAt: profile.created_at, updatedAt: profile.updated_at,
            settings: normalizeProfileSettings(parseSettingsJson(profile.settings_json)),
            activities: activities ? {
                sleep: activities.sleep, sitLie: activities.sit_lie, sit: activities.sit,
                sitWalk: activities.sit_walk, walkStand: activities.walk_stand, stressful: activities.stressful,
            } : null,
        };
    } catch (error) {
        logger.error('Error loading profile:', error);
        return null;
    }
};
