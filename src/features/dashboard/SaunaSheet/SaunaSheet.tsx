import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { SaunaDay } from '@features/dashboard/SaunaCard';
import strings from '@features/dashboard/SaunaCard/SaunaCard.i18n';
import type { SaunaState } from '@features/dashboard/useSauna';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';

/** Props of {@link SaunaSheet}. */
export interface SaunaSheetProps {
    visible: boolean;
    sauna: SaunaState;
    onOpenSettings: () => void;
    onClose: () => void;
}

/**
 * Today's sauna to change, from its small tile (#433). Each tap is saved at once.
 * @param props - Component props, see {@link SaunaSheetProps}
 * @returns The sheet
 */
const SaunaSheet = ({ visible, sauna, onOpenSettings, onClose }: SaunaSheetProps): ReactElement => {
    const { t } = useTranslations(strings);
    return (
        <BottomSheet visible={visible} onClose={onClose} testID="sauna-sheet">
            <SheetHeader title={t('sheetTitle')} onClose={onClose} closeTestID="sauna-sheet-close" />
            <View style={styles.content}>
                <SaunaDay sauna={sauna} testIDPrefix="sauna-sheet" />
                <Button title={t('settings')} onPress={onOpenSettings} variant="secondary" compact testID="sauna-sheet-settings" />
            </View>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 16,
        gap: 16,
    },
});

export default SaunaSheet;
