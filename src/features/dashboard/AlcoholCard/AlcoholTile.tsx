import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import Tile from '@features/dashboard/Tile';
import { useAlcohol } from '@features/dashboard/useAlcohol';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import CheckCircle from '@shared/CheckCircle';
import SheetHeader from '@shared/SheetHeader';
import { PAGE_PADDING } from '@theme/surfaces';
import type { AlcoholCardProps } from './AlcoholCard';
import AlcoholDay from './AlcoholDay';
import { useDrinksText } from './useDrinksText';
import strings from './AlcoholCard.i18n';

/**
 * The alcohol as a tile (#568): the drinks of the last seven days, how today stands, and a tick for a day without. A tap
 * opens the sheet to log a drink.
 * @param props - Component props, see {@link AlcoholCardProps}
 * @returns The tile
 */
const AlcoholTile = ({ today, isPassive }: Omit<AlcoholCardProps, 'onOpenSettings'>): ReactElement => {
    const { t } = useTranslations(strings);
    const drinksText = useDrinksText();
    const alcohol = useAlcohol(today, isPassive);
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
            <BottomSheet visible={isOpen} onClose={() => setIsOpen(false)} testID="alcohol-sheet">
                <SheetHeader title={t('title')} onClose={() => setIsOpen(false)} closeTestID="alcohol-close" />
                <ScrollView style={styles.scroll} contentContainerStyle={styles.content}><AlcoholDay alcohol={alcohol} /></ScrollView>
            </BottomSheet>
        </>
    );
};

const styles = StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 8,
    },
});

export default AlcoholTile;
