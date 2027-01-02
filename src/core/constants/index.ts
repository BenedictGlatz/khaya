// Shared numeric constants. Anything that would otherwise appear as a bare
// number in logic belongs here, so the value has a name and a single home.

/** Energy yield per gram of each macronutrient, in kcal. */
export const CALORIES_PER_GRAM = Object.freeze({
    protein: 4,
    carbs: 4,
    fat: 9,
} as const);

/** Days in a week — the width of every calendar and planner grid. */
export const DAYS_PER_WEEK = 7;

/** Lowest daily calorie target the app will ever recommend. */
export const MINIMUM_TARGET_CALORIES = 1200;

/**
 * Protein to eat at least, in g per kg of body weight, by goal phase, until the user sets their
 * own in the settings (#318, #323). Within the recommended ranges below; more in a cut, to keep
 * the muscle while losing weight.
 */
export const PROTEIN_GRAMS_PER_KG = Object.freeze({
    bulk: 1.8,
    maintenance: 2.0,
    cut: 2.2,
} as const);

/**
 * The recommended protein per kg of body weight by phase (#323), shown beside the setting:
 * 1.6–2.2 g/kg in a bulk and in maintenance (Morton et al. 2018, Iraki et al. 2019), and in a
 * cut the 2.3–3.1 g/kg of fat-free mass of Helms et al. 2014 and the ISSN at about 15 % body fat.
 */
export const RECOMMENDED_PROTEIN_PER_KG = Object.freeze({
    bulk: { min: 1.6, max: 2.2 },
    maintenance: { min: 1.6, max: 2.2 },
    cut: { min: 2.0, max: 2.6 },
} as const);

/** The protein per kg the setting allows, and its step (#323). */
export const PROTEIN_PER_KG_MIN = 1.0;
export const PROTEIN_PER_KG_MAX = 3.5;
export const PROTEIN_PER_KG_STEP = 0.1;

/**
 * The body fat in % the protein per kg of body weight is meant for (#323). With a known body
 * fat, the protein follows the fat-free mass as if the body had this much fat: a leaner body
 * gets a little more, a fatter one a little less.
 */
export const REFERENCE_BODY_FAT_PERCENT = 15;

/**
 * Fat to eat at least, in g per kg (#318): of the fat-free mass once the body fat is known
 * (#319), else of the body weight.
 */
export const FAT_GRAMS_PER_KG = 1.0;

/** Body fat in % below or above which a value is a typing mistake, not a measurement (#319). */
export const MIN_BODY_FAT_PERCENT = 3;
export const MAX_BODY_FAT_PERCENT = 60;

/**
 * How old a body fat value may be, in days, and still count for the targets (#319): an old
 * one would say little about the body today, so the targets fall back to the weight alone.
 */
export const BODY_FAT_MAX_AGE_DAYS = 90;

/** Carbs to eat at least in a day, in g (#318): the usual reference for the brain's glucose need. */
export const MINIMUM_CARBS_GRAMS = 130;

/** Refeed days (#446): how many days of cut earn how many, how many can be saved, and how many fall into any seven days. */
export const REFEED_EARN_CUT_DAYS = 14;
export const REFEED_DAYS_EARNED = 2;
export const MAX_SAVED_REFEED_DAYS = 7;
export const REFEED_MAX_PER_WEEK = 2;
/** How many days ahead can be chosen as refeed days, today included. */
export const REFEED_CHOICE_DAYS = 14;

/** Portions eaten by a planned meal entry when the user has not said otherwise. */
export const DEFAULT_SERVINGS_EATEN = 1;

/** Grams in a kilogram; ingredient prices are per kilogram. */
export const GRAMS_PER_KG = 1000;

/** Ingredient nutrition is given per this many grams. */
export const GRAMS_PER_100G = 100;

/**
 * Order meals are eaten in. Slots outside this list (the numbered snacks) sort
 * after it, so "the next meal" follows the day rather than insertion order.
 */
export const MEAL_SLOT_ORDER = Object.freeze(['breakfast', 'lunch', 'dinner'] as const);

/** The three main meals of a day; numbered snack slots come on top of these. */
export type MainMealSlot = (typeof MEAL_SLOT_ORDER)[number];

