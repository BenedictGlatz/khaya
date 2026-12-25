/**
 * The MCP tools for the training (#485): Claude reads the plans with the sets
 * each muscle gets in a week, the exercises and the logged workouts, and
 * creates, changes and deletes plans. The log is the user's own and only read.
 * Names, weekly sets and ranges come from the app's own `@core/training`.
 */
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import {
    MAX_REST_DAYS, REST_LIMITS, TIME_LIMITS, activeSplitOf, aimsOf, asMeasured, buildCatalogue, createTrainingId, isTimed, keepRhythmToday, measuredSplit, restOf, suggestedRestOf, timesPerWeek, toMinutes, toSeconds, trainingLevel, weeklySets,
} from '@core/training';
import type { Exercise, MuscleFocuses, PlannedExercise, StoredExercise, TrainingDay, TrainingLevel, TrainingSplit, Workout } from '@core/training';
import { EXERCISE_NAMES } from '@core/training/exerciseNames';
import { WEEKDAY_KEYS, addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { WeekdayKey } from '@core/utils/dates';
import { ToolInputError, numberArgument, objectListArgument, optionalDateArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE, NO_ARGUMENTS } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { loadItems, loadPlans, loadWhole } from './trainingRecords';
import { DATA_KEYS, WHOLE_ENTRY, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** How many days back the log goes when no start is given. */
export const DEFAULT_WORKOUT_DAYS = 28;
const MAX_PLAN_NAME_LENGTH = 60;
const MAX_ID_LENGTH = 100;
const MAX_DAYS = 14;
const MAX_EXERCISES_PER_DAY = 30;
const MINUTES_LIMITS = { min: toMinutes(TIME_LIMITS.minSeconds), max: toMinutes(TIME_LIMITS.maxSeconds) };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const toHundredth = (value: number): number => Math.round(value * 100) / 100;
const toTenth = (value: number): number => Math.round(value * 10) / 10;

const loadExercises = async (context: ToolContext): Promise<Map<string, Exercise>> => {
    const stored = await loadItems<StoredExercise>(context, DATA_KEYS.exercises, 'muscles');
    return new Map(buildCatalogue(stored, id => EXERCISE_NAMES.en[id], 'en').map(exercise => [exercise.id, exercise]));
};

/** What the plans are judged by. */
interface Aims {
    level: TrainingLevel | null;
    focuses: MuscleFocuses;
}

const loadAims = async (context: ToolContext): Promise<Aims> => {
    const [profile, focuses] = await Promise.all([loadWhole(context, DATA_KEYS.profile), loadWhole(context, DATA_KEYS.muscleFocus)]);
    const settings = isObject(profile) && isObject(profile.settings) ? profile.settings : {};
    return { level: trainingLevel(settings.trainingSince, new Date(context.now())), focuses: isObject(focuses) ? focuses as MuscleFocuses : {} };
};

// An exercise's name, with the German one the app shows when it is the library's and unchanged. The
// server does not know the app's language, and Claude should find the exercise by either.
const namesOf = (exercise: Exercise | undefined): { name: string; germanName?: string } => {
    if (!exercise) return { name: '(deleted exercise)' };
    const english = (EXERCISE_NAMES.en as Record<string, string | undefined>)[exercise.id];
    const german = (EXERCISE_NAMES.de as Record<string, string | undefined>)[exercise.id];
    return exercise.name === english && german !== undefined && german !== english ? { name: exercise.name, germanName: german } : { name: exercise.name };
};

// A plan as Claude reads it, with the sets of each body part beside what it needs, as the card in the app shows them.
const describePlan = (stored: TrainingSplit, exercises: ReadonlyMap<string, Exercise>, { level, focuses }: Aims): Record<string, unknown> => {
    const plan = measuredSplit(stored, id => exercises.get(id)?.measure ?? 'sets');
    return {
        planId: plan.id,
        name: plan.name,
        schedule: plan.rhythm ? 'rhythm' : 'weekdays',
        days: plan.days.map(day => ({
            dayId: day.id,
            name: day.name,
            weekdays: (day.weekdays ?? []).map(weekday => WEEKDAY_KEYS[weekday]),
            restDaysAfter: day.restAfter ?? 0,
            timesPerWeek: toHundredth(timesPerWeek(plan, day)),
            exercises: day.exercises.map(entry => {
                const exercise = exercises.get(entry.exerciseId);
                const planned = { exerciseId: entry.exerciseId, ...namesOf(exercise), sets: entry.sets };
                const rest = restOf(entry, exercise?.muscles ?? {});
                const restSeconds = rest > 0 ? { restSeconds: rest } : {};
                if (entry.seconds !== undefined) return { ...planned, minutes: toMinutes(entry.seconds), ...restSeconds };
                return { ...planned, reps: entry.reps, drops: entry.drops, ...restSeconds };
            }),
        })),
        weeklySets: weeklySets(plan, id => exercises.get(id)?.muscles ?? {}).map(({ part, sets, drops }) => {
            const count = { bodyPart: part, sets: toTenth(sets + drops) };
            const aims = aimsOf(part, level, focuses[part]);
            return aims ? { ...count, ...aims, ...(focuses[part] ? { focus: focuses[part] } : {}) } : { ...count, optional: true };
        }),
    };
};

/**
 * get_training_plans: every plan with its days, and its weekly sets per body part.
 * @param context - Who is asking
 * @returns The plans, the oldest first, and which one is trained at the moment
 */
export const getTrainingPlans = async (context: ToolContext): Promise<unknown> => {
    const [plans, exercises, aims, activeId] = await Promise.all([
        loadPlans(context), loadExercises(context), loadAims(context), loadWhole(context, DATA_KEYS.activePlan),
    ]);
    return {
        activePlanId: activeSplitOf(plans, typeof activeId === 'string' ? activeId : null)?.id ?? null,
        trainingLevel: aims.level ?? 'unknown',
        plans: plans.map(plan => describePlan(plan, exercises, aims)),
    };
};

/**
 * list_exercises: the library with the user's changes, and their own exercises.
 * @param context - Who is asking
 * @returns The exercises by name, with the share of a set each muscle gets
 */
export const listExercises = async (context: ToolContext): Promise<unknown> => ({
    exercises: [...(await loadExercises(context)).values()].map(exercise => ({
        exerciseId: exercise.id, ...namesOf(exercise), sport: exercise.sport, measure: exercise.measure, group: exercise.group, muscles: exercise.muscles, ...(exercise.origin === 'own' ? { own: true } : {}),
    })),
});

const wholeNumber = (args: ToolArguments, name: string, limits: { min: number; max: number; fallback?: number }): number => {
    const value = numberArgument(args, name, limits);
    if (!Number.isInteger(value)) throw new ToolInputError(`"${name}" must be a whole number.`);
    return value;
};

const isGiven = (args: ToolArguments, name: string): boolean => args[name] !== undefined && args[name] !== null;

const weekdaysArgument = (day: ToolArguments): number[] => {
    const names = Array.isArray(day.weekdays) ? day.weekdays as unknown[] : [undefined];
    const weekdays = names.map(name => WEEKDAY_KEYS.indexOf(name as WeekdayKey));
    if (weekdays.includes(-1)) throw new ToolInputError(`"weekdays" must be a list of ${WEEKDAY_KEYS.join(', ')}.`);
    return [...new Set(weekdays)].sort((a, b) => a - b);
};

// The exercises of a day. One the day already had keeps its id, and its rest when none is given.
const exercisesArgument = (day: ToolArguments, before: readonly PlannedExercise[], known: ReadonlyMap<string, Exercise>): PlannedExercise[] => {
    const left = [...before];
    return objectListArgument(day, 'exercises', MAX_EXERCISES_PER_DAY).map(item => {
        const exerciseId = textArgument(item, 'exerciseId', MAX_ID_LENGTH);
        const place = left.findIndex(entry => entry.exerciseId === exerciseId);
        const same = place >= 0 ? left.splice(place, 1)[0] : undefined;
        if (!known.has(exerciseId) && !same) throw new ToolInputError(`No exercise has the id "${exerciseId}". list_exercises shows them.`);
        const measure = known.get(exerciseId)?.measure ?? 'sets';
        const isByTime = measure !== 'sets';
        const minutes = isByTime && isGiven(item, 'minutes') ? numberArgument(item, 'minutes', MINUTES_LIMITS) : null;
        const seconds = minutes === null ? same?.seconds : toSeconds(minutes);
        const entry = asMeasured({
            id: same?.id ?? createTrainingId(),
            exerciseId,
            sets: wholeNumber(item, 'sets', { min: 0, max: PLANNED_EXERCISE_LIMITS.sets }),
            reps: isByTime ? 0 : wholeNumber(item, 'reps', { min: 0, max: PLANNED_EXERCISE_LIMITS.reps }),
            drops: isByTime ? 0 : wholeNumber(item, 'drops', { min: 0, max: PLANNED_EXERCISE_LIMITS.drops, fallback: 0 }),
            ...(seconds === undefined ? {} : { seconds }),
        }, measure);
        const restSeconds = isGiven(item, 'restSeconds') ? wholeNumber(item, 'restSeconds', REST_LIMITS) : same?.restSeconds;
        // The suggested rest is not stored, as in the app, so that it follows the suggestion.
        const suggested = suggestedRestOf(entry, known.get(exerciseId)?.muscles ?? {});
        return restSeconds === undefined || restSeconds === suggested ? entry : { ...entry, restSeconds };
    });
};

// The days of a plan. A weekday named for one day is taken from a day that only kept it.
const daysArgument = (args: ToolArguments, before: readonly TrainingDay[], known: ReadonlyMap<string, Exercise>): TrainingDay[] => {
    const items = objectListArgument(args, 'days', MAX_DAYS);
    const named = items.flatMap(item => (isGiven(item, 'weekdays') ? weekdaysArgument(item) : []));
    if (new Set(named).size < named.length) throw new ToolInputError('A weekday can belong to only one day of a plan.');

    const used = new Set<string>();
    return items.map(item => {
        const dayId = isGiven(item, 'dayId') ? textArgument(item, 'dayId', MAX_ID_LENGTH) : null;
        const same = before.find(day => day.id === dayId);
        if (dayId !== null && !same) throw new ToolInputError(`The plan has no day with the id "${dayId}". Leave "dayId" out for a new day.`);
        if (dayId !== null && used.has(dayId)) throw new ToolInputError(`The day "${dayId}" is given twice.`);
        if (dayId !== null) used.add(dayId);
        return {
            id: same?.id ?? createTrainingId(),
            name: textArgument(item, 'name', MAX_PLAN_NAME_LENGTH),
            exercises: exercisesArgument(item, same?.exercises ?? [], known),
            weekdays: isGiven(item, 'weekdays') ? weekdaysArgument(item) : (same?.weekdays ?? []).filter(weekday => !named.includes(weekday)),
            restAfter: isGiven(item, 'restDaysAfter') ? wholeNumber(item, 'restDaysAfter', { min: 0, max: MAX_REST_DAYS }) : same?.restAfter,
        };
    });
};

const rhythmArgument = (args: ToolArguments, before: TrainingSplit | null): boolean => {
    if (!isGiven(args, 'schedule')) return before?.rhythm === true;
    if (args.schedule !== 'rhythm' && args.schedule !== 'weekdays') throw new ToolInputError('"schedule" must be weekdays or rhythm.');
    return args.schedule === 'rhythm';
};

const planOf = (plans: readonly TrainingSplit[], args: ToolArguments): TrainingSplit => {
    const planId = textArgument(args, 'planId', MAX_ID_LENGTH);
    const plan = plans.find(candidate => candidate.id === planId);
    if (!plan) throw new ToolInputError(`No training plan has the id "${planId}". get_training_plans shows them.`);
    return plan;
};

/**
 * save_training_plan: creates a plan, or replaces the name and days of one.
 * @param context - Who is asking
 * @param args - `planId` to change one, `name`, `days`, `schedule`, and `activate` to train it from now on
 * @returns The saved plan with its weekly sets
 */
export const saveTrainingPlan = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const [plans, exercises, aims] = await Promise.all([loadPlans(context), loadExercises(context), loadAims(context)]);
    const before = isGiven(args, 'planId') ? planOf(plans, args) : null;
    const changed: TrainingSplit = {
        ...(before?.rhythmFrom ? { rhythmFrom: before.rhythmFrom } : {}),
        id: before?.id ?? createTrainingId(),
        name: textArgument(args, 'name', MAX_PLAN_NAME_LENGTH),
        createdAt: before?.createdAt ?? new Date(context.now()).toISOString(),
        days: daysArgument(args, before?.days ?? [], exercises),
        rhythm: rhythmArgument(args, before),
    };
    // Today stays the training or rest day it is, as in the app.
    const plan = keepRhythmToday(before, changed, toLocalISODate(new Date(context.now())));
    await writeParts(context, DATA_KEYS.trainingPlans, new Map([[plan.id, plan]]));
    if (args.activate === true) await writeParts(context, DATA_KEYS.activePlan, new Map([[WHOLE_ENTRY, plan.id]]));
    return { saved: describePlan(plan, exercises, aims) };
};

/**
 * delete_training_plan: deletes a plan; the logged workouts stay.
 * @param context - Who is asking
 * @param args - `planId`
 * @returns The deleted plan's name
 */
export const deleteTrainingPlan = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const plan = planOf(await loadPlans(context), args);
    await writeParts(context, DATA_KEYS.trainingPlans, new Map([[plan.id, null]]));
    return { deleted: plan.name };
};

