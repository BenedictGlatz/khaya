import React from 'react';
import type { ReactElement } from 'react';
import { useTranslations } from '@i18n/useTranslations';
import { MICRONUTRIENTS } from '@core/constants/micronutrients';
import type { MicronutrientKey } from '@core/constants/micronutrients';
import { micronutrientStanding } from '@core/calculations';
import type { MicronutrientSum, ReferencePerson } from '@core/calculations';
import ProgressBar from '@shared/ProgressBar';
import NutrientLine from './NutrientLine';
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
    const { t, language } = useTranslations(strings);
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
        <NutrientLine name={t(`common:micronutrient_${nutrient}`)} amount={amountText} notes={notes} testID={`micronutrient-${nutrient}`}>
            {amount !== null && reference !== null ? (
                <ProgressBar
                    progress={(sum.food ?? 0) / reference}
                    also={(sum.supplements ?? 0) / reference}
                    testID={`micronutrient-bar-${nutrient}`}
                />
            ) : null}
        </NutrientLine>
    );
};

export default MicronutrientRow;
