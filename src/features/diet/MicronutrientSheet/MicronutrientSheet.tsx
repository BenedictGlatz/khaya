/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import { averageTargets, micronutrientMeals, sugarFibreTargets, summarizeMicronutrients, summarizeSugarFibre } from '@core/calculations';
import type { DailyTargets, ReferencePerson } from '@core/calculations';
import type { DayMealPlan, Dish, Ingredient } from '@core/storage/types';
import BottomSheet from '@shared/BottomSheet';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import SheetHeader from '@shared/SheetHeader';
import MicronutrientRow from './MicronutrientRow';
import SugarFibreSection from './SugarFibreSection';
import strings from './MicronutrientSheet.i18n';

type Span = 'week' | 'day';

/** Props of {@link MicronutrientSheet}. */
export interface MicronutrientSheetProps {
    visible: boolean;
    /** The plans of the shown week's days. */
    week: readonly DayMealPlan[];
    /** The chosen day's plan. */
    day: DayMealPlan;
    dishes: readonly Dish[];
    ingredients: readonly Ingredient[];
    /** The targets of the shown week's days, in the order of `week`; the sugar limit follows their energy. */
    weekTargets: readonly DailyTargets[];
    dayTargets: DailyTargets;
    /** Whom the reference amounts are for. */
    person: ReferencePerson;
    onClose: () => void;
}

/**
 * What the plan holds beside calories and macros: sugar and fibre (#567, ADR 0079), and vitamins and
 * minerals (#528, ADR 0076). The shown week's average per day, or the chosen day, each against its
 * reference amount, and how much of the food has no value.
 * @param props - Component props, see {@link MicronutrientSheetProps}
 * @returns The sheet
 */
const MicronutrientSheet = (
    { visible, week, day, dishes, ingredients, weekTargets, dayTargets, person, onClose }: MicronutrientSheetProps,
): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [span, setSpan] = useState<Span>('week');

    // The planner renders on every tap; a closed sheet works nothing out.
    const summary = useMemo(
        () => (visible ? summarizeMicronutrients((span === 'week' ? week : [day]).map(micronutrientMeals), dishes, ingredients) : null),
        [visible, span, week, day, dishes, ingredients],
    );
    const sugarFibre = useMemo(
        () => (visible ? summarizeSugarFibre(span === 'week' ? week : [day], dishes, ingredients) : null),
        [visible, span, week, day, dishes, ingredients],
    );
    // The average leaves out the days without meals, so their targets do not count either.
    const plannedTargets = weekTargets.filter((_, index) => Object.values(week[index] ?? {}).flat().length > 0);
    const calorieTarget = (span === 'week' ? averageTargets(plannedTargets) : dayTargets).calories;

    let content: ReactElement | null = null;
    if (summary && summary.dayCount === 0) {
        content = <Text style={styles.text}>{t('nothingPlanned')}</Text>;
    } else if (summary && sugarFibre) {
        content = (
            <>
                <Text style={styles.text}>{span === 'week' ? t('average', { count: summary.dayCount }) : t('dayTotal')}</Text>
                <View>
                    <SectionHeader title={t('sugarAndFibre')} />
                    <SugarFibreSection summary={sugarFibre} targets={sugarFibreTargets(calorieTarget, person.age)} />
                </View>
                <SectionHeader title={t('micronutrients')} />
                {summary.mealsWithoutRecipe > 0
                    ? <Text style={styles.text}>{t('withoutRecipe', { count: summary.mealsWithoutRecipe })}</Text>
                    : null}
                <View>
                    {MICRONUTRIENT_KEYS.map(key => (
                        <MicronutrientRow
                            key={key}
                            nutrient={key}
                            sum={summary.nutrients[key]}
                            ingredientCount={summary.ingredientCount}
                            person={person}
                        />
                    ))}
                </View>
                <Text style={styles.text}>{t('note')}</Text>
                <Text style={styles.text}>{t('source')}</Text>
            </>
        );
    }

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="micronutrient-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="micronutrient-sheet-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <SegmentedControl<Span>
                    options={[
                        { value: 'week', label: t('week'), testID: 'micronutrients-week' },
                        { value: 'day', label: t('day'), testID: 'micronutrients-day' },
                    ]}
                    selected={span}
                    onSelect={setSpan}
                    stretch
                />
                {content}
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 8,
        gap: 10,
    },
    text: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default MicronutrientSheet;
