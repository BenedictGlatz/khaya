import { currentBodyFat, profileOnDay, readDayTargets, targetsToKeep } from '@core/calculations';
import type { DayTargets, KeptTargets } from '@core/calculations';
import { toLocalISODate } from '@core/utils/dates';
import { getLatestWeightFromDB, loadDayTargetsFromDB, loadUserProfileFromDB, loadWeightHistoryFromDB, saveDayTargetsToDB } from '../database';
import type { ISODate } from '../types';
import { loadDayActivities } from './dailyData';
import { loadRhythmDays } from './training';
import { ensureDbInitialized } from './ensureDb';

// ==================== DAY TARGETS ====================

/**
 * Loads the targets the days had (ADR 0058).
 * @returns The targets by day; a day before they were kept has none
 */
export const loadDayTargets = async (): Promise<KeptTargets> => {
    await ensureDbInitialized();
    const kept: Record<ISODate, DayTargets> = {};
    for (const [date, stored] of Object.entries(await loadDayTargetsFromDB())) {
        const targets = readDayTargets(stored);
        if (targets) kept[date] = targets;
    }
    return kept;
};

/**
 * Keeps today's targets as they are now, and those of days since the last record on which the app
 * was not opened. Cheap when nothing changed, so it may run often.
 * @returns True if done, false on error
 */
export const keepDayTargets = async (): Promise<boolean> => {
    await ensureDbInitialized();
    const [kept, profile, latest, history, activities, rhythm] = await Promise.all([
        loadDayTargets(), loadUserProfileFromDB(), getLatestWeightFromDB(), loadWeightHistoryFromDB(), loadDayActivities(), loadRhythmDays(),
    ]);
    const today = toLocalISODate(new Date());
    const records = targetsToKeep(kept, today, {
        // The latest weigh-in wins: the profile's weight is the one given at setup.
        profile, weight: latest?.weight ?? profile?.weight ?? null, bodyFat: currentBodyFat(history, today), activities, rhythm,
        profileOn: date => profile && profileOnDay(profile, date, history),
    });
    return Object.keys(records).length === 0 || saveDayTargetsToDB(records);
};
