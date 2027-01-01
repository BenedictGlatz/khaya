/**
 * What the native and the web version of the health import share. It lives in
 * its own file because on the web `./healthImport` means healthImport.web.ts
 * itself: re-exporting from there made the module import itself.
 */

/** Where the iOS Shortcut sends the weight, below the web app's address. */
export const SHORTCUT_WEIGHT_PATH = '/api/shortcut/weight';

/** Where it sends the days' steps (#546). */
export const SHORTCUT_STEPS_PATH = '/api/shortcut/steps';

/** Where it sends the sleep samples (#530). */
export const SHORTCUT_SLEEP_PATH = '/api/shortcut/sleep';

/** Where it sends the pulse and the cardio fitness (#556). */
export const SHORTCUT_HEART_PATH = '/api/shortcut/heart';

/** The new import key, or why there is none. */
export type ImportKeyResult = { key: string } | { error: 'not-configured' | 'unavailable' | 'failed' };
