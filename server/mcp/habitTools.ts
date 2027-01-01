/**
 * Logging contacts, sunscreen, smoking and alcohol (#560). The heart's values are measured, so Claude only reads them.
 */
import type { DailyData, ISODate } from '@core/storage/types';
import { ALCOHOL_GRAMS, alcoholGrams, readAlcoholDay } from '@core/utils/alcohol';
import type { AlcoholDrink, LoggedDrink } from '@core/utils/alcohol';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { TICK_FIELDS, readTick } from '@core/utils/tickCards';
import type { TickCardKey } from '@core/utils/tickCards';
import { changeDay, loadDays } from './dayData';
import { MAX_DRINKS_AT_ONCE } from './dayLimits';
import { ToolInputError, numberArgument, pastDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE } from './toolSchemas';
import type { Tool } from './toolSchemas';
import type { ToolContext } from './userRecords';

const HABITS = ['contacts', 'sunscreen'] as const;
const DRINKS = Object.keys(ALCOHOL_GRAMS) as AlcoholDrink[];
const DAYS_OF_THE_WEEK_BEFORE = 6;

const yesOrNo = (args: ToolArguments, name: string): boolean => {
    const value = args[name];
    if (typeof value !== 'boolean') throw new ToolInputError(`"${name}" must be true or false.`);
    return value;
};

const noteTick = async (context: ToolContext, date: ISODate, card: TickCardKey, value: boolean): Promise<boolean | null> => {
    let replaced: boolean | null = null;
    await changeDay(context, date, before => {
        replaced = readTick(before, card);
        return { [TICK_FIELDS[card]]: value };
    });
    return replaced;
};

/**
 * log_habit: time with friends or family, or sunscreen, done on a day or not.
 * @param context - Who is asking
 * @param args - `date`, `habit` and `done`
 * @returns What is noted now, and what it replaced
 */
export const logHabit = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const habit = HABITS.find(name => name === args.habit);
    if (!habit) throw new ToolInputError(`"habit" must be ${HABITS.join(' or ')}.`);
    const done = yesOrNo(args, 'done');
    return { date, habit, done, replaced: await noteTick(context, date, habit, done) };
};

/**
 * log_smoking: whether the user smoked on a day.
 * @param context - Who is asking
 * @param args - `date` and `smoked`
 * @returns What is noted now, and what it replaced
 */
export const logSmoking = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const smoked = yesOrNo(args, 'smoked');
    const wasSmokeFree = await noteTick(context, date, 'smoking', !smoked);
    return { date, smoked, replaced: wasSmokeFree === null ? null : !wasSmokeFree };
};

// As the app keeps them: a drink takes the note "nothing" away.
const withDrinks = (drinks: LoggedDrink[]): DailyData => ({ alcoholDrinks: drinks.length > 0 ? drinks : undefined, alcoholNone: undefined });

/**
 * log_alcohol: drinks of a day, or that there were none.
 * @param context - Who is asking
 * @param args - `date`, and either `drink` with an optional `count`, or `none`
 * @returns The day's drinks and the grams of the seven days up to it
 */
export const logAlcohol = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = pastDateArgument(args, context.now());
    const isNone = args.none === true;
    const drink = DRINKS.find(name => name === args.drink);
    if (isNone === (args.drink !== undefined && args.drink !== null)) throw new ToolInputError('Give either a "drink", or "none": true.');
    if (!isNone && !drink) throw new ToolInputError(`"drink" must be ${DRINKS.join(', ')}.`);
    const count = args.count === undefined || args.count === null ? 1 : numberArgument(args, 'count', { min: 1, max: MAX_DRINKS_AT_ONCE });
    if (!Number.isInteger(count)) throw new ToolInputError('"count" must be a whole number.');
    const added = drink ? Array.from({ length: count }, (): LoggedDrink => ({ id: crypto.randomUUID(), drink })) : [];
    const day = await changeDay(context, date, before => {
        const { drinks } = readAlcoholDay(before);
        if (!isNone) return withDrinks([...drinks, ...added]);
        if (drinks.length > 0) throw new ToolInputError(`${drinks.length} drinks are noted on ${date}. Take them back with delete_day_entry first, if the user says they are wrong.`);
        return { alcoholNone: true };
    });
    const first = toLocalISODate(addDays(fromLocalISODate(date), -DAYS_OF_THE_WEEK_BEFORE));
    const dayOn = await loadDays(context, { from: first, to: date });
    const week = Array.from({ length: DAYS_OF_THE_WEEK_BEFORE + 1 }, (_unused, index) => readAlcoholDay(dayOn(toLocalISODate(addDays(fromLocalISODate(first), index)))));
    return {
        date,
        drinks: readAlcoholDay(day).drinks.map(logged => ({ ...logged, grams: ALCOHOL_GRAMS[logged.drink] })),
        gramsThisDay: alcoholGrams([readAlcoholDay(day)]),
        gramsInSevenDays: alcoholGrams(week),
    };
};

const DAY = { ...DATE, description: 'The day as the user sees it, YYYY-MM-DD.' };
const LOGS = { readOnlyHint: false, destructiveHint: false, idempotentHint: true };

/** The tools logging habits, in the order `tools/list` returns them. */
export const HABIT_TOOLS: readonly Tool[] = [
    {
        name: 'log_habit',
        title: 'Log contacts or sunscreen',
        description: 'Notes whether the user spent time with friends or family (`contacts`) or used sunscreen (`sunscreen`) on a day, in place '
            + 'of an earlier answer. To go back to nothing noted, use delete_day_entry.',
        inputSchema: {
            type: 'object',
            properties: { date: DAY, habit: { type: 'string', enum: HABITS }, done: { type: 'boolean' } },
            required: ['date', 'habit', 'done'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logHabit,
    },
    {
        name: 'log_smoking',
        title: 'Log smoking',
        description: 'Notes whether the user smoked anything on a day: cigarettes, cigars, shisha, joints or a vape. There is no count. '
            + 'A day with smoking gives the tree no points; say so only if asked, and without blame.',
        inputSchema: {
            type: 'object',
            properties: { date: DAY, smoked: { type: 'boolean' } },
            required: ['date', 'smoked'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logSmoking,
    },
    {
        name: 'log_alcohol',
        title: 'Log alcohol',
        description: 'Adds alcoholic drinks to a day, or notes with `none` that there were none. Pure alcohol in each: '
            + `${DRINKS.map(name => `${name} ${ALCOHOL_GRAMS[name]} g`).join(', ')} (beer 0.33 or 0.5 l, wine 0.125 l, spirits 4 cl). `
            + 'The answer has the day\'s drinks with their ids and the grams of seven days.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DAY,
                drink: { type: 'string', enum: DRINKS },
                count: { type: 'integer', minimum: 1, maximum: MAX_DRINKS_AT_ONCE, description: 'How many of them; 1 when left out.' },
                none: { type: 'boolean', description: 'true: nothing was drunk. Not together with "drink".' },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { ...LOGS, idempotentHint: false },
        run: logAlcohol,
    },
];
