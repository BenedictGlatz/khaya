// The training tools as Claude sees them: names, descriptions and what they accept. What they do is in `trainingTools.ts`.
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { HOLD_REST_LIMITS, MAX_REST_DAYS, MAX_UNITS_PER_DAY, REST_LIMITS } from '@core/training';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { DATE, NO_ARGUMENTS } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { PROGRESSION_SCHEMA } from './trainingProgression';
import { DEFAULT_WORKOUT_DAYS, HOLD_SECONDS_LIMITS, MAX_DAYS, MAX_EXERCISES_PER_DAY, MAX_ID_LENGTH, MAX_PLAN_NAME_LENGTH, MINUTES_LIMITS } from './trainingLimits';
import { deleteTrainingPlan, getTrainingPlans, getWorkouts, listExercises, saveTrainingPlan } from './trainingTools';

const PLAN_ID = { type: 'string', maxLength: MAX_ID_LENGTH, description: 'A plan\'s id from get_training_plans.' };
const NAME = { type: 'string', minLength: 1, maxLength: MAX_PLAN_NAME_LENGTH };

const PLANNED_EXERCISE = {
    type: 'object',
    properties: {
        exerciseId: { type: 'string', maxLength: MAX_ID_LENGTH, description: 'An exercise\'s id from list_exercises.' },
        sets: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.sets, description: 'The rounds of an exercise measured in rounds; 1 for one in minutes; 0 for a warm-up. With eachSide, both sides together are one set.' },
        reps: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.reps, description: 'Needed for sets counted in reps.' },
        minutes: {
            type: 'number', minimum: MINUTES_LIMITS.min, maximum: MINUTES_LIMITS.max,
            description: 'For an exercise measured in minutes or rounds: the length of the session or of each round. Left out, it stays as it was or is the usual one.',
        },
        by: {
            type: 'string', enum: ['reps', 'time'],
            description: 'Only for strength and stretching: sets of reps, or held for `seconds` (planks, stretches). Left out, it stays as it was or is as the exercise is measured.',
        },
        seconds: { type: 'integer', minimum: HOLD_SECONDS_LIMITS.min, maximum: HOLD_SECONDS_LIMITS.max, description: 'How long each set is held, for sets by time. Left out, it stays as it was or is 30.' },
        eachSide: { type: 'boolean', description: 'Only for strength and stretching: each set is done once per side. Left out, it stays as it was or is as usual for the exercise.' },
        withPartner: { type: 'boolean', description: 'Only for an exercise measured in rounds: in a pair, where a partner does a round as long after each of the user\'s, with the rest as the change. Left out, it stays as it was.' },
        drops: { type: 'integer', minimum: 0, maximum: PLANNED_EXERCISE_LIMITS.drops, description: 'Drop sets on top of the sets; 0 when left out.' },
        restSeconds: {
            type: 'integer', minimum: REST_LIMITS.min, maximum: REST_LIMITS.max,
            description: `Rest after each set, at most ${HOLD_REST_LIMITS.max} for sets by time. Left out, it stays as it was, or is the suggested one.`,
        },
        progression: PROGRESSION_SCHEMA,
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
            description: `When it is trained. Up to ${MAX_UNITS_PER_DAY} trainings can share a weekday; one added comes last there. Left out, a kept one keeps its weekdays.`,
        },
        restDaysAfter: { type: 'integer', minimum: 0, maximum: MAX_REST_DAYS, description: 'Rest days that follow it in a rhythm. Left out, it stays as it was. Those of a training with sameDay do not count.' },
        sameDay: { type: 'boolean', description: 'In a rhythm: trained on the same calendar day as the training before it. Left out, it stays as it was.' },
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
        description: 'The user\'s training plans: their days with weekdays, exercises, sets, reps, drop sets and rest, seconds for sets that are held, or minutes for cardio and other sports, `progression` with how an exercise gets harder and the week a percent cycle is in, `sharedWeekdays` with the order of several trainings on one weekday, and the sets each body part gets '
            + 'in a week (helping muscles count in part). Beside them the minimum that keeps the muscle and the range that builds it best at the user\'s '
            + 'training level; `focus` marks a weak or strong point, `optional` parts need no sets of their own. With endurance in the plan, `weeklyEndurance` has its '
            + 'minutes, breaks between rounds included and counted as easy ones, and how many are missing for the WHO\'s 150 moderate or 75 vigorous ones a week, and `enduranceDemands` how much it asks of a body part, in rough steps. '
            + 'Endurance does not count as sets, so never advise fewer sets because of it alone.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: getTrainingPlans,
    },
    {
        name: 'list_exercises',
        title: 'List exercises',
        description: 'Every exercise a plan can use, with its sport (strength, cardio, boxing, stretching or one the user named), its measure (sets, minutes, rounds or holds, which are sets by time) and '
            + 'the share of a set (0 to 1) each muscle gets; stretches train none and have an area of the body instead. Those by minutes or rounds have what they train, their usual effort and the '
            + 'muscles they demand instead, both rough estimates. The user adds own exercises in the app. A day may mix sports.',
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
            + 'kg is null with bodyweight only; sets that were held have seconds, cardio and other sports by time minutes instead, with `effort` where the user said how strenuous it was. The log is read-only.',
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
