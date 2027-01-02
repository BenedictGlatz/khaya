/**
 * The MCP tools for the training (#485): Claude reads the plans with the sets
 * each muscle gets in a week, the exercises and the logged workouts, and
 * creates, changes and deletes plans. The log is the user's own and only read.
 * Names, weekly sets and ranges come from the app's own `@core/training`.
 */
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import {
    HOLD_REST_LIMITS, MAX_REST_DAYS, MAX_UNITS_PER_DAY, REST_LIMITS, activeSplitOf, aimsOf, asMeasured, buildCatalogue, createTrainingId, isByMinutes, isHold, isTimed,
    enduranceLoads, enduranceWeek, keepRhythmToday, measureOfEntry, measuredSplit, restOf, rhythmGroups, suggestedRestOf, timesPerWeek, toMinutes, toSeconds, trainingLevel, unitsOnWeekday, weeklySets,
} from '@core/training';
import type { Exercise, MuscleFocuses, PlannedExercise, SetUnit, StoredExercise, TrainingDay, TrainingLevel, TrainingSplit, Workout } from '@core/training';
import { EXERCISE_NAMES } from '@core/training/exerciseNames';
import { WEEKDAY_KEYS, addDays, fromLocalISODate, toLocalISODate, toWeekStartDay } from '@core/utils/dates';
import type { WeekdayKey } from '@core/utils/dates';
import { ToolInputError, numberArgument, objectListArgument, optionalDateArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { describeProgression, withProgressionArgument } from './trainingProgression';
import type { ProgressionCalendar } from './trainingProgression';
import { loadItems, loadPlans, loadWhole } from './trainingRecords';
import { HOLD_SECONDS_LIMITS, MAX_DAYS, MAX_EXERCISES_PER_DAY, MAX_ID_LENGTH, MAX_PLAN_NAME_LENGTH, MINUTES_LIMITS, DEFAULT_WORKOUT_DAYS } from './trainingLimits';
import { DATA_KEYS, WHOLE_ENTRY, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const toHundredth = (value: number): number => Math.round(value * 100) / 100;
const toTenth = (value: number): number => Math.round(value * 10) / 10;

const loadExercises = async (context: ToolContext): Promise<Map<string, Exercise>> => {
    const stored = await loadItems<StoredExercise>(context, DATA_KEYS.exercises, 'muscles');
    return new Map(buildCatalogue(stored, id => EXERCISE_NAMES.en[id], 'en').map(exercise => [exercise.id, exercise]));
};

/** What the plans are judged by, and the calendar their progressions go by. */
interface Aims {
    calendar: ProgressionCalendar;
    level: TrainingLevel | null;
    focuses: MuscleFocuses;
}

const loadAims = async (context: ToolContext): Promise<Aims> => {
    const [profile, focuses] = await Promise.all([loadWhole(context, DATA_KEYS.profile), loadWhole(context, DATA_KEYS.muscleFocus)]);
    const settings = isObject(profile) && isObject(profile.settings) ? profile.settings : {};
    const calendar = { today: toLocalISODate(new Date(context.now())), weekStartDay: toWeekStartDay(settings.weekStartDay) };
    return { calendar, level: trainingLevel(settings.trainingSince, new Date(context.now())), focuses: isObject(focuses) ? focuses as MuscleFocuses : {} };
};

// An exercise's name, with the German one the app shows when it is the library's and unchanged. The
// server does not know the app's language, and Claude should find the exercise by either.
const namesOf = (exercise: Exercise | undefined): { name: string; germanName?: string } => {
    if (!exercise) return { name: '(deleted exercise)' };
    const english = (EXERCISE_NAMES.en as Record<string, string | undefined>)[exercise.id];
    const german = (EXERCISE_NAMES.de as Record<string, string | undefined>)[exercise.id];
    return exercise.name === english && german !== undefined && german !== english ? { name: exercise.name, germanName: german } : { name: exercise.name };
};

// The trainings of each weekday that has several, in the order they are done.
const sharedWeekdaysOf = (plan: TrainingSplit): { sharedWeekdays?: Record<string, string[]> } => {
    if (plan.rhythm) return {};
    const shared = WEEKDAY_KEYS.map((key, weekday) => [key, unitsOnWeekday(plan, weekday).map(day => day.name)] as const).filter(([, names]) => names.length > 1);
    return shared.length > 0 ? { sharedWeekdays: Object.fromEntries(shared) } : {};
};

// A plan as Claude reads it, with the sets of each body part beside what it needs, as the card in the app shows them.
const describePlan = (stored: TrainingSplit, exercises: ReadonlyMap<string, Exercise>, { level, focuses, calendar }: Aims): Record<string, unknown> => {
    const plan = measuredSplit(stored, id => exercises.get(id)?.measure ?? 'sets');
    const endurance = enduranceWeek(plan, exercises);
    return {
        planId: plan.id,
        name: plan.name,
        schedule: plan.rhythm ? 'rhythm' : 'weekdays',
        ...sharedWeekdaysOf(plan),
        days: plan.days.map(day => ({
            dayId: day.id,
            name: day.name,
            weekdays: (day.weekdays ?? []).map(weekday => WEEKDAY_KEYS[weekday]),
            restDaysAfter: day.restAfter ?? 0,
            ...(day.sameDay ? { sameDay: true } : {}),
            timesPerWeek: toHundredth(timesPerWeek(plan, day)),
            exercises: day.exercises.map(entry => {
                const exercise = exercises.get(entry.exerciseId);
                const planned = { exerciseId: entry.exerciseId, ...namesOf(exercise), sets: entry.sets };
                const eachSide = entry.eachSide ?? exercise?.eachSide ? { eachSide: true } : {};
                const rest = restOf(entry, exercise?.muscles ?? {});
                const restSeconds = rest > 0 ? { restSeconds: rest } : {};
                if (isHold(entry)) return { ...planned, by: 'time', seconds: entry.seconds, ...eachSide, ...restSeconds };
                if (entry.seconds !== undefined) return { ...planned, minutes: toMinutes(entry.seconds), ...restSeconds, ...(entry.withPartner ? { withPartner: true } : {}) };
                return { ...planned, reps: entry.reps, drops: entry.drops, ...eachSide, ...restSeconds, ...describeProgression(entry, calendar.today) };
            }),
        })),
        weeklySets: weeklySets(plan, id => exercises.get(id)?.muscles ?? {}).map(({ part, sets, drops }) => {
            const count = { bodyPart: part, sets: toTenth(sets + drops) };
            const aims = aimsOf(part, level, focuses[part]);
            return aims ? { ...count, ...aims, ...(focuses[part] ? { focus: focuses[part] } : {}) } : { ...count, optional: true };
        }),
        ...(endurance ? {
            weeklyEndurance: { minutes: endurance.minutes, sports: endurance.sports, minutesMissingForWho: endurance.missing },
            enduranceDemands: enduranceLoads(plan, exercises).map(({ part, level }) => ({ bodyPart: part, level })),
        } : {}),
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
        exerciseId: exercise.id, ...namesOf(exercise), sport: exercise.sport, measure: exercise.measure, group: exercise.group, muscles: exercise.muscles,
        ...(isByMinutes(exercise.measure) ? { trains: exercise.trains, effort: exercise.effort, demands: exercise.demands } : {}),
        ...(exercise.eachSide ? { eachSide: true } : {}), ...(exercise.area ? { area: exercise.area } : {}), ...(exercise.origin === 'own' ? { own: true } : {}),
    })),
});

