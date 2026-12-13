/**
 * The planner's week: which seven days a week offset shows for the user's
 * chosen first weekday, and which week and day a calendar date falls on.
 * All in local time; see `@core/utils/dates`.
 */
import { DAYS_PER_WEEK } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';

/** One day of the planner week. */
export interface PlannerDay {
    date: ISODate;
    /** Day of the month, 1–31. */
    dayNumber: number;
    /** Day of the week as `Date.getDay()` numbers it: 0 = Sunday. */
    weekday: number;
    /** Month, 0 = January. */
    monthIndex: number;
    year: number;
    isToday: boolean;
}

/** Where a date sits in the planner: which week, and which day of it. */
export interface WeekPosition {
    weekOffset: number;
    dayIndex: number;
}

/**
 * The first day of the week a date belongs to.
 * @param date - Any date
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday … 6 = Saturday
 * @returns Local midnight of that week's first day
 */
export const startOfWeek = (date: Date, weekStartDay: number): Date => {
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const daysSinceStart = (midnight.getDay() - weekStartDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;
    return addDays(midnight, -daysSinceStart);
};

/**
 * The seven days the planner shows.
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday
 * @param weekOffset - 0 for this week, -1 for last week, 1 for next week
 * @param today - The current date
 * @returns The week's days in order
 */
export const buildWeek = (weekStartDay: number, weekOffset: number, today: Date): PlannerDay[] => {
    const firstDay = addDays(startOfWeek(today, weekStartDay), weekOffset * DAYS_PER_WEEK);
    const todayDate = toLocalISODate(today);
    const days: PlannerDay[] = [];
    for (let index = 0; index < DAYS_PER_WEEK; index += 1) {
        const day = addDays(firstDay, index);
        const date = toLocalISODate(day);
        days.push({
            date,
            dayNumber: day.getDate(),
            weekday: day.getDay(),
            monthIndex: day.getMonth(),
            year: day.getFullYear(),
            isToday: date === todayDate,
        });
    }
    return days;
};

/**
 * Finds the week and day a date falls on.
 * @param date - The date, as 'YYYY-MM-DD'
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday
 * @param today - The current date, which week 0 contains
 * @returns The week offset from this week, and the day's index within its week
 */
export const positionOf = (date: ISODate, weekStartDay: number, today: Date): WeekPosition => {
    const target = fromLocalISODate(date);
    const targetWeekStart = startOfWeek(target, weekStartDay);
    const thisWeekStart = startOfWeek(today, weekStartDay);
    return {
        weekOffset: Math.round(daysBetween(thisWeekStart, targetWeekStart) / DAYS_PER_WEEK),
        dayIndex: daysBetween(targetWeekStart, target),
    };
};
