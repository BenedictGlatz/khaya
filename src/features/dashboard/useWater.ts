import { useCallback, useEffect, useRef, useState } from 'react';
import { loadBodyWeight, loadSaunaDay, loadSaunaDaysOn, loadSaunaWeekdays, loadWaterGlasses, loadWaterActivityOn, loadWaterGoal, saveSaunaDay, saveWaterGlasses } from '@core/storage';
import { DEFAULT_WATER_GOAL_GLASSES, WATER_FILL_STEP_MS } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { activityExtraGlasses, waterGoalForDay } from '@core/utils/water';
import { weekdayOf } from '@core/utils/weekdays';

/** The way to a count further off, up to the goal or down to none, shown glass by glass. */
export interface WaterRun {
    /** The glasses it ends at. */
    target: number;
    /** How long it takes, in ms. */
    durationMs: number;
}

/** What {@link useWater} hands the water card. */
export interface WaterState {
    /** The glasses drunk on the day. */
    glasses: number;
    /** While filling up or emptying: where to, else null. */
    run: WaterRun | null;
    /** The day's goal in glasses: the user's or the recommended one, more on a sauna day and with strenuous hours. */
    goal: number;
    /** How many glasses of the goal are for the day's activity (#421). */
    activityExtra: number;
    /** Whether the day is a sauna day, or null while the card does not offer them. */
    saunaDay: boolean | null;
    /** Reads the day's glasses and the goal again. */
    reload: () => Promise<void>;
    /** One more glass, saved at once. */
    addGlass: () => void;
    /** One glass back, never below none. */
    removeGlass: () => void;
    /** Everything up to the goal: saved at once, shown glass by glass (#368). */
    fillUp: () => void;
    /** Every glass back: saved at once, shown running down (#386). */
    empty: () => void;
    /** Marks the day as a sauna day, or takes the mark away. */
    toggleSaunaDay: () => void;
}

// What the goal is worked out from, as stored.
interface GoalParts {
    ownGoal: number | null;
    weight: number | null;
    offersSauna: boolean;
    saunaDay: boolean;
    /** Whether the day is one of the weekly sauna days. */
    weeklySauna: boolean;
    countsActivity: boolean;
}

const NO_GOAL_PARTS: GoalParts = { ownGoal: DEFAULT_WATER_GOAL_GLASSES, weight: null, offersSauna: false, saunaDay: false, weeklySauna: false, countsActivity: false };

/**
 * The water drunk on a day and its goal, for Start's water card (#257, #368). A tap shows at once
 * and is saved in the background, in the day's tracking data, which the web app syncs.
 * @param date - The day, as 'YYYY-MM-DD'
 * @param strenuousHours - The day's strenuous hours, which raise the goal unless switched off (#421)
 * @returns The glasses, the goal and how to change them
 */
export const useWater = (date: ISODate, strenuousHours = 0): WaterState => {
    // The glasses shown; while filling up or emptying they run after the saved count below.
    const [shownGlasses, setShownGlasses] = useState(0);
    const [run, setRun] = useState<WaterRun | null>(null);
    const [parts, setParts] = useState<GoalParts>(NO_GOAL_PARTS);
    // The latest saved count, so quick taps each build on the one before.
    const glassesRef = useRef(0);
    // The count on screen, so emptying in the middle of filling up runs on from there.
    const shownRef = useRef(0);
    const fillTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    const isSaunaDay = parts.offersSauna && parts.saunaDay;
    const countedHours = parts.countsActivity ? strenuousHours : 0;
    const goal = waterGoalForDay(parts.ownGoal, parts.weight, isSaunaDay, countedHours);

    const show = useCallback((glasses: number): void => {
        shownRef.current = glasses;
        setShownGlasses(glasses);
    }, []);
    const stopFilling = useCallback((): void => {
        if (fillTimer.current !== null) clearInterval(fillTimer.current);
        fillTimer.current = null;
        setRun(null);
    }, []);
    useEffect(() => stopFilling, [stopFilling]);

    const reload = useCallback(async (): Promise<void> => {
        const [drunk, chosenSauna, ownGoal, weight, offersSauna, saunaWeekdays, countsActivity] = await Promise.all([
            loadWaterGlasses(date), loadSaunaDay(date), loadWaterGoal(), loadBodyWeight(), loadSaunaDaysOn(), loadSaunaWeekdays(), loadWaterActivityOn(),
        ]);
        stopFilling();
        glassesRef.current = drunk;
        show(drunk);
        const weeklySauna = saunaWeekdays.includes(weekdayOf(date));
        // The day's own choice wins over the weekly sauna days (#399).
        setParts({ ownGoal, weight, offersSauna, saunaDay: chosenSauna ?? weeklySauna, weeklySauna, countsActivity });
    }, [date, show, stopFilling]);

    const save = (glasses: number): void => {
        glassesRef.current = Math.max(0, glasses);
        void saveWaterGlasses(date, glassesRef.current);
    };
    const change = (next: number): void => {
        stopFilling();
        save(next);
        show(glassesRef.current);
    };

    // Saves the new count at once and shows it glass by glass, up or down.
    const runTo = (target: number): void => {
        stopFilling();
        const step = Math.sign(target - shownRef.current);
        save(target);
        if (step === 0) return;
        setRun({ target, durationMs: Math.abs(target - shownRef.current) * WATER_FILL_STEP_MS });
        fillTimer.current = setInterval(() => {
            show(shownRef.current + step);
            if (shownRef.current === target) stopFilling();
        }, WATER_FILL_STEP_MS);
    };
    const fillUp = (): void => {
        if (glassesRef.current < goal) runTo(goal);
    };

    const toggleSaunaDay = (): void => {
        const saunaDay = !parts.saunaDay;
        // Only a choice against the weekly sauna days is kept: one kept without need
        // would win over a weekday picked in the settings later (#426).
        void saveSaunaDay(date, saunaDay === parts.weeklySauna ? null : saunaDay);
        setParts({ ...parts, saunaDay });
    };

    return {
        glasses: shownGlasses,
        run,
        goal,
        activityExtra: activityExtraGlasses(countedHours),
        saunaDay: parts.offersSauna ? parts.saunaDay : null,
        reload,
        addGlass: () => change(glassesRef.current + 1),
        removeGlass: () => change(glassesRef.current - 1),
        fillUp,
        empty: () => runTo(0),
        toggleSaunaDay,
    };
};