const wholeNumber = (args: ToolArguments, name: string, limits: { min: number; max: number; fallback?: number }): number => {
    const value = numberArgument(args, name, limits);
    if (!Number.isInteger(value)) throw new ToolInputError(`"${name}" must be a whole number.`);
    return value;
};

const isGiven = (args: ToolArguments, name: string): boolean => args[name] !== undefined && args[name] !== null;

const flagArgument = (args: ToolArguments, name: string): boolean | undefined => {
    if (!isGiven(args, name)) return undefined;
    if (typeof args[name] !== 'boolean') throw new ToolInputError(`"${name}" must be true or false.`);
    return args[name];
};

// Reps or time. Only strength and stretching have the choice.
const unitArgument = (item: ToolArguments): SetUnit | undefined => {
    if (!isGiven(item, 'by')) return undefined;
    if (item.by !== 'reps' && item.by !== 'time') throw new ToolInputError('"by" must be reps or time.');
    return item.by;
};

const weekdaysArgument = (day: ToolArguments): number[] => {
    const names = Array.isArray(day.weekdays) ? day.weekdays as unknown[] : [undefined];
    const weekdays = names.map(name => WEEKDAY_KEYS.indexOf(name as WeekdayKey));
    if (weekdays.includes(-1)) throw new ToolInputError(`"weekdays" must be a list of ${WEEKDAY_KEYS.join(', ')}.`);
    return [...new Set(weekdays)].sort((a, b) => a - b);
};

