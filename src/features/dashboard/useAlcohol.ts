import { useCallback, useState } from 'react';
import { DAYS_PER_WEEK } from '@core/constants';
import { addAlcoholDrink, loadAlcoholDays, removeAlcoholDrink, saveNoAlcohol } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { NO_ALCOHOL_NOTED, alcoholFactor, alcoholGrams, alcoholRisk } from '@core/utils/alcohol';
import type { AlcoholDay, AlcoholDrink, AlcoholRisk, LoggedDrink } from '@core/utils/alcohol';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import type { TickState } from '@core/utils/tickCards';

/** What {@link useAlcohol} hands the alcohol card and its tile. */
export interface AlcoholState {
    /** How today stands: `missed` with a drink. */
    state: TickState;
    today: AlcoholDay;
    /** The last seven days, today last, with how many drinks each had. */
    week: { date: ISODate; count: number }[];
    /** All drinks of those days, their pure alcohol in g, and how risky that is. */
    count: number;
    grams: number;
    risk: AlcoholRisk;
    /** What alcohol leaves of today's points for the tree, 0 to 1. */
    dayShare: number;
    /** Ticks that nothing was drunk today, or takes that back. */
    toggleNone: () => void;
    add: (drink: AlcoholDrink) => void;
    /** Takes the last drink of today back. */
    undo: () => void;
}

// Unique across the user's devices, which add to the same day.
const newDrinkId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * The alcohol of the last seven days, for Start's alcohol card (#568), kept in the days' tracking data, which the web app
 * syncs. A change shows at once and is saved in the background.
 * @param date - Today, as 'YYYY-MM-DD'
 * @param isPassive - Whether a day without an entry counts as one without alcohol (#565)
 * @returns The days and how to change today
 */
export const useAlcohol = (date: ISODate, isPassive: boolean): AlcoholState => {
    const [days, setDays] = useState<Partial<Record<ISODate, AlcoholDay>>>({});
    const dates = Array.from({ length: DAYS_PER_WEEK }, (_unused, index) => toLocalISODate(addDays(fromLocalISODate(date), index + 1 - DAYS_PER_WEEK)));
    const range = dates.join();
    useLoadWhenShown(useCallback(() => {
        void loadAlcoholDays(range.split(',')).then(setDays);
    }, [range]));

    const dayOf = (day: ISODate): AlcoholDay => days[day] ?? NO_ALCOHOL_NOTED;
    const today = dayOf(date);
    const showToday = (next: AlcoholDay): void => setDays({ ...days, [date]: next });
    const week = dates.map(dayOf);
    const grams = alcoholGrams(week);

    const stateOfToday = (): TickState => {
        if (today.drinks.length > 0) return 'missed';
        if (today.isNoneNoted) return 'done';
        return isPassive ? 'assumed' : 'open';
    };
    return {
        state: stateOfToday(),
        today,
        week: dates.map(day => ({ date: day, count: dayOf(day).drinks.length })),
        count: week.reduce((total, day) => total + day.drinks.length, 0),
        grams,
        risk: alcoholRisk(grams),
        dayShare: alcoholFactor(week),
        toggleNone: () => {
            showToday({ drinks: [], isNoneNoted: !today.isNoneNoted });
            void saveNoAlcohol(date, !today.isNoneNoted);
        },
        add: drink => {
            const logged: LoggedDrink = { id: newDrinkId(), drink };
            showToday({ drinks: [...today.drinks, logged], isNoneNoted: false });
            void addAlcoholDrink(date, logged);
        },
        undo: () => {
            const last = today.drinks[today.drinks.length - 1];
            if (!last) return;
            showToday({ ...today, drinks: today.drinks.slice(0, -1) });
            void removeAlcoholDrink(date, last.id);
        },
    };
};
