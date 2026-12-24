/**
 * The storage contract: the shapes the app reads and writes, and the set of
 * functions every platform backend must provide.
 *
 * `database.native.ts` (SQLite) and `database.web.ts` (IndexedDB) both
 * implement {@link StorageBackend}; `database.contract.ts` makes the type
 * checker prove it. Everything above the storage layer sees only these types,
 * never SQLite rows; the M4 sync layer and the M5 MCP server reuse them.
 */
import type {
    ActivityHours, DayTargets, MealTuning, Nutrition, OneOffMeal, PlannedDishPortions, PresetMeal, ProfileSettings, RawProfileSettings,
} from '@core/calculations';

import type { TrainingStorage } from './trainingStorage';

export type { MealTuning, OneOffMeal, PresetMeal, PresetMealDetails } from '@core/calculations';

/** A calendar date as 'YYYY-MM-DD'. */
export type ISODate = string;

/** A point in time as an ISO 8601 string, e.g. from `new Date().toISOString()`. */
export type ISODateTime = string;

/** A meal slot key: 'breakfast', 'lunch', 'dinner', 'supplements', or a dynamic snack key. */
export type MealSlot = string;

/** Outcome of an insert: the new id on success, the caught error otherwise. */
export type SaveResult<Id> = { success: true; id: Id } | { success: false; error: unknown };

// ==================== PROFILE ====================

/** Gender as stored on the profile ('D' = diverse; calculations treat it like 'M'). */
export type ProfileGender = 'M' | 'F' | 'D';

/** The user's profile as the app uses it. */
export interface UserProfile {
    name: string | null;
    birthday: ISODate | null;
    gender: ProfileGender | string | null;
    /** Height in cm. */
    height: number | null;
    /** Weight in kg at profile setup; the weight history holds later values. */
    weight: number | null;
    /** Manual adjustment of the calorie target, in kcal. */
    kcalAdjustment: number | null;
    /** Monthly gym cost, in the user's currency. */
    gymCost: number | null;
    createdAt?: ISODateTime | null;
    updatedAt?: ISODateTime | null;
    settings: ProfileSettings;
    activities: ActivityHours | null;
}

/** What may be passed when saving a profile: any subset, merged over what is stored. */
export type UserProfileInput = Partial<Omit<UserProfile, 'settings' | 'activities'>> & {
    settings?: RawProfileSettings | null;
    activities?: Partial<ActivityHours> | null;
};

// ==================== WEIGHT ====================

/** Where a weigh-in came from: typed in, or Apple Health through the Shortcut (ADR 0014). */
export type WeightSource = 'manual' | 'health';

/**
 * Where a body fat value came from (#319): typed in, Apple Health (a smart
 * scale), a tape measure (US Navy formula) or a skinfold caliper (Jackson–Pollock).
 */
export type BodyFatSource = 'manual' | 'health' | 'tape' | 'caliper';

/** A body fat measurement, kept with the weigh-in of its day (#319, ADR 0030). */
export interface BodyFatReading {
    /** Body fat in %. */
    percent: number;
    source: BodyFatSource;
}

/** One weigh-in. */
export interface WeightRecord {
    /** Weight in kg. */
    weight: number;
    timestamp: ISODateTime;
    /** Where it came from (#259); absent on weigh-ins saved before, which count as typed in. */
    source?: WeightSource;
    /** The body fat measured that day, if any (#319). */
    bodyFat?: BodyFatReading;
}

/**
 * The days whose weigh-in was deleted, with when (#259). The Apple Health
 * import does not bring back a weigh-in measured before it was deleted.
 */
export type WeightDeletions = Record<ISODate, ISODateTime>;

/** Every weigh-in, keyed by date. */
export type WeightHistory = Record<ISODate, WeightRecord>;

/** A weigh-in together with its date. */
export interface WeightEntry extends WeightRecord {
    date: ISODate;
}

/** Average weight of one month. */
export interface MonthlyWeightAverage {
    /** 'YYYY-MM'. */
    month: string;
    /** Average weight in kg. Snake case because the screens already read it that way. */
    avg_weight: number;
    /** Number of weigh-ins in that month. */
    entries: number;
}

// ==================== DAILY DATA ====================

