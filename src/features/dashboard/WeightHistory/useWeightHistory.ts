import { useCallback, useEffect, useRef, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import type { ISODate, WeightHistory } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { createLogger } from '@core/logger';
import { importHealthWeights } from '@core/healthImport';
import { WEIGHT_RECHECK_AFTER_RESUME_MS } from '@core/constants';
import { useAppResume } from '@shared/useAppResume';
import { latestChange, latestEntry, latestWeight, sortedEntries, toChartPoints } from '@features/dashboard/weightChartData';
import type { ChartPoint, WeightView } from '@features/dashboard/weightChartData';

const logger = createLogger('useWeightHistory');

/** What {@link useWeightHistory} hands the weight card. */
export interface WeightHistoryState {
    view: WeightView;
    setView: (view: WeightView) => void;
    /** The weigh-ins the current view shows, oldest first. */
    points: ChartPoint[];
    /** Every weigh-in, oldest first. */
    weighIns: ChartPoint[];
    /** The latest weigh-in, or the fallback while there is none; 0 when neither exists. */
    currentWeight: number;
    /** Change from the previous weigh-in, in kg. */
    change: number;
    /** The weight saved for today (typed in or imported), or null when today has none. */
    todayWeight: number | null;
    /** The latest weigh-in with its day, or null when there is none. */
    lastEntry: { date: ISODate; weight: number } | null;
    /** Stores a weigh-in and reloads. */
    saveEntry: (date: ISODate, weight: number) => Promise<void>;
    /** Loads again, with the weigh-ins Apple Health sent meanwhile. */
    refresh: () => Promise<void>;
}

/**
 * The weight history behind the dashboard's weight card, reloaded each time
 * the screen comes into focus or the app comes back to the foreground, after
 * adding the weigh-ins sent from Apple Health.
 * @param fallbackWeight - Shown as the current weight until the first weigh-in, e.g. the profile's
 * @returns The chart data, the current weight and its trend, and the save action
 */
export const useWeightHistory = (fallbackWeight: number): WeightHistoryState => {
    const [view, setView] = useState<WeightView>('month');
    const [history, setHistory] = useState<WeightHistory>({});

    const reload = useCallback(async (): Promise<void> => {
        try {
            // Weigh-ins sent from Apple Health first (web only; does nothing offline).
            await importHealthWeights();
            setHistory(await loadWeightHistory());
        } catch (error) {
            logger.error('Failed to load the weight history:', error);
        }
    }, []);

    useLoadWhenShown(
        useCallback(() => {
            void reload();
        }, [reload]),
    );

    // Back in the app (a minimized home-screen app does not refocus the screen):
    // reload now, and once more a little later for a weigh-in still on its way.
    const recheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useAppResume(() => {
        void reload();
        if (recheckTimer.current) clearTimeout(recheckTimer.current);
        recheckTimer.current = setTimeout(() => { void reload(); }, WEIGHT_RECHECK_AFTER_RESUME_MS);
    });
    useEffect(() => () => {
        if (recheckTimer.current) clearTimeout(recheckTimer.current);
    }, []);

    const saveEntry = async (date: ISODate, weight: number): Promise<void> => {
        if (await saveWeightEntry(date, weight)) {
            await reload();
        }
    };

    return {
        view,
        setView,
        points: toChartPoints(history, view, new Date()),
        weighIns: sortedEntries(history),
        currentWeight: latestWeight(history) ?? fallbackWeight,
        change: latestChange(history),
        todayWeight: history[toLocalISODate(new Date())]?.weight ?? null,
        lastEntry: latestEntry(history),
        saveEntry,
        refresh: reload,
    };
};
