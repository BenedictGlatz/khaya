import { useEffect, useState } from 'react';
import { getMealPlanForDate } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { createLogger } from '@core/logger';
import { averagePlannedDay, sumDay } from '@features/diet/plannerTotals';
import type { MacroTotals } from '@features/diet/plannerTotals';

const logger = createLogger('useWeekAverage');

const ZERO: MacroTotals = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/**
 * The average planned day of a week, counting only days with something planned.
 * @param dates - The week's days, as 'YYYY-MM-DD'
 * @param changeMarker - Anything that changes when a meal was added or removed, so the average is redone
 * @returns The average day's totals
 */
export const useWeekAverage = (dates: readonly ISODate[], changeMarker: unknown): MacroTotals => {
    const [average, setAverage] = useState<MacroTotals>(ZERO);
    // The dependency is the week's dates as one string, since a new array arrives each render.
    const weekKey = dates.join(',');

    useEffect(() => {
        let isCurrent = true;
        const load = async (): Promise<void> => {
            const plans = await Promise.all(weekKey.split(',').map(date => getMealPlanForDate(date)));
            if (isCurrent) setAverage(averagePlannedDay(plans.map(sumDay)));
        };
        load().catch(error => logger.error('Failed to load the week:', error));
        return () => {
            isCurrent = false;
        };
    }, [weekKey, changeMarker]);

    return average;
};
