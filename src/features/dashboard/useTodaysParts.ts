import { useCallback, useEffect, useState } from 'react';
import type { PartPoints } from '@core/score';
import { loadDayParts, onDayChange } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/**
 * Where today's points come from, for Start's tree card (#563). It follows the day.
 * @returns The parts, or null as long as there are none
 */
export const useTodaysParts = (): PartPoints[] | null => {
    const [parts, setParts] = useState<PartPoints[] | null>(null);
    const load = useCallback((): void => { void loadDayParts().then(days => setParts(days[toLocalISODate(new Date())] ?? null)); }, []);
    useLoadWhenShown(load);
    useEffect(() => onDayChange(load), [load]);
    return parts;
};
