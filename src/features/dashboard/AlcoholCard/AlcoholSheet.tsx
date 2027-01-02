import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import type { AlcoholState } from '@features/dashboard/useAlcohol';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import { PAGE_PADDING } from '@theme/surfaces';
import AlcoholDay from './AlcoholDay';
import strings from './AlcoholCard.i18n';

/** Props of {@link AlcoholSheet}. */
export interface AlcoholSheetProps {
    visible: boolean;
    alcohol: AlcoholState;
    onClose: () => void;
}

/**
 * The sheet to log today's drinks (#568).
 * @param props - Component props, see {@link AlcoholSheetProps}
 * @returns The sheet
 */
const AlcoholSheet = ({ visible, alcohol, onClose }: AlcoholSheetProps): ReactElement => {
    const { t } = useTranslations(strings);
    return (
        <BottomSheet visible={visible} onClose={onClose} testID="alcohol-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="alcohol-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}><AlcoholDay alcohol={alcohol} /></ScrollView>
        </BottomSheet>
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

export default AlcoholSheet;
