/**
 * What `import … from '../database'` means to the type checker.
 *
 * Metro and Jest resolve `./database` to `database.native.ts` on iOS/Android
 * and to `database.web.ts` on web. TypeScript does not know that rule, so this
 * declaration stands in for both: it exposes exactly the {@link StorageBackend}
 * contract, which `database.contract.ts` proves both files implement. Bundlers
 * never pick this file up (`database.d.ts` does not match `database.ts`).
 */
import type { StorageBackend } from './types';

export declare const initDatabase: StorageBackend['initDatabase'];
export declare const saveUserProfileToDB: StorageBackend['saveUserProfileToDB'];
export declare const loadUserProfileFromDB: StorageBackend['loadUserProfileFromDB'];
export declare const saveWeightEntryToDB: StorageBackend['saveWeightEntryToDB'];
export declare const deleteWeightEntryFromDB: StorageBackend['deleteWeightEntryFromDB'];
export declare const loadWeightDeletionsFromDB: StorageBackend['loadWeightDeletionsFromDB'];
export declare const loadWeightHistoryFromDB: StorageBackend['loadWeightHistoryFromDB'];
export declare const getLatestWeightFromDB: StorageBackend['getLatestWeightFromDB'];
export declare const getWeightHistoryRange: StorageBackend['getWeightHistoryRange'];
export declare const getMonthlyWeightAverages: StorageBackend['getMonthlyWeightAverages'];
export declare const saveDailyDataToDB: StorageBackend['saveDailyDataToDB'];
export declare const loadAllDailyDataFromDB: StorageBackend['loadAllDailyDataFromDB'];
export declare const saveDayTargetsToDB: StorageBackend['saveDayTargetsToDB'];
export declare const loadDayTargetsFromDB: StorageBackend['loadDayTargetsFromDB'];
export declare const clearAllDataFromDB: StorageBackend['clearAllDataFromDB'];
export declare const resetDataInDB: StorageBackend['resetDataInDB'];
export declare const exportAllDataFromDB: StorageBackend['exportAllDataFromDB'];
export declare const importAllDataToDB: StorageBackend['importAllDataToDB'];
export declare const applyDataEntriesToDB: StorageBackend['applyDataEntriesToDB'];
export declare const getDatabaseStats: StorageBackend['getDatabaseStats'];
export declare const saveIngredientToDB: StorageBackend['saveIngredientToDB'];
export declare const loadAllIngredientsFromDB: StorageBackend['loadAllIngredientsFromDB'];
export declare const getIngredientByIdFromDB: StorageBackend['getIngredientByIdFromDB'];
export declare const updateIngredientInDB: StorageBackend['updateIngredientInDB'];
export declare const deleteIngredientFromDB: StorageBackend['deleteIngredientFromDB'];
export declare const saveDishToDB: StorageBackend['saveDishToDB'];
export declare const loadAllDishesFromDB: StorageBackend['loadAllDishesFromDB'];
export declare const getDishByIdFromDB: StorageBackend['getDishByIdFromDB'];
export declare const updateDishInDB: StorageBackend['updateDishInDB'];
export declare const refreshDishTotalsForIngredientInDB: StorageBackend['refreshDishTotalsForIngredientInDB'];
export declare const deleteDishFromDB: StorageBackend['deleteDishFromDB'];
export declare const saveMealPlanItemToDB: StorageBackend['saveMealPlanItemToDB'];
export declare const getMealPlanForDateFromDB: StorageBackend['getMealPlanForDateFromDB'];
export declare const getMealPlanForWeekFromDB: StorageBackend['getMealPlanForWeekFromDB'];
export declare const deleteMealPlanItemFromDB: StorageBackend['deleteMealPlanItemFromDB'];
export declare const setMealsConsumedInDB: StorageBackend['setMealsConsumedInDB'];
export declare const updateMealServingsInDB: StorageBackend['updateMealServingsInDB'];
export declare const setMealTuningInDB: StorageBackend['setMealTuningInDB'];
export declare const setMealFreshlyCookedInDB: StorageBackend['setMealFreshlyCookedInDB'];
export declare const keepEatenMealsInDB: StorageBackend['keepEatenMealsInDB'];
export declare const saveOneOffMealToDB: StorageBackend['saveOneOffMealToDB'];
export declare const getDayNutritionFromDB: StorageBackend['getDayNutritionFromDB'];
export declare const getRawMealPlansForRangeFromDB: StorageBackend['getRawMealPlansForRangeFromDB'];
export declare const bulkUpdateIngredientStockInDB: StorageBackend['bulkUpdateIngredientStockInDB'];
export declare const saveWeekPresetToDB: StorageBackend['saveWeekPresetToDB'];
export declare const loadAllWeekPresetsFromDB: StorageBackend['loadAllWeekPresetsFromDB'];
export declare const deleteWeekPresetFromDB: StorageBackend['deleteWeekPresetFromDB'];
export declare const getWeekMealDataFromDB: StorageBackend['getWeekMealDataFromDB'];
export declare const saveDynamicSlotsToDB: StorageBackend['saveDynamicSlotsToDB'];
export declare const loadDynamicSlotsFromDB: StorageBackend['loadDynamicSlotsFromDB'];
export declare const saveAppSettingToDB: StorageBackend['saveAppSettingToDB'];
export declare const loadAppSettingFromDB: StorageBackend['loadAppSettingFromDB'];
export declare const saveTrainingSplitToDB: StorageBackend['saveTrainingSplitToDB'];
export declare const loadTrainingSplitsFromDB: StorageBackend['loadTrainingSplitsFromDB'];
export declare const deleteTrainingSplitFromDB: StorageBackend['deleteTrainingSplitFromDB'];
export declare const saveExerciseToDB: StorageBackend['saveExerciseToDB'];
export declare const loadStoredExercisesFromDB: StorageBackend['loadStoredExercisesFromDB'];
export declare const deleteExerciseFromDB: StorageBackend['deleteExerciseFromDB'];
export declare const saveWorkoutToDB: StorageBackend['saveWorkoutToDB'];
export declare const loadWorkoutsFromDB: StorageBackend['loadWorkoutsFromDB'];
export declare const deleteWorkoutFromDB: StorageBackend['deleteWorkoutFromDB'];
export declare const changeTreeRecordInDB: StorageBackend['changeTreeRecordInDB'];
export declare const loadTreeRecordsFromDB: StorageBackend['loadTreeRecordsFromDB'];
