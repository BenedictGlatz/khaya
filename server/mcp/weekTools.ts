/**
 * Which days a "week" is. The planner's weeks start on the user's shopping day
 * (a setting, Monday unless changed), so "next week" for a user who shops on
 * Saturdays runs Saturday to Friday. Claude asks here instead of assuming Monday.
 */
import { WEEKDAY_KEYS, addDays, fromLocalISODate, toLocalISODate, toWeekStartDay } from '@core/utils/dates';
import { optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const DAYS_PER_WEEK = 7;

// The weekdays in words Claude reads, Sunday first as Date.getDay() counts.
const WEEKDAY_NAMES: Record<typeof WEEKDAY_KEYS[number], string> = {
    sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday',
};

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The weekday the user's planner weeks start on, as the app reads it.
 * @param context - Who is asking
 * @returns 0 (Sunday) to 6 (Saturday)
 */
export const loadWeekStartDay = async (context: ToolContext): Promise<number> => {
    const profileParts = await readParts(context, DATA_KEYS.profile);
    const profile = profileParts.get(WHOLE_ENTRY);
    const settings = isObject(profile) && isObject(profile.settings) ? profile.settings : {};
    return toWeekStartDay(settings.weekStartDay);
};

/**
 * The first day of the planner week a date falls in.
 * @param date - Any day, YYYY-MM-DD
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday
 * @returns The week's first day, YYYY-MM-DD
 */
export const plannerWeekStart = (date: string, weekStartDay: number): string => {
    const day = fromLocalISODate(date);
    const daysSinceStart = (day.getDay() - weekStartDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;
    return toLocalISODate(addDays(day, -daysSinceStart));
};

// A week as Claude reads it: its first and last day.
const weekFrom = (start: string): { start: string; end: string } =>
    ({ start, end: toLocalISODate(addDays(fromLocalISODate(start), DAYS_PER_WEEK - 1)) });

/**
 * get_planner_weeks: the user's week start, and the days of this and next week.
 * @param context - Who is asking
 * @param args - `today` (YYYY-MM-DD), the user's date if Claude knows it; else the server's (UTC)
 * @returns The weeks for Claude
 */
export const getPlannerWeeks = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const weekStartDay = await loadWeekStartDay(context);
    const thisWeekStart = plannerWeekStart(today, weekStartDay);
    const weekdayKey = WEEKDAY_KEYS[weekStartDay] ?? 'mon';
    return {
        weekStartsOn: WEEKDAY_NAMES[weekdayKey],
        today,
        thisWeek: weekFrom(thisWeekStart),
        nextWeek: weekFrom(toLocalISODate(addDays(fromLocalISODate(thisWeekStart), DAYS_PER_WEEK))),
    };
};
