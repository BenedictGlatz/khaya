/**
 * Logging on Start's cards (#560): one narrow tool per card, and one that takes a single entry back.
 * Each changes only its own fields of the day, on the day as it is at that moment (ADR 0081), and none
 * replaces what Apple Health measured.
 */
import { ACTIVITY_NAMES, CAFFEINE_DRINKS, DAY_TYPES, readActivityHours, readCaffeineIntakes, readDayType, withDayHours, withDayType } from '@core/calculations';
import type { DayActivity } from '@core/calculations';
import { MAX_CAFFEINE_INTAKE_MG, MAX_CYCLING_MINUTES, MAX_STEPS, SAUNA_MINUTES, SAUNA_TEMPERATURE } from '@core/constants';
import type { DailyData, ISODate } from '@core/storage/types';
import { readAlcoholDay } from '@core/utils/alcohol';
import { readSaunaSession, sameSauna, saunaExtraGlasses } from '@core/utils/sauna';
import { readNight, readSleepDay, sleepMinutes } from '@core/utils/sleep';
import { readStepsDay } from '@core/utils/steps';
import { STRESS_LEVELS, readStressLevel } from '@core/utils/stress';
import { TICK_FIELDS, readTick } from '@core/utils/tickCards';
import { weekdayOf } from '@core/utils/weekdays';
import { activityChangeOf, activityForClaude, glassesOf, loadCardSettings, saunaOf } from './dayCards';
import { changeDay } from './dayData';
import { DELETABLE_ENTRIES, MAX_ENTRY_ID_LENGTH, MAX_GLASSES } from './dayLimits';
import { loadTargets } from './targetTools';
import { ToolInputError, dateArgument, numberArgument, pastDateArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import type { ToolContext } from './userRecords';

const MS_PER_MINUTE = 60 * 1000;
// A clock that runs a little ahead of the server's.
const CLOCK_SLACK_MS = 5 * MS_PER_MINUTE;

const isGiven = (args: ToolArguments, name: string): boolean => args[name] !== undefined && args[name] !== null;

const wholeNumber = (args: ToolArguments, name: string, limits: { min: number; max: number }): number => {
    const value = numberArgument(args, name, limits);
    if (!Number.isInteger(value)) throw new ToolInputError(`"${name}" must be a whole number.`);
    return value;
};

/**
 * log_water: glasses drunk on a day, added to those noted or as the day's total.
 * @param context - Who is asking
 * @param args - `date`, and either `add` or `total`
 * @returns The day's glasses
 */
export const logWater = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    if (isGiven(args, 'add') === isGiven(args, 'total')) throw new ToolInputError('Give either "add" or "total".');
    const added = isGiven(args, 'add') ? wholeNumber(args, 'add', { min: 1, max: MAX_GLASSES }) : null;
    const total = added === null ? wholeNumber(args, 'total', { min: 0, max: MAX_GLASSES }) : 0;
    const { countsWater } = await loadCardSettings(context);
    if (!countsWater) {
        throw new ToolInputError('The water card is passive, so no glasses are counted. The user can make it active in Settings → Start page.');
    }
    const day = await changeDay(context, date, before => {
        const waterGlasses = added === null ? total : glassesOf(before) + added;
        if (waterGlasses > MAX_GLASSES) throw new ToolInputError(`That would be more than ${MAX_GLASSES} glasses on ${date}.`);
        return { waterGlasses };
    });
    return { date, glasses: glassesOf(day) };
};

// "2026-12-31T14:05+01:00": the local time first, then its offset.
const LOCAL_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?[+-](0\d|1[0-4]):[0-5]\d$/;

/**
 * log_caffeine: a drink or an amount of caffeine at a moment.
 * @param context - Who is asking
 * @param args - `at` with the user's UTC offset, and a `drink`, `mg`, or both
 * @returns The new entry
 */
export const logCaffeine = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const text = textArgument(args, 'at', 'YYYY-MM-DDTHH:MM:SS+HH:MM'.length);
    const moment = new Date(text);
    if (!LOCAL_TIME.test(text) || Number.isNaN(moment.getTime())) {
        throw new ToolInputError('"at" must be the user\'s local time with its UTC offset, such as 2026-12-31T14:05+01:00; +00:00 instead of Z.');
    }
    if (moment.getTime() > context.now() + CLOCK_SLACK_MS) throw new ToolInputError('"at" is still to come: only what was taken can be logged.');
    // The day is the user's own, which the offset tells; the server's would be another one near midnight.
    const date = dateArgument({ at: text.slice(0, 'YYYY-MM-DD'.length) }, 'at');

    const drink = isGiven(args, 'drink') ? CAFFEINE_DRINKS.find(offered => offered.key === args.drink) : undefined;
    if (isGiven(args, 'drink') && !drink) throw new ToolInputError(`"drink" must be ${CAFFEINE_DRINKS.map(offered => offered.key).join(', ')}.`);
    if (!drink && !isGiven(args, 'mg')) throw new ToolInputError('Give a "drink", or the "mg" of caffeine.');
    const mg = isGiven(args, 'mg') ? wholeNumber(args, 'mg', { min: 1, max: MAX_CAFFEINE_INTAKE_MG }) : drink?.mg ?? 0;

    const intake = { id: crypto.randomUUID(), at: moment.toISOString(), mg, ...(drink ? { drink: drink.key } : {}) };
    const day = await changeDay(context, date, before => ({ caffeineIntakes: [...readCaffeineIntakes(before.caffeineIntakes), intake] }));
    const totalMg = readCaffeineIntakes(day.caffeineIntakes).reduce((sum, other) => sum + other.mg, 0);
    return { date, logged: { id: intake.id, atUtc: intake.at, mg, ...(drink ? { drink: drink.key } : {}) }, totalMg };
};

