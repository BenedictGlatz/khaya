import React from 'react';
import type { ReactElement } from 'react';
import type { ISODate } from '@core/storage/types';
import type { HomeCardKey } from '@core/utils/homeCards';
import type { TickCardKey } from '@core/utils/tickCards';
import AlcoholCard, { AlcoholTile } from '@features/dashboard/AlcoholCard';
import HeartCard, { HeartTile } from '@features/dashboard/HeartCard';
import SleepCard, { SleepTile } from '@features/dashboard/SleepCard';
import StepsCard, { StepsTile } from '@features/dashboard/StepsCard';
import TickCard, { TickTile } from '@features/dashboard/TickCard';
import TreeCard, { TreeTile } from '@features/dashboard/TreeCard';

/** Props of {@link SelfLoadingCard}. */
export interface SelfLoadingCardProps {
    card: Extract<HomeCardKey, 'steps' | 'sleep' | 'heart' | 'alcohol' | 'tree'> | TickCardKey;
    today: ISODate;
    /** Whether the card ticks itself off (#565). */
    isPassive: boolean;
    /** Whether to draw the small tile instead of the card (#331). */
    isTile?: boolean;
    onOpenSettings: () => void;
    /** Opens the tree's page. */
    onOpenTree: () => void;
    /** Opens the points of the days. */
    onOpenPoints: () => void;
}

/**
 * One of Start's cards that load what they show themselves, so that the screen only has to say the day.
 * @param props - Component props, see {@link SelfLoadingCardProps}
 * @returns The card or its tile
 */
const SelfLoadingCard = ({ card, today, isPassive, isTile = false, onOpenSettings, onOpenTree, onOpenPoints }: SelfLoadingCardProps): ReactElement => {
    switch (card) {
        case 'steps':
            return isTile ? <StepsTile today={today} isPassive={isPassive} /> : <StepsCard today={today} isPassive={isPassive} onOpenSettings={onOpenSettings} />;
        case 'sleep':
            return isTile ? <SleepTile today={today} isPassive={isPassive} /> : <SleepCard today={today} isPassive={isPassive} />;
        case 'heart':
            return isTile ? <HeartTile today={today} /> : <HeartCard today={today} />;
        case 'alcohol':
            return isTile ? <AlcoholTile today={today} isPassive={isPassive} /> : <AlcoholCard today={today} isPassive={isPassive} onOpenSettings={onOpenSettings} />;
        case 'tree':
            return isTile ? <TreeTile onOpen={onOpenTree} onOpenPoints={onOpenPoints} /> : <TreeCard onOpen={onOpenTree} onOpenPoints={onOpenPoints} />;
        default: {
            const Shown = isTile ? TickTile : TickCard;
            return <Shown card={card} today={today} isPassive={isPassive} onOpenSettings={onOpenSettings} />;
        }
    }
};

export default SelfLoadingCard;
