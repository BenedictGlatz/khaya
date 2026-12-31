import { useCallback, useState } from 'react';
import { loadIsMissed, saveIsMissed } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import type { AssumedCard } from '@core/utils/assumedCards';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/** What a passive card counts as reached by itself, and the way to say it was not so (#565). */
export interface Assumption {
    /** Whether the card still ticks itself off for the day. */
    holds: boolean;
    /** Takes the tick away or puts it back, saved at once. */
    toggle: () => void;
}

/**
 * Whether the day's goal of a passive card counts as reached until the user says otherwise (#565).
 * @param date - The day, as 'YYYY-MM-DD'
 * @param card - The card
 * @returns The assumption and how to take it back
 */
export const useAssumption = (date: ISODate, card: AssumedCard): Assumption => {
    const [holds, setHolds] = useState(true);
    useLoadWhenShown(useCallback(() => {
        void loadIsMissed(date, card).then(missed => setHolds(!missed));
    }, [date, card]));
    const toggle = (): void => {
        void saveIsMissed(date, card, holds);
        setHolds(!holds);
    };
    return { holds, toggle };
};