// The exercises of a day. One the day already had keeps its id, and its rest when none is given.
const exercisesArgument = (day: ToolArguments, before: readonly PlannedExercise[], known: ReadonlyMap<string, Exercise>, calendar: ProgressionCalendar): PlannedExercise[] => {
    const left = [...before];
    return objectListArgument(day, 'exercises', MAX_EXERCISES_PER_DAY).map(item => {
        const exerciseId = textArgument(item, 'exerciseId', MAX_ID_LENGTH);
        const place = left.findIndex(entry => entry.exerciseId === exerciseId);
        const same = place >= 0 ? left.splice(place, 1)[0] : undefined;
        if (!known.has(exerciseId) && !same) throw new ToolInputError(`No exercise has the id "${exerciseId}". list_exercises shows them.`);
        const ofExercise = known.get(exerciseId)?.measure ?? 'sets';
        const hasChoice = ofExercise === 'sets' || ofExercise === 'holds';
        const by = hasChoice ? unitArgument(item) ?? same?.by : undefined;
        const measure = measureOfEntry({ by }, ofExercise);
        const isByTime = measure !== 'sets';
        const secondsArgument = (): number | undefined => {
            if (measure === 'holds' && isGiven(item, 'seconds')) return wholeNumber(item, 'seconds', HOLD_SECONDS_LIMITS);
            if (measure !== 'holds' && isByTime && isGiven(item, 'minutes')) return toSeconds(numberArgument(item, 'minutes', MINUTES_LIMITS));
            return isByTime ? same?.seconds : undefined;
        };
        const seconds = secondsArgument();
        const eachSide = hasChoice ? flagArgument(item, 'eachSide') ?? same?.eachSide : undefined;
        const withPartner = measure === 'rounds' && (flagArgument(item, 'withPartner') ?? same?.withPartner) === true;
        const planned = asMeasured({
            id: same?.id ?? createTrainingId(),
            exerciseId,
            sets: wholeNumber(item, 'sets', { min: 0, max: PLANNED_EXERCISE_LIMITS.sets }),
            reps: isByTime ? 0 : wholeNumber(item, 'reps', { min: 0, max: PLANNED_EXERCISE_LIMITS.reps }),
            drops: isByTime ? 0 : wholeNumber(item, 'drops', { min: 0, max: PLANNED_EXERCISE_LIMITS.drops, fallback: 0 }),
            ...(seconds === undefined ? {} : { seconds }),
            ...(by === undefined ? {} : { by }),
            ...(eachSide === undefined ? {} : { eachSide }),
            ...(withPartner ? { withPartner } : {}),
        }, ofExercise);
        const entry = withProgressionArgument(planned, item, same?.progression, !isByTime && known.get(exerciseId)?.sport !== 'stretching', calendar);
        const restSeconds = isGiven(item, 'restSeconds') ? wholeNumber(item, 'restSeconds', measure === 'holds' ? HOLD_REST_LIMITS : REST_LIMITS) : same?.restSeconds;
        // The suggested rest is not stored, as in the app, so that it follows the suggestion.
        const suggested = suggestedRestOf(entry, known.get(exerciseId)?.muscles ?? {});
        return restSeconds === undefined || restSeconds === suggested ? entry : { ...entry, restSeconds };
    });
};

