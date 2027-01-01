import { readSaunaSession } from '@core/utils/sauna';
import type { SaunaSession } from '@core/utils/sauna';
import {
    loadAllDailyDataFromDB,
    saveDailyDataToDB,
} from '../database';
import { changeDay, changesStored } from './dayChanges';
import { ensureDbInitialized } from './ensureDb';
import type { DailyData, ISODate } from '../types';
import { readCaffeineIntakes } from '@core/calculations/caffeine';
import { readActivityHours, readDayType } from '@core/calculations/activityWeek';
import type { DayActivity } from '@core/calculations/activityWeek';
import type { CaffeineIntake } from '@core/calculations/caffeine';
import { toLocalISODate } from '@core/utils/dates';
import { readAlcoholDay } from '@core/utils/alcohol';
import type { AlcoholDay, LoggedDrink } from '@core/utils/alcohol';
import { MISSED_FIELDS, isMissed } from '@core/utils/assumedCards';
import type { AssumedCard } from '@core/utils/assumedCards';
import { illDaysOf } from '@core/utils/illDays';
import { readSleepDay, takeHealthSleep } from '@core/utils/sleep';
import type { HealthSleepNight, SleepDay, SleepNight } from '@core/utils/sleep';
import { readStepsDay, takeHealthSteps } from '@core/utils/steps';
import type { HealthStepsDay, StepsDay } from '@core/utils/steps';
import { TICK_FIELDS, readTick } from '@core/utils/tickCards';
import type { TickCardKey } from '@core/utils/tickCards';
import { readStressLevel } from '@core/utils/stress';
import type { StressLevel } from '@core/utils/stress';

// ==================== DAILY DATA ====================

/**
 * Save daily tracking data for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param data - Daily tracking data
 * @returns Save result
 */
export const saveDailyData = async (date: ISODate, data: DailyData): Promise<boolean> => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

/**
 * Load all daily tracking data from the database.
 * @returns All daily data keyed by date
 */
export const loadAllDailyData = async (): Promise<Record<ISODate, DailyData>> => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};

// ==================== PASSIVE CARDS ====================

/**
 * Whether the user took the tick away that a passive card starts the day with (#565). What a passive card assumes is never
 * stored; only that it was not so is.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param card - The card
 * @returns True when the assumption does not hold on that day
 */
export const loadIsMissed = async (date: ISODate, card: AssumedCard): Promise<boolean> => isMissed((await loadAllDailyData())[date], card);

/**
 * Notes that a passive card's assumption does not hold on a day, or that it does after all.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param card - The card
 * @param missed - Whether the tick is taken away
 * @returns Save result
 */
export const saveIsMissed = (date: ISODate, card: AssumedCard, missed: boolean): Promise<boolean> =>
    changeDay(date, { [MISSED_FIELDS[card]]: missed || undefined });

// ==================== ONE TICK A DAY ====================

/**
 * What the user said on a day about a card that is one tick a day (#557, #568).
 * @param date - Date in 'YYYY-MM-DD' format
 * @param card - The card
 * @returns Yes or no, or null when nothing was said
 */
export const loadTick = async (date: ISODate, card: TickCardKey): Promise<boolean | null> => readTick((await loadAllDailyData())[date], card);

/**
 * Notes what the user said on a day about such a card.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param card - The card
 * @param isDone - Yes or no, or null to take back what was said
 * @returns Save result
 */
export const saveTick = (date: ISODate, card: TickCardKey, isDone: boolean | null): Promise<boolean> =>
    changeDay(date, { [TICK_FIELDS[card]]: isDone ?? undefined });

// ==================== ILL ====================

/**
 * The days the user marked as ill (#577), on which no training was due.
 * @returns The days
 */
export const loadIllDays = async (): Promise<ReadonlySet<ISODate>> => {
    await changesStored();
    return illDaysOf(await loadAllDailyData());
};

/**
 * Marks a day as ill, or takes that back.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param isIll - Whether the user is ill
 * @returns Save result
 */
export const saveIllDay = (date: ISODate, isIll: boolean): Promise<boolean> => changeDay(date, { ill: isIll || undefined });

/**
 * Keeps what a day with smoking would have given, or takes it away (#568).
 * @param date - Date in 'YYYY-MM-DD' format
 * @param points - The points, or null on a smoke-free day
 * @returns Save result
 */
export const saveMissedPoints = (date: ISODate, points: number | null): Promise<boolean> => changeDay(date, { missedPoints: points ?? undefined });

// ==================== ALCOHOL ====================

/**
 * What some days hold about alcohol (#568).
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The drinks of each of those days, and whether none was noted
 */
export const loadAlcoholDays = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, AlcoholDay>>> => {
    const allDays = await loadAllDailyData();
    return Object.fromEntries(dates.map(date => [date, readAlcoholDay(allDays[date])]));
};

