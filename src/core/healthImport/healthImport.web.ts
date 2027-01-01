/**
 * The import from Apple Health, in the web app (ADR 0014, ADR 0074, ADR 0075). iOS
 * Shortcuts send each weigh-in, the days' steps and the nights to the server; this module
 * fetches them and adds them to the data on this device. Native is healthImport.ts.
 *
 * Besides the sync module, these are the app's only network calls. Each
 * fails quietly: offline, signed out or before the server is set up, the app
 * simply keeps what it has.
 */
import { loadWeightDeletions, loadWeightHistory, saveHealthHeart, saveHealthSleep, saveHealthSteps, saveWeightEntry } from '@core/storage';
import { getSyncSnapshot, subscribeSync } from '@core/sync';
import type { HealthHeartDay } from '@core/utils/heart';
import { readNight } from '@core/utils/sleep';
import type { HealthSleepNight } from '@core/utils/sleep';
import type { HealthStepsDay } from '@core/utils/steps';
import { createLogger } from '@core/logger';
import type { ImportKeyResult } from './shortcutApi';
import { weighInsToSave } from './weighInsToSave';
import type { ImportedWeight } from './weighInsToSave';


const logger = createLogger('healthImport');

const NOT_CONFIGURED_STATUS = 503;

const isImportedWeight = (value: unknown): value is ImportedWeight =>
    typeof value === 'object' && value !== null
    && typeof (value as ImportedWeight).kg === 'number'
    && typeof (value as ImportedWeight).measuredAt === 'string'
    && ['number', 'undefined'].includes(typeof (value as ImportedWeight).bodyFat);

/**
 * Fetches the weigh-ins sent from Apple Health and adds the new ones to the
 * weight history.
 * @returns How many weigh-ins were added
 */
export const importHealthWeights = async (): Promise<number> => {
    let weights: ImportedWeight[];
    try {
        const response = await fetch('/api/imported-weights', { headers: { Accept: 'application/json' } });
        if (!response.ok) return 0;
        const body: unknown = await response.json();
        const list = (body as { weights?: unknown }).weights;
        weights = Array.isArray(list) ? list.filter(isImportedWeight) : [];
    } catch {
        // Offline, or the login answered with its sign-in page: nothing to import now.
        return 0;
    }
    if (weights.length === 0) return 0;

    const toSave = weighInsToSave(weights, await loadWeightHistory(), await loadWeightDeletions());
    let added = 0;
    for (const { date, weight, bodyFat } of toSave) {
        // Without a body fat from the scale the day keeps the one it has (#319).
        const reading = bodyFat === undefined ? undefined : { percent: bodyFat, source: 'health' as const };
        if (await saveWeightEntry(date, weight, 'health', reading)) added++;
    }
    if (added > 0) logger.info(`Added ${added} weigh-in(s) from Apple Health`);
    return added;
};

const isStepsDay = (value: unknown): value is HealthStepsDay =>
    typeof value === 'object' && value !== null
    && typeof (value as HealthStepsDay).date === 'string'
    && typeof (value as HealthStepsDay).steps === 'number';

// Waits for a sync under way, and tells whether the device then has the account's data.
const isSynced = (): Promise<boolean> => new Promise(resolve => {
    let unsubscribe: (() => void) | null = null;
    const look = (): void => {
        const { status } = getSyncSnapshot();
        if (status === 'idle' || status === 'syncing') return;
        unsubscribe?.();
        resolve(status === 'synced');
    };
    unsubscribe = subscribeSync(look);
    look();
});

const isHealthNight = (value: unknown): value is HealthSleepNight =>
    readNight(value) !== null && typeof (value as HealthSleepNight).date === 'string';

// Fetches a list for the days' tracking data, without what is no such item. Only after a sync: what comes is one
// field of the day's record, and a device that was away would otherwise send its old water, stress and cycling of
// that day back as the newest.
const fetchForDays = async <Item>(path: string, field: string, isItem: (value: unknown) => value is Item): Promise<Item[]> => {
    if (!(await isSynced())) return [];
    try {
        const response = await fetch(path, { headers: { Accept: 'application/json' } });
        if (!response.ok) return [];
        const list = ((await response.json()) as Record<string, unknown>)[field];
        return Array.isArray(list) ? list.filter(isItem) : [];
    } catch {
        // Offline, or the login answered with its sign-in page: nothing to import now.
        return [];
    }
};

/**
 * Fetches the days' steps sent from Apple Health and takes over what is new (ADR 0074), once the device is synced.
 * @returns How many days changed
 */
export const importHealthSteps = async (): Promise<number> => {
    const days = await fetchForDays('/api/imported-steps', 'days', isStepsDay);
    return days.length > 0 ? saveHealthSteps(days) : 0;
};

/**
 * Fetches the nights sent from Apple Health and takes over what is new (ADR 0075), once the device is synced.
 * @returns How many days changed
 */
export const importHealthSleep = async (): Promise<number> => {
    const nights = await fetchForDays('/api/imported-sleep', 'nights', isHealthNight);
    return nights.length > 0 ? saveHealthSleep(nights) : 0;
};

const isHeartDay = (value: unknown): value is HealthHeartDay =>
    typeof value === 'object' && value !== null && typeof (value as HealthHeartDay).date === 'string';

/**
 * Fetches the pulse of the nights and the cardio fitness sent from Apple Health and takes over what is new (ADR 0084), once
 * the device is synced.
 * @returns How many days changed
 */
export const importHealthHeart = async (): Promise<number> => {
    const days = await fetchForDays('/api/imported-heart', 'days', isHeartDay);
    return days.length > 0 ? saveHealthHeart(days) : 0;
};

/**
 * Asks the server for a new key for the iOS Shortcut; the old key stops working.
 * @returns The key, or why there is none
 */
export const createImportKey = async (): Promise<ImportKeyResult> => {
    try {
        const response = await fetch('/api/import-key', { method: 'POST', headers: { Accept: 'application/json' } });
        if (response.status === NOT_CONFIGURED_STATUS) return { error: 'not-configured' };
        if (!response.ok) return { error: 'failed' };
        const body: unknown = await response.json();
        const key = (body as { key?: unknown }).key;
        return typeof key === 'string' ? { key } : { error: 'failed' };
    } catch {
        return { error: 'failed' };
    }
};