/**
 * log_sauna: a sauna session on a day.
 * @param context - Who is asking
 * @param args - `date`, and optional `minutes` and `temperature`
 * @returns The session and the glasses it adds to the water goal
 */
export const logSauna = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const minutes = isGiven(args, 'minutes') ? wholeNumber(args, 'minutes', SAUNA_MINUTES) : null;
    const temperature = isGiven(args, 'temperature') ? wholeNumber(args, 'temperature', SAUNA_TEMPERATURE) : null;
    const settings = await loadCardSettings(context);
    const isWeekly = settings.saunaWeekdays.includes(weekdayOf(date));
    const day = await changeDay(context, date, before => {
        const known = readSaunaSession(before.saunaSession) ?? settings.usualSauna;
        const session = { minutes: minutes ?? known.minutes, temperature: temperature ?? known.temperature };
        // As in the app, only what differs from the weekly sauna days and the usual session is kept.
        return { saunaDay: isWeekly ? undefined : true, saunaSession: sameSauna(session, settings.usualSauna) ? undefined : session };
    });
    const session = saunaOf(day, date, settings);
    return { date, sauna: session && { ...session, extraGlasses: saunaExtraGlasses(session) } };
};

/**
 * log_stress: how stressful a day was.
 * @param context - Who is asking
 * @param args - `date` and `level`
 * @returns The day's level, and the one it replaced
 */
export const logStress = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const stressLevel = readStressLevel(args.level);
    if (stressLevel === null) throw new ToolInputError(`"level" must be ${STRESS_LEVELS.join(', ')}.`);
    let replaced: number | null = null;
    await changeDay(context, date, before => {
        replaced = readStressLevel(before.stressLevel);
        return { stressLevel };
    });
    return { date, stress: stressLevel, replaced };
};

/**
 * log_steps: the steps and the cycling of a whole day. Steps Apple Health counted stay.
 * @param context - Who is asking
 * @param args - `date`, and `steps`, `cyclingMinutes` or both
 * @returns The day's steps and cycling
 */
export const logSteps = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const steps = isGiven(args, 'steps') ? wholeNumber(args, 'steps', { min: 0, max: MAX_STEPS }) : null;
    const cyclingMinutes = isGiven(args, 'cyclingMinutes') ? wholeNumber(args, 'cyclingMinutes', { min: 0, max: MAX_CYCLING_MINUTES }) : null;
    if (steps === null && cyclingMinutes === null) throw new ToolInputError('Give "steps", "cyclingMinutes", or both.');
    const day = await changeDay(context, date, before => {
        if (steps !== null && typeof before.healthSteps === 'number') {
            throw new ToolInputError(`Apple Health counted ${before.healthSteps} steps on ${date}, and measured values are not overwritten here. `
                + 'Nothing was changed; the user can correct the number in the app. "cyclingMinutes" alone can be logged.');
        }
        // A day without any keeps no field, as in the app.
        return {
            ...(steps === null ? {} : { steps: steps || undefined }),
            ...(cyclingMinutes === null ? {} : { cyclingMinutes: cyclingMinutes || undefined }),
        };
    });
    return { date, ...readStepsDay(day) };
};

/**
 * log_sleep: when the user fell asleep and woke up. A night from Apple Health stays.
 * @param context - Who is asking
 * @param args - `date` (of waking up), `asleep` and `awake`
 * @returns The night, and the typed one it replaced
 */
export const logSleep = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const sleep = readNight({ asleep: args.asleep, awake: args.awake });
    if (!sleep) throw new ToolInputError('"asleep" and "awake" must be two different clock times written HH:MM, such as 23:10 and 06:50.');
    let replaced: unknown = null;
    await changeDay(context, date, before => {
        const { typed, health } = readSleepDay(before);
        if (health) {
            throw new ToolInputError(`Apple Health has the night to ${date}, from ${health.asleep} to ${health.awake}, and measured values are not overwritten here. `
                + 'Nothing was changed; the user can type other times in the app.');
        }
        replaced = typed;
        return { sleep };
    });
    return { date, ...sleep, minutes: sleepMinutes(sleep), replaced };
};

const toFields = ({ type, hours }: DayActivity): DailyData => ({ dayType: type ?? undefined, activityHours: hours ?? undefined });

