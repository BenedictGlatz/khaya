import { useCallback, useEffect, useRef, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import type { ISODate, WeightHistory } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { createLogger } from '@core/logger';
import { importHealthWeights } from '@core/healthImport';
import { WEIGHT_RECHECK_AFTER_RESUME_MS } from '@core/constants';
import { useAppResume } from '@shared/useAppResume';
import { latestEntry, latestWeight, sortedEntries } from '@features/dashboard/weightChartData';
import type { ChartPoint } from '@features/dashboard/weightChartData';

const logger = createLogger('useWeightHistory');

/** What {@link useWeightHistory} hands Start's card of the phase and the weight. */
export interface WeightHistoryState {
    /** Every weigh-in by its date. */
    history: WeightHistory;
    /** The same, oldest first. */
    weighIns: ChartPoint[];
    /** The latest weigh-in, or the fallback while there is none; 0 when neither exists. */
    currentWeight: number;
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
 * The weight history behind Start's card of the phase and the weight, reloaded each time
 * the screen comes into focus or the app comes back to the foreground, after
 * adding the weigh-ins sent from Apple Health.
 * @param fallbackWeight - Shown as the current weight until the first weigh-in, e.g. the profile's
 * @returns The weigh-ins, the current weight and the save action
 */
export const useWeightHistory = (fallbackWeight: number): WeightHistoryState => {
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
        history,
        weighIns: sortedEntries(history),
        currentWeight: latestWeight(history) ?? fallbackWeight,
        todayWeight: history[toLocalISODate(new Date())]?.weight ?? null,
        lastEntry: latestEntry(history),
        saveEntry,
        refresh: reload,
    };
};
