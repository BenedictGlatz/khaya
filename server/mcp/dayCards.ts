/**
 * What Start's cards say about a day, for Claude (#560): the entries with the goals that belong to
 * them, worked out with the app's own functions.
 */
import { activeActivityWeek, activityHoursFor, dayTypeOn, readActivityHours, readCaffeineIntakes, readDayType } from '@core/calculations';
import type { ActivityHours, CaffeineIntake, DayActivity, DayType } from '@core/calculations';
import { EXTRA_GLASSES_PER_STRENUOUS_HOUR } from '@core/constants';
import type { DailyData, ISODate } from '@core/storage/types';
import { isMissed } from '@core/utils/assumedCards';
import { homeCardGroup, normalizeHomeCards } from '@core/utils/homeCards';
import type { HomeCardKey } from '@core/utils/homeCards';
import { normalizeUsualSauna, readSaunaSession, saunaExtraGlasses } from '@core/utils/sauna';
import type { SaunaSession } from '@core/utils/sauna';
import { nightOf, readSleepDay, sleepMinutes } from '@core/utils/sleep';
import { normalizeStepsGoal, readStepsDay, stepsProgress } from '@core/utils/steps';
import { readStressLevel } from '@core/utils/stress';
import { readSunscreenMonths } from '@core/utils/tickCards';
import { clampGlassesPerHour, clampWaterGoal, waterGoalForDay } from '@core/utils/water';
import { readWeekdays, weekdayOf } from '@core/utils/weekdays';
import { HABIT_CARDS, habitsForClaude, loggedHabits } from './habitCards';
import type { UserTargets } from './targetTools';
import { DATA_KEYS, readWholeEntries } from './userRecords';
import type { ToolContext } from './userRecords';

/** The cards that hold entries of a day, in the order the answers name them. */
export const DAY_CARDS = ['water', 'caffeine', 'sauna', 'stress', 'steps', 'activity', 'sleep', ...HABIT_CARDS] as const satisfies readonly HomeCardKey[];

/** A card with entries of a day. */
export type DayCard = typeof DAY_CARDS[number];

