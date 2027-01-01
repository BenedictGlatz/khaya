/**
 * The tree and its points, for Claude to read (#560, ADR 0080). The app works the points out from what was
 * logged, so no tool gives points or waters: both stay with the user.
 */
import { readParts as readPointParts, wholeParts } from '@core/score';
import type { ISODate } from '@core/storage/types';
import { LAST_STAGE, MAX_POINTS_PER_DAY, SMOKE_FREE_BONUS_ID, TREE_STAGES, metresFromCm, pointsOfDay, stageAt, stageName, treeOf } from '@core/tree';
import type { Planting, Watering } from '@core/tree';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { loadDays } from './dayData';
import { MAX_LOG_DAYS } from './dayLimits';
import { ToolInputError, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const DEFAULT_POINT_DAYS = 7;

const shifted = (date: ISODate, days: number): ISODate => toLocalISODate(addDays(fromLocalISODate(date), days));

// Another version of the app may have stored anything, so only records of the right shape count.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isPlanting = (value: unknown): value is Planting => isRecord(value) && typeof value.seed === 'string' && typeof value.plantedAt === 'string';
const isWatering = (value: unknown): value is Watering => isRecord(value) && typeof value.date === 'string' && typeof value.points === 'number';
const isPoints = (value: unknown): value is number => typeof value === 'number';

const recordsOf = <Value>(parts: ReadonlyMap<string, unknown>, isValue: (value: unknown) => value is Value): Record<string, Value> =>
    Object.fromEntries([...parts].filter((entry): entry is [string, Value] => isValue(entry[1])));

/**
 * get_tree: how the tree stands, and where the points of some days came from.
 * @param context - Who is asking
 * @param args - Optional `from`, `to` and `today`
 * @returns The tree, or null before a seed is planted, and the days with points, oldest first
 */
export const getTree = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const to = optionalDateArgument(args, 'to') ?? today;
    const from = optionalDateArgument(args, 'from') ?? shifted(to, 1 - DEFAULT_POINT_DAYS);
    if (from > to) throw new ToolInputError('"from" must not be after "to".');
    if (shifted(from, MAX_LOG_DAYS - 1) < to) throw new ToolInputError(`At most ${MAX_LOG_DAYS} days in one call; call again for the others.`);

    const [plantings, waterings, points, dayOn] = await Promise.all([
        readParts(context, DATA_KEYS.treePlantings),
        readParts(context, DATA_KEYS.treeWaterings),
        readParts(context, DATA_KEYS.treePoints),
        loadDays(context, { from, to }),
    ]);
    const records = { plantings: recordsOf(plantings, isPlanting), waterings: recordsOf(waterings, isWatering), points: recordsOf(points, isPoints) };
    const { planting, heightCm, waitingPoints } = treeOf(records, today);
    if (!planting) return { tree: null, from, to, days: [] };

    const stage = stageAt(heightCm);
    const next = TREE_STAGES[stage];
    const days = Object.keys(records.points).filter(date => date !== SMOKE_FREE_BONUS_ID && date >= from && date <= to).sort().map(date => {
        const parts = readPointParts(dayOn(date).scoreParts);
        return {
            date,
            points: pointsOfDay(records.points[date]),
            // Kept only for days since the app shows where the points came from.
            ...(parts ? { from: Object.fromEntries(wholeParts(parts).map(part => [part.key, { points: part.points, most: part.max }])) } : {}),
        };
    });
    return {
        tree: {
            seed: planting.seed,
            plantedAt: planting.plantedAt,
            heightMetres: metresFromCm(heightCm),
            stage: { number: stage, of: LAST_STAGE, name: stageName(stage) },
            ...(next ? { metresToNextStage: metresFromCm(next.fromCm - heightCm) } : {}),
            pointsToWater: waitingPoints,
            ...(records.points[SMOKE_FREE_BONUS_ID] ? { smokeFreeBonusPoints: records.points[SMOKE_FREE_BONUS_ID] } : {}),
        },
        from,
        to,
        days,
    };
};

/** The tools reading the tree, in the order `tools/list` returns them. */
export const TREE_TOOLS: readonly Tool[] = [
    {
        name: 'get_tree',
        title: 'The tree and its points',
        description: `The user's tree, which grows 1 cm per point they water it with, and the points of some days (default: the last ${DEFAULT_POINT_DAYS}), `
            + `at most ${MAX_POINTS_PER_DAY} a day. \`from\` in a day says where its points came from: training, steps, heart, food, sleep and contacts, each with the `
            + '`most` it could give that day; a part that is missing did not count, and its points went to the others. The day of today still changes. `tree` is null until a seed is planted. '
            + 'The app works the points out from what is logged, and the user waters: you can do neither. Never log something just to raise the points, and do not blame the user for a low day.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { ...DATE, description: `The first day, YYYY-MM-DD. Default: ${DEFAULT_POINT_DAYS} days up to "to".` },
                to: { ...DATE, description: `The last day, YYYY-MM-DD; at most ${MAX_LOG_DAYS} days in all. Default: today.` },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getTree,
    },
];
