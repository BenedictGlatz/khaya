// Reads the training's synced records, for the training tools and the targets.
import { activeSplitOf, rhythmDaysOf } from '@core/training';
import type { RhythmDays, TrainingSplit, Workout } from '@core/training';
import { toLocalISODate } from '@core/utils/dates';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The live items of an entry kept by id, without what cannot be one.
 * @param context - Who is asking
 * @param key - The entry
 * @param listField - The field every item has a list or an object in
 * @returns The items
 */
export const loadItems = async <Item>(context: ToolContext, key: string, listField: string): Promise<Item[]> => {
    const parts = await readParts(context, key);
    return [...parts.entries()]
        .filter(([part, value]) => part !== WHOLE_ENTRY && isObject(value) && (Array.isArray(value[listField]) || isObject(value[listField])))
        .map(([, value]) => value as Item);
};

/**
 * Every training plan.
 * @param context - Who is asking
 * @returns The plans, the oldest first
 */
export const loadPlans = async (context: ToolContext): Promise<TrainingSplit[]> =>
    (await loadItems<TrainingSplit>(context, DATA_KEYS.trainingPlans, 'days')).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/**
 * The value of an entry kept in one piece.
 * @param context - Who is asking
 * @param key - The entry
 * @returns The value, undefined without one
 */
export const loadWhole = async (context: ToolContext, key: string): Promise<unknown> => (await readParts(context, key)).get(WHOLE_ENTRY);

/**
 * The training and rest days the plan in use gives as a rhythm (ADR 0060), as the app works them out.
 * @param context - Who is asking
 * @returns The days, or null when the weekdays of the profile decide
 */
export const loadRhythmDays = async (context: ToolContext): Promise<RhythmDays | null> => {
    const [plans, activeId, workouts] = await Promise.all([
        loadPlans(context), loadWhole(context, DATA_KEYS.activePlan), loadItems<Workout>(context, DATA_KEYS.workouts, 'exercises'),
    ]);
    const oldestFirst = workouts.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    return rhythmDaysOf(activeSplitOf(plans, typeof activeId === 'string' ? activeId : null), oldestFirst, toLocalISODate(new Date(context.now())));
};
