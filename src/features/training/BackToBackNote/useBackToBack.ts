import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { backToBack } from '@core/training';
import type { BackToBack, Exercise, TrainingSplit } from '@core/training';

const logger = createLogger('BackToBackNote');

// Kept on the device alone, as `training_plan_intro`: it only says what was closed here.
const CLOSED_KEY = 'training_tired_closed';

/**
 * The hint about two trainings in a row that demand the same muscle a lot, unless it was closed.
 * @param split - The plan
 * @param exerciseById - Every exercise by its id
 * @returns The two trainings to tell about, or null, and what closes the hint for good
 */
export const useBackToBack = (split: TrainingSplit, exerciseById: ReadonlyMap<string, Exercise>): { pair: BackToBack | null; close: () => void } => {
    // Null until it is looked up: rather a moment later than for a moment only.
    const [closed, setClosed] = useState<ReadonlySet<string> | null>(null);
    useEffect(() => {
        let isGone = false;
        AsyncStorage.getItem(CLOSED_KEY)
            .then(stored => {
                const keys: unknown = stored ? JSON.parse(stored) : [];
                if (!isGone) setClosed(new Set(Array.isArray(keys) ? keys.map(String) : []));
            })
            // Rather no hint than one that comes back every time.
            .catch((error: unknown) => logger.warn('The closed hints could not be read:', error));
        return () => { isGone = true; };
    }, []);
    const pairs = useMemo(() => backToBack(split, exerciseById), [split, exerciseById]);
    // All that apply now: the next one must not take the place of the one just closed.
    const close = useCallback((): void => {
        const all = [...new Set([...(closed ?? []), ...pairs.map(({ key }) => key)])];
        setClosed(new Set(all));
        AsyncStorage.setItem(CLOSED_KEY, JSON.stringify(all)).catch((error: unknown) => logger.warn('The closed hint could not be stored:', error));
    }, [closed, pairs]);
    return { pair: closed ? pairs.find(({ key }) => !closed.has(key)) ?? null : null, close };
};
