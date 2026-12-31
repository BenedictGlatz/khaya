/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { MICRONUTRIENTS } from '@core/constants/micronutrients';
import type { MicronutrientKey } from '@core/constants/micronutrients';
import { micronutrientStanding } from '@core/calculations';
import type { MicronutrientSum, ReferencePerson } from '@core/calculations';
import ProgressBar from '@shared/ProgressBar';
import strings from './MicronutrientSheet.i18n';

// Below this an amount keeps one decimal; from it on a whole number says enough.
const WHOLE_NUMBERS_FROM = 20;

/** Props of {@link MicronutrientRow}. */
export interface MicronutrientRowProps {
    nutrient: MicronutrientKey;
    sum: MicronutrientSum;
    /** How many different ingredients the meals use. */
    ingredientCount: number;
    person: ReferencePerson;
}

/**
 * One nutrient of the planner's sheet (#528): the amount against the reference, a bar with the
 * supplements in a paler part after the food, and below it what is worth knowing. An amount
 * nobody knows shows no bar, since an empty one would say 0.
 * @param props - Component props, see {@link MicronutrientRowProps}
 * @returns The row
 */
const MicronutrientRow = ({ nutrient, sum, ingredientCount, person }: MicronutrientRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const { unit } = MICRONUTRIENTS[nutrient];
    const { amount, reference, isLow, passedLimit } = micronutrientStanding(nutrient, sum, person);
    const number = (value: number): string =>
        value.toLocaleString(language, { maximumFractionDigits: value < WHOLE_NUMBERS_FROM ? 1 : 0 });

    let amountText = t('unknown');
    if (amount !== null) {
        const shown = `${sum.hasEstimate ? '≈ ' : ''}${number(amount)}`;
        amountText = reference === null
            ? t('amount', { amount: shown, unit })
            : t('amountOf', { amount: shown, reference: number(reference), unit });
    }

    const notes: string[] = [];
    if (passedLimit) notes.push(t(passedLimit.counts === 'added' ? 'overAdded' : 'overTotal', { limit: number(passedLimit.amount), unit }));
    if (isLow) notes.push(t('low'));
    if (sum.supplements) notes.push(t('fromSupplements', { amount: number(sum.supplements), unit }));
    if (sum.withoutValue > 0) notes.push(t('withoutValue', { count: sum.withoutValue, total: ingredientCount }));

    return (
        <View style={styles.row} testID={`micronutrient-${nutrient}`}>
            <View style={styles.line}>
                <Text style={styles.name}>{t(`common:micronutrient_${nutrient}`)}</Text>
                <Text style={styles.amount}>{amountText}</Text>
            </View>
            {amount !== null && reference !== null ? (
                <ProgressBar
                    progress={(sum.food ?? 0) / reference}
                    also={(sum.supplements ?? 0) / reference}
                    testID={`micronutrient-bar-${nutrient}`}
                />
            ) : null}
            {notes.map(note => <Text key={note} style={styles.note}>{note}</Text>)}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        gap: 6,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 12,
    },
    name: {
        ...TEXT.listItem,
        flexShrink: 1,
        color: colors.text,
    },
    amount: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default MicronutrientRow;
