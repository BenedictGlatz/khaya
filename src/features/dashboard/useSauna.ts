import { useCallback, useState } from 'react';
import { loadSaunaDay, loadSaunaSession, loadSaunaWeekdays, loadUsualSauna, saveSaunaDay, saveSaunaSession } from '@core/storage';
import { USUAL_SAUNA_SESSION } from '@core/constants';
import { playSound } from '@core/sound';
import type { ISODate } from '@core/storage/types';
import { sameSauna, saunaExtraGlasses } from '@core/utils/sauna';
import type { SaunaSession } from '@core/utils/sauna';
import { weekdayOf } from '@core/utils/weekdays';

/** What {@link useSauna} hands the sauna card. */
export interface SaunaState {
    /** Whether the day is a sauna day. */
    isOn: boolean;
    /** The day's session, or the one it would have. */
    session: SaunaSession;
    /** How many glasses more to drink for it, 0 on a day without. */
    extraGlasses: number;
    reload: () => Promise<void>;
    toggle: () => void;
    /** Another time or temperature for this day only. */
    change: (session: SaunaSession) => void;
}

// What the day's session is worked out from, as stored.
interface SaunaParts {
    isOn: boolean;
    /** Whether the day is one of the weekly sauna days (#399). */
    isWeekly: boolean;
    /** The day's own session, null for the usual one. */
    own: SaunaSession | null;
    usual: SaunaSession;
}

/**
 * The day's sauna for Start (#433): on by itself on the weekly days, with the usual session until
 * another one is set for the day. Each change is saved at once.
 * @param date - The day, as 'YYYY-MM-DD'
 * @param isPassive - Whether the weekly days tick themselves off; an active card starts every day unticked (#565)
 * @returns The session and how to change it
 */
export const useSauna = (date: ISODate, isPassive = true): SaunaState => {
    const [parts, setParts] = useState<SaunaParts>({ isOn: false, isWeekly: false, own: null, usual: USUAL_SAUNA_SESSION });

    const reload = useCallback(async (): Promise<void> => {
        const [chosen, own, weekdays, usual] = await Promise.all([loadSaunaDay(date), loadSaunaSession(date), loadSaunaWeekdays(), loadUsualSauna()]);
        const isWeekly = isPassive && weekdays.includes(weekdayOf(date));
        // The day's own choice wins over the weekly sauna days.
        setParts({ isOn: chosen ?? isWeekly, isWeekly, own, usual });
    }, [date, isPassive]);

    const session = parts.own ?? parts.usual;

    const toggle = (): void => {
        const isOn = !parts.isOn;
        if (isOn) playSound('sauna');
        // Only a choice against the weekly sauna days is kept: one kept without need
        // would win over a weekday picked in the settings later (#426).
        void saveSaunaDay(date, isOn === parts.isWeekly ? null : isOn);
        setParts({ ...parts, isOn });
    };
    const change = (next: SaunaSession): void => {
        const own = sameSauna(next, parts.usual) ? null : next;
        void saveSaunaSession(date, own);
        setParts({ ...parts, own });
    };

    return { isOn: parts.isOn, session, extraGlasses: saunaExtraGlasses(parts.isOn ? session : null), reload, toggle, change };
};
