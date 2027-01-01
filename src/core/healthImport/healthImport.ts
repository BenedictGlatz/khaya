/**
 * The import of weight, steps, sleep and heart from Apple Health, on iOS and Android: not available.
 * The import runs through the server behind the web app's login, which the
 * native app cannot reach (ADR 0013, ADR 0014, ADR 0074, ADR 0075). The web version is
 * healthImport.web.ts.
 */

import type { ImportKeyResult } from './shortcutApi';

/**
 * Adds weigh-ins sent from Apple Health to the weight history.
 * @returns How many were added: always 0 here
 */
export const importHealthWeights = async (): Promise<number> => 0;

/**
 * Takes over the days' steps sent from Apple Health.
 * @returns How many days changed: always 0 here
 */
export const importHealthSteps = async (): Promise<number> => 0;

/**
 * Takes over the nights sent from Apple Health.
 * @returns How many days changed: always 0 here
 */
export const importHealthSleep = async (): Promise<number> => 0;

/**
 * Takes over the pulse and the cardio fitness sent from Apple Health.
 * @returns How many days changed: always 0 here
 */
export const importHealthHeart = async (): Promise<number> => 0;

/**
 * Makes a new key for the iOS Shortcut.
 * @returns Always "unavailable" here
 */
export const createImportKey = async (): Promise<ImportKeyResult> => ({ error: 'unavailable' });
