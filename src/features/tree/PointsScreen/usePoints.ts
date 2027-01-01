import { useCallback, useEffect, useState } from 'react';
import { refreshDayPoints } from '@core/dayPoints';
import { createLogger } from '@core/logger';
import type { DayScore } from '@core/score';
import { loadTreeRecords, onTreeChange } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { firstPlanting, pointsOfDay } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

const logger = createLogger('usePoints');

/** The points of all days. */
export interface PointsOfDays {
    /** The day the seed was planted, from which on days earn points; null while loading or without one. */
    plantedOn: ISODate | null;
    /** What a day earned, 0 for one without points. */
    pointsOn: (date: ISODate) => number;
    /** What the points of today and the two days before consist of. */
    scores: Readonly<Partial<Record<ISODate, DayScore>>>;
}

/**
 * The points the days earned for the tree, for their page (#563).
 * @returns The points; they follow a change while the page is open
 */
export const usePoints = (): PointsOfDays => {
    const [plantedOn, setPlantedOn] = useState<ISODate | null>(null);
    const [points, setPoints] = useState<Readonly<Record<ISODate, number>>>({});
    const [scores, setScores] = useState<PointsOfDays['scores']>({});
    const load = useCallback((): void => {
        const read = async (): Promise<void> => {
            setScores(await refreshDayPoints(new Date()));
            const records = await loadTreeRecords();
            const planting = firstPlanting(records?.plantings ?? {});
            setPlantedOn(planting && toLocalISODate(new Date(planting.plantedAt)));
            setPoints(records?.points ?? {});
        };
        read().catch((error: unknown) => logger.error('Loading the points failed:', error));
    }, []);
    useLoadWhenShown(load);
    useEffect(() => onTreeChange(load), [load]);
    return { plantedOn, pointsOn: date => pointsOfDay(points[date]), scores };
};
