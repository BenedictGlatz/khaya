/**
 * get_day and get_day_log (#560): a day at a glance in one call, and what was logged on Start's
 * cards over some days. Both only read.
 */
import { checkDayAgainstTargets, normalizeProfileSettings, sugarFibreTargets, calculateAge } from '@core/calculations';
import { PLAN_CALORIE_TOLERANCE } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { activeSplitOf, doneUnits, unitsOn } from '@core/training';
import type { Workout } from '@core/training';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { DAY_CARDS, cardsForClaude, loadCardSettings, loggedCards } from './dayCards';
import type { DayCard } from './dayCards';
import { loadDays } from './dayData';
import { getWeekPlan } from './readTools';
import { loadTargets } from './targetTools';
import { MAX_LOG_DAYS } from './dayLimits';
import { ToolInputError, dateArgument, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE } from './toolSchemas';
import { TREE_TOOLS } from './treeTools';
import type { Tool } from './toolSchemas';
import { loadItems, loadPlans, loadWhole } from './trainingRecords';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';

const DEFAULT_LOG_DAYS = 7;

const round = (value: number): number => Math.round(value * 10) / 10;

interface Amount {
    grams: number;
    incomplete?: true;
}

// A meal of get_week_plan, as far as the overview needs it.
interface PlannedMeal {
    dish?: string | null;
    oneOff?: string;
    servingsEaten: number;
    eaten: boolean;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    sugar?: Amount;
    fibre?: Amount;
}

interface PlannedDay {
    meals: Record<string, PlannedMeal[]>;
    total: { calories: number; protein: number };
}

// Sugar or fibre of the eaten meals; a meal without a value is unknown, never 0 (ADR 0079).
const eatenAmount = (eaten: readonly PlannedMeal[], key: 'sugar' | 'fibre'): Partial<Record<string, Amount>> => {
    const known = eaten.flatMap(meal => meal[key] ?? []);
    if (known.length === 0) return {};
    const isIncomplete = known.length < eaten.length || known.some(amount => amount.incomplete);
    return { [key]: { grams: round(known.reduce((sum, amount) => sum + amount.grams, 0)), ...(isIncomplete ? { incomplete: true } : {}) } };
};

const eatenTotal = (meals: readonly PlannedMeal[]): Record<string, unknown> => {
    const eaten = meals.filter(meal => meal.eaten);
    const sum = (key: 'calories' | 'protein' | 'carbs' | 'fat'): number => round(eaten.reduce((total, meal) => total + meal[key], 0));
    return {
        calories: sum('calories'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'),
        ...eatenAmount(eaten, 'sugar'), ...eatenAmount(eaten, 'fibre'),
    };
};

// The day's trainings by the plan in use now, and the workouts beyond it.
const trainingOn = async (context: ToolContext, date: ISODate): Promise<Record<string, unknown>> => {
    const [plans, activeId, workouts] = await Promise.all([
        loadPlans(context), loadWhole(context, DATA_KEYS.activePlan), loadItems<Workout>(context, DATA_KEYS.workouts, 'exercises'),
    ]);
    const plan = activeSplitOf(plans, typeof activeId === 'string' ? activeId : null);
    const units = doneUnits(plan ? unitsOn(plan, date) : [], workouts, date);
    const counted = new Set(units.map(unit => unit.workout?.id));
    const others = workouts.filter(workout => workout.date === date && !counted.has(workout.id));
    return {
        planned: units.map(({ day, workout }) => ({ name: day.name, done: workout !== null })),
        ...(others.length > 0 ? { otherWorkouts: others.map(({ dayName, endedAt }) => ({ name: dayName, done: endedAt !== null })) } : {}),
    };
};

/**
 * get_day: a day's targets, meals, training and the cards the user keeps on Start.
 * @param context - Who is asking
 * @param args - `date`
 * @returns The day for Claude
 */
export const getDay = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const [user, plan, training, dayOn, settings] = await Promise.all([
        loadTargets(context),
        getWeekPlan(context, { start: date, days: 1 }) as Promise<{ days: PlannedDay[] }>,
        trainingOn(context, date),
        loadDays(context, { from: date, to: date }),
        loadCardSettings(context),
    ]);
    const { calories, protein, carbs, fat } = user.targetsOn(date);
    const sugarFibre = sugarFibreTargets(calories, calculateAge(user.profile?.birthday) || null);
    const planned = plan.days[0] ?? { meals: {}, total: { calories: 0, protein: 0 } };
    const meals = Object.entries(planned.meals).flatMap(([slot, entries]) => entries.map(meal => ({ slot, ...meal })));
    const cards = cardsForClaude(dayOn(date), date, settings, user);
    // The sunscreen is on Start only in its months.
    const isOnStart = (card: DayCard): boolean =>
        settings.shown.has(card) && (card !== 'sunscreen' || settings.sunscreenMonths.includes(fromLocalISODate(date).getMonth() + 1));
    return {
        date,
        goalPhase: user.goalPhase,
        weight: user.weight,
        targets: {
            calories, protein, carbs, fat,
            ...(sugarFibre ? { sugarAtMost: sugarFibre.sugar, fibreAtLeast: sugarFibre.fibre } : {}),
            profileComplete: user.profileComplete,
        },
        eaten: eatenTotal(meals),
        planned: {
            ...planned.total,
            ...(meals.length > 0 ? checkDayAgainstTargets(planned.total, { calories, protein }, PLAN_CALORIE_TOLERANCE) : {}),
        },
        // Start then shows the planned meals as eaten (Settings → General, #245).
        ...(normalizeProfileSettings(user.profile?.settings).startCountsPlanned === true ? { startCountsPlannedAsEaten: true } : {}),
        meals: meals.map(meal => ({ slot: meal.slot, name: meal.oneOff ?? meal.dish ?? null, servings: meal.servingsEaten, eaten: meal.eaten, calories: meal.calories, protein: meal.protein })),
        training,
        cards: Object.fromEntries(DAY_CARDS.filter(isOnStart).map(card => [card, cards[card]])),
    };
};