/**
 * get_workouts: the logged workouts of a range of days, with the sets done.
 * @param context - Who is asking
 * @param args - Optional `from`, `to`, `today`, and `exerciseId` for one exercise only
 * @returns The workouts, the oldest first
 */
export const getWorkouts = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const to = optionalDateArgument(args, 'to') ?? optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const from = optionalDateArgument(args, 'from') ?? toLocalISODate(addDays(fromLocalISODate(to), -(DEFAULT_WORKOUT_DAYS - 1)));
    if (from > to) throw new ToolInputError('"from" must not be after "to".');
    const exerciseId = isGiven(args, 'exerciseId') ? textArgument(args, 'exerciseId', MAX_ID_LENGTH) : null;

    const all = await loadItems<Workout>(context, DATA_KEYS.workouts, 'exercises');
    const workouts = all
        .filter(workout => workout.date >= from && workout.date <= to)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
        .map(workout => ({
            date: workout.date,
            day: workout.dayName,
            ...(workout.endedAt === null ? { underWay: true } : {}),
            exercises: workout.exercises
                .filter(exercise => exerciseId === null || exercise.exerciseId === exerciseId)
                .map(exercise => ({
                    exerciseId: exercise.exerciseId,
                    name: exercise.name,
                    // Only what was confirmed was lifted.
                    sets: exercise.sets.filter(set => set.at !== null).map(({ kg, reps, drop, seconds, km, bpm }) => (isTimed({ seconds })
                        ? { minutes: toMinutes(seconds ?? 0), ...(km === undefined ? {} : { km }), ...(bpm === undefined ? {} : { averageHeartRate: bpm }) }
                        : { kg, reps, ...(drop ? { drop } : {}) })),
                }))
                .filter(exercise => exercise.sets.length > 0),
        }))
        .filter(workout => workout.exercises.length > 0);
    return { from, to, workouts };
};

