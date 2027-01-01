import { useCallback, useEffect, useState } from 'react';
import { loadAllDailyData, loadTreeRecords, onTreeChange } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { SMOKE_FREE_BONUS_ID, SMOKE_FREE_DAYS, smokeFreeDays } from '@core/tree';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

// The good news stays for a week, as nobody opens the app on just that day for sure.
const SHOWN_DAYS = 7;

/**
 * The bonus after a smoke-free month while it is new (#568).
 * @param today - Today
 * @returns Its points, or null when there is none to tell of
 */
export const useSmokeFreeBonus = (today: ISODate): number | null => {
    const [points, setPoints] = useState<number | null>(null);
    const load = useCallback((): void => {
        void Promise.all([loadTreeRecords(), loadAllDailyData()]).then(([records, days]) => {
            const bonus = records?.points[SMOKE_FREE_BONUS_ID] ?? null;
            const free = smokeFreeDays(days, today) ?? 0;
            setPoints(free >= SMOKE_FREE_DAYS && free < SMOKE_FREE_DAYS + SHOWN_DAYS ? bonus : null);
        });
    }, [today]);
    useLoadWhenShown(load);
    useEffect(() => onTreeChange(load), [load]);
    return points;
};
