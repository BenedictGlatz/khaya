/**
 * The days' tracking data for the MCP tools (#560): what Start's cards log, one record per day, with
 * what Apple Health sent the server and the app has not taken in yet.
 */
import type { DailyData, ISODate } from '@core/storage/types';
import { readNight, takeHealthSleep } from '@core/utils/sleep';
import type { SleepNight } from '@core/utils/sleep';
import { takeHealthSteps } from '@core/utils/steps';
import { DATA_KEYS, changePart, readParts } from './userRecords';
import type { PartRange, ToolContext } from './userRecords';

const toDay = (stored: unknown): DailyData =>
    (typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? stored as DailyData : {});

/** What Apple Health sent about some days. */
interface HealthData {
    steps: Map<ISODate, number>;
    nights: Map<ISODate, SleepNight>;
}

const loadHealth = async (context: ToolContext, range: PartRange): Promise<HealthData> => {
    const between = (sql: string): D1PreparedStatement => context.db.prepare(sql).bind(context.user, range.from, range.to);
    const [steps, nights] = await Promise.all([
        between('SELECT day, steps FROM health_steps WHERE user = ? AND day BETWEEN ? AND ?').all<{ day: string; steps: number }>(),
        between('SELECT day, asleep, awake, minutes FROM health_sleep WHERE user = ? AND day BETWEEN ? AND ?')
            .all<{ day: string; asleep: string; awake: string; minutes: number | null }>(),
    ]);
    const known = new Map<ISODate, SleepNight>();
    for (const { day, ...stored } of nights.results) {
        const night = readNight(stored);
        if (night) known.set(day, night);
    }
    return { steps: new Map(steps.results.map(({ day, steps: total }) => [day, total])), nights: known };
};

// The day as the app has it once it took in what Apple Health sent.
const withHealth = (day: DailyData, date: ISODate, health: HealthData): DailyData => {
    const night = health.nights.get(date);
    return {
        ...day,
        ...takeHealthSteps(day, health.steps.get(date) ?? 0),
        ...(night ? takeHealthSleep(day, night) : null),
    };
};

/**
 * The tracking data of some days.
 * @param context - Who is asking
 * @param range - The first and last day
 * @returns A function giving each day's data, empty where nothing was logged
 */
export const loadDays = async (context: ToolContext, range: PartRange): Promise<(date: ISODate) => DailyData> => {
    const [stored, health] = await Promise.all([readParts(context, DATA_KEYS.dailyData, range), loadHealth(context, range)]);
    return date => withHealth(toDay(stored.get(date)), date, health);
};

/**
 * Changes some fields of a day and keeps the others, as they are at that moment.
 * @param context - Who is asking
 * @param date - The day
 * @param change - Gets the day with Apple Health's values and returns the fields to change, undefined to
 *   remove one. It runs again when a device pushed the day meanwhile, and may refuse with an error.
 * @returns The day afterwards
 */
export const changeDay = async (context: ToolContext, date: ISODate, change: (day: DailyData) => DailyData): Promise<DailyData> => {
    const health = await loadHealth(context, { from: date, to: date });
    const changed = await changePart(context, DATA_KEYS.dailyData, date, stored => {
        const day = toDay(stored);
        const next: DailyData = { ...day, ...change(withHealth(day, date, health)) };
        for (const field of Object.keys(next)) {
            if (next[field] === undefined) delete next[field];
        }
        return next;
    });
    return withHealth(changed, date, health);
};