// A day with a drink is none without.
const withDrinks = (drinks: LoggedDrink[]): DailyData => ({ alcoholDrinks: drinks.length > 0 ? drinks : undefined, alcoholNone: undefined });

/**
 * Notes a drink on a day.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param drink - The drink
 * @returns Save result
 */
export const addAlcoholDrink = (date: ISODate, drink: LoggedDrink): Promise<boolean> =>
    changeDay(date, day => withDrinks([...readAlcoholDay(day).drinks, drink]));

/**
 * Takes a drink back.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param id - The drink's id
 * @returns Save result
 */
export const removeAlcoholDrink = (date: ISODate, id: string): Promise<boolean> =>
    changeDay(date, day => withDrinks(readAlcoholDay(day).drinks.filter(kept => kept.id !== id)));

/**
 * Notes that nothing was drunk on a day, or takes that back.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param isNone - Whether to note it
 * @returns Save result
 */
export const saveNoAlcohol = (date: ISODate, isNone: boolean): Promise<boolean> => changeDay(date, { alcoholNone: isNone || undefined });

// ==================== WATER ====================

/**
 * How many glasses of water were drunk on a day (#257), kept in the day's tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns The glasses, 0 when none are noted
 */
export const loadWaterGlasses = async (date: ISODate): Promise<number> => {
    const day = (await loadAllDailyData())[date];
    const glasses = day?.waterGlasses;
    return typeof glasses === 'number' && Number.isFinite(glasses) && glasses > 0 ? Math.floor(glasses) : 0;
};

/**
 * Note how many glasses of water were drunk on a day, keeping the day's other tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param glasses - The glasses drunk that day
 * @returns Save result
 */
export const saveWaterGlasses = (date: ISODate, glasses: number): Promise<boolean> =>
    changeDay(date, { waterGlasses: Math.max(0, Math.floor(glasses)) });

/**
 * Whether the user made a day a sauna day, with more to drink (#368), or took one of the weekly ones away (#399).
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns Their choice, or null while the day follows the weekly sauna days
 */
export const loadSaunaDay = async (date: ISODate): Promise<boolean | null> => {
    const chosen = (await loadAllDailyData())[date]?.saunaDay;
    return typeof chosen === 'boolean' ? chosen : null;
};

/**
 * Mark a day as a sauna day or as none, whatever the weekly sauna days say, or let it follow them again.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param isSaunaDay - Whether it is one, or null to follow the weekly sauna days
 * @returns Save result
 */
export const saveSaunaDay = (date: ISODate, isSaunaDay: boolean | null): Promise<boolean> =>
    changeDay(date, { saunaDay: isSaunaDay ?? undefined });

/**
 * A day's own sauna session (#433).
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns The session, or null while the day has the usual one
 */
export const loadSaunaSession = async (date: ISODate): Promise<SaunaSession | null> =>
    readSaunaSession((await loadAllDailyData())[date]?.saunaSession);

/**
 * Note a day's own sauna session.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param session - The session, or null for the usual one
 * @returns Save result
 */
export const saveSaunaSession = (date: ISODate, session: SaunaSession | null): Promise<boolean> =>
    changeDay(date, { saunaSession: session ?? undefined });

// ==================== ACTIVITY ====================

/**
 * What the user changed about days' activity: another kind of day (#401), or hours of their own (#420).
 * @returns The changes by day; a day without any is left out
 */
export const loadDayActivities = async (): Promise<Partial<Record<ISODate, DayActivity>>> => {
    const changed: Partial<Record<ISODate, DayActivity>> = {};
    for (const [date, day] of Object.entries(await loadAllDailyData())) {
        const activity = { type: readDayType(day.dayType), hours: readActivityHours(day.activityHours) };
        if (activity.type || activity.hours) changed[date] = activity;
    }
    return changed;
};

/**
 * Saves what the user changed about a day's activity.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param activity - The kind and the hours, each null to follow the profile
 * @returns Save result
 */
export const saveDayActivity = (date: ISODate, activity: DayActivity): Promise<boolean> =>
    changeDay(date, { dayType: activity.type ?? undefined, activityHours: activity.hours ?? undefined });

// ==================== STRESS ====================

/**
 * How stressful each of some days was (#317), kept in the days' tracking data.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The level of each day that has one
 */
export const loadStressLevels = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, StressLevel>>> => {
    const allDays = await loadAllDailyData();
    const levels: Partial<Record<ISODate, StressLevel>> = {};
    for (const date of dates) {
        const level = readStressLevel(allDays[date]?.stressLevel);
        if (level !== null) levels[date] = level;
    }
    return levels;
};

/**
 * Notes how stressful some days were, keeping each day's other tracking data;
 * one level for a whole week at once, or for a single day.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @param level - The level
 * @returns Whether every day was saved
 */
export const saveStressLevel = async (dates: readonly ISODate[], level: StressLevel): Promise<boolean> => {
    let saved = true;
    for (const date of dates) {
        saved = (await changeDay(date, { stressLevel: level })) && saved;
    }
    return saved;
};

