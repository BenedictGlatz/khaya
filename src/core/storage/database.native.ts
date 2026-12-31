/**
 * Native (iOS/Android) storage implementation.
 *
 * Metro resolves `./database` to this file on native and to database.web.js on
 * web, so the two must expose the same names. The queries live in ./native,
 * split by table group; this file only re-exports them.
 */
export * from './native/connection';
export * from './native/profile';
export * from './native/weight';
export * from './native/dailyData';
export * from './native/dayTargets';
export * from './native/maintenance';
export * from './native/ingredients';
export * from './native/dishes';
export * from './native/mealPlans';
export * from './native/presets';
export * from './native/cart';
export * from './native/dynamicSlots';
export * from './native/settings';
export * from './native/training';
export * from './native/tree';
