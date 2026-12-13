/**
 * The weight import from Apple Health, in the web app (ADR 0014). An iOS
 * Shortcut sends each weigh-in to the server; this module fetches them and adds
 * them to the weight history on this device. Native is healthImport.ts.
 *
 * Besides the coming sync module, these are the app's only network calls. Each
 * fails quietly: offline, signed out or before the server is set up, the app
 * simply keeps the weights it has.
 */
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import { createLogger } from '@core/logger';
import type { ImportKeyResult } from './healthImport';
import { weighInsToSave } from './weighInsToSave';
import type { ImportedWeight } from './weighInsToSave';

export { SHORTCUT_WEIGHT_PATH } from './healthImport';
export type { ImportKeyResult } from './healthImport';

const logger = createLogger('healthImport');

const NOT_CONFIGURED_STATUS = 503;

const isImportedWeight = (value: unknown): value is ImportedWeight =>
    typeof value === 'object' && value !== null
    && typeof (value as ImportedWeight).kg === 'number'
    && typeof (value as ImportedWeight).measuredAt === 'string';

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

    const toSave = weighInsToSave(weights, await loadWeightHistory());
    let added = 0;
    for (const { date, weight } of toSave) {
        if (await saveWeightEntry(date, weight)) added++;
    }
    if (added > 0) logger.info(`Added ${added} weigh-in(s) from Apple Health`);
    return added;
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