// ==================== STEPS ====================

/**
 * What was walked and cycled on some days (#542), kept in the days' tracking data.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The steps and minutes of each of those days
 */
export const loadStepsDays = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, StepsDay>>> => {
    // What is being saved counts already.
    await changesStored();
    const allDays = await loadAllDailyData();
    return Object.fromEntries(dates.map(date => [date, readStepsDay(allDays[date])]));
};

/**
 * Notes what was walked and cycled on a day in place of what was noted before, keeping the day's other tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param day - The steps and minutes of the whole day
 * @returns Save result
 */
export const saveStepsDay = (date: ISODate, day: StepsDay): Promise<boolean> => {
    const { steps, cyclingMinutes } = readStepsDay({ ...day });
    return changeDay(date, { steps: steps || undefined, cyclingMinutes: cyclingMinutes || undefined });
};

/**
 * Takes over the days' totals from Apple Health where they say something new (#546, {@link takeHealthSteps}); the cycling
 * and the days' other tracking data stay. Other days are not written, so the sync sees no change there.
 * @param totals - The days with their totals
 * @returns How many days changed
 */
export const saveHealthSteps = async (totals: readonly HealthStepsDay[]): Promise<number> => {
    await changesStored();
    const allDays = await loadAllDailyData();
    let changed = 0;
    for (const { date, steps } of totals) {
        if (!takeHealthSteps(allDays[date], steps)) continue;
        // Decided again on the day as it is when its turn comes.
        if (await changeDay(date, day => takeHealthSteps(day, steps) ?? {})) changed++;
    }
    return changed;
};

// ==================== SLEEP ====================

/**
 * What is known about some nights (#530), each under the day of waking up, kept in the days' tracking data.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The typed night and the one from Apple Health of each of those days
 */
export const loadSleepDays = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, SleepDay>>> => {
    // What is being saved counts already.
    await changesStored();
    const allDays = await loadAllDailyData();
    return Object.fromEntries(dates.map(date => [date, readSleepDay(allDays[date])]));
};

/**
 * Notes a night the user typed, which then counts before the one from Apple Health (ADR 0075).
 * @param date - The day of waking up, as 'YYYY-MM-DD'
 * @param night - The night, or null to take the typed one away again
 * @returns Save result
 */
export const saveTypedSleep = (date: ISODate, night: SleepNight | null): Promise<boolean> =>
    changeDay(date, { sleep: night ?? undefined });

/**
 * Takes over the nights from Apple Health that are new or changed, beside what the user typed. Other days are not
 * written, so the sync sees no change there.
 * @param nights - The nights with their days
 * @returns How many days changed
 */
export const saveHealthSleep = async (nights: readonly HealthSleepNight[]): Promise<number> => {
    await changesStored();
    const allDays = await loadAllDailyData();
    let changed = 0;
    for (const { date, ...night } of nights) {
        const changes = takeHealthSleep(allDays[date], night);
        if (changes && await changeDay(date, { ...changes })) changed++;
    }
    return changed;
};

// ==================== CAFFEINE ====================

// An intake is kept with the local day it was taken on.
const dayOfIntake = (intake: CaffeineIntake): ISODate => toLocalISODate(new Date(intake.at));

/**
 * The caffeine taken on some days (#332), kept in the days' tracking data.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The intakes of all those days, the latest first
 */
export const loadCaffeineIntakes = async (dates: readonly ISODate[]): Promise<CaffeineIntake[]> => {
    const allDays = await loadAllDailyData();
    return dates
        .flatMap(date => readCaffeineIntakes(allDays[date]?.caffeineIntakes))
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
};

/**
 * Notes some caffeine on the day it was taken, keeping the day's other tracking data.
 * @param intake - When and how much
 * @returns Save result
 */
export const addCaffeineIntake = (intake: CaffeineIntake): Promise<boolean> =>
    changeDay(dayOfIntake(intake), day => ({ caffeineIntakes: [...readCaffeineIntakes(day.caffeineIntakes), intake] }));

/**
 * Takes an intake back.
 * @param intake - The intake, as loaded
 * @returns Save result
 */
export const removeCaffeineIntake = async (intake: CaffeineIntake): Promise<boolean> => {
    // Looked up by its id: after a journey its time can fall on another local day than when it was noted.
    await changesStored();
    const allDays = await loadAllDailyData();
    const holds = (date: ISODate): boolean => readCaffeineIntakes(allDays[date]?.caffeineIntakes).some(kept => kept.id === intake.id);
    const date = Object.keys(allDays).find(holds) ?? dayOfIntake(intake);
    return changeDay(date, day => {
        const kept = readCaffeineIntakes(day.caffeineIntakes).filter(other => other.id !== intake.id);
        return { caffeineIntakes: kept.length > 0 ? kept : undefined };
    });
};
