import { useCallback, useState } from 'react';
import { loadHomeCards, loadSunscreenMonths } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';
import { DEFAULT_HOME_CARDS, homeCardGroup, homeCardRows } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCards } from '@core/utils/homeCards';

/** What {@link useHomeCards} hands Start. */
export interface ShownHomeCards {
    /** The cards to show, row by row. */
    rows: HomeCardKey[][];
    isShown: (card: HomeCardKey) => boolean;
    /** Whether the card ticks itself off (#565). */
    isPassive: (card: HomeCardKey) => boolean;
    /** Whether a row holds small tiles; such rows sit closer together than whole sections. */
    isTileRow: (row: readonly HomeCardKey[] | undefined) => boolean;
    reload: () => Promise<void>;
}

/**
 * Which cards Start shows today, and how (#257, #565). The sunscreen card stays away outside its months (#557).
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The cards by rows, and how each works
 */
export const useHomeCards = (today: ISODate): ShownHomeCards => {
    const [cards, setCards] = useState<HomeCards>(DEFAULT_HOME_CARDS);
    const [sunscreenMonths, setSunscreenMonths] = useState<readonly number[]>([]);
    const reload = useCallback(async (): Promise<void> => {
        const [storedCards, months] = await Promise.all([loadHomeCards(), loadSunscreenMonths()]);
        setCards(storedCards);
        setSunscreenMonths(months);
    }, []);
    const isInSeason = sunscreenMonths.includes(fromLocalISODate(today).getMonth() + 1);
    const shown = isInSeason ? cards : { ...cards, hidden: [...cards.hidden, 'sunscreen' as const] };
    return {
        rows: homeCardRows(shown),
        isShown: card => !shown.hidden.includes(card),
        isPassive: card => homeCardGroup(cards, card) === 'passive',
        isTileRow: row => row?.some(card => cards.compact?.includes(card)) ?? false,
        reload,
    };
};
