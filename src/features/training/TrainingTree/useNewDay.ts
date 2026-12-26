import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import type { ISODate } from '@core/storage/types';

const logger = createLogger('TrainingTree');

// Kept on the device alone: the phone still plays the change of day when the computer has already seen it.
const LAST_DAY_KEY = 'training_tree_day';

/**
 * Whether the tree is seen for the first time on a day, to play the change of day once.
 * @param today - Today
 * @returns `isNewDay` until `markSeen` is called; null for the moment in which that is looked up
 */
export const useNewDay = (today: ISODate): { isNewDay: boolean | null; markSeen: () => void } => {
    const [lastDay, setLastDay] = useState<ISODate | undefined>(undefined);

    const markSeen = useCallback((): void => {
        setLastDay(today);
        AsyncStorage.setItem(LAST_DAY_KEY, today).catch((error: unknown) => logger.warn('The day of the training tree could not be stored:', error));
    }, [today]);

    useEffect(() => {
        let isGone = false;
        AsyncStorage.getItem(LAST_DAY_KEY)
            .then(stored => {
                if (isGone) return;
                // The very first look is no change of day: there was no tree before.
                if (stored === null) markSeen();
                else setLastDay(stored);
            })
            .catch((error: unknown) => {
                logger.warn('The last day of the training tree could not be read:', error);
                if (!isGone) setLastDay(today);
            });
        return () => { isGone = true; };
    // Read once; from then on this hook knows it itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, []);

    return { isNewDay: lastDay === undefined ? null : lastDay < today, markSeen };
};
