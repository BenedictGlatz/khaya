import { useCallback, useState } from 'react';
import { DAYS_PER_WEEK } from '@core/constants';
import { loadStepsDays, loadStepsGoal, saveStepsDay } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { NO_STEPS, normalizeStepsGoal } from '@core/utils/steps';
import type { StepsDay } from '@core/utils/steps';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/** What {@link useSteps} hands the steps card and its tile. */
export interface StepsState {
    today: ISODate;
    /** The last seven days, today last. */
    dates: ISODate[];
    /** What was walked and cycled on one of them. */
    dayOf: (date: ISODate) => StepsDay;
    /** The daily goal in steps. */
    goal: number;
    /** Notes a day's steps and cycling; it shows at once. */
    save: (date: ISODate, day: StepsDay) => Promise<boolean>;
}

/**
 * The steps and the cycling of the last seven days, for Start's steps card (#542). They are kept in the
 * days' tracking data, which the web app syncs.
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The days, the goal and how to note a day
 */
export const useSteps = (today: ISODate): StepsState => {
    const [days, setDays] = useState<Partial<Record<ISODate, StepsDay>>>({});
    const [goal, setGoal] = useState(() => normalizeStepsGoal(null));
    const dates = Array.from({ length: DAYS_PER_WEEK }, (_, index) => toLocalISODate(addDays(fromLocalISODate(today), index + 1 - DAYS_PER_WEEK)));
    const range = dates.join();

    useLoadWhenShown(useCallback(() => {
        let isWanted = true;
        void Promise.all([loadStepsDays(range.split(',')), loadStepsGoal()]).then(([storedDays, storedGoal]) => {
            if (!isWanted) return;
            setDays(storedDays);
            setGoal(storedGoal);
        });
        return () => { isWanted = false; };
    }, [range]));

    return {
        today, dates, goal,
        dayOf: date => days[date] ?? NO_STEPS,
        save: (date, day) => {
            setDays(before => ({ ...before, [date]: day }));
            return saveStepsDay(date, day);
        },
    };
};
