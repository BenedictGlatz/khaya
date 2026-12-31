/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { SugarFibreSum, SugarFibreSummary, SugarFibreTargets } from '@core/calculations';
import ProgressBar from '@shared/ProgressBar';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import LimitBar from './LimitBar';
import NutrientLine from './NutrientLine';
import strings from './MicronutrientSheet.i18n';

/** Props of {@link SugarFibreSection}. */
export interface SugarFibreSectionProps {
    summary: SugarFibreSummary;
    /** What the amounts are held against, or null for a minor. */
    targets: SugarFibreTargets | null;
}

/**
 * Sugar and fibre in the planner's nutrient sheet (#567, ADR 0079): sugar against its upper limit,
 * fibre against its minimum. An amount nobody knows shows no bar, since an empty one would say 0.
 * @param props - Component props, see {@link SugarFibreSectionProps}
 * @returns The two lines, with a hint and what studies say
 */
const SugarFibreSection = ({ summary, targets }: SugarFibreSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const { sugar, fibre } = summary.sums;
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    const amountText = (sum: SugarFibreSum, target: number | undefined, comparison: 'amountAtMost' | 'amountAtLeast'): string => {
        if (sum.amount === null) return t('unknown');
        const amount = `${sum.hasEstimate ? '≈ ' : ''}${number(sum.amount)}`;
        return target === undefined ? t('amount', { amount, unit: 'g' }) : t(comparison, { amount, target: number(target) });
    };
    // Every meal without a value is unknown already; only a gap in a known sum needs a word.
    const missing = (sum: SugarFibreSum): string[] => (sum.amount !== null && sum.mealsWithoutValue > 0
        ? [t('mealsWithoutValue', { count: sum.mealsWithoutValue, total: summary.mealCount })]
        : []);
    // Compared as shown, so 90.4 of 90 g is not called 0 g over.
    const over = sugar.amount !== null && targets ? Math.round(sugar.amount) - targets.sugar : 0;

    return (
        <View>
            <NutrientLine
                name={t('common:sugar')}
                amount={amountText(sugar, targets?.sugar, 'amountAtMost')}
                notes={[...(over > 0 ? [t('sugarOver', { amount: number(over) })] : []), ...missing(sugar)]}
                testID="nutrient-sugar"
            >
                {sugar.amount !== null && targets ? <LimitBar amount={sugar.amount} limit={targets.sugar} testID="nutrient-bar-sugar" /> : null}
            </NutrientLine>
            <NutrientLine
                name={t('common:fibre')}
                amount={amountText(fibre, targets?.fibre, 'amountAtLeast')}
                notes={missing(fibre)}
                testID="nutrient-fibre"
            >
                {fibre.amount !== null && targets ? <ProgressBar progress={fibre.amount / targets.fibre} testID="nutrient-bar-fibre" /> : null}
            </NutrientLine>
            <SettingHint style={styles.hint}>{t('fibreHint')}</SettingHint>
            <StudyNote topic="sugar" style={styles.study} />
            <StudyNote topic="fibre" style={styles.study} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    study: {
        marginTop: 12,
    },
});

export default SugarFibreSection;
