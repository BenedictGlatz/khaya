import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import Tile from '@features/dashboard/Tile';
import { useHeart } from '@features/dashboard/useHeart';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import { PAGE_PADDING } from '@theme/surfaces';
import type { HeartCardProps } from './HeartCard';
import HeartDetails from './HeartDetails';
import PulseLine from './PulseLine';
import strings from './HeartCard.i18n';

const LINE = { width: 56, height: 40 } as const;

/**
 * The heart as a tile (#556): the pulse, where it lies and its line. A tap opens the sheet with the rest.
 * @param props - Component props, see {@link HeartCardProps}
 * @returns The tile
 */
const HeartTile = ({ today }: HeartCardProps): ReactElement => {
    const { t } = useTranslations(strings);
    const heart = useHeart(today);
    const [isOpen, setIsOpen] = useState(false);
    const close = (): void => setIsOpen(false);
    const { summary } = heart;
    const { level, pulse } = summary;
    return (
        <>
            <Tile
                title={t('title')}
                value={pulse === null ? '–' : t('pulse', { pulse })}
                note={t(`${level}Short`)}
                noteAccent={level === 'good'}
                action={pulse === null ? undefined : <PulseLine summary={summary} {...LINE} strokeWidth={2.5} />}
                onPress={() => setIsOpen(true)}
                testID="heart-tile"
            />
            <BottomSheet visible={isOpen} onClose={close} avoidKeyboard testID="heart-sheet">
                <SheetHeader title={t('title')} onClose={close} closeTestID="heart-close" />
                <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <HeartDetails heart={heart} onLeave={close} />
                </ScrollView>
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
        paddingBottom: 16,
    },
});

export default HeartTile;