/** The day's slot for supplements, after the meals unless the user moves it (#455). */
export const SUPPLEMENTS_SLOT = 'supplements' as const;

/** A nutrient that carries energy: the keys of {@link CALORIES_PER_GRAM}. */
export type Macronutrient = keyof typeof CALORIES_PER_GRAM;

/** Height, in points, of the fade under the status bar where scrolled content disappears. */
export const TOP_FADE_HEIGHT = 24;

/**
 * Distance, in points, of a screen's round floating button (the + of a list)
 * from the bottom of the screen, which ends at the tab bar.
 */
export const FLOATING_BUTTON_BOTTOM = 20;

/** How long, in milliseconds, a finger must rest on a list item for a long press. */
export const LONG_PRESS_MS = 500;

/**
 * How long, in milliseconds, a finger must rest on a row to pick it up for dragging: a little
 * shorter than a long press, so it comes before the iPhone's own text magnifier.
 */
export const DRAG_LONG_PRESS_MS = 350;

/** How far, in points, a finger may drift during a long press before it counts as scrolling. */
export const LONG_PRESS_MOVE_TOLERANCE = 10;

/** Space, in points, a scrolling list leaves under its last item so the floating button never covers it. */
export const FLOATING_BUTTON_CLEARANCE = 96;

/** How many years back the birthday picker's year column reaches. */
export const BIRTHDAY_YEARS_SPAN = 100;

/** Age the birthday picker opens on while no birthday is set, so it starts near likely years. */
export const BIRTHDAY_PICKER_START_AGE = 30;

/**
 * Milliseconds after returning to the app before the weight is fetched a second
 * time: the Apple Health Shortcut sends a weigh-in about 5 s after the scale app
 * is left, so a quick switch to Khaya would otherwise miss it.
 */
export const WEIGHT_RECHECK_AFTER_RESUME_MS = 10000;

/** How often, in milliseconds, the cloud sync looks for local changes while the app is open. */
export const SYNC_CHECK_INTERVAL_MS = 10000;

/** How long, in milliseconds, the cloud sync waits after a failed run before trying again on its own. */
export const SYNC_RETRY_AFTER_PROBLEM_MS = 60000;

/**
 * How long, in milliseconds, the cloud sync goes without pulling while the app is open. Changes
 * made elsewhere (by Claude, or on another device) then appear on their own within about this time.
 */
export const SYNC_PULL_INTERVAL_MS = 30000;

/** How long, in milliseconds, the sync button's arrows take for one turn while it syncs. */
export const SYNC_SPIN_DURATION_MS = 800;

/** The step a planned meal's portions change by on the portion slider. */
export const PORTION_STEP = 0.1;

/** The fewest portions a planned meal can have on the slider. */
export const PORTION_MIN = 0.1;

/** The right end of the portion slider; a meal planned with more (e.g. by Claude) widens it. */
export const PORTION_SLIDER_MAX = 3;

/** Pixels a finger moves sideways on the planner's week bar before it counts as swiping the week. */
export const PAGE_SWIPE_START_PX = 10;

/** Pixels a swipe on the week bar must travel to change the week, unless it is a flick. */
export const PAGE_SWIPE_DISTANCE_PX = 40;

/** Speed, in pixels per millisecond, at which a shorter swipe on the week bar still changes the week. */
export const PAGE_SWIPE_FLICK_SPEED = 0.3;

/** Height of the band at a sheet's top (its grip and header) where a swipe down to close it starts. */
export const SHEET_DRAG_ZONE_PX = 96;

/** Pixels a finger moves down on a sheet's top before the sheet follows it. */
export const SHEET_DRAG_START_PX = 8;

/** Pixels a sheet must be pulled down to close when let go, unless it is a flick. */
export const SHEET_CLOSE_DISTANCE_PX = 120;

/** Speed, in pixels per millisecond, at which a shorter pull still closes a sheet. */
export const SHEET_CLOSE_SPEED = 0.5;

/** How long a screen, such as a settings page, takes to slide in or out on the web, in ms. */
export const SCREEN_SLIDE_MS = 280;

/** How long a sheet takes to slide in while the page behind it fades dark, in ms. */
export const SHEET_SLIDE_IN_MS = 280;

