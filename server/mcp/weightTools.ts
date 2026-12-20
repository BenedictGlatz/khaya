/**
 * get_weight_history: Claude reads the weigh-ins and how fast the weight moves
 * (#222), to judge progress in a phase and suggest changing the target. The
 * history is the synced one, plus weigh-ins from Apple Health the app has not
 * pulled yet (the app merges them the same way when it opens).
 */
import { weighInsToSave } from '@core/healthImport/weighInsToSave';
import type { ImportedWeight } from '@core/healthImport/weighInsToSave';
import type { WeightHistory, WeightRecord } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { loadHealthWeights } from '../importedWeights';
import { ToolInputError, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** How many days back the history goes when no start is given. */
export const DEFAULT_WEIGHT_DAYS = 90;
/** How many days the trend looks back from the last weigh-in. */
export const TREND_DAYS = 28;
// A trend needs weigh-ins spread over at least this many days to mean anything.
const MIN_TREND_SPAN_DAYS = 7;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
// The most imported weigh-ins looked at, newest first; as many as the app pulls.
const MAX_IMPORTED = 200;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// Hundredths of a kilogram are plenty.
const roundKg = (kg: number): number => Math.round(kg * 100) / 100;

/** One weigh-in of the answer. */
export interface WeighIn {
    date: string;
    kg: number;
    /** Body fat in % measured that day (#319), when there is one. */
    bodyFatPercent?: number;
}

/**
 * How many kg the weight moves per week, from a straight line through the
 * weigh-ins (least squares). Single heavy or light days weigh little this way.
 * @param weighIns - The weigh-ins, any order
 * @returns kg per week (negative: losing), or null with too few or too close weigh-ins
 */
export const weeklyTrend = (weighIns: readonly WeighIn[]): number | null => {
    if (weighIns.length < 2) return null;
    const days = weighIns.map(weighIn => fromLocalISODate(weighIn.date).getTime() / MS_PER_DAY);
    const span = Math.max(...days) - Math.min(...days);
    if (span < MIN_TREND_SPAN_DAYS) return null;

    const meanDay = days.reduce((sum, day) => sum + day, 0) / days.length;
    const meanKg = weighIns.reduce((sum, weighIn) => sum + weighIn.kg, 0) / weighIns.length;
    let covariance = 0;
    let variance = 0;
    weighIns.forEach((weighIn, index) => {
        const dayOffset = (days[index] ?? meanDay) - meanDay;
        covariance += dayOffset * (weighIn.kg - meanKg);
        variance += dayOffset * dayOffset;
    });
    return roundKg((covariance / variance) * DAYS_PER_WEEK);
};

/**
 * The synced weight history, as stored per date.
 * @param context - Who is asking
 * @returns Date → weight and when it was saved
 */
const loadHistory = async (context: ToolContext): Promise<WeightHistory> => {
    const history: WeightHistory = {};
    for (const [date, value] of await readParts(context, DATA_KEYS.weightHistory)) {
        if (isObject(value) && typeof value.weight === 'number') {
            const record: WeightRecord = { weight: value.weight, timestamp: typeof value.timestamp === 'string' ? value.timestamp : '' };
            const bodyFat = isObject(value.bodyFat) ? value.bodyFat : null;
            if (bodyFat && typeof bodyFat.percent === 'number') record.bodyFat = { percent: bodyFat.percent, source: 'manual' };
            history[date] = record;
        }
    }
    return history;
};

/**
 * The days whose weigh-in the user deleted in the app (#259), with when.
 * @param context - Who is asking
 * @returns Date → when it was deleted
 */
const loadDeletions = async (context: ToolContext): Promise<Record<string, string>> => {
    const deletions: Record<string, string> = {};
    for (const [date, value] of await readParts(context, DATA_KEYS.weightDeletions)) {
        if (typeof value === 'string') deletions[date] = value;
    }
    return deletions;
};

/**
 * get_weight_history: the weigh-ins of a range of days, the latest one, the
 * monthly averages and the trend in kg per week.
 * @param context - Who is asking
 * @param args - Optional `from`, `to` (YYYY-MM-DD) and `today`
 * @returns The weigh-ins, oldest first, and what they show
 */
export const getWeightHistory = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const to = optionalDateArgument(args, 'to') ?? today;
    const from = optionalDateArgument(args, 'from') ?? toLocalISODate(addDays(fromLocalISODate(to), -(DEFAULT_WEIGHT_DAYS - 1)));
    if (from > to) throw new ToolInputError('"from" must not be after "to".');

    const history = await loadHistory(context);
    const results: ImportedWeight[] = await loadHealthWeights(context.db, context.user, MAX_IMPORTED);
    // Weigh-ins from Apple Health the app has not taken in yet count as the app would count them,
    // so not on a day whose weigh-in the user deleted after it was measured.
    const merged: Record<string, { kg: number; bodyFatPercent?: number }> = {};
    for (const [date, record] of Object.entries(history)) merged[date] = { kg: record.weight, bodyFatPercent: record.bodyFat?.percent };
    for (const weighIn of weighInsToSave(results, history, await loadDeletions(context))) {
        // A new weight of the day keeps its body fat unless Apple Health sent one with it, as in the app.
        merged[weighIn.date] = { kg: weighIn.weight, bodyFatPercent: weighIn.bodyFat ?? merged[weighIn.date]?.bodyFatPercent };
    }

    const weighIns: WeighIn[] = [];
    for (const [date, { kg, bodyFatPercent }] of Object.entries(merged).sort(([a], [b]) => a.localeCompare(b))) {
        if (date < from || date > to) continue;
        weighIns.push(bodyFatPercent === undefined ? { date, kg: roundKg(kg) } : { date, kg: roundKg(kg), bodyFatPercent });
    }
    const latest = weighIns[weighIns.length - 1] ?? null;

    // Monthly averages of the range.
    const byMonth = new Map<string, number[]>();
    for (const weighIn of weighIns) {
        const month = weighIn.date.slice(0, 7);
        byMonth.set(month, [...(byMonth.get(month) ?? []), weighIn.kg]);
    }
    const monthlyAverages = [...byMonth].map(([month, kgs]) => ({
        month, averageKg: roundKg(kgs.reduce((sum, kg) => sum + kg, 0) / kgs.length), weighIns: kgs.length,
    }));

    // The trend over the last weeks before the latest weigh-in.
    const trendStart = latest ? toLocalISODate(addDays(fromLocalISODate(latest.date), -(TREND_DAYS - 1))) : to;
    const trend = weeklyTrend(weighIns.filter(weighIn => weighIn.date >= trendStart));

    return { from, to, latest, kgPerWeekLast4Weeks: trend, monthlyAverages, weighIns };
};