const PLAN_ID = { type: 'string', maxLength: MAX_ID_LENGTH, description: 'A plan\'s id from get_training_plans.' };
const NAME = { type: 'string', minLength: 1, maxLength: MAX_PLAN_NAME_LENGTH };

const PLANNED_EXERCISE = {
    type: 'object',
    properties: {
        exerciseId: { type: 'string', maxLength: MAX_ID_LENGTH, description: 'An exercise\'s id from list_exercises.' },
        sets: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.sets, description: 'The rounds of an exercise measured in rounds; 1 for one in minutes; 0 for a warm-up.' },
        reps: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.reps, description: 'Needed for an exercise measured in sets.' },
        minutes: {
            type: 'number', minimum: MINUTES_LIMITS.min, maximum: MINUTES_LIMITS.max,
            description: 'For an exercise measured in minutes or rounds: the length of the session or of each round. Left out, it stays as it was or is the usual one.',
        },
        drops: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.drops, description: 'Drop sets on top of the sets; 0 when left out.' },
        restSeconds: {
            type: 'integer', minimum: REST_LIMITS.min, maximum: REST_LIMITS.max,
            description: 'Rest after each set. Left out, it stays as it was, or is the one studies suggest.',
        },
    },
    required: ['exerciseId', 'sets'],
    additionalProperties: false,
};

