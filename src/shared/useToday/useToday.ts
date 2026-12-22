import { useState } from 'react';
import type { ISODate } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { useAppResume } from '@shared/useAppResume';

/**
 * Today's date, which moves on when the app comes back to the front on another day:
 * a home-screen app left open overnight is not started again in the morning.
 * @returns Today, as 'YYYY-MM-DD'
 */
export const useToday = (): ISODate => {
    const [today, setToday] = useState(() => toLocalISODate(new Date()));
    useAppResume(() => setToday(toLocalISODate(new Date())));
    return today;
};