/** Free-form tracking data stored per day. */
export type DailyData = Record<string, unknown>;

// ==================== INGREDIENTS ====================

/** A food item that dishes are made of. Nutrition is per 100 g. */
export interface Ingredient {
    id: number;
    name: string;
    gramsPerPackage: number;
    gramsInStock: number;
    caloriesPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    pricePerPackage: number;
    /** Derived from package price and size on every save. */
    pricePerKg: number;
    /** Key of the store section (see section names), or null if unsorted. */
    storeSection: string | null;
    createdAt: ISODateTime;
    updatedAt: ISODateTime;
}

/** What is needed to create or update an ingredient; derived fields are computed. */
export type IngredientInput = Omit<Ingredient, 'id' | 'pricePerKg' | 'createdAt' | 'updatedAt' | 'gramsInStock' | 'storeSection'> & {
    gramsInStock?: number;
    storeSection?: string | null;
};

/** A new stock level for one ingredient. */
export interface StockUpdate {
    id: number;
    gramsInStock: number;
}

// ==================== DISHES ====================

/** One ingredient line of a dish. */
export interface DishIngredient {
    ingredientId: number;
    grams: number;
    /** Filled in when loading on native; absent on web. */
    ingredientName?: string;
}

/** A recipe. The totals cover the WHOLE recipe, which yields `servings` portions. */
/** The meal a dish is mainly for, as the user files it (#341). */
export type DishMealKind = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'supplements';

export interface Dish {
    id: number;
    name: string;
    servings: number;
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
    totalPrice: number;
    ingredients: DishIngredient[];
    /**
     * The dish's picture: an SVG Claude drew over MCP, as `validateDishImage`
     * wrote it (ADR 0025), or null for none. Missing in dishes stored before.
     */
    image: string | null;
    /** A new picture Claude drew that waits for the user's yes (#290); absent or null when none waits. */
    pendingImage?: string | null;
    /**
     * The meal the user filed it under, which the dish list groups it by; null
     * leaves that to the meal it is usually planned for. Missing in dishes stored before.
     */
    mealKind: DishMealKind | null;
    createdAt: ISODateTime;
    updatedAt: ISODateTime;
}

/** What is needed to create or update a dish; totals are computed from the ingredients. */
export interface DishInput {
    name: string;
    servings?: number;
    ingredients: DishIngredient[];
    /** The picture to store; left out, an update keeps the dish's picture, a new dish has none. */
    image?: string | null;
    /** The picture waiting for the user's yes; left out, an update keeps it, null drops it. */
    pendingImage?: string | null;
    /** The meal it is filed under; left out, an update keeps it, a new dish has none. */
    mealKind?: DishMealKind | null;
}

// ==================== MEAL PLANS ====================

/** A dish planned into a slot on a day, with the nutrition of the portions eaten. */
export interface MealPlanEntry extends Nutrition {
    entryId: string;
    /** The planned dish, or null for a one-off meal. */
    dishId: number | null;
    /** The dish's name, or the one-off meal's. */
    dishName: string;
    /** Portions the whole recipe yields (1 for a one-off meal). */
    servings: number;
    /** Grams per portion that differ from the dish (ADR 0019); absent when untouched. */
    tuning?: MealTuning;
    /** The meal's own values when it has no dish (ADR 0019). */
    oneOff?: OneOffMeal;
    /** Portions this entry represents; may be fractional. */
    servingsEaten: number;
    /** When the meal was checked off, or null while it is only planned. */
    consumedAt: ISODateTime | null;
    /** Cooked on its own day, not taken from a meal prep of the day before (ADR 0023); absent otherwise. */
    freshlyCooked?: true;
}

/** One day's plan: slot → entries. */
export type DayMealPlan = Record<MealSlot, MealPlanEntry[]>;

/** An entry in the week view, which does not report the recipe's portion count. */
export type WeekMealPlanEntry = Omit<MealPlanEntry, 'servings'>;

/** Several days' plans: date → slot → entries. */
export type WeekMealPlan = Record<ISODate, Record<MealSlot, WeekMealPlanEntry[]>>;

/** A planned dish as the shopping list and the stock need it: which dish, its portions and its tuning. */
export type PlannedDishUse = PlannedDishPortions;

