// The training calendar: how each day of a month went by the plan.
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { doneUnits } from './dayPlan';
import type { DayUnit } from './dayPlan';
import { plannedOn } from './planHistory';
import type { PlanVersion } from './planHistory';
import type { Workout } from './types';

const DAYS_IN_WEEK = 7;

/**
 * How a day went: every training done, only some, none although planned, a rest day kept, or nothing to say, which is
 * a day ahead, one from before there was a plan, and today while nothing is done.
 */
export type CalendarStatus = 'full' | 'part' | 'missed' | 'rest' | 'none';

/** One day of the calendar. */
export interface CalendarDay {
    date: ISODate;
    /** The day of the month. */
    number: number;
    status: CalendarStatus;
    isToday: boolean;
    /** What was planned, and done of it. */
    units: DayUnit[];
    /** Workouts beyond the plan, also those from before there was one. */
    extra: Workout[];
}

/**
 * One day of the calendar.
 * @param date - The day
 * @param today - Today
 * @param history - What was planned when, see `planHistory.ts`
 * @param workouts - Every workout
 * @returns The day and how it went
 */
export const calendarDay = (date: ISODate, today: ISODate, history: readonly PlanVersion[], workouts: readonly Workout[]): CalendarDay => {
    const planned = plannedOn(history, date);
    const units = doneUnits(planned ?? [], workouts, date);
    const counted = new Set(units.map(unit => unit.workout?.id));
    const extra = workouts.filter(workout => workout.date === date && workout.endedAt !== null && !counted.has(workout.id));
    const done = units.filter(unit => unit.workout).length;
    const statusOf = (): CalendarStatus => {
        if (date > today) return 'none';
        if (units.length === 0) return extra.length > 0 ? 'full' : planned ? 'rest' : 'none';
        if (done === units.length) return 'full';
        if (done > 0) return 'part';
        return date === today ? 'none' : 'missed';
    };
    return { date, number: fromLocalISODate(date).getDate(), status: statusOf(), isToday: date === today, units, extra };
};

/**
 * The dates of a month, with the empty places before the first in a grid of weeks.
 * @param month - Any date in it
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday, as set in the app
 * @returns The dates, and how many places to leave empty
 */
export const monthDates = (month: ISODate, weekStartDay: number): { blanks: number; dates: ISODate[] } => {
    const day = fromLocalISODate(month);
    const first = new Date(day.getFullYear(), day.getMonth(), 1);
    const length = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
    return {
        blanks: (first.getDay() - weekStartDay + DAYS_IN_WEEK) % DAYS_IN_WEEK,
        dates: Array.from({ length }, (_, index) => toLocalISODate(new Date(day.getFullYear(), day.getMonth(), index + 1))),
    };
};

/**
 * The seven dates of the week a date is in.
 * @param date - The date
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday
 * @returns The dates, the first day of the week first
 */
export const weekDates = (date: ISODate, weekStartDay: number): ISODate[] => {
    const day = fromLocalISODate(date);
    const back = (day.getDay() - weekStartDay + DAYS_IN_WEEK) % DAYS_IN_WEEK;
    return Array.from({ length: DAYS_IN_WEEK }, (_, index) => toLocalISODate(new Date(day.getFullYear(), day.getMonth(), day.getDate() - back + index)));
};

/**
 * How many of the trainings planned up to today were done.
 * @param days - The days, such as a month
 * @param today - Today
 * @returns Done and planned; today counts, days ahead do not
 */
export const countUnits = (days: readonly CalendarDay[], today: ISODate): { done: number; planned: number } => {
    const units = days.filter(day => day.date <= today).flatMap(day => day.units);
    return { done: units.filter(unit => unit.workout).length, planned: units.length };
};
