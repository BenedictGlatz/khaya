import React, { useState } from 'react';
import type { ReactElement } from 'react';
import type { ISODate } from '@core/storage/types';
import { hoursAndMinutes, nightOf, sleepMinutes } from '@core/utils/sleep';
import SleepSheet from '@features/dashboard/SleepSheet';
import Tile from '@features/dashboard/Tile';
import { useSleep } from '@features/dashboard/useSleep';
import { useTranslations } from '@i18n/useTranslations';
import strings from './SleepCard.i18n';

/** Props of {@link SleepTile}. */
export interface SleepTileProps {
    today: ISODate;
    /** Whether a night without times counts as one from the usual bedtime on (#566). */
    isPassive?: boolean;
}

/**
 * The sleep as a tile (#530): how long last night was, and from when to when. A tap opens the sheet to enter it.
 * @param props - Component props, see {@link SleepTileProps}
 * @returns The tile
 */
const SleepTile = ({ today, isPassive = false }: SleepTileProps): ReactElement => {
    const { t } = useTranslations(strings);
    const sleep = useSleep(today, isPassive);
    const [isOpen, setIsOpen] = useState(false);
    const night = nightOf(sleep.dayOf(today));
    return (
        <>
            <Tile
                title={t('title')}
                value={night ? t('duration', hoursAndMinutes(sleepMinutes(night))) : sleep.assumedBedtime ?? '–'}
                note={night ? t('times', { asleep: night.asleep, awake: night.awake }) : t(sleep.assumedBedtime ? 'common:byItself' : 'noneShort')}
                onPress={() => setIsOpen(true)}
                testID="sleep-tile"
            />
            <SleepSheet visible={isOpen} initialDate={today} sleep={sleep} onClose={() => setIsOpen(false)} />
        </>
    );
};

export default SleepTile;