/** How long a closed sheet takes to slide out of sight, in ms. */
export const SHEET_SLIDE_OUT_MS = 180;

/**
 * Pixels (dp) sideways after which the native week swipe takes the move. Below
 * Android's touch slop (8 dp), where the tab pager would take it otherwise.
 */
export const PAGE_SWIPE_START_NATIVE_PX = 6;

/** Pixels (dp) up or down after which the native week swipe lets go, so the screen scrolls. */
export const PAGE_SWIPE_VERTICAL_FAIL_PX = 12;

/** Milliseconds in a second: gesture handler speeds are per second, the week swipe's per millisecond. */
export const MS_PER_SECOND = 1000;

/** How long the planner's dates take to slide out, and the new week's to slide in (ms). */
export const PAGE_SLIDE_DURATION_MS = 180;

/**
 * The longest the notes for Claude may be (Settings → Claude). Claude gets them
 * with every connection, so they stay short enough not to crowd out the rest.
 */
export const MAX_CLAUDE_NOTES_LENGTH = 2000;

/** How long after the last keystroke the notes for Claude are saved, in ms. */
export const CLAUDE_NOTES_SAVE_DELAY_MS = 800;

/** How many kcal a day Claude's plan may be off the calorie target, either way (#242). */
export const PLAN_CALORIE_TOLERANCE = 50;

/** How much one glass on the water card holds, in ml (#257). */
export const WATER_GLASS_ML = 250;

/**
 * How much to drink a day per kg of body weight, in ml (#368): the drinks' share of the 35 ml/kg
 * of water the D-A-CH reference values give adults, food included (German Sport University Cologne).
 */
export const WATER_ML_PER_KG = 25;

/** The least recommended however light someone is, in glasses: 1.5 l, as the DGE advises. */
export const MINIMUM_RECOMMENDED_GLASSES = 6;

/** The recommended water in glasses while the body weight is unknown: 2 l. */
export const DEFAULT_WATER_GOAL_GLASSES = 8;

/** How long a day's sauna may be, all rounds together, in minutes (#433). */
export const SAUNA_MINUTES = { min: 5, max: 90, step: 5 } as const;

/** How hot a sauna may be, in °C. */
export const SAUNA_TEMPERATURE = { min: 60, max: 110, step: 5 } as const;

/** The usual sauna session until the user sets their own. */
export const USUAL_SAUNA_SESSION = { minutes: 20, temperature: 90 } as const;

/** What a minute in the sauna costs at {@link SAUNA_REFERENCE_TEMPERATURE}, in ml: about half a litre in 20 minutes (ADR 0044). */
export const SAUNA_SWEAT_ML_PER_MINUTE = 25;

/** The heat {@link SAUNA_SWEAT_ML_PER_MINUTE} holds for, in °C. */
export const SAUNA_REFERENCE_TEMPERATURE = 90;

/** The body's own temperature in °C; how much hotter the air is than this decides how fast a sauna heats it up. */
export const BODY_TEMPERATURE = 37;

/** The most a sauna adds to the water goal, in glasses: 2 l. */
export const MAX_SAUNA_EXTRA_GLASSES = 8;

/** How many glasses more to drink per strenuous hour of the day until the user sets their own (#438): 0.5 l, a rule of thumb; how much people sweat varies widely (#421). */
export const EXTRA_GLASSES_PER_STRENUOUS_HOUR = 2;

/** The smallest and largest amount a strenuous hour can add, in glasses: 0.25 to 2 l. */
export const STRENUOUS_HOUR_GLASSES_LIMITS = { min: 1, max: 8 } as const;

/** How many strenuous hours of a day raise the water goal at most: 2 l more at half a litre an hour. */
export const MAX_COUNTED_STRENUOUS_HOURS = 4;

/** Filling up to the goal on a long press: the time from one glass to the next, in ms. */
export const WATER_FILL_STEP_MS = 110;

/** The smallest and largest daily water goal the settings offer, in glasses. */
export const WATER_GOAL_LIMITS = { min: 1, max: 24 } as const;

/** How long a healthy adult takes on average to break down half of the caffeine, in hours (#332, ADR 0035). */
export const DEFAULT_CAFFEINE_HALF_LIFE_HOURS = 5;

