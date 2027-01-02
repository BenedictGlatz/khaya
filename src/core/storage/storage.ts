/**
 * The storage API the rest of the app calls.
 *
 * Keeps the shape of the original AsyncStorage-era module so screens did not
 * have to change when SQLite arrived in v0.15.0. Each module under ./api wraps
 * one table group and guarantees the database is open before it queries.
 */
export { ensureDbInitialized } from './api/ensureDb';
export * from './api/profile';
export * from './api/weight';
export * from './api/dailyData';
export * from './api/heart';
export * from './api/dayTargets';
export * from './api/maintenance';
export * from './api/preferences';
export * from './api/homeCards';
export * from './api/settingInfo';
export * from './api/aiSettings';
export * from './api/aiSpending';
export * from './api/aiConversation';
export * from './api/setup';
export * from './api/dayMarks';
export { onDayChange, onTreeChange } from './api/dayEvents';
export * from './api/ingredients';
export * from './api/dishes';
export * from './api/mealPlans';
export * from './api/presets';
export * from './api/dynamicSlots';
export * from './api/training';
export * from './api/tree';
