import { useCallback, useRef, useState } from 'react';
import { loadWaterGlasses, loadWaterGoal, saveWaterGlasses } from '@core/storage';
import { DEFAULT_WATER_GOAL_GLASSES } from '@core/constants';
import type { ISODate } from '@core/storage/types';

/** What {@link useWater} hands the water card. */
export interface WaterState {
    /** The glasses drunk on the day. */
    glasses: number;
    /** The daily goal in glasses. */
    goal: number;
    /** Reads the day's glasses and the goal again. */
    reload: () => Promise<void>;
    /** One more glass, saved at once. */
    addGlass: () => void;
    /** One glass back, never below none. */
    removeGlass: () => void;
}

/**
 * The water drunk on a day and the daily goal, for Start's water card (#257). A tap shows at once
 * and is saved in the background, in the day's tracking data, which the web app syncs.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns The glasses, the goal and how to change them
 */
export const useWater = (date: ISODate): WaterState => {
    const [glasses, setGlasses] = useState(0);
    const [goal, setGoal] = useState(DEFAULT_WATER_GOAL_GLASSES);
    // The latest count, so quick taps each build on the one before.
    const glassesRef = useRef(0);

    const reload = useCallback(async (): Promise<void> => {
        const [drunk, dailyGoal] = await Promise.all([loadWaterGlasses(date), loadWaterGoal()]);
        glassesRef.current = drunk;
        setGlasses(drunk);
        setGoal(dailyGoal);
    }, [date]);

    const change = (next: number): void => {
        glassesRef.current = Math.max(0, next);
        setGlasses(glassesRef.current);
        void saveWaterGlasses(date, glassesRef.current);
    };

    return {
        glasses,
        goal,
        reload,
        addGlass: () => change(glassesRef.current + 1),
        removeGlass: () => change(glassesRef.current - 1),
    };
};
