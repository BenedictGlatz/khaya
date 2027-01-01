/** The tools that log on Start's cards, as `tools/list` returns them (#560). */
import { ACTIVITY_NAMES, CAFFEINE_DRINKS, DAY_TYPES } from '@core/calculations';
import { MAX_CAFFEINE_INTAKE_MG, MAX_CYCLING_MINUTES, MAX_STEPS, SAUNA_MINUTES, SAUNA_TEMPERATURE, WATER_GLASS_ML } from '@core/constants';
import { STRESS_LEVELS } from '@core/utils/stress';
import { DELETABLE_ENTRIES, MAX_ENTRY_ID_LENGTH, MAX_GLASSES } from './dayLimits';
import { deleteDayEntry, logActivity, logCaffeine, logSauna, logSleep, logSteps, logStress, logWater } from './dayWriteTools';
import { HABIT_TOOLS } from './habitTools';
import { DATE } from './toolSchemas';
import type { Tool } from './toolSchemas';

const DAY = { ...DATE, description: 'The day as the user sees it, YYYY-MM-DD.' };
const CLOCK_TIME = { type: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' };
const LOGS = { readOnlyHint: false, destructiveHint: false, idempotentHint: true };
const HOURS = { type: 'number', minimum: 0, maximum: 24 };

/** The tools logging on a day and taking an entry back, in the order `tools/list` returns them. */
export const DAY_WRITE_TOOLS: readonly Tool[] = [
    {
        name: 'log_water',
        title: 'Log water',
        description: `Notes water drunk on a day, in glasses of ${WATER_GLASS_ML} ml (half a litre is 2). \`add\` puts glasses on top of what `
            + 'is noted; `total` sets the day\'s number, to correct it. Give one of them. Call it once per drink the user names.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DAY,
                add: { type: 'integer', minimum: 1, maximum: MAX_GLASSES, description: `Glasses of ${WATER_GLASS_ML} ml more.` },
                total: { type: 'integer', minimum: 0, maximum: MAX_GLASSES, description: `All glasses of ${WATER_GLASS_ML} ml of the day.` },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { ...LOGS, idempotentHint: false },
        run: logWater,
    },
    {
        name: 'log_caffeine',
        title: 'Log caffeine',
        description: `Notes caffeine at a moment: a \`drink\` with its usual amount (${CAFFEINE_DRINKS.map(({ key, mg }) => `${key} ${mg} mg`).join(', ')}), `
            + 'or `mg` for another amount. For two coffees call it twice. To correct an entry, delete it with delete_day_entry and log it anew.',
        inputSchema: {
            type: 'object',
            properties: {
                at: { type: 'string', description: 'When, as the user\'s local time with its UTC offset: 2026-12-31T14:05+01:00 (+00:00, not Z).' },
                drink: { type: 'string', enum: CAFFEINE_DRINKS.map(({ key }) => key) },
                mg: { type: 'integer', minimum: 1, maximum: MAX_CAFFEINE_INTAKE_MG, description: 'Caffeine in mg; wins over the drink\'s usual amount.' },
            },
            required: ['at'],
            additionalProperties: false,
        },
        annotations: { ...LOGS, idempotentHint: false },
        run: logCaffeine,
    },
    {
        name: 'log_sauna',
        title: 'Log a sauna session',
        description: 'Notes that the user was in the sauna on a day, or corrects that day\'s session. Without minutes or temperature '
            + 'it is their usual session. The answer says how many glasses it adds to the water goal.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DAY,
                minutes: { type: 'integer', minimum: SAUNA_MINUTES.min, maximum: SAUNA_MINUTES.max, description: 'Minutes in the sauna, all rounds together without the breaks.' },
                temperature: { type: 'integer', minimum: SAUNA_TEMPERATURE.min, maximum: SAUNA_TEMPERATURE.max, description: 'The air in °C.' },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logSauna,
    },
    {
        name: 'log_stress',
        title: 'Log stress',
        description: 'Notes how stressful a day was, in place of an earlier rating: 1 relaxed, 3 ordinary, 5 very stressful. '
            + 'Use the user\'s own rating; ask when their words do not give one.',
        inputSchema: {
            type: 'object',
            properties: { date: DAY, level: { type: 'integer', enum: STRESS_LEVELS } },
            required: ['date', 'level'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logStress,
    },
    {
        name: 'log_steps',
        title: 'Log steps and cycling',
        description: 'Notes the steps and the minutes of cycling of a whole day, each in place of the number noted before; what is left '
            + 'out stays. To add to it, read the day first. Refused for steps on a day Apple Health counted them.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DAY,
                steps: { type: 'integer', minimum: 0, maximum: MAX_STEPS, description: 'All steps of the day.' },
                cyclingMinutes: { type: 'integer', minimum: 0, maximum: MAX_CYCLING_MINUTES, description: 'All minutes of cycling of the day.' },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logSteps,
    },
    {
        name: 'log_activity',
        title: 'Change a day\'s activity',
        description: 'Changes how one day is spent, which its calorie target follows: its `kind` (normal, training or rest; rest leaves a planned '
            + 'training out), its `hours`, or both. Take the hours from get_day and move time between them, so that they stay 24. '
            + 'Only this day changes, not the profile; delete_day_entry brings the planned day back. The target of a day that is over stays.',
        inputSchema: {
            type: 'object',
            properties: {
                date: { ...DAY, description: 'The day, YYYY-MM-DD; one ahead is possible.' },
                kind: { type: 'string', enum: DAY_TYPES },
                hours: {
                    type: 'object',
                    description: 'Hours of the day, together 24.',
                    properties: {
                        sleep: { ...HOURS, description: 'Asleep.' },
                        sitLie: { ...HOURS, description: 'Only sitting or lying.' },
                        sit: { ...HOURS, description: 'Sitting work with little movement.' },
                        sitWalk: { ...HOURS, description: 'Sitting, now and then walking or standing.' },
                        walkStand: { ...HOURS, description: 'Mostly walking or standing.' },
                        stressful: { ...HOURS, description: 'Strenuous: hard physical work or sport. Raises the water goal too.' },
                    },
                    required: ACTIVITY_NAMES,
                    additionalProperties: false,
                },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logActivity,
    },
    {
        name: 'log_sleep',
        title: 'Log a night',
        description: 'Notes when the user fell asleep and woke up, in place of a night typed before. The night belongs to the day of waking up. '
            + 'Refused when Apple Health has that night.',
        inputSchema: {
            type: 'object',
            properties: {
                date: { ...DAY, description: 'The day of waking up, YYYY-MM-DD.' },
                asleep: { ...CLOCK_TIME, description: 'Fell asleep, local time as HH:MM.' },
                awake: { ...CLOCK_TIME, description: 'Woke up, local time as HH:MM.' },
            },
            required: ['date', 'asleep', 'awake'],
            additionalProperties: false,
        },
        annotations: LOGS,
        run: logSleep,
    },
    ...HABIT_TOOLS,
    {
        name: 'delete_day_entry',
        title: 'Delete one entry of a day',
        description: 'Takes one entry back that the user names: one caffeine intake or alcoholic drink by its id from get_day or get_day_log, or the day\'s sauna, stress rating, '
            + 'typed night, changed activity, or answer on contacts, sunscreen or smoking; alcohol without an id takes back that there was none. Everything else of the day stays, and so does what Apple Health measured. For water and steps '
            + 'log the right number instead.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DAY,
                entry: { type: 'string', enum: DELETABLE_ENTRIES },
                id: { type: 'string', minLength: 1, maxLength: MAX_ENTRY_ID_LENGTH, description: 'With caffeine, where it is needed, and alcohol: the id of the intake or drink.' },
            },
            required: ['date', 'entry'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
        run: deleteDayEntry,
    },
];
