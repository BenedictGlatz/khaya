import { useCallback, useEffect, useState } from 'react';
import { refreshDayPoints } from '@core/dayPoints';
import { createLogger } from '@core/logger';
import type { PartPoints } from '@core/score';
import { loadDayParts, loadTreeRecords, onTreeChange } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { firstPlanting, pointsOfDay, treeOf } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

const logger = createLogger('usePoints');

/** The points of all days. */
export interface PointsOfDays {
    /** The day the seed was planted, from which on days earn points; null while loading or without one. */
    plantedOn: ISODate | null;
    /** What a day earned, 0 for one without points. */
    pointsOn: (date: ISODate) => number;
    /** Where the points of a day come from, for the days that kept it. */
    parts: Readonly<Partial<Record<ISODate, PartPoints[]>>>;
    /** What waits to be poured. */
    waiting: number;
}

/**
 * The points the days earned for the tree, for their page (#563).
 * @returns The points; they follow a change while the page is open
 */
export const usePoints = (): PointsOfDays => {
    const [plantedOn, setPlantedOn] = useState<ISODate | null>(null);
    const [points, setPoints] = useState<Readonly<Record<ISODate, number>>>({});
    const [parts, setParts] = useState<PointsOfDays['parts']>({});
    const [waiting, setWaiting] = useState(0);
    const load = useCallback((): void => {
        const read = async (): Promise<void> => {
            const now = new Date();
            await refreshDayPoints(now);
            const [records, partsOfDays] = await Promise.all([loadTreeRecords(), loadDayParts()]);
            setParts(partsOfDays);
            setWaiting(records ? treeOf(records, toLocalISODate(now)).waitingPoints : 0);
            const planting = firstPlanting(records?.plantings ?? {});
            setPlantedOn(planting && toLocalISODate(new Date(planting.plantedAt)));
            setPoints(records?.points ?? {});
        };
        read().catch((error: unknown) => logger.error('Loading the points failed:', error));
    }, []);
    useLoadWhenShown(load);
    useEffect(() => onTreeChange(load), [load]);
    return { plantedOn, pointsOn: date => pointsOfDay(points[date]), parts, waiting };
};
