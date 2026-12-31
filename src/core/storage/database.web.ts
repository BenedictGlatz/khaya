/**
 * Web storage implementation.
 *
 * Metro resolves  to this file on web and to database.native.js on
 * iOS and Android, so the two must expose the same names. The queries live in
 * ./web, split by the same table groups as the native side.
 */
export * from './web/keys';
export * from './web/profile';
export * from './web/weight';
export * from './web/dailyData';
export * from './web/dayTargets';
export * from './web/maintenance';
export * from './web/ingredients';
export * from './web/dishes';
export * from './web/mealPlans';
export * from './web/cart';
export * from './web/presets';
export * from './web/dynamicSlots';
export * from './web/settings';
export * from './web/training';
export * from './web/tree';