// A calendar day holds only so many trainings, on a weekday as in a rhythm.
const checkDays = (days: readonly TrainingDay[]): void => {
    if (days[0]?.sameDay) throw new ToolInputError('The first training of a plan has none before it to share a day with: leave out "sameDay".');
    const onWeekday = (weekday: number): number => days.filter(day => day.weekdays?.includes(weekday)).length;
    // A group is cut at the limit, so one more on the same day would lead a group of its own.
    if (WEEKDAY_KEYS.some((_, weekday) => onWeekday(weekday) > MAX_UNITS_PER_DAY) || rhythmGroups(days).some(([lead]) => lead.sameDay)) {
        throw new ToolInputError(`A day can hold at most ${MAX_UNITS_PER_DAY} trainings.`);
    }
};

// The trainings of a plan.
const daysArgument = (args: ToolArguments, before: readonly TrainingDay[], known: ReadonlyMap<string, Exercise>, calendar: ProgressionCalendar): TrainingDay[] => {
    const items = objectListArgument(args, 'days', MAX_DAYS);
    const used = new Set<string>();
    const days = items.map((item): TrainingDay => {
        const dayId = isGiven(item, 'dayId') ? textArgument(item, 'dayId', MAX_ID_LENGTH) : null;
        const same = before.find(day => day.id === dayId);
        if (dayId !== null && !same) throw new ToolInputError(`The plan has no day with the id "${dayId}". Leave "dayId" out for a new day.`);
        if (dayId !== null && used.has(dayId)) throw new ToolInputError(`The day "${dayId}" is given twice.`);
        if (dayId !== null) used.add(dayId);
        return {
            id: same?.id ?? createTrainingId(),
            name: textArgument(item, 'name', MAX_PLAN_NAME_LENGTH),
            exercises: exercisesArgument(item, same?.exercises ?? [], known, calendar),
            weekdays: isGiven(item, 'weekdays') ? weekdaysArgument(item) : same?.weekdays ?? [],
            restAfter: isGiven(item, 'restDaysAfter') ? wholeNumber(item, 'restDaysAfter', { min: 0, max: MAX_REST_DAYS }) : same?.restAfter,
            ...(flagArgument(item, 'sameDay') ?? same?.sameDay ? { sameDay: true as const } : {}),
        };
    });
    checkDays(days);
    return days;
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
        ...(before?.unitOrder ? { unitOrder: before.unitOrder } : {}),
        id: before?.id ?? createTrainingId(),
        name: textArgument(args, 'name', MAX_PLAN_NAME_LENGTH),
        createdAt: before?.createdAt ?? new Date(context.now()).toISOString(),
        days: daysArgument(args, before?.days ?? [], exercises, aims.calendar),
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
                    ...(exercise.effort ? { effort: exercise.effort } : {}),
                    // Only what was confirmed was lifted.
                    sets: exercise.sets.filter(set => set.at !== null).map(({ kg, reps, drop, seconds, km, bpm, side }) => (exercise.measure === 'holds' ? { seconds, ...(side ? { side } : {}) } : isTimed({ seconds })
                        ? { minutes: toMinutes(seconds ?? 0), ...(km === undefined ? {} : { km }), ...(bpm === undefined ? {} : { averageHeartRate: bpm }) }
                        : { kg, reps, ...(drop ? { drop } : {}), ...(side ? { side } : {}) })),
                }))
                .filter(exercise => exercise.sets.length > 0),
        }))
        .filter(workout => workout.exercises.length > 0);
    return { from, to, workouts };
};
