/** The stored profile for the tools, as it is on a day: a planned phase whose turn has come has started (#637, ADR 0098), as in the app. */
import { profileOnDay } from '@core/calculations';
import type { ISODate, UserProfile, WeightHistory } from '@core/storage/types';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** The profile and what its phases are worked out from. */
export interface ProfileRecord {
    /** The profile today, or null before the user set one up. */
    profile: UserProfile | null;
    history: WeightHistory;
}

/**
 * Reads the profile.
 * @param context - Who is asking
 * @param today - The user's date
 * @returns The profile with today's phase, and every weigh-in
 */
export const loadProfileRecord = async (context: ToolContext, today: ISODate): Promise<ProfileRecord> => {
    const [profileParts, historyParts] = await Promise.all([readParts(context, DATA_KEYS.profile), readParts(context, DATA_KEYS.weightHistory)]);
    const stored = profileParts.get(WHOLE_ENTRY);
    const history = Object.fromEntries([...historyParts].filter(([date]) => date !== WHOLE_ENTRY)) as WeightHistory;
    const isProfile = typeof stored === 'object' && stored !== null && !Array.isArray(stored);
    return { profile: isProfile ? profileOnDay(stored as UserProfile, today, history) : null, history };
};
