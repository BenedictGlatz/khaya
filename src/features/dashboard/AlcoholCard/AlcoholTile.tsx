import React, { useState } from 'react';
import type { ReactElement } from 'react';
import Tile from '@features/dashboard/Tile';
import { useAlcohol } from '@features/dashboard/useAlcohol';
import { useTranslations } from '@i18n/useTranslations';
import CheckCircle from '@shared/CheckCircle';
import type { AlcoholCardProps } from './AlcoholCard';
import AlcoholSheet from './AlcoholSheet';
import { useDrinksText } from './useDrinksText';
import strings from './AlcoholCard.i18n';

/**
 * The alcohol as a tile (#568): the drinks of the last seven days, how today stands, and a tick for a day without. A tap
 * opens the sheet to log a drink.
 * @param props - Component props, see {@link AlcoholCardProps}
 * @returns The tile
 */
const AlcoholTile = ({ today }: Omit<AlcoholCardProps, 'onOpenSettings'>): ReactElement => {
    const { t } = useTranslations(strings);
    const drinksText = useDrinksText();
    const alcohol = useAlcohol(today, false);
    const [isOpen, setIsOpen] = useState(false);
    const { state } = alcohol;
    const notes = { open: t('common:stillOpen'), done: t('noneToday'), assumed: t('common:byItself'), missed: drinksText(alcohol.today.drinks) };
    // Only an open or a noted day has something to tick here; the rest is for the sheet.
    const canTick = state === 'open' || state === 'done';
    return (
        <>
            <Tile
                title={t('title')}
                value={`${alcohol.count} ${t('inWeekShort')}`}
                note={notes[state]}
                noteAccent={state === 'done'}
                action={(
                    <CheckCircle
                        checked={state === 'done' || state === 'assumed'}
                        onToggle={canTick ? alcohol.toggleNone : () => setIsOpen(true)}
                        label={t('nothing')}
                        isAssumed={state === 'assumed'}
                        quiet={state === 'missed'}
                        testID="alcohol-tile-tick"
                    />
                )}
                onPress={() => setIsOpen(true)}
                testID="alcohol-tile"
            />
            <AlcoholSheet visible={isOpen} alcohol={alcohol} onClose={() => setIsOpen(false)} />
        </>
    );
};

export default AlcoholTile;
