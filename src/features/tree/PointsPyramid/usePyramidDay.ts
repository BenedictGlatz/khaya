import { useEffect, useState } from 'react';
import { readTodaysScore } from '@core/dayPoints';
import { createLogger } from '@core/logger';
import { onDayChange } from '@core/storage';
import { pyramidDay } from './pyramidDay';
import type { PyramidDay } from './pyramidDay';

const logger = createLogger('PointsPyramid');

/**
 * What the points pyramid shows of today (#623). It is worked out only while the pyramid is open, and follows the day.
 * @param isOpen - Whether it is open
 * @returns The day, or null as long as it is not known
 */
export const usePyramidDay = (isOpen: boolean): PyramidDay | null => {
    const [day, setDay] = useState<PyramidDay | null>(null);
    useEffect(() => {
        if (!isOpen) return undefined;
        // Of several changes in a row only the last answer counts.
        let latest = 0;
        const load = (): void => {
            const turn = ++latest;
            readTodaysScore(new Date())
                .then((score) => { if (turn === latest) setDay(score && pyramidDay(score)); })
                .catch((error: unknown) => logger.error('Reading the points failed:', error));
        };
        load();
        const stop = onDayChange(load);
        return () => {
            latest = -1;
            stop();
        };
    }, [isOpen]);
    return day;
};