/** The settings the cards work with. */
export interface CardSettings {
    /** The cards Start shows. */
    shown: ReadonlySet<HomeCardKey>;
    /** False: the water card is passive and only says how much to drink, without glasses to log (#527, #565). */
    countsWater: boolean;
    /** The cards that count their goal as reached until the user says otherwise (#565). */
    passive: ReadonlySet<HomeCardKey>;
    ownWaterGoal: number | null;
    /** Glasses a strenuous hour adds, 0 when activity is left out. */
    waterPerHour: number;
    /** The weekdays the sauna ticks itself off on; none while the card is active. */
    saunaWeekdays: readonly number[];
    usualSauna: SaunaSession;
    stepsGoal: number;
    /** The months the sunscreen card is on Start in, 1 for January. */
    sunscreenMonths: readonly number[];
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/**
 * The settings of Start's cards.
 * @param context - Who is asking
 * @returns The settings, the app's defaults for what is not set
 */
export const loadCardSettings = async (context: ToolContext): Promise<CardSettings> => {
    const { homeCards, saunaDays, saunaWeekdays, usualSauna, waterMode, waterGoal, waterActivity, waterPerHour, stepsGoal, sunscreenMonths } = DATA_KEYS;
    const stored = await readWholeEntries(context, [homeCards, saunaDays, saunaWeekdays, usualSauna, waterMode, waterGoal, waterActivity, waterPerHour, stepsGoal, sunscreenMonths]);
    const weekdays = readWeekdays(stored.get(saunaWeekdays));
    const cards = normalizeHomeCards(stored.get(homeCards), {
        hadSaunaDays: stored.get(saunaDays) === true, hasSaunaWeekdays: weekdays.length > 0, waterOnlyShown: stored.get(waterMode) === 'show',
    });
    const passive = new Set(cards.order.filter(card => homeCardGroup(cards, card) === 'passive'));
    const goal = stored.get(waterGoal);
    const perHour = stored.get(waterPerHour);
    const glassesPerHour = isNumber(perHour) ? clampGlassesPerHour(perHour) : EXTRA_GLASSES_PER_STRENUOUS_HOUR;
    return {
        shown: new Set(cards.order.filter(card => !cards.hidden.includes(card))),
        countsWater: cards.hidden.includes('water') || !passive.has('water'),
        passive,
        ownWaterGoal: isNumber(goal) ? clampWaterGoal(goal) : null,
        waterPerHour: stored.get(waterActivity) === false ? 0 : glassesPerHour,
        saunaWeekdays: passive.has('sauna') ? weekdays : [],
        usualSauna: normalizeUsualSauna(stored.get(usualSauna)),
        stepsGoal: normalizeStepsGoal(stored.get(stepsGoal)),
        sunscreenMonths: readSunscreenMonths(stored.get(sunscreenMonths)),
    };
};

/**
 * What the user changed about a day's activity.
 * @param day - The day's tracking data
 * @returns The kind and the hours, each null while it follows the profile
 */
export const activityChangeOf = (day: DailyData): DayActivity => ({ type: readDayType(day.dayType), hours: readActivityHours(day.activityHours) });

/** A day's activity for Claude. */
export interface ActivityForClaude {
    kind: DayType;
    hours: ActivityHours;
    /** Not as the profile has it. */
    changedForThisDay: boolean;
}

/**
 * How a day is split into hours.
 * @param day - The day's tracking data
 * @param date - The day
 * @param user - The profile and the plan's rhythm
 * @returns The kind of day and its hours, or null while the profile has none
 */
export const activityForClaude = (day: DailyData, date: ISODate, user: Pick<UserTargets, 'profile' | 'rhythm'>): ActivityForClaude | null => {
    const change = activityChangeOf(day);
    const target = { date, planned: user.rhythm?.typeOn(date), ...change };
    const hours = user.profile && activityHoursFor(user.profile, target);
    if (!hours) return null;
    // Without different weekdays the kind says only whether the user left the training out or added one.
    const week = activeActivityWeek(user.profile);
    const kind = week ? dayTypeOn(week, target) : change.type ?? 'normal';
    return { kind, hours, changedForThisDay: change.type !== null || change.hours !== null };
};

/**
 * The sauna session of a day: chosen for the day, else on the weekly sauna days.
 * @param day - The day's tracking data
 * @param date - The day
 * @param settings - The cards' settings
 * @returns The session, or null on a day without
 */
export const saunaOf = (day: DailyData, date: ISODate, settings: CardSettings): SaunaSession | null => {
    const isOn = typeof day.saunaDay === 'boolean' ? day.saunaDay : settings.saunaWeekdays.includes(weekdayOf(date));
    return isOn ? readSaunaSession(day.saunaSession) ?? settings.usualSauna : null;
};

/**
 * The glasses noted on a day.
 * @param day - The day's tracking data
 * @returns Whole glasses, 0 without any
 */
export const glassesOf = (day: DailyData): number => (isNumber(day.waterGlasses) ? Math.max(0, Math.floor(day.waterGlasses)) : 0);

const caffeineForClaude = (intakes: readonly CaffeineIntake[]): Record<string, unknown> => ({
    totalMg: intakes.reduce((total, intake) => total + intake.mg, 0),
    intakes: intakes.map(({ id, at, mg, drink }) => ({ id, atUtc: at, mg, ...(drink ? { drink } : {}) })),
});

const sleepForClaude = (day: DailyData): Record<string, unknown> | null => {
    const known = readSleepDay(day);
    const night = nightOf(known);
    return night && {
        asleep: night.asleep, awake: night.awake, minutes: sleepMinutes(night), source: known.typed ? 'typed' : 'appleHealth',
        // Both are kept; the typed one counts.
        ...(known.typed && known.health ? { appleHealth: known.health } : {}),
    };
};

/**
 * What each card says about a day.
 * @param day - The day's tracking data
 * @param date - The day
 * @param settings - The cards' settings
 * @param user - The profile, the weight and the plan's rhythm
 * @returns The cards for Claude, null where nothing is known
 */
export const cardsForClaude = (
    day: DailyData, date: ISODate, settings: CardSettings, user: Pick<UserTargets, 'profile' | 'rhythm' | 'weight'>,
): Record<DayCard, unknown> => {
    const activity = activityForClaude(day, date, user);
    const session = saunaOf(day, date, settings);
    const extraGlasses = saunaExtraGlasses(session);
    // As on Start, the sauna raises the goal only with its card.
    const saunaGlasses = settings.shown.has('sauna') ? extraGlasses : 0;
    const steps = readStepsDay(day);
    const progress = stepsProgress(steps, settings.stepsGoal);
    // A passive card counts the goal as reached while nothing is known and the user did not take the tick away.
    const isAssumed = settings.passive.has('steps') && steps.steps === 0 && steps.cyclingMinutes === 0 && !isMissed(day, 'steps');
    return {
        water: {
            ...(settings.countsWater ? { glasses: glassesOf(day) } : { goalReached: !isMissed(day, 'water'), assumed: !isMissed(day, 'water'), ...(isMissed(day, 'water') && glassesOf(day) > 0 ? { glasses: glassesOf(day) } : {}) }),
            goalGlasses: waterGoalForDay(settings.ownWaterGoal, user.weight, saunaGlasses, activity?.hours.stressful, settings.waterPerHour),
        },
        caffeine: caffeineForClaude(readCaffeineIntakes(day.caffeineIntakes)),
        sauna: session && { ...session, extraGlasses },
        stress: readStressLevel(day.stressLevel),
        steps: { ...steps, goalSteps: settings.stepsGoal, goalReached: isAssumed || progress.isReached, missingSteps: isAssumed ? 0 : progress.missingSteps, fromAppleHealth: isNumber(day.healthSteps), ...(isAssumed ? { assumed: true } : {}) },
        activity,
        sleep: sleepForClaude(day),
        ...habitsForClaude(day, settings.passive),
    };
};

/**
 * The cards something was logged on, so that a list of days leaves out the empty ones.
 * @param day - The day's tracking data
 * @param date - The day
 * @param settings - The cards' settings
 * @returns The cards with an entry
 */
export const loggedCards = (day: DailyData, date: ISODate, settings: CardSettings): DayCard[] => {
    const steps = readStepsDay(day);
    const change = activityChangeOf(day);
    const isLogged: Record<DayCard, boolean> = {
        water: settings.countsWater && glassesOf(day) > 0,
        caffeine: readCaffeineIntakes(day.caffeineIntakes).length > 0,
        sauna: saunaOf(day, date, settings) !== null,
        stress: readStressLevel(day.stressLevel) !== null,
        steps: steps.steps > 0 || steps.cyclingMinutes > 0,
        activity: change.type !== null || change.hours !== null,
        sleep: nightOf(readSleepDay(day)) !== null,
        ...loggedHabits(day),
    };
    return DAY_CARDS.filter(card => isLogged[card]);
};