/** An entry in a day's nutrition summary. */
export type DayNutritionEntry = Pick<MealPlanEntry, 'entryId' | 'dishName' | 'servingsEaten' | 'consumedAt'>
    & Nutrition
    & { mealSlot: MealSlot };

/** A day's planned and actually-eaten totals. */
export interface DayNutrition {
    date: ISODate;
    entries: DayNutritionEntry[];
    planned: Nutrition;
    consumed: Nutrition;
}

/**
 * Result of ticking meals off or unticking them: the dishes of the entries whose
 * tick changed (so their ingredients' stock can follow), or false on error.
 */
export type ConsumedChangeResult = PlannedDishUse[] | false;

// ==================== WEEK PRESETS ====================

/**
 * Meals per slot per weekday; the day key is the weekday index '0'–'6'. A meal
 * is a dish id for one plain portion, or its details (ADR 0019).
 */
export type WeekPresetDays = Record<string, Record<MealSlot, PresetMeal[]>>;

/** A saved week of meals that can be applied to any week. */
export interface WeekPreset {
    id: string;
    name: string;
    createdAt: ISODateTime;
    days: WeekPresetDays;
}

/** What is needed to save a preset. A slot may hold a single dish id (older format). */
export interface WeekPresetInput {
    name: string;
    days?: Record<string, Record<MealSlot, PresetMeal | PresetMeal[]>>;
}

// ==================== SETTINGS AND MAINTENANCE ====================

/** Store-section labels keyed by section number ('1', '2', …). */
export type SectionNames = Record<string, string>;

/** Counts shown on the settings screen. */
export interface DatabaseStats {
    weightEntries: number;
    dailyEntries: number;
    hasProfile: boolean;
    ingredientsCount: number;
    platform: string;
}

/**
 * A part of the data that Settings can reset on its own. Each takes along
 * what is built on it, so nothing is left pointing at deleted data:
 * - `planner`: every planned meal and the added snack slots;
 * - `dishes`: the dishes, and with them the planner and the week presets;
 * - `ingredients`: the ingredients and the store section names, and with them
 *   everything `dishes` removes.
 */
export type DataReset = 'planner' | 'dishes' | 'ingredients';

/** One table row exactly as SQLite returns it: column name → value. */
export type BackupRow = Record<string, unknown>;

/**
 * Every piece of user data, exactly as one backend stores it: what a backup
 * file carries. Native keeps rows with their ids, so dishes, ingredients and
 * meal plans still point at each other after a restore; web keeps its
 * stored entries as they are. A backup restores on the platform that
 * made it.
 */
export type BackupContents =
    | { platform: 'native'; tables: Record<string, BackupRow[]> }
    | { platform: 'web'; entries: Record<string, string> };

/**
 * Changes to single web data entries, as the cloud sync applies them: the new
 * stored text of each changed key, or null for a key to remove.
 */
export type DataEntryChanges = Record<string, string | null>;

// ==================== THE CONTRACT ====================

/** Everything a platform backend must provide. The api/ layer calls only these. */
export interface StorageBackend extends TrainingStorage {
    initDatabase: () => Promise<unknown>;

    saveUserProfileToDB: (profileData: UserProfileInput) => Promise<boolean>;
    loadUserProfileFromDB: () => Promise<UserProfile | null>;

    /** `bodyFat` left out keeps the day's body fat, null removes it (#319). */
    saveWeightEntryToDB: (
        date: ISODate,
        weight: number,
        timestamp?: ISODateTime | null,
        source?: WeightSource,
        bodyFat?: BodyFatReading | null,
    ) => Promise<boolean>;
    deleteWeightEntryFromDB: (date: ISODate) => Promise<boolean>;
    loadWeightDeletionsFromDB: () => Promise<WeightDeletions>;
    loadWeightHistoryFromDB: () => Promise<WeightHistory>;
    getLatestWeightFromDB: () => Promise<WeightEntry | null>;
    getWeightHistoryRange: (startDate: ISODate, endDate: ISODate) => Promise<WeightEntry[]>;
    getMonthlyWeightAverages: () => Promise<MonthlyWeightAverage[]>;

