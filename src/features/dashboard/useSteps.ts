import { useCallback, useState } from 'react';
import { DAYS_PER_WEEK } from '@core/constants';
import { importHealthSteps } from '@core/healthImport';
import { createLogger } from '@core/logger';
import { loadStepsDays, loadStepsGoal, saveStepsDay } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { NO_STEPS, normalizeStepsGoal } from '@core/utils/steps';
import type { StepsDay } from '@core/utils/steps';
import { useAppResume } from '@shared/useAppResume';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

const logger = createLogger('useSteps');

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
 * days' tracking data, which the web app syncs. What is on the device
 * shows at once, and again when Apple Health sent more (#546).
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The days, the goal and how to note a day
 */
export const useSteps = (today: ISODate): StepsState => {
    const [days, setDays] = useState<Partial<Record<ISODate, StepsDay>>>({});
    const [goal, setGoal] = useState(() => normalizeStepsGoal(null));
    const dates = Array.from({ length: DAYS_PER_WEEK }, (_, index) => toLocalISODate(addDays(fromLocalISODate(today), index + 1 - DAYS_PER_WEEK)));
    const range = dates.join();

    const load = useCallback(() => {
        let isWanted = true;
        const show = async (): Promise<void> => {
            const [storedDays, storedGoal] = await Promise.all([loadStepsDays(range.split(',')), loadStepsGoal()]);
            if (!isWanted) return;
            setDays(storedDays);
            setGoal(storedGoal);
        };
        const showAndImport = async (): Promise<void> => {
            await show();
            // Web only; does nothing offline.
            if (await importHealthSteps() > 0) await show();
        };
        showAndImport().catch((error: unknown) => logger.error('Loading the steps failed:', error));
        return () => { isWanted = false; };
    }, [range]);
    useLoadWhenShown(load);
    // Back in the app, which does not show the screen anew: the Shortcut may have run meanwhile.
    useAppResume(load);

    return {
        today, dates, goal,
        dayOf: date => days[date] ?? NO_STEPS,
        save: (date, day) => {
            setDays(before => ({ ...before, [date]: day }));
            return saveStepsDay(date, day);
        },
    };
};