/** The half-lives the settings offer: what studies found from person to person, in hours. */
export const CAFFEINE_HALF_LIFE_LIMITS = { min: 2, max: 10, step: 0.5 } as const;

/** With this much caffeine left, in mg, bedtime is suggested: it fits the cut-off times of sleep studies (ADR 0035). */
export const DEFAULT_CAFFEINE_THRESHOLD_MG = 35;

/** The thresholds the settings offer, in mg. */
export const CAFFEINE_THRESHOLD_LIMITS = { min: 10, max: 100, step: 5 } as const;

/** The most caffeine one entry can hold, in mg; more is a typing mistake. */
export const MAX_CAFFEINE_INTAKE_MG = 1000;

/** How often Start works out again how much caffeine is left, in ms. */
export const CAFFEINE_REFRESH_MS = 60 * 1000;

/**
 * How long the loading screen stays at least, counted from the moment the page or app opened, in
 * ms. When the app is ready sooner (cached, as when it is opened again), the loading screen would
 * otherwise only flash; this way it shows briefly and calmly (#304).
 */
export const STARTUP_MIN_VISIBLE_MS = 900;

/** How long the chameleon on the loading screen takes to turn from the app icon's lime to the chosen accent, in ms (#435). */
export const STARTUP_TINT_MS = 450;

/** How long the loading screen takes to fade out once the app is ready, in ms. */
export const STARTUP_FADE_MS = 280;

/** The servings a dish's recipe can make, stepped in the dish form. */
export const DISH_SERVINGS_LIMITS = { min: 1, max: 20 } as const;

/** The most sets, reps and drop sets an exercise of a training day can be planned with. */
export const PLANNED_EXERCISE_LIMITS = { sets: 20, reps: 200, drops: 20 } as const;

/** The heaviest weight a set can be logged with, in kg. */
export const MAX_SET_KG = 999;

/** How much "+" adds to a running rest between sets, in seconds. */
export const REST_EXTENSION_SECONDS = 30;

/** How much − and + change a set's weight, in kg: the smallest pair of plates of most gyms. */
export const SET_WEIGHT_STEP_KG = 2.5;

/** How much − and + change the minutes of a session or a round. */
export const SET_MINUTES_STEP = 0.5;

/** From this many sets of an exercise on, those done are drawn as one. */
export const MANY_SETS = 5;

/** How long after its last set a workout ends by itself, in ms: until its tick has turned. */
export const WORKOUT_END_DELAY_MS = 450;

/** How much the weight dialog's − and + change the weight, in kg. */
export const WEIGHT_STEP_KG = 0.1;

/** How long a form that saves itself waits after the last change, so not every letter is a save. */
export const AUTO_SAVE_DELAY_MS = 500;

/** The daily steps goal until the user sets their own (#542). */
export const DEFAULT_STEPS_GOAL = 8000;

/** The smallest and largest daily steps goal the settings offer. */
export const STEPS_GOAL_LIMITS = { min: 2000, max: 20000, step: 500 } as const;

/** Minutes of easy cycling that take as much energy as 1,000 steps: 10 minutes of walking at 3 MET against 4.3 MET (ADR 0072). */
export const CYCLING_MINUTES_PER_1000_STEPS = 7;

/** The most steps and minutes of cycling a day can hold; more is a typing mistake. */
export const MAX_STEPS = 100000;
export const MAX_CYCLING_MINUTES = 1440;

/** What drawing a dish picture takes, in tokens (#615): the style with its examples, and an SVG. To say what some of them will cost. */
export const TYPICAL_PICTURE_TOKENS = { input: 3500, cachedInput: 0, output: 2500 } as const;

/** The monthly limit for what the AI chat costs, in US dollars (#613). The smallest is one step; a request costs a fraction of a cent. */
export const AI_LIMIT_DOLLARS = { step: 1, max: 50 } as const;

/** How many of the last turns with the chameleon are kept on the device (ADR 0095). */
export const AI_TURNS_KEPT = 100;

/** How many nights it takes to say how regular the sleep is (#530). */
export const MIN_NIGHTS_FOR_REGULARITY = 3;