const PLAN_DAY = {
    type: 'object',
    properties: {
        dayId: { type: 'string', maxLength: MAX_ID_LENGTH, description: 'The id of a day to keep or change; left out for a new day.' },
        name: NAME,
        weekdays: {
            type: 'array', maxItems: WEEKDAY_KEYS.length, items: { type: 'string', enum: [...WEEKDAY_KEYS] },
            description: 'When it is trained; each weekday belongs to one day at most. Left out, a kept day keeps its weekdays.',
        },
        restDaysAfter: { type: 'integer', minimum: 0, maximum: MAX_REST_DAYS, description: 'Rest days that follow it in a rhythm. Left out, it stays as it was.' },
        exercises: { type: 'array', maxItems: MAX_EXERCISES_PER_DAY, items: PLANNED_EXERCISE, description: 'All exercises of the day, in order.' },
    },
    required: ['name', 'exercises'],
    additionalProperties: false,
};

/** The training tools, in the order `tools/list` returns them. */
export const TRAINING_TOOLS: readonly Tool[] = [
    {
        name: 'get_training_plans',
        title: 'Get training plans',
        description: 'The user\'s training plans: their days with weekdays, exercises, sets, reps, drop sets and rest, or minutes for cardio and other sports, and the sets each body part gets '
            + 'in a week (helping muscles count in part). Beside them the minimum that keeps the muscle and the range that builds it best at the user\'s '
            + 'training level; `focus` marks a weak or strong point, `optional` parts need no sets of their own.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: getTrainingPlans,
    },
    {
        name: 'list_exercises',
        title: 'List exercises',
        description: 'Every exercise a plan can use, with its sport (strength, cardio, boxing or one the user named), its measure (sets, minutes or rounds) and '
            + 'the share of a set (0 to 1) each muscle gets. The user adds own exercises in the app. A day may mix sports.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: listExercises,
    },
    {
        name: 'save_training_plan',
        title: 'Create or change a training plan',
        description: 'Creates a training plan, or with `planId` replaces the name and days of one: days and exercises left out are removed, so read the '
            + 'plan with get_training_plans first and give every day to keep with its dayId. Answers with the weekly sets; check them against '
            + 'minimum and best range. `activate` makes it the plan the user trains now; set it only when they want that.',
        inputSchema: {
            type: 'object',
            properties: {
                planId: { ...PLAN_ID, description: 'The plan to change; left out for a new one.' },
                name: NAME,
                days: { type: 'array', maxItems: MAX_DAYS, items: PLAN_DAY },
                schedule: {
                    type: 'string', enum: ['weekdays', 'rhythm'],
                    description: 'rhythm: the days follow one another in this order with their restDaysAfter, whatever the weekday (push, pull, legs, rest); '
                        + 'it goes by the calendar, logged or not, and a new one starts today. '
                        + 'Left out, it stays as it was; weekdays for a new plan.',
                },
                activate: { type: 'boolean' },
            },
            required: ['name', 'days'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true },
        run: saveTrainingPlan,
    },
    {
        name: 'delete_training_plan',
        title: 'Delete a training plan',
        description: 'Deletes a training plan on every device. The logged workouts stay.',
        inputSchema: { type: 'object', properties: { planId: PLAN_ID }, required: ['planId'], additionalProperties: false },
        annotations: { readOnlyHint: false, destructiveHint: true },
        run: deleteTrainingPlan,
    },
    {
        name: 'get_workouts',
        title: 'Get logged workouts',
        description: `The workouts the user logged, with the weight and reps of every set done; the last ${DEFAULT_WORKOUT_DAYS} days unless given a range. `
            + 'kg is null with bodyweight only; cardio and other sports by time have minutes instead. The log is read-only.',
        inputSchema: {
            type: 'object',
            properties: {
                from: DATE,
                to: DATE,
                today: { ...DATE, description: 'The user\'s date today, YYYY-MM-DD.' },
                exerciseId: { type: 'string', maxLength: MAX_ID_LENGTH, description: 'Only this exercise, e.g. to see its progress.' },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        run: getWorkouts,
    },
];
