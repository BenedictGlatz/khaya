/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatLitres } from '@core/utils/water';
import type { WaterState } from '@features/dashboard/useWater';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';
import Stepper from '@shared/Stepper';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './WaterAmountSheet.i18n';

/** Props of {@link WaterAmountSheet}. */
export interface WaterAmountSheetProps {
    visible: boolean;
    water: WaterState;
    onClose: () => void;
}

/**
 * Asks how much was drunk on a day whose goal was not reached (#612), in litres, a glass at a time. Each step is saved at once,
 * and it can be closed without an answer.
 * @param props - Component props, see {@link WaterAmountSheetProps}
 * @returns The sheet
 */
const WaterAmountSheet = ({ visible, water, onClose }: WaterAmountSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    return (
        <BottomSheet visible={visible} onClose={onClose} testID="water-amount-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="water-amount-close" />
            <View style={styles.content}>
                <View style={styles.stepper}>
                    <Stepper
                        value={formatLitres(water.glasses, language)} unit={t('unit')}
                        onDecrease={water.removeGlass} onIncrease={water.addGlass} canDecrease={water.glasses > 0}
                        decreaseLabel={t('less')} increaseLabel={t('more')} testID="water-amount"
                    />
                </View>
                <Text style={styles.goal}>{t('goal', { litres: formatLitres(water.goal, language) })}</Text>
                <Button title={t('done')} onPress={onClose} testID="water-amount-done" />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 8,
        gap: 16,
    },
    stepper: {
        alignItems: 'center',
    },
    goal: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
    },
});

export default WaterAmountSheet;