/**
 * log_activity: another kind of day, or hours of its own.
 * @param context - Who is asking
 * @param args - `date`, and `kind`, `hours` or both
 * @returns The day's activity and calorie target
 */
export const logActivity = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    // A day ahead can be planned: its target follows.
    const date = dateArgument(args, 'date');
    const kind = readDayType(args.kind);
    if (isGiven(args, 'kind') && !kind) throw new ToolInputError(`"kind" must be ${DAY_TYPES.join(', ')}.`);
    const hours = readActivityHours(args.hours);
    if (isGiven(args, 'hours') && !hours) throw new ToolInputError(`"hours" must give ${ACTIVITY_NAMES.join(', ')}, together 24.`);
    if (!kind && !hours) throw new ToolInputError('Give a "kind" of day, its "hours", or both.');
    const user = await loadTargets(context);
    const { profile, rhythm } = user;
    if (!profile?.activities) throw new ToolInputError('The profile has no activity hours yet. The user sets it up in the app first.');
    const planned = { date, planned: rhythm?.typeOn(date) };
    const day = await changeDay(context, date, before => {
        const typed = kind ? withDayType(profile, planned, activityChangeOf(before), kind) : activityChangeOf(before);
        return toFields(hours ? withDayHours(profile, planned, typed, hours) : typed);
    });
    // Worked out again, now with the change.
    const { targetsOn } = await loadTargets(context);
    return { date, activity: activityForClaude(day, date, user), targetCalories: targetsOn(date).calories };
};

const nothingLogged = (what: string, date: ISODate): ToolInputError =>
    new ToolInputError(`No ${what} was logged on ${date}, so nothing was deleted. get_day_log shows what is there.`);

// How each entry leaves its day: the fields to remove, or an error when there is none.
const deletionOf = (entry: typeof DELETABLE_ENTRIES[number], day: DailyData, date: ISODate, id: string | null, isSaunaWeekday: boolean): DailyData => {
    switch (entry) {
        case 'caffeine': {
            const intakes = readCaffeineIntakes(day.caffeineIntakes);
            const kept = intakes.filter(intake => intake.id !== id);
            if (kept.length === intakes.length) throw nothingLogged(`caffeine with the id "${id}"`, date);
            return { caffeineIntakes: kept.length > 0 ? kept : undefined };
        }
        case 'sauna':
            if (!(typeof day.saunaDay === 'boolean' ? day.saunaDay : isSaunaWeekday)) throw nothingLogged('sauna', date);
            return { saunaDay: isSaunaWeekday ? false : undefined, saunaSession: undefined };
        case 'stress':
            if (readStressLevel(day.stressLevel) === null) throw nothingLogged('stress', date);
            return { stressLevel: undefined };
        case 'sleep':
            // Only what was typed; a night from Apple Health stays and counts again.
            if (!readSleepDay(day).typed) throw nothingLogged('typed night', date);
            return { sleep: undefined };
        case 'activity': {
            const { type, hours } = activityChangeOf(day);
            if (!type && !hours) throw nothingLogged('activity', date);
            return { dayType: undefined, activityHours: undefined };
        }
        case 'alcohol': {
            const { drinks, isNoneNoted } = readAlcoholDay(day);
            // Without an id it is the note that there was none.
            if (id === null) {
                if (!isNoneNoted) throw nothingLogged('day without alcohol', date);
                return { alcoholNone: undefined };
            }
            const kept = drinks.filter(drink => drink.id !== id);
            if (kept.length === drinks.length) throw nothingLogged(`drink with the id "${id}"`, date);
            return { alcoholDrinks: kept.length > 0 ? kept : undefined };
        }
        case 'contacts':
        case 'sunscreen':
        case 'smoking':
            if (readTick(day, entry) === null) throw nothingLogged(entry, date);
            return { [TICK_FIELDS[entry]]: undefined };
    }
};

/**
 * delete_day_entry: takes one entry of a day back.
 * @param context - Who is asking
 * @param args - `date`, `entry`, and for caffeine or a drink its `id`
 * @returns What was deleted
 */
export const deleteDayEntry = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const entry = DELETABLE_ENTRIES.find(name => name === args.entry);
    if (!entry) throw new ToolInputError(`"entry" must be ${DELETABLE_ENTRIES.join(', ')}. For water and steps log the right number instead.`);
    if (entry !== 'caffeine' && entry !== 'alcohol' && isGiven(args, 'id')) throw new ToolInputError('"id" goes with caffeine and alcohol only.');
    const id = entry === 'caffeine' || (entry === 'alcohol' && isGiven(args, 'id')) ? textArgument(args, 'id', MAX_ENTRY_ID_LENGTH) : null;
    const { saunaWeekdays } = await loadCardSettings(context);
    await changeDay(context, date, day => deletionOf(entry, day, date, id, saunaWeekdays.includes(weekdayOf(date))));
    return { date, deleted: entry, ...(id === null ? {} : { id }) };
};
