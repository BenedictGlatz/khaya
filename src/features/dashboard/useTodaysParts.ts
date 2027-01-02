import { useCallback, useEffect, useState } from 'react';
import { lossReasonOf } from '@core/score';
import type { LossReason, PartPoints } from '@core/score';
import { loadAllDailyData, loadDayParts, onDayChange } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/** Where today's points come from, and why some would not count. */
export interface TodaysParts {
    parts: PartPoints[];
    reason: LossReason;
}

/**
 * Where today's points come from, for Start's tree card (#563). It follows the day.
 * @returns The parts, or null as long as there are none
 */
export const useTodaysParts = (): TodaysParts | null => {
    const [todays, setTodays] = useState<TodaysParts | null>(null);
    const load = useCallback((): void => {
        void Promise.all([loadDayParts(), loadAllDailyData()]).then(([partsOfDays, days]) => {
            const today = toLocalISODate(new Date());
            const parts = partsOfDays[today];
            setTodays(parts ? { parts, reason: lossReasonOf(days[today], today, today) } : null);
        });
    }, []);
    useLoadWhenShown(load);
    useEffect(() => onDayChange(load), [load]);
    return todays;
};
