import { useCallback, useEffect, useState } from 'react';
import { loadMissedPoints, onDayChange } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/**
 * What a day with smoking would have given for the tree (#568). It follows the day, as the points are worked out a moment after
 * each change.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns The points, or null on a smoke-free day and without a tree
 */
export const useMissedPoints = (date: ISODate): number | null => {
    const [points, setPoints] = useState<number | null>(null);
    const load = useCallback((): void => { void loadMissedPoints(date).then(setPoints); }, [date]);
    useLoadWhenShown(load);
    useEffect(() => onDayChange(load), [load]);
    return points;
};
