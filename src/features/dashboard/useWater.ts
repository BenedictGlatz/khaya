import { useCallback, useEffect, useRef, useState } from 'react';
import { loadBodyWeight, loadSaunaDay, loadSaunaDaysOn, loadWaterGlasses, loadWaterGoal, saveSaunaDay, saveWaterGlasses } from '@core/storage';
import { DEFAULT_WATER_GOAL_GLASSES, WATER_FILL_STEP_MS } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { waterGoalForDay } from '@core/utils/water';

/** What {@link useWater} hands the water card. */
export interface WaterState {
    /** The glasses drunk on the day. */
    glasses: number;
    /** The day's goal in glasses: the user's or the recommended one, more on a sauna day. */
    goal: number;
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
    /** Marks the day as a sauna day, or takes the mark away. */
    toggleSaunaDay: () => void;
}

// What the goal is worked out from, as stored.
interface GoalParts {
    ownGoal: number | null;
    weight: number | null;
    offersSauna: boolean;
    saunaDay: boolean;
}

const NO_GOAL_PARTS: GoalParts = { ownGoal: DEFAULT_WATER_GOAL_GLASSES, weight: null, offersSauna: false, saunaDay: false };

/**
 * The water drunk on a day and its goal, for Start's water card (#257, #368). A tap shows at once
 * and is saved in the background, in the day's tracking data, which the web app syncs.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns The glasses, the goal and how to change them
 */
export const useWater = (date: ISODate): WaterState => {
    // The glasses shown; while filling up they run after the saved count below.
    const [shownGlasses, setShownGlasses] = useState(0);
    const [parts, setParts] = useState<GoalParts>(NO_GOAL_PARTS);
    // The latest saved count, so quick taps each build on the one before.
    const glassesRef = useRef(0);
    const fillTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    const isSaunaDay = parts.offersSauna && parts.saunaDay;
    const goal = waterGoalForDay(parts.ownGoal, parts.weight, isSaunaDay);

    const stopFilling = useCallback((): void => {
        if (fillTimer.current !== null) clearInterval(fillTimer.current);
        fillTimer.current = null;
    }, []);
    useEffect(() => stopFilling, [stopFilling]);

    const reload = useCallback(async (): Promise<void> => {
        const [drunk, saunaDay, ownGoal, weight, offersSauna] = await Promise.all([
            loadWaterGlasses(date), loadSaunaDay(date), loadWaterGoal(), loadBodyWeight(), loadSaunaDaysOn(),
        ]);
        stopFilling();
        glassesRef.current = drunk;
        setShownGlasses(drunk);
        setParts({ ownGoal, weight, offersSauna, saunaDay });
    }, [date, stopFilling]);

    const save = (glasses: number): void => {
        glassesRef.current = Math.max(0, glasses);
        void saveWaterGlasses(date, glassesRef.current);
    };
    const change = (next: number): void => {
        stopFilling();
        save(next);
        setShownGlasses(glassesRef.current);
    };

    const fillUp = (): void => {
        if (glassesRef.current >= goal) return;
        stopFilling();
        let shown = glassesRef.current;
        save(goal);
        fillTimer.current = setInterval(() => {
            shown += 1;
            setShownGlasses(shown);
            if (shown >= goal) stopFilling();
        }, WATER_FILL_STEP_MS);
    };

    const toggleSaunaDay = (): void => {
        void saveSaunaDay(date, !parts.saunaDay);
        setParts({ ...parts, saunaDay: !parts.saunaDay });
    };

    return {
        glasses: shownGlasses,
        goal,
        saunaDay: parts.offersSauna ? parts.saunaDay : null,
        reload,
        addGlass: () => change(glassesRef.current + 1),
        removeGlass: () => change(glassesRef.current - 1),
        fillUp,
        toggleSaunaDay,
    };
};
