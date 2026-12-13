/**
 * The weight import from Apple Health, on iOS and Android: not available.
 * The import runs through the server behind the web app's login, which the
 * native app cannot reach (ADR 0013, ADR 0014). The web version is
 * healthImport.web.ts.
 */

/** Where the iOS Shortcut sends the weight, below the web app's address. */
export const SHORTCUT_WEIGHT_PATH = '/api/shortcut/weight';

/** The new import key, or why there is none. */
export type ImportKeyResult = { key: string } | { error: 'not-configured' | 'unavailable' | 'failed' };

/**
 * Adds weigh-ins sent from Apple Health to the weight history.
 * @returns How many were added: always 0 here
 */
export const importHealthWeights = async (): Promise<number> => 0;

/**
 * Makes a new key for the iOS Shortcut.
 * @returns Always "unavailable" here
 */
export const createImportKey = async (): Promise<ImportKeyResult> => ({ error: 'unavailable' });
