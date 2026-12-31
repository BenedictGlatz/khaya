/**
 * The import from Apple Health, in the web app (ADR 0014, ADR 0074). An iOS
 * Shortcut sends each weigh-in and the days' steps to the server; this module
 * fetches them and adds them to the data on this device. Native is healthImport.ts.
 *
 * Besides the sync module, these are the app's only network calls. Each
 * fails quietly: offline, signed out or before the server is set up, the app
 * simply keeps what it has.
 */
import { loadWeightDeletions, loadWeightHistory, saveHealthSteps, saveWeightEntry } from '@core/storage';
import { getSyncSnapshot, subscribeSync } from '@core/sync';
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

/**
 * Fetches the days' steps sent from Apple Health and takes over what is new (ADR 0074). Only after a sync: the steps are
 * one field of the day's record, and a device that was away would otherwise send its old water, stress and cycling of
 * that day back as the newest.
 * @returns How many days changed
 */
export const importHealthSteps = async (): Promise<number> => {
    if (!(await isSynced())) return 0;
    let days: HealthStepsDay[];
    try {
        const response = await fetch('/api/imported-steps', { headers: { Accept: 'application/json' } });
        if (!response.ok) return 0;
        const list = ((await response.json()) as { days?: unknown }).days;
        days = Array.isArray(list) ? list.filter(isStepsDay) : [];
    } catch {
        // Offline, or the login answered with its sign-in page: nothing to import now.
        return 0;
    }
    return days.length > 0 ? saveHealthSteps(days) : 0;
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
