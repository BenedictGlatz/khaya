import { useEffect, useState } from 'react';
import type { ISODate } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { buildWeek, positionOf } from '@features/diet/plannerWeek';
import type { PlannerDay } from '@features/diet/plannerWeek';

/** What {@link usePlannerWeek} hands the planner. */
export interface PlannerWeek {
    /** The seven days shown. */
    week: PlannerDay[];
    /** The days of a week near the one shown: -1 the previous, 1 the next. */
    weekAt: (step: number) => PlannerDay[];
    /** 0 for this week, negative for earlier, positive for later weeks. */
    weekOffset: number;
    /** Index of the selected day within {@link week}. */
    dayIndex: number;
    /** The selected day, as 'YYYY-MM-DD'. */
    selectedDate: ISODate;
    selectDay: (index: number) => void;
    previousWeek: () => void;
    nextWeek: () => void;
    goToToday: () => void;
    goToDate: (date: ISODate) => void;
}

// The day last selected, kept outside the component for the rest of the app
// session: when a sync brings new data, every screen is mounted afresh, and the
// planner must stay on the day it showed rather than jump back to today. Only
// kept for the calendar day it was chosen on: the next day the planner opens on
// today again.
let rememberedDay: { date: ISODate; chosenOn: ISODate } | null = null;

/**
 * Forgets the remembered day, so the next planner opens on today. For tests,
 * which mount the planner many times in one session.
 */
export const forgetPlannerDay = (): void => {
    rememberedDay = null;
};

/**
 * Which week the planner shows and which day of it is selected. It opens on
 * today, or on the day selected before if the planner was only mounted afresh
 * the same day (after a sync). When the user's first weekday changes, the same
 * date stays selected.
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday
 * @returns The week, the selection, and the moves between them
 */
export const usePlannerWeek = (weekStartDay: number): PlannerWeek => {
    const today = new Date();
    const todayDate = toLocalISODate(today);
    const [position, setPosition] = useState(() => {
        const startDate = rememberedDay?.chosenOn === todayDate ? rememberedDay.date : todayDate;
        return positionOf(startDate, weekStartDay, today);
    });

    // The selection is a week offset and an index, both relative to the first
    // weekday. When that changes, re-find the selected date under the new one;
    // adjusted while rendering rather than in an effect.
    const [positionedFor, setPositionedFor] = useState(weekStartDay);
    let current = position;
    if (positionedFor !== weekStartDay) {
        const selected = buildWeek(positionedFor, position.weekOffset, today)[position.dayIndex]?.date ?? toLocalISODate(today);
        current = positionOf(selected, weekStartDay, today);
        setPositionedFor(weekStartDay);
        setPosition(current);
    }

    const week = buildWeek(weekStartDay, current.weekOffset, today);
    const goToDate = (date: ISODate): void => setPosition(positionOf(date, weekStartDay, new Date()));
    const selectedDate = week[current.dayIndex]?.date ?? todayDate;
    useEffect(() => {
        rememberedDay = { date: selectedDate, chosenOn: todayDate };
    }, [selectedDate, todayDate]);

    return {
        week,
        weekAt: step => buildWeek(weekStartDay, current.weekOffset + step, today),
        weekOffset: current.weekOffset,
        dayIndex: current.dayIndex,
        selectedDate,
        selectDay: index => setPosition(previous => ({ ...previous, dayIndex: index })),
        previousWeek: () => setPosition(previous => ({ ...previous, weekOffset: previous.weekOffset - 1 })),
        nextWeek: () => setPosition(previous => ({ ...previous, weekOffset: previous.weekOffset + 1 })),
        goToToday: () => goToDate(toLocalISODate(new Date())),
        goToDate,
    };
};