    saveDailyDataToDB: (date: ISODate, data: DailyData) => Promise<boolean>;
    loadAllDailyDataFromDB: () => Promise<Record<ISODate, DailyData>>;

    /** The targets days had (ADR 0058); loaded unchecked. */
    saveDayTargetsToDB: (records: Record<ISODate, DayTargets>) => Promise<boolean>;
    loadDayTargetsFromDB: () => Promise<Record<ISODate, unknown>>;

    clearAllDataFromDB: () => Promise<boolean>;
    resetDataInDB: (part: DataReset) => Promise<boolean>;
    exportAllDataFromDB: () => Promise<BackupContents | null>;
    importAllDataToDB: (contents: BackupContents) => Promise<boolean>;
    applyDataEntriesToDB: (changes: DataEntryChanges) => Promise<boolean>;
    getDatabaseStats: () => Promise<DatabaseStats | null>;

    saveIngredientToDB: (ingredient: IngredientInput) => Promise<SaveResult<number>>;
    loadAllIngredientsFromDB: () => Promise<Ingredient[]>;
    getIngredientByIdFromDB: (id: number) => Promise<Ingredient | null>;
    updateIngredientInDB: (id: number, ingredient: IngredientInput) => Promise<boolean>;
    deleteIngredientFromDB: (id: number) => Promise<boolean>;

    saveDishToDB: (dish: DishInput) => Promise<SaveResult<number>>;
    loadAllDishesFromDB: () => Promise<Dish[]>;
    getDishByIdFromDB: (id: number) => Promise<Dish | null>;
    updateDishInDB: (id: number, dish: DishInput) => Promise<boolean>;
    refreshDishTotalsForIngredientInDB: (ingredientId: number) => Promise<boolean>;
    deleteDishFromDB: (id: number) => Promise<boolean>;

    saveMealPlanItemToDB: (date: ISODate, mealSlot: MealSlot, dishId: number, servingsEaten?: number, tuning?: MealTuning) => Promise<boolean>;
    getMealPlanForDateFromDB: (date: ISODate) => Promise<DayMealPlan>;
    getMealPlanForWeekFromDB: (startDate: ISODate, endDate: ISODate) => Promise<WeekMealPlan>;
    deleteMealPlanItemFromDB: (date: ISODate, mealSlot: MealSlot, entryId?: string | null) => Promise<boolean>;
    setMealsConsumedInDB: (entryIds: readonly string[], consumed: boolean) => Promise<ConsumedChangeResult>;
    updateMealServingsInDB: (entryId: string, servingsEaten: number) => Promise<boolean>;
    setMealTuningInDB: (entryId: string, tuning: MealTuning | null) => Promise<boolean>;
    setMealFreshlyCookedInDB: (entryId: string, freshlyCooked: boolean) => Promise<boolean>;
    /** Records what eaten meals without a record are worth now (ADR 0055). */
    keepEatenMealsInDB: () => Promise<boolean>;
    saveOneOffMealToDB: (date: ISODate, mealSlot: MealSlot, meal: OneOffMeal, servingsEaten?: number) => Promise<boolean>;
    getDayNutritionFromDB: (date: ISODate) => Promise<DayNutrition>;

    getRawMealPlansForRangeFromDB: (startDate: ISODate, endDate: ISODate) => Promise<PlannedDishUse[]>;
    bulkUpdateIngredientStockInDB: (updates: StockUpdate[]) => Promise<boolean>;

    saveWeekPresetToDB: (preset: WeekPresetInput) => Promise<SaveResult<string>>;
    loadAllWeekPresetsFromDB: () => Promise<WeekPreset[]>;
    deleteWeekPresetFromDB: (id: string) => Promise<boolean>;
    getWeekMealDataFromDB: (dates: ISODate[]) => Promise<WeekPresetDays>;

    saveDynamicSlotsToDB: (date: ISODate, slots: string[]) => Promise<boolean>;
    loadDynamicSlotsFromDB: (date: ISODate) => Promise<string[]>;

    saveAppSettingToDB: (key: string, value: unknown) => Promise<boolean>;
    loadAppSettingFromDB: <T = unknown>(key: string) => Promise<T | null>;
}
