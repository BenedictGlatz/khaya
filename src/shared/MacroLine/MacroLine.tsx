/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import strings from './MacroLine.i18n';

/** Props of {@link MacroLine}. */
export interface MacroLineProps {
    /** Grams of each macro; rounded for showing. */
    protein: number;
    carbs: number;
    fat: number;
    testID?: string;
}

/**
 * The three macros in a row, each a letter and its grams in the macro's colour (#243):
 * "P 72g  C 193g  F 41g", as the design writes them under a dish's calories.
 * @param props - Component props, see {@link MacroLineProps}
 * @returns The line
 */
const MacroLine = ({ protein, carbs, fat, testID }: MacroLineProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const grams = { protein: Math.round(protein), carbs: Math.round(carbs), fat: Math.round(fat) };

    return (
        <View style={styles.row} accessible accessibilityLabel={t('spoken', grams)} testID={testID}>
            <Text style={[styles.macro, styles.protein]}>{t('protein', { grams: grams.protein })}</Text>
            <Text style={[styles.macro, styles.carbs]}>{t('carbs', { grams: grams.carbs })}</Text>
            <Text style={[styles.macro, styles.fat]}>{t('fat', { grams: grams.fat })}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 14,
    },
    macro: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
    },
    protein: { color: colors.proteinText },
    carbs: { color: colors.carbsText },
    fat: { color: colors.fatText },
});

export default MacroLine;
