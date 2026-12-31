import { useCallback, useState } from 'react';
import { loadTick, saveTick } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { tickState, toggledTick } from '@core/utils/tickCards';
import type { TickCardKey, TickState } from '@core/utils/tickCards';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/** What {@link useTick} hands a card that is one tick a day. */
export interface TickOfDay {
    state: TickState;
    /** Whether the user said no the day before: a smoke-free day after that is something to be glad about. */
    wasMissedBefore: boolean;
    /** A tap on the tick, saved at once. */
    toggle: () => void;
    /** Says no for the day, without a tick to take away. */
    miss: () => void;
}

/**
 * The tick of a day on one of Start's cards (#557, #568), kept in the day's tracking data, which the web app syncs.
 * @param date - The day, as 'YYYY-MM-DD'
 * @param card - The card
 * @param isPassive - Whether the card ticks itself off (#565)
 * @returns How it stands and how to change it
 */
export const useTick = (date: ISODate, card: TickCardKey, isPassive: boolean): TickOfDay => {
    const [noted, setNoted] = useState<boolean | null>(null);
    const [wasMissedBefore, setWasMissedBefore] = useState(false);
    useLoadWhenShown(useCallback(() => {
        const dayBefore = toLocalISODate(addDays(fromLocalISODate(date), -1));
        void Promise.all([loadTick(date, card), loadTick(dayBefore, card)]).then(([today, before]) => {
            setNoted(today);
            setWasMissedBefore(before === false);
        });
    }, [date, card]));
    const note = (next: boolean | null): void => {
        setNoted(next);
        void saveTick(date, card, next);
    };
    return { state: tickState(noted, isPassive), wasMissedBefore, toggle: () => note(toggledTick(noted, isPassive)), miss: () => note(false) };
};