const cardsArgument = (args: ToolArguments): readonly DayCard[] => {
    if (args.cards === undefined || args.cards === null) return DAY_CARDS;
    const wanted: unknown = args.cards;
    if (!Array.isArray(wanted) || wanted.length === 0 || wanted.some(card => !(DAY_CARDS as readonly unknown[]).includes(card))) {
        throw new ToolInputError(`"cards" must be a list of ${DAY_CARDS.join(', ')}.`);
    }
    return DAY_CARDS.filter(card => wanted.includes(card));
};

/**
 * get_day_log: what was logged on some days, card by card.
 * @param context - Who is asking
 * @param args - Optional `from`, `to`, `today` and `cards`
 * @returns The days with an entry, oldest first
 */
export const getDayLog = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const to = optionalDateArgument(args, 'to') ?? optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const from = optionalDateArgument(args, 'from') ?? toLocalISODate(addDays(fromLocalISODate(to), 1 - DEFAULT_LOG_DAYS));
    if (from > to) throw new ToolInputError('"from" must not be after "to".');
    if (toLocalISODate(addDays(fromLocalISODate(from), MAX_LOG_DAYS - 1)) < to) {
        throw new ToolInputError(`At most ${MAX_LOG_DAYS} days in one call; call again for the others.`);
    }
    const wanted = cardsArgument(args);

    const [dayOn, settings, user] = await Promise.all([loadDays(context, { from, to }), loadCardSettings(context), loadTargets(context)]);
    const days: Record<string, unknown>[] = [];
    for (let date = from; date <= to; date = toLocalISODate(addDays(fromLocalISODate(date), 1))) {
        const day = dayOn(date);
        const logged = loggedCards(day, date, settings).filter(card => wanted.includes(card));
        if (logged.length === 0) continue;
        const cards = cardsForClaude(day, date, settings, user);
        days.push({ date, ...Object.fromEntries(logged.map(card => [card, cards[card]])) });
    }
    return { from, to, days };
};

const CARD_FIELDS = '`assumed` marks a goal that only counts as reached because the card is passive, nothing was logged or measured; water in glasses of 250 ml with the day\'s goal; caffeine in mg, each intake with its `id` and its time in UTC '
    + '(say it in the user\'s time zone); sauna in minutes and °C with the glasses it adds to the water goal; stress from 1 (relaxed) to 5 '
    + '(very stressful); steps with cycling in minutes, which counts towards the goal; activity as the kind of day and its 24 hours; '
    + 'sleep under the day of waking up, with local clock times and minutes asleep; contacts (time with friends or family) and sunscreen as `done`; '
    + 'alcohol in grams of pure alcohol with each drink\'s `id`; smoking as `smokeFree`; heart with the pulse asleep or at rest in beats per minute '
    + 'and VO2max, measured and not to be changed here';

/** The tools reading a day, in the order `tools/list` returns them. */
export const DAY_READ_TOOLS: readonly Tool[] = [
    {
        name: 'get_day',
        title: 'A day at a glance',
        description: 'Everything about one day in one call; start here for "how is my day going" or "what is left today". Targets '
            + '(kcal, else g), what was `eaten` and what is `planned` in all with how far that is off the target, the meals, '
            + 'the trainings of the plan in use now and whether they are done, and the cards the user keeps on Start: '
            + `${CARD_FIELDS}. A card that is missing is switched off; null means nothing is known. For changing meals get their entryIds from get_week_plan.`,
        inputSchema: {
            type: 'object',
            properties: { date: { ...DATE, description: 'The day as the user sees it, YYYY-MM-DD.' } },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getDay,
    },
    {
        name: 'get_day_log',
        title: 'Read what was logged',
        description: `What was logged on some days (default: the last ${DEFAULT_LOG_DAYS}), also on cards that are switched off: ${CARD_FIELDS}. `
            + 'Days and cards without an entry are left out: nothing is known about them, which is not 0. An unrated day '
            + 'counts as stress 3 in the app. Goals are the ones of now. Use it for questions over several days.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { ...DATE, description: `The first day, YYYY-MM-DD. Default: ${DEFAULT_LOG_DAYS} days up to "to".` },
                to: { ...DATE, description: `The last day, YYYY-MM-DD; at most ${MAX_LOG_DAYS} days in all. Default: today.` },
                cards: { type: 'array', minItems: 1, uniqueItems: true, items: { type: 'string', enum: DAY_CARDS }, description: 'Only these; all when left out.' },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getDayLog,
    },
    ...TREE_TOOLS,
];
